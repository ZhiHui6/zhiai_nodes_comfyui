import os
import json
import requests
import hashlib
import time
import random
import hmac
import base64
import uuid
import os
import json
import requests
import time
import random
import hashlib
from aiohttp import web

try:
    from server import PromptServer
    PROMPT_SERVER_AVAILABLE = True
except ImportError:
    print("警告: 无法导入PromptServer，API配置功能将不可用")
    PROMPT_SERVER_AVAILABLE = False
    PromptServer = None

class MultiPlatformTranslateAPI:
    def __init__(self):
        self.config_path = os.path.join(os.path.dirname(__file__), "MultiPlatformTranslateConfig.json")
        self.config = self.load_config()

    def load_config(self):
        try:
            with open(self.config_path, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception as e:
            print(f"Failed to load config file: {e}")
            return self.get_default_config()

    def get_default_config(self):
        return {
            "platforms": {
                "baidu": {
                    "name": "百度翻译",
                    "enabled": True,
                    "config": {"app_id": "", "api_key": ""},
                    "api_url": "https://fanyi-api.baidu.com/api/trans/vip/translate"
                },
                "aliyun": {
                    "name": "阿里云翻译",
                    "enabled": True,
                    "config": {"access_key_id": "", "access_key_secret": ""},
                    "api_url": "https://mt.cn-hangzhou.aliyuncs.com"
                },
                "youdao": {
                    "name": "有道翻译",
                    "enabled": True,
                    "config": {"app_key": "", "app_secret": ""},
                    "api_url": "https://openapi.youdao.com/api"
                },
                "google": {
                    "name": "谷歌翻译",
                    "enabled": True,
                    "config": {},
                    "api_url": "https://translate.googleapis.com/translate_a/single"
                }
            },
            "default_platform": "baidu"
        }

    def get_empty_config(self):
        config = self.get_default_config()
        for platform in config["platforms"]:
            if "config" in config["platforms"][platform]:
                for key in config["platforms"][platform]["config"]:
                    config["platforms"][platform]["config"][key] = ""
        return config

    def save_config(self, config):
        try:
            with open(self.config_path, 'w', encoding='utf-8') as f:
                json.dump(config, f, ensure_ascii=False, indent=4)
            self.config = config
            return True
        except Exception as e:
            print(f"Failed to save config file: {e}")
            return False

    async def test_baidu_connection(self, config):
        try:
            app_id = config.get("app_id", "")
            api_key = config.get("api_key", "")
            
            if not app_id or not api_key:
                return {"success": False, "error": "APP ID 和 API Key 不能为空"}

            url = "https://fanyi-api.baidu.com/api/trans/vip/translate"
            salt = str(random.randint(1000000000, 9999999999))
            test_text = "hello"
            sign = hashlib.md5((app_id + test_text + salt + api_key).encode()).hexdigest()
            
            params = {
                "q": test_text,
                "from": "en",
                "to": "zh",
                "appid": app_id,
                "salt": salt,
                "sign": sign
            }

            response = requests.get(url, params=params, timeout=10)
            result = response.json()
            
            if "trans_result" in result:
                return {"success": True, "message": "连接成功"}
            else:
                error_msg = result.get('error_msg', '未知错误')
                return {"success": False, "error": f"翻译测试失败: {error_msg}"}
        except Exception as e:
            return {"success": False, "error": f"连接异常: {str(e)}"}



    async def test_aliyun_connection(self, config):
        try:
            access_key_id = config.get("access_key_id", "")
            access_key_secret = config.get("access_key_secret", "")
            
            if not access_key_id or not access_key_secret:
                return {"success": False, "error": "Access Key ID 和 Access Key Secret 不能为空"}

            url = "https://mt.cn-hangzhou.aliyuncs.com/api/translate/web/general"
            params = {
                "FormatType": "text",
                "SourceLanguage": "en",
                "TargetLanguage": "zh", 
                "SourceText": "hello",
                "Scene": "general"
            }
            
            headers = {
                'Content-Type': 'application/json',
                'Authorization': f'Bearer {access_key_id}',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }

            response = requests.post(url, headers=headers, data=json.dumps(params), timeout=10)
            
            if response.status_code == 200:
                result = response.json()
                if 'Data' in result:
                    return {"success": True, "message": "阿里云翻译连接成功"}
                else:
                    return {"success": False, "error": "翻译测试失败"}
            else:
                return {"success": False, "error": f"HTTP错误: {response.status_code}"}
        except Exception as e:
            return {"success": False, "error": f"连接异常: {str(e)}"}

    def truncate(self, q):
        if len(q) <= 20:
            return q
        else:
            return q[0:10] + str(len(q)) + q[-10:]

    async def test_youdao_connection(self, config):
        try:
            app_key = config.get("app_key", "")
            app_secret = config.get("app_secret", "")
            
            if not app_key or not app_secret:
                return {"success": False, "error": "App Key 和 App Secret 不能为空"}

            url = "https://openapi.youdao.com/api"
            test_text = "hello"
            salt = str(random.randint(1000000000, 9999999999))
            curtime = str(int(time.time()))
            input_str = self.truncate(test_text)
            sign_str = app_key + input_str + salt + curtime + app_secret
            sign = hashlib.sha256(sign_str.encode()).hexdigest()
            
            params = {
                'q': test_text,
                'from': 'en',
                'to': 'zh',
                'appKey': app_key,
                'salt': salt,
                'sign': sign,
                'signType': 'v3',
                'curtime': curtime
            }

            response = requests.post(url, data=params, timeout=10)
            result = response.json()
            
            if result.get('errorCode') == '0':
                return {"success": True, "message": "连接成功"}
            else:
                error_code = result.get('errorCode', 'Unknown')
                return {"success": False, "error": f"翻译测试失败，错误码: {error_code}"}
        except Exception as e:
            return {"success": False, "error": f"连接异常: {str(e)}"}

    async def test_google_connection(self, config):
        try:
            url = "https://translate.googleapis.com/translate_a/single"
            params = {
                "client": "gtx",
                "sl": "en",
                "tl": "zh-CN",
                "dt": "t",
                "q": "hello"
            }
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36'
            }
            response = requests.get(url, params=params, headers=headers, timeout=10)

            if response.status_code == 200:
                result = response.json()
                if result and isinstance(result, list) and len(result) > 0:
                    return {"success": True, "message": "谷歌翻译连接成功"}

            return {"success": False, "error": "谷歌翻译测试失败"}
        except Exception as e:
            return {"success": False, "error": f"连接异常: {str(e)}"}

    async def handle_config_get(self, request):
        try:
            config = self.load_config()
            return web.json_response(config)
        except Exception as e:
            return web.json_response({"error": str(e)}, status=500)

    async def handle_config_post(self, request):
        try:
            data = await request.json()
            success = self.save_config(data)
            if success:
                return web.json_response({"success": True})
            else:
                return web.json_response({"error": "Failed to save config"}, status=500)
        except Exception as e:
            return web.json_response({"error": str(e)}, status=500)

    async def handle_config_clear(self, request):
        try:
            empty_config = self.get_empty_config()
            success = self.save_config(empty_config)
            if success:
                return web.json_response({"success": True})
            else:
                return web.json_response({"error": "Failed to clear config"}, status=500)
        except Exception as e:
            return web.json_response({"error": str(e)}, status=500)

    async def handle_test_post(self, request):
        try:
            data = await request.json()
            platform = data.get("platform")
            config = data.get("config", {})
            
            test_methods = {
                "baidu": self.test_baidu_connection,
                "aliyun": self.test_aliyun_connection,
                "youdao": self.test_youdao_connection,
                "google": self.test_google_connection
            }
            
            test_method = test_methods.get(platform)
            if test_method:
                result = await test_method(config)
                if result["success"]:
                    return web.json_response({"success": True, "message": result["message"]})
                else:
                    return web.json_response({"success": False, "error": result["error"]}, status=400)
            else:
                return web.json_response({"error": "Unsupported platform"}, status=400)
        except Exception as e:
            return web.json_response({"error": str(e)}, status=500)

translate_api = MultiPlatformTranslateAPI()

if PROMPT_SERVER_AVAILABLE and PromptServer:
    @PromptServer.instance.routes.get("/zhiai_nodes/translate/config")
    async def get_translate_config(request):
        return await translate_api.handle_config_get(request)

    @PromptServer.instance.routes.post("/zhiai_nodes/translate/config")
    async def post_translate_config(request):
        return await translate_api.handle_config_post(request)

    @PromptServer.instance.routes.post("/zhiai_nodes/translate/clear")
    async def clear_translate_config(request):
        return await translate_api.handle_config_clear(request)

    @PromptServer.instance.routes.post("/zhiai_nodes/translate/test")
    async def test_translate_connection(request):
        return await translate_api.handle_test_post(request)