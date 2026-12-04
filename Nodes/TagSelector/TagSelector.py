import os
import json
import gzip
import asyncio
import threading
import requests
import base64
import random
from typing import Dict, Any, Optional, List, Set
from aiohttp import web
from server import PromptServer
import urllib.parse
from cryptography.fernet import Fernet

_http_session = None

# 成人内容分类：开启成人色情开关时，随机标签会从这些分类中额外抽取
ADULT_CATEGORY_SETTINGS = {
    "涩影湿.涩暗示": {"enabled": True, "weight": 2, "count": 1},
    "涩影湿.涩行为.行为类型": {"enabled": True, "weight": 3, "count": 2},
    "涩影湿.涩行为.身体部位": {"enabled": True, "weight": 2, "count": 1},
    "涩影湿.涩行为.道具与玩具": {"enabled": True, "weight": 1, "count": 1},
    "涩影湿.涩行为.束缚与调教": {"enabled": True, "weight": 1, "count": 1},
    "涩影湿.涩行为.特殊癖好与情境": {"enabled": True, "weight": 1, "count": 1},
    "涩影湿.涩行为.视觉风格与特定元素": {"enabled": True, "weight": 1, "count": 1},
    "涩影湿.涩行为.欲望表情": {"enabled": True, "weight": 2, "count": 1},
}


def _get_http_session():
    global _http_session
    if _http_session is None:
        adapter = requests.adapters.HTTPAdapter(
            pool_connections=10,
            pool_maxsize=10,
            max_retries=2,
        )
        _http_session = requests.Session()
        _http_session.mount("https://", adapter)
        _http_session.mount("http://", adapter)
    return _http_session


class TagSelector:
    DESCRIPTION = "Provides a visual tag selection interface for browsing and searching preset tags, outputting the selection as a comma-separated string."

    _tags_config_cache = None
    _base_tags_config_cache = None
    _inspiration_category_cache = {}

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "auto_random": (
                    "BOOLEAN",
                    {
                        "default": False,
                        "tooltip": "自动随机开关：开启后按「随机标签」设置界面中选定的随机源抽取内容（常规标签/灵感发现全部或指定子分组/角色提取器）",
                    },
                ),
                "tag_edit": (
                    "STRING",
                    {
                        "multiline": True,
                        "default": "",
                        "placeholder": "Selected tags will be displayed here.",
                    },
                ),
            },
            "hidden": {
                "unique_id": "UNIQUE_ID",
                "extra_pnginfo": "EXTRA_PNGINFO",
            },
        }

    RETURN_TYPES = ("STRING",)
    RETURN_NAMES = ("tags",)
    FUNCTION = "process_tags"
    CATEGORY = "Zhi.AI/Generator"

    def process_tags(
        self,
        auto_random,
        tag_edit,
        unique_id=None,
        extra_pnginfo=None,
    ):
        if not auto_random:
            return (self.clean_tags(tag_edit),)

        try:
            random_settings = self.get_random_settings()
            if not self._normalize_random_settings(random_settings):
                return (self.clean_tags(tag_edit),)

            source = random_settings.get("randomSource") or "regular"
            content = self._generate_for_source(source)
            print(
                f"[Zhiai] Auto random: source={source}, content_length={len(content or '')}"
            )
            return (self.clean_tags(content or tag_edit),)
        except Exception as e:
            print(f"[Zhiai] Auto random error: {e}")
            import traceback
            traceback.print_exc()
            return (self.clean_tags(tag_edit),)

    def _generate_for_source(self, source):
        if source == "regular":
            return self._generate_random_tags()
        if source == "extractor":
            return self._generate_extractor_tags()
        if source == "inspiration":
            return self._generate_inspiration_prompt()
        if isinstance(source, str) and source.startswith("inspiration."):
            return self._generate_inspiration_prompt(source.split(".", 1)[1])
        print(f"[Zhiai] Auto random: unknown source '{source}'")
        return ""

    def _generate_random_tags(self):
        try:
            tags_data = self.get_tags_config()
            if not tags_data:
                print("[Zhiai] Random Tags: No tags data available")
                return ""

            random_settings = self.get_random_settings()
            if not self._normalize_random_settings(random_settings):
                print("[Zhiai] Random Tags: Invalid settings")
                return ""

            entries = list(self._iter_random_category_entries(random_settings))
            print(f"[Zhiai] Random Tags: enabled_categories count={len(entries)}")
            if not entries:
                print("[Zhiai] Random Tags: No enabled categories, returning empty")
                return ""

            generated = []
            used_tags = set()

            for category_path, weight, count in entries:
                if random.random() >= weight / 10.0:
                    continue
                tags = [
                    value
                    for value in self._get_tags_from_category_path(tags_data, category_path)
                    if value
                ]
                if not tags:
                    continue
                unique_tags = list(dict.fromkeys(tags))
                picked = random.sample(unique_tags, min(count, len(unique_tags)))
                for value in picked:
                    if value not in used_tags:
                        used_tags.add(value)
                        generated.append(value)

            limit_mode = random_settings["limitMode"]
            if limit_mode != "none":
                target_min = random_settings["totalTagsRange"]["min"]
                target_max = random_settings["totalTagsRange"]["max"]
                target_count = random.randint(target_min, target_max)

                if len(generated) < target_count:
                    pool = self._get_tags_from_enabled_categories(
                        tags_data, random_settings
                    )
                    remaining_tags = [
                        value for value in pool if value not in used_tags
                    ]
                    if remaining_tags:
                        additional_count = min(
                            target_count - len(generated), len(remaining_tags)
                        )
                        additional_tags = random.sample(
                            remaining_tags, additional_count
                        )
                        generated.extend(additional_tags)
                        used_tags.update(additional_tags)
                elif limit_mode == "exact" and len(generated) > target_count:
                    generated = random.sample(generated, target_count)

            result = ", ".join(generated)
            print(f"[Zhiai] Random Tags: generated {len(generated)} tags, result length={len(result)}")
            return result

        except Exception as e:
            print(f"[Zhiai] Error generating random tags: {e}")
            import traceback
            traceback.print_exc()
            return ""

    def _generate_inspiration_prompt(self, group=None):
        try:
            tags_data = self.get_tags_config()
            if not tags_data:
                print("[Zhiai] Inspiration Sets: No tags data available")
                return ""

            random_settings = self.get_random_settings()
            if not isinstance(random_settings, dict):
                random_settings = {}
            include_nsfw = random_settings.get("includeNSFW") is True

            if group:
                groups = [group]
            else:
                groups = list((tags_data.get("灵感发现") or {}).keys())

            values = []
            for name in groups:
                if name == "涩境" and not include_nsfw:
                    continue
                values.extend(
                    value
                    for value in self._get_tags_from_category_path(
                        tags_data, f"灵感发现.{name}"
                    )
                    if value
                )

            if not values:
                print("[Zhiai] Inspiration Sets: No available inspiration prompts")
                return ""

            result = random.choice(list(dict.fromkeys(values)))
            print(
                f"[Zhiai] Inspiration Sets: groups={groups}, picked length={len(result)}"
            )
            return result

        except Exception as e:
            print(f"[Zhiai] Error generating inspiration prompt: {e}")
            import traceback
            traceback.print_exc()
            return ""

    def _generate_extractor_tags(self):
        try:
            extractor_settings = self.get_extractor_settings()

            seed = extractor_settings.get("seed", -1) if extractor_settings else -1
            excluded = extractor_settings.get("excluded", "") if extractor_settings else ""
            custom_prompt = extractor_settings.get("customPrompt", "") if extractor_settings else ""

            if seed == -1:
                seed = random.randint(0, 0xffffffffffffffff)

            print(f"[Zhiai] Character Extractor: seed={seed}, excluded={excluded}, custom_prompt={custom_prompt}")
            prompt_data = fetch_cosplay_prompt(seed, excluded, custom_prompt)
            print(f"[Zhiai] Character Extractor: prompt_data type={type(prompt_data).__name__}")

            if isinstance(prompt_data, str):
                print(f"[Zhiai] Character Extractor error: {prompt_data}")
                return ""

            original_prompt = prompt_data.get("prompt", "")
            print(f"[Zhiai] Character Extractor: original_prompt length={len(original_prompt)}")
            if not original_prompt:
                return ""

            filtered_prompt = filter_prompt_by_excluded(original_prompt, excluded)
            print(f"[Zhiai] Character Extractor: filtered_prompt length={len(filtered_prompt)}")
            return filtered_prompt

        except Exception as e:
            print(f"[Zhiai] Error generating extractor tags: {e}")
            import traceback
            traceback.print_exc()
            return ""

    def _fetch_character_tags(self, seed, excluded, custom_prompt):
        try:
            tags_data = self.get_tags_config()
            if not tags_data:
                return ""

            cosplay_data = tags_data.get("cosplay", {})
            if not cosplay_data:
                return ""

            random.seed(seed)

            all_cosplay_tags = []
            for category, items in cosplay_data.items():
                if isinstance(items, list):
                    for item in items:
                        if isinstance(item, dict) and "value" in item:
                            all_cosplay_tags.append(item["value"])
                        elif isinstance(item, str):
                            all_cosplay_tags.append(item)

            if not all_cosplay_tags:
                return ""

            excluded_list = [e.strip() for e in excluded.split(",") if e.strip()]
            filtered_tags = [t for t in all_cosplay_tags if not any(e in t for e in excluded_list)]

            if not filtered_tags:
                filtered_tags = all_cosplay_tags

            count = random.randint(3, 8)
            selected_tags = random.sample(filtered_tags, min(count, len(filtered_tags)))

            if custom_prompt:
                selected_tags.append(custom_prompt)

            return ", ".join(selected_tags)

        except Exception as e:
            print(f"Error fetching character tags: {e}")
            return ""

    def get_extractor_settings(self):
        try:
            settings_path = os.path.join(
                os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
                "Nodes",
                "TagSelector",
                "extractor_settings.json"
            )
            if os.path.exists(settings_path):
                with open(settings_path, "r", encoding="utf-8") as f:
                    return json.load(f)
            return {"enabled": False, "seed": -1, "excluded": "", "customPrompt": ""}
        except Exception:
            return {"enabled": False, "seed": -1, "excluded": "", "customPrompt": ""}

    def _get_tags_from_category_path(self, tags_data, category_path):
        path_parts = category_path.split(".")
        current = tags_data

        for part in path_parts:
            if current and isinstance(current, dict) and part in current:
                current = current[part]
            else:
                return []

        return self._extract_all_tags_from_object(current)

    @staticmethod
    def _extract_tag_value(item):
        if isinstance(item, str):
            return item
        if isinstance(item, dict):
            return item.get("value", item.get("display", ""))
        return None

    def _extract_all_tags_from_object(self, obj):
        tags = []

        def extract(current):
            if isinstance(current, dict):
                for key, value in current.items():
                    val = self._extract_tag_value(value)
                    if val is not None:
                        tags.append(val)
                    elif isinstance(value, dict):
                        extract(value)
                    elif isinstance(value, list):
                        for item in value:
                            val = self._extract_tag_value(item)
                            if val is not None:
                                tags.append(val)
            elif isinstance(current, list):
                for item in current:
                    val = self._extract_tag_value(item)
                    if val is not None:
                        tags.append(val)

        extract(obj)
        return tags

    @classmethod
    def _normalize_random_settings(cls, settings):
        if not isinstance(settings, dict):
            return None

        limit_mode = settings.get("limitMode")
        if not limit_mode:
            limit_mode = "none" if settings.get("limitTotalTags") is False else "fill"
        if limit_mode not in ("none", "fill", "exact"):
            limit_mode = "fill"
        settings["limitMode"] = limit_mode

        target_range = settings.get("totalTagsRange") or {}

        def clamp_range(value, fallback):
            try:
                return max(1, min(50, int(value)))
            except (TypeError, ValueError):
                return fallback

        target_min = clamp_range(target_range.get("min"), 15)
        target_max = clamp_range(target_range.get("max"), 25)
        if target_min > target_max:
            target_min, target_max = target_max, target_min
        settings["totalTagsRange"] = {"min": target_min, "max": target_max}
        settings.pop("limitTotalTags", None)
        settings["randomSource"] = cls._normalize_random_source(settings)
        settings.pop("randomSources", None)
        return settings

    @staticmethod
    def _is_valid_random_source(source):
        if source in ("regular", "inspiration", "extractor"):
            return True
        return (
            isinstance(source, str)
            and source.startswith("inspiration.")
            and len(source) > len("inspiration.")
        )

    @classmethod
    def _normalize_random_source(cls, settings):
        raw_source = settings.get("randomSource")
        if cls._is_valid_random_source(raw_source):
            if raw_source == "inspiration.涩境" and settings.get("includeNSFW") is not True:
                return "inspiration"
            return raw_source

        legacy = settings.get("randomSources")
        if not isinstance(legacy, dict):
            return "regular"

        enabled = []
        for key, setting in legacy.items():
            if not isinstance(setting, dict) or not setting.get("enabled"):
                continue
            try:
                weight = float(setting.get("weight") or 0)
            except (TypeError, ValueError):
                weight = 0
            if weight <= 0:
                continue
            if key in ("regular", "extractor", "inspiration") or key.startswith(
                "inspiration."
            ):
                enabled.append((key, weight))

        if not enabled:
            return "regular"

        # 旧配置同时启用多个灵感子分组时，视为选择了“全部子分组”
        inspiration_groups = {
            key for key, _ in enabled if key.startswith("inspiration.")
        }
        if len(inspiration_groups) > 1:
            inspiration_weight = max(
                weight
                for key, weight in enabled
                if key == "inspiration" or key.startswith("inspiration.")
            )
            enabled = [
                (key, weight)
                for key, weight in enabled
                if not key.startswith("inspiration.")
            ]
            enabled.append(("inspiration", inspiration_weight))

        priority = {"regular": 0, "inspiration": 1, "extractor": 3}
        enabled.sort(key=lambda item: (-item[1], priority.get(item[0], 2)))
        return enabled[0][0]

    @staticmethod
    def _iter_random_category_entries(random_settings):
        excluded = set(random_settings.get("excludedCategories") or [])
        include_nsfw = random_settings.get("includeNSFW") is True

        def is_acceptable(path):
            if path.startswith("灵感发现."):
                return False
            parts = path.split(".")
            if any(part in excluded for part in parts):
                return False
            if not include_nsfw and ("涩影湿" in path or "NSFW" in path or "涩境" in path):
                return False
            return True

        def parse_setting(setting):
            if not isinstance(setting, dict) or not setting.get("enabled"):
                return None
            try:
                weight = max(0.0, min(10.0, float(setting.get("weight") or 0)))
                count = max(0, min(10, int(setting.get("count") or 0)))
            except (TypeError, ValueError):
                return None
            if weight <= 0 or count <= 0:
                return None
            return weight, count

        for path, setting in (random_settings.get("categories") or {}).items():
            if not is_acceptable(path):
                continue
            parsed = parse_setting(setting)
            if parsed:
                yield path, *parsed

        if include_nsfw:
            adult_settings = random_settings.get("adultCategories")
            if adult_settings is None:
                adult_settings = ADULT_CATEGORY_SETTINGS
            for path, setting in adult_settings.items():
                if not is_acceptable(path):
                    continue
                parsed = parse_setting(setting)
                if parsed:
                    yield path, *parsed

    def _get_tags_from_enabled_categories(self, tags_data, random_settings):
        seen = set()
        tags = []
        for path, _weight, _count in self._iter_random_category_entries(
            random_settings
        ):
            for value in self._get_tags_from_category_path(tags_data, path):
                if value and value not in seen:
                    seen.add(value)
                    tags.append(value)
        return tags

    def clean_tags(self, tags_text: str) -> str:
        if not tags_text:
            return ""

        tags = [tag.strip() for tag in tags_text.split(",") if tag.strip()]

        seen = set()
        unique_tags = []
        for tag in tags:
            if tag not in seen:
                seen.add(tag)
                unique_tags.append(tag)

        return ", ".join(unique_tags)

    @classmethod
    def IS_CHANGED(
        cls,
        auto_random,
        tag_edit,
        unique_id=None,
        extra_pnginfo=None,
    ):
        if auto_random:
            import time

            return f"{tag_edit}_{auto_random}_{time.time()}"
        return tag_edit

    @classmethod
    def get_random_settings(cls):
        settings_path = os.path.join(os.path.dirname(__file__), "random_settings.json")
        try:
            with open(settings_path, "r", encoding="utf-8") as f:
                return json.load(f)
        except (FileNotFoundError, json.JSONDecodeError) as e:
            print(f"Warning: Could not load random settings from file: {e}")
            return cls._get_default_random_settings()

    @classmethod
    def save_random_settings(cls, settings):
        settings_path = os.path.join(os.path.dirname(__file__), "random_settings.json")
        try:
            os.makedirs(os.path.dirname(settings_path), exist_ok=True)
            with open(settings_path, "w", encoding="utf-8") as f:
                json.dump(settings, f, ensure_ascii=False, indent=2)
            return True
        except Exception as e:
            print(f"Error saving random settings: {e}")
            return False

    @classmethod
    def _get_default_random_settings(cls):
        return {
            "categories": {
                "常规标签.画质": {"enabled": True, "weight": 2, "count": 1},
                "艺术题材.艺术家风格": {"enabled": True, "weight": 1, "count": 1},
                "艺术题材.艺术流派": {"enabled": True, "weight": 1, "count": 1},
                "艺术题材.技法形式": {"enabled": True, "weight": 1, "count": 1},
                "艺术题材.媒介与效果": {"enabled": True, "weight": 1, "count": 1},
                "艺术题材.装饰图案": {"enabled": True, "weight": 1, "count": 1},
                "艺术题材.色彩与质感": {"enabled": True, "weight": 1, "count": 1},
                "人物类.角色.动漫角色": {"enabled": True, "weight": 2, "count": 1},
                "人物类.角色.游戏角色": {"enabled": True, "weight": 1, "count": 1},
                "人物类.角色.二次元虚拟偶像": {
                    "enabled": True,
                    "weight": 1,
                    "count": 1,
                },
                "人物类.角色.3D动画角色": {"enabled": True, "weight": 1, "count": 1},
                "人物类.外貌与特征": {"enabled": True, "weight": 2, "count": 2},
                "人物类.人设.职业": {"enabled": True, "weight": 1, "count": 1},
                "人物类.人设.性别/年龄": {"enabled": True, "weight": 1, "count": 1},
                "人物类.人设.胸部": {"enabled": True, "weight": 1, "count": 1},
                "人物类.人设.脸型": {"enabled": True, "weight": 1, "count": 1},
                "人物类.人设.鼻子": {"enabled": True, "weight": 1, "count": 1},
                "人物类.人设.嘴巴": {"enabled": True, "weight": 1, "count": 1},
                "人物类.人设.皮肤": {"enabled": True, "weight": 1, "count": 1},
                "人物类.人设.体型": {"enabled": True, "weight": 1, "count": 1},
                "人物类.人设.眉毛": {"enabled": True, "weight": 1, "count": 1},
                "人物类.人设.头发": {"enabled": True, "weight": 2, "count": 1},
                "人物类.人设.眼睛": {"enabled": True, "weight": 2, "count": 1},
                "人物类.人设.瞳孔": {"enabled": True, "weight": 1, "count": 1},
                "人物类.服饰": {"enabled": True, "weight": 2, "count": 2},
                "人物类.服饰.常服": {"enabled": True, "weight": 2, "count": 1},
                "人物类.服饰.泳装": {"enabled": True, "weight": 1, "count": 1},
                "人物类.服饰.运动装": {"enabled": True, "weight": 1, "count": 1},
                "人物类.服饰.内衣": {"enabled": True, "weight": 1, "count": 1},
                "人物类.服饰.配饰": {"enabled": True, "weight": 1, "count": 1},
                "人物类.服饰.鞋类": {"enabled": True, "weight": 1, "count": 1},
                "人物类.服饰.睡衣": {"enabled": True, "weight": 1, "count": 1},
                "人物类.服饰.帽子": {"enabled": True, "weight": 1, "count": 1},
                "人物类.服饰.制服COS": {"enabled": True, "weight": 1, "count": 1},
                "人物类.服饰.传统服饰": {"enabled": True, "weight": 1, "count": 1},
                "动作/表情.姿态动作": {"enabled": True, "weight": 2, "count": 1},
                "动作/表情.多人互动": {"enabled": True, "weight": 1, "count": 1},
                "动作/表情.手部": {"enabled": True, "weight": 1, "count": 1},
                "动作/表情.腿部": {"enabled": True, "weight": 1, "count": 1},
                "动作/表情.眼神": {"enabled": True, "weight": 1, "count": 1},
                "动作/表情.表情": {"enabled": True, "weight": 2, "count": 1},
                "动作/表情.嘴型": {"enabled": True, "weight": 1, "count": 1},
                "常规标签.摄影": {"enabled": True, "weight": 2, "count": 1},
                "常规标签.构图": {"enabled": True, "weight": 2, "count": 1},
                "常规标签.光影": {"enabled": True, "weight": 2, "count": 1},
                "道具.翅膀": {"enabled": True, "weight": 1, "count": 1},
                "道具.尾巴": {"enabled": True, "weight": 1, "count": 1},
                "道具.耳朵": {"enabled": True, "weight": 1, "count": 1},
                "道具.角": {"enabled": True, "weight": 1, "count": 1},
                "场景类.光线环境": {"enabled": True, "weight": 2, "count": 1},
                "场景类.情感与氛围": {"enabled": True, "weight": 2, "count": 1},
                "场景类.背景环境": {"enabled": True, "weight": 1, "count": 1},
                "场景类.反射效果": {"enabled": True, "weight": 1, "count": 1},
                "场景类.室外": {"enabled": True, "weight": 2, "count": 1},
                "场景类.城市": {"enabled": True, "weight": 1, "count": 1},
                "场景类.建筑": {"enabled": True, "weight": 2, "count": 1},
                "场景类.室内装饰": {"enabled": True, "weight": 1, "count": 1},
                "场景类.自然景观": {"enabled": True, "weight": 2, "count": 1},
                "场景类.人造景观": {"enabled": True, "weight": 1, "count": 1},
                "动物生物.动物": {"enabled": True, "weight": 1, "count": 1},
                "动物生物.幻想生物": {"enabled": True, "weight": 1, "count": 1},
                "动物生物.行为动态": {"enabled": True, "weight": 1, "count": 1},
                "常规标签.商业摄影": {"enabled": False, "weight": 2, "count": 1},
                "艺术题材.国风": {"enabled": False, "weight": 2, "count": 1},
            },
            "excludedCategories": ["自定义"],
            "adultCategories": {
                path: dict(setting) for path, setting in ADULT_CATEGORY_SETTINGS.items()
            },
            "includeNSFW": False,
            "totalTagsRange": {"min": 12, "max": 20},
            "randomSource": "regular",
        }

    @classmethod
    def get_tags_config(cls):
        if cls._tags_config_cache is not None:
            return cls._tags_config_cache

        split_dir = os.path.join(os.path.dirname(__file__), "tags_split")
        hierarchy_path = os.path.join(split_dir, "hierarchy.json")

        try:
            with open(hierarchy_path, "r", encoding="utf-8") as f:
                hierarchy = json.load(f)
            result = cls._rebuild_tags_from_hierarchy(split_dir, hierarchy)
            cls._tags_config_cache = result
            return result
        except (FileNotFoundError, json.JSONDecodeError) as e:
            print(f"Error loading split tags: {e}")
            return {}

    @classmethod
    def get_base_tags_config(cls):
        """只加载基础分类，灵感发现返回分组名占位，避免首屏读取大文件"""
        if cls._base_tags_config_cache is not None:
            return cls._base_tags_config_cache

        split_dir = os.path.join(os.path.dirname(__file__), "tags_split")
        hierarchy_path = os.path.join(split_dir, "hierarchy.json")

        try:
            with open(hierarchy_path, "r", encoding="utf-8") as f:
                hierarchy = json.load(f)

            result = {}
            for name, info in hierarchy.items():
                if name == INSPIRATION_CATEGORY:
                    result[name] = {
                        sub: None for sub in (info.get("children") or {}).keys()
                    }
                    continue
                result.update(cls._rebuild_tags_from_hierarchy(split_dir, {name: info}))

            cls._base_tags_config_cache = result
            return result
        except (FileNotFoundError, json.JSONDecodeError) as e:
            print(f"Error loading base tags: {e}")
            return {}

    @classmethod
    def get_inspiration_category(cls, name):
        cached = cls._inspiration_category_cache.get(name)
        if cached is not None:
            return cached

        split_dir = os.path.join(os.path.dirname(__file__), "tags_split")
        hierarchy_path = os.path.join(split_dir, "hierarchy.json")

        with open(hierarchy_path, "r", encoding="utf-8") as f:
            hierarchy = json.load(f)

        children = (hierarchy.get(INSPIRATION_CATEGORY) or {}).get("children") or {}
        info = children.get(name)
        if not info or not info.get("file"):
            raise KeyError(name)

        with open(os.path.join(split_dir, info["file"]), "r", encoding="utf-8") as f:
            data = json.load(f)

        cls._inspiration_category_cache[name] = data
        return data

    @classmethod
    def _rebuild_tags_from_hierarchy(cls, split_dir, hierarchy):
        result = {}

        for name, info in hierarchy.items():
            if info.get("children") is None:
                file_path = os.path.join(split_dir, info["file"])
                if os.path.exists(file_path):
                    try:
                        with open(file_path, "r", encoding="utf-8") as f:
                            result[name] = json.load(f)
                    except (FileNotFoundError, json.JSONDecodeError) as e:
                        print(f"Error loading {file_path}: {e}")
                        result[name] = {}
            else:
                result[name] = cls._rebuild_tags_from_hierarchy(
                    split_dir, info["children"]
                )

        return result

    @classmethod
    def get_user_tags(cls):
        user_tags_path = os.path.join(os.path.dirname(__file__), "user_tags.json")
        try:
            with open(user_tags_path, "r", encoding="utf-8") as f:
                user_tags = json.load(f)

            converted_tags = {}
            for name, data in user_tags.items():
                if isinstance(data, str):
                    converted_tags[name] = {
                        "content": data,
                        "preview": f"/zhiai/user_tags/preview/{name}",
                    }
                else:
                    converted_tags[name] = data
            return converted_tags
        except (FileNotFoundError, json.JSONDecodeError):
            return {}

    @classmethod
    def get_preview_image_path(cls, tag_name):
        user_images_dir = os.path.join(os.path.dirname(__file__), "user_images")
        filename = f"{tag_name}_Preview.webp"
        return os.path.join(user_images_dir, filename)

    @classmethod
    def save_preview_image(cls, tag_name, image_data):
        try:
            user_images_dir = os.path.join(os.path.dirname(__file__), "user_images")
            if not os.path.exists(user_images_dir):
                os.makedirs(user_images_dir)

            if image_data.startswith("data:image"):
                header, encoded = image_data.split(",", 1)
                image_data = encoded

            image_bytes = base64.b64decode(image_data)

            from PIL import Image
            import io

            img = Image.open(io.BytesIO(image_bytes))

            if img.mode in ["RGBA", "LA"]:
                pass
            elif img.mode in ["P", "L", "1"]:
                img = img.convert("RGB")
            elif img.mode not in ["RGB", "RGBA"]:
                img = img.convert("RGB")

            max_size = 800
            if max(img.size) > max_size:
                img.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)

            image_path = cls.get_preview_image_path(tag_name)

            img.save(image_path, "WEBP", quality=85, optimize=True, method=6)

            return True
        except Exception as e:
            print(f"Error saving preview image: {e}")
            try:
                image_path = cls.get_preview_image_path(tag_name)
                image_bytes = base64.b64decode(image_data)
                with open(image_path, "wb") as f:
                    f.write(image_bytes)
                return True
            except Exception as fallback_error:
                print(f"Fallback error saving preview image: {fallback_error}")
                return False

    @classmethod
    def save_user_tags(cls, user_tags):
        user_tags_path = os.path.join(os.path.dirname(__file__), "user_tags.json")
        try:
            os.makedirs(os.path.dirname(user_tags_path), exist_ok=True)
            with open(user_tags_path, "w", encoding="utf-8") as f:
                json.dump(user_tags, f, ensure_ascii=False, indent=2)
            return True
        except Exception as e:
            print(f"Error saving user tags: {e}")
            return False

    @classmethod
    def delete_preview_image(cls, tag_name):
        try:
            image_path = cls.get_preview_image_path(tag_name)
            if os.path.exists(image_path):
                os.remove(image_path)
            return True
        except Exception as e:
            print(f"Error deleting preview image: {e}")
            return False


@PromptServer.instance.routes.get("/zhiai/random_settings")
async def get_random_settings(request):
    try:
        settings = TagSelector.get_random_settings()
        return web.json_response(settings)
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


@PromptServer.instance.routes.post("/zhiai/random_settings")
async def save_random_settings(request):
    try:
        data = await request.json()
        if isinstance(data, dict):
            TagSelector._normalize_random_settings(data)

        if TagSelector.save_random_settings(data):
            return web.json_response(
                {"success": True, "message": "随机规则设置保存成功"}
            )
        else:
            return web.json_response({"error": "保存失败"}, status=500)
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


_payload_cache = {}
_payload_lock = threading.Lock()
INSPIRATION_CATEGORY = "灵感发现"


def _user_tags_stamp():
    path = os.path.join(os.path.dirname(__file__), "user_tags.json")
    try:
        stat = os.stat(path)
        return (stat.st_mtime_ns, stat.st_size)
    except OSError:
        return (0, 0)


def _build_base_payload():
    data = dict(TagSelector.get_base_tags_config() or {})
    data["自定义"] = {"我的标签": TagSelector.get_user_tags() or {}}
    return data


def _build_inspiration_payload(name):
    data = TagSelector.get_inspiration_category(name)
    return {INSPIRATION_CATEGORY: {name: data}}


def _get_cached_payload(key, stamp, builder):
    entry = _payload_cache.get(key)
    if entry is not None and entry["stamp"] == stamp:
        return entry

    with _payload_lock:
        entry = _payload_cache.get(key)
        if entry is not None and entry["stamp"] == stamp:
            return entry

        data = builder()
        plain = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode(
            "utf-8"
        )
        entry = {"stamp": stamp, "plain": plain, "gzip": gzip.compress(plain, 5)}
        _payload_cache[key] = entry
        return entry


async def _payload_response(request, entry):
    use_gzip = "gzip" in request.headers.get("Accept-Encoding", "").lower()
    # 直接返回已压缩字节，使用 StreamResponse 避免被 ComfyUI 的 compress_body 中间件二次压缩
    response = web.StreamResponse(
        headers={
            "Content-Type": "application/json; charset=utf-8",
            **({"Content-Encoding": "gzip"} if use_gzip else {}),
        }
    )
    await response.prepare(request)
    await response.write(entry["gzip"] if use_gzip else entry["plain"])
    await response.write_eof()
    return response


@PromptServer.instance.routes.get("/zhiai/tags")
async def get_tags(request):
    try:
        stamp = _user_tags_stamp()
        entry = await asyncio.to_thread(
            _get_cached_payload, ("base",), stamp, _build_base_payload
        )
        return await _payload_response(request, entry)
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


@PromptServer.instance.routes.get("/zhiai/tags/inspiration/{name}")
async def get_inspiration_tags(request):
    name = request.match_info.get("name", "")
    try:
        entry = await asyncio.to_thread(
            _get_cached_payload,
            ("inspiration", name),
            0,
            lambda: _build_inspiration_payload(name),
        )
        return await _payload_response(request, entry)
    except KeyError:
        return web.json_response({"error": "category not found"}, status=404)
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


@PromptServer.instance.routes.get("/zhiai/user_tags")
async def get_user_tags(request):
    try:
        return web.json_response(TagSelector.get_user_tags())
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


@PromptServer.instance.routes.post("/zhiai/user_tags")
async def save_user_tag(request):
    try:
        data = await request.json()
        name = data.get("name", "").strip()
        content = data.get("content", "").strip()
        preview_image = data.get("preview_image", None)
        original_name = data.get("original_name", "").strip()

        if not name or not content:
            return web.json_response({"error": "名称和内容不能为空"}, status=400)

        user_tags = TagSelector.get_user_tags()

        if original_name and original_name != name:
            if original_name in user_tags:
                del user_tags[original_name]
                TagSelector.delete_preview_image(original_name)

        delete_image = data.get("delete_image", False)
        if original_name and delete_image:
            TagSelector.delete_preview_image(name)

        user_tags[name] = {"content": content}

        if not delete_image:
            user_tags[name]["preview"] = f"/zhiai/user_tags/preview/{name}"

        category = data.get("category", "")
        if category:
            user_tags[name]["category"] = category
        elif "category" in user_tags[name]:
            del user_tags[name]["category"]

        if TagSelector.save_user_tags(user_tags):
            if preview_image:
                TagSelector.save_preview_image(name, preview_image)
            elif original_name and delete_image:
                TagSelector.delete_preview_image(name)

            message = "标签更新成功！" if original_name else "标签保存成功"
            return web.json_response({"success": True, "message": message})
        else:
            return web.json_response({"error": "保存失败"}, status=500)
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


@PromptServer.instance.routes.delete("/zhiai/user_tags")
async def delete_user_tag(request):
    try:
        data = await request.json()
        name = data.get("name", "").strip()

        if not name:
            return web.json_response({"error": "标签名称不能为空"}, status=400)

        user_tags = TagSelector.get_user_tags()
        if name in user_tags:
            del user_tags[name]
            if TagSelector.save_user_tags(user_tags):
                TagSelector.delete_preview_image(name)
                return web.json_response({"success": True, "message": "标签删除成功"})
            else:
                return web.json_response({"error": "删除失败"}, status=500)
        else:
            return web.json_response({"error": "标签不存在"}, status=404)
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


@PromptServer.instance.routes.get("/zhiai/user_tags/preview/{tag_name}")
async def get_user_tag_preview(request):
    try:
        tag_name = request.match_info["tag_name"]
        image_path = TagSelector.get_preview_image_path(tag_name)

        if os.path.exists(image_path):
            return web.FileResponse(image_path)
        else:
            return web.json_response({"error": "预览图不存在"}, status=404)
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


@PromptServer.instance.routes.delete("/zhiai/user_tags/all")
async def delete_all_user_tags_and_images(request):
    try:
        user_tags = TagSelector.get_user_tags()

        if TagSelector.save_user_tags({}):
            user_images_dir = os.path.join(os.path.dirname(__file__), "user_images")
            if os.path.exists(user_images_dir):
                deleted_count = 0
                for filename in os.listdir(user_images_dir):
                    if filename.endswith("_Preview.webp"):
                        image_path = os.path.join(user_images_dir, filename)
                        try:
                            os.remove(image_path)
                            deleted_count += 1
                        except Exception as e:
                            print(f"Error deleting image {filename}: {e}")

                return web.json_response(
                    {
                        "success": True,
                        "message": f"所有自定义标签和图片已删除（共删除 {deleted_count} 张图片）",
                    }
                )
            else:
                return web.json_response(
                    {
                        "success": True,
                        "message": "所有自定义标签已删除（未找到用户图片文件夹）",
                    }
                )
        else:
            return web.json_response({"error": "删除标签失败"}, status=500)
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


@PromptServer.instance.routes.get("/zhiai/user_tag_categories")
async def get_user_tag_categories(request):
    try:
        categories_path = os.path.join(os.path.dirname(__file__), "user_tag_categories.json")
        try:
            with open(categories_path, "r", encoding="utf-8") as f:
                categories = json.load(f)
        except (FileNotFoundError, json.JSONDecodeError):
            categories = []
        return web.json_response(categories)
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


@PromptServer.instance.routes.post("/zhiai/user_tag_categories")
async def save_user_tag_categories(request):
    try:
        data = await request.json()
        categories = data.get("categories", [])
        categories_path = os.path.join(os.path.dirname(__file__), "user_tag_categories.json")
        os.makedirs(os.path.dirname(categories_path), exist_ok=True)
        with open(categories_path, "w", encoding="utf-8") as f:
            json.dump(categories, f, ensure_ascii=False, indent=2)
        return web.json_response({"success": True, "message": "分组保存成功"})
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


@PromptServer.instance.routes.delete("/zhiai/user_tag_categories")
async def delete_user_tag_category(request):
    try:
        data = await request.json()
        category_name = data.get("name", "").strip()
        if not category_name:
            return web.json_response({"error": "分组名称不能为空"}, status=400)

        categories_path = os.path.join(os.path.dirname(__file__), "user_tag_categories.json")
        try:
            with open(categories_path, "r", encoding="utf-8") as f:
                categories = json.load(f)
        except (FileNotFoundError, json.JSONDecodeError):
            categories = []

        if category_name in categories:
            categories.remove(category_name)
            with open(categories_path, "w", encoding="utf-8") as f:
                json.dump(categories, f, ensure_ascii=False, indent=2)

        user_tags = TagSelector.get_user_tags()
        for name, tag_data in user_tags.items():
            if isinstance(tag_data, dict) and tag_data.get("category") == category_name:
                del tag_data["category"]
        TagSelector.save_user_tags(user_tags)

        return web.json_response({"success": True, "message": "分组删除成功"})
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


@PromptServer.instance.routes.delete("/zhiai/user_tag_categories/all")
async def delete_all_user_tag_categories(request):
    try:
        categories_path = os.path.join(os.path.dirname(__file__), "user_tag_categories.json")
        with open(categories_path, "w", encoding="utf-8") as f:
            json.dump([], f, ensure_ascii=False, indent=2)

        user_tags = TagSelector.get_user_tags()
        for name, tag_data in user_tags.items():
            if isinstance(tag_data, dict) and "category" in tag_data:
                del tag_data["category"]
        TagSelector.save_user_tags(user_tags)

        return web.json_response({"success": True, "message": "所有分组删除成功"})
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


@PromptServer.instance.routes.get("/zhiai/user_tags/backup")
async def backup_user_tags(request):
    try:
        import zipfile
        import io

        user_tags_path = os.path.join(os.path.dirname(__file__), "user_tags.json")
        user_categories_path = os.path.join(os.path.dirname(__file__), "user_tag_categories.json")
        user_images_dir = os.path.join(os.path.dirname(__file__), "user_images")

        zip_buffer = io.BytesIO()

        with zipfile.ZipFile(
            zip_buffer, "w", zipfile.ZIP_DEFLATED, compresslevel=9
        ) as zip_file:
            if os.path.exists(user_tags_path):
                zip_file.write(user_tags_path, arcname="user_tags.json")

            if os.path.exists(user_categories_path):
                zip_file.write(user_categories_path, arcname="user_tag_categories.json")

            if os.path.exists(user_images_dir):
                for root, dirs, files in os.walk(user_images_dir):
                    for file in files:
                        file_path = os.path.join(root, file)
                        arcname = os.path.relpath(
                            file_path, os.path.dirname(user_images_dir)
                        )
                        zip_file.write(file_path, arcname=arcname)

        zip_buffer.seek(0)

        response = web.Response(
            body=zip_buffer.getvalue(),
            content_type="application/zip",
            headers={
                "Content-Disposition": 'attachment; filename="user_tags_backup.zip"'
            },
        )

        return response
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


@PromptServer.instance.routes.post("/zhiai/user_tags/restore")
async def restore_user_tags(request):
    try:
        import zipfile
        import io

        data = await request.post()
        backup_file = data.get("backup_file")

        if not backup_file:
            return web.json_response({"error": "未选择备份文件"}, status=400)

        zip_buffer = io.BytesIO(backup_file.file.read())

        with zipfile.ZipFile(zip_buffer, "r") as zip_file:
            user_tags_path = os.path.join(os.path.dirname(__file__), "user_tags.json")
            user_categories_path = os.path.join(os.path.dirname(__file__), "user_tag_categories.json")
            user_images_dir = os.path.join(os.path.dirname(__file__), "user_images")

            if "user_tags.json" in zip_file.namelist():
                with zip_file.open("user_tags.json") as source_file:
                    content = source_file.read()
                    with open(user_tags_path, "wb") as dest_file:
                        dest_file.write(content)

            if "user_tag_categories.json" in zip_file.namelist():
                with zip_file.open("user_tag_categories.json") as source_file:
                    content = source_file.read()
                    with open(user_categories_path, "wb") as dest_file:
                        dest_file.write(content)

            for file_info in zip_file.infolist():
                if (
                    file_info.filename.startswith("user_images/")
                    and not file_info.is_dir()
                ):
                    dest_path = os.path.join(
                        os.path.dirname(__file__), file_info.filename
                    )
                    os.makedirs(os.path.dirname(dest_path), exist_ok=True)
                    with zip_file.open(file_info) as source_file:
                        with open(dest_path, "wb") as dest_file:
                            dest_file.write(source_file.read())

        return web.json_response({"success": True, "message": "恢复成功"})
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


COSPLAY_ENCRYPT_KEY = b'TFh-VuLIr0qLLl6prDw06LSrxrYWk00wo2r-Z2IpJ_M='
cosplay_fernet = Fernet(COSPLAY_ENCRYPT_KEY)


def decrypt_cosplay_data(encrypted_str):
    try:
        decrypted_bytes = cosplay_fernet.decrypt(encrypted_str.encode('utf-8'))
        return json.loads(decrypted_bytes.decode('utf-8'))
    except Exception as e:
        return f"解密失败：{str(e)}"


def fetch_cosplay_prompt(seed, excluded="", custom_prompt=""):
    api_url = f"https://prompt.fxxkcar.com/getCosplayImagePrompt?hash=1&seed={seed}"
    if custom_prompt and custom_prompt.strip():
        encoded_prompt = urllib.parse.quote(custom_prompt.strip(), safe='')
        api_url += f"&prompt={encoded_prompt}"
    try:
        response = _get_http_session().get(api_url, timeout=30)
        response.raise_for_status()
        data = response.json()
        if "encrypted_data" in data:
            return decrypt_cosplay_data(data["encrypted_data"])
        else:
            return data
    except requests.exceptions.RequestException as e:
        return f"获取提示词失败：{str(e)}"
    except Exception as e:
        return f"处理返回数据失败：{str(e)}"


def filter_prompt_by_excluded(original_prompt, excluded_str):
    if not excluded_str or excluded_str.strip() == "":
        return original_prompt
    excluded_keywords = excluded_str.replace('，', ',').split(',')
    excluded_keywords = list(set([kw.strip() for kw in excluded_keywords if kw.strip()]))
    prompt_segments = original_prompt.replace('，', ',').split(',')
    prompt_segments = [seg.strip() for seg in prompt_segments if seg.strip()]
    filtered_segments = []
    for seg in prompt_segments:
        contains_excluded = False
        for kw in excluded_keywords:
            if kw in seg:
                contains_excluded = True
                break
        if not contains_excluded:
            filtered_segments.append(seg)
    return '，'.join(filtered_segments)


@PromptServer.instance.routes.post("/zhiai/cosplay-prompt")
async def get_cosplay_prompt(request):
    try:
        data = await request.json()
        seed = data.get("seed", -1)
        max_side = data.get("max_side", 1600)
        excluded = data.get("excluded", "")
        custom_prompt = data.get("custom_prompt", "")

        if seed == -1:
            seed = random.randint(0, 0xffffffffffffffff)

        prompt_data = fetch_cosplay_prompt(seed, excluded, custom_prompt)

        if isinstance(prompt_data, str):
            return web.json_response({"success": False, "error": prompt_data})

        original_prompt = prompt_data.get("prompt", "一块鸡排")
        filtered_prompt = filter_prompt_by_excluded(original_prompt, excluded)

        return web.json_response({
            "success": True,
            "prompt": filtered_prompt,
            "seed": seed
        })
    except Exception as e:
        return web.json_response({"success": False, "error": str(e)}, status=500)


@PromptServer.instance.routes.get("/zhiai/extractor_settings")
async def get_extractor_settings_api(request):
    try:
        settings = TagSelector.get_extractor_settings()
        return web.json_response(settings)
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)


@PromptServer.instance.routes.post("/zhiai/extractor_settings")
async def save_extractor_settings_api(request):
    try:
        data = await request.json()
        settings_path = os.path.join(
            os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
            "Nodes",
            "TagSelector",
            "extractor_settings.json"
        )
        with open(settings_path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        return web.json_response({"success": True})
    except Exception as e:
        return web.json_response({"error": str(e)}, status=500)
