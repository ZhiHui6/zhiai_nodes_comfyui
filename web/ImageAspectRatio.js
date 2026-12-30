import { app } from "../../../scripts/app.js";
import { drawNodeHelpButton, titleTipHovered, hideTitleTip } from "./node_title_icons.js";
import { placePopupDom } from "./node_help_common.js";
import { registerTitleActions, registerNodeDomSync, ensureTitleActionsObserver } from "./node2_title_actions.js";

const i18n = {
    zh: {
        swapSize: "🔃 尺寸互换",
        swapTitle: "尺寸互换：宽高对调",
        swapLabel: "尺寸互换",
        nodeTitle: "图像纵横比节点",
        description: "用于设置图像的纵横比和尺寸，支持多种模型的预设尺寸，可快速选择常用比例或自定义尺寸。",
        featuresTitle: "功能",
        feature1: "支持多种模型的预设尺寸（Qwen、Qwen-Image 2.1、Flux、Wan、SDXL、MOSS-Image等）",
        feature2: "提供常用纵横比快速选择",
        feature3: "支持自定义尺寸和宽高锁定",
        feature4: "支持批量大小设置",
        feature5: "输出潜空间张量",
        usageTitle: "使用说明",
        presetMode: "预设模式",
        presetModeDesc: "选择模型预设，自动提供该模型支持的尺寸选项",
        customMode: "自定义模式",
        customModeDesc: "手动输入宽度和高度，可选择锁定纵横比",
        batchSize: "批量大小",
        batchSizeDesc: "设置生成的潜空间批量大小",
        outputTitle: "输出",
        outputWidth: "宽度：输出图像宽度",
        outputHeight: "高度：输出图像高度",
        outputLatent: "潜空间：生成的潜空间张量"
    },
    en: {
        swapSize: "🔃 Swap Size",
        swapTitle: "Swap width and height",
        swapLabel: "Swap Size",
        nodeTitle: "Image Aspect Ratio Node",
        description: "Used to set image aspect ratio and dimensions, supporting preset dimensions for multiple models, with quick selection of common ratios or custom sizes.",
        featuresTitle: "Features",
        feature1: "Supports preset dimensions for multiple models (Qwen, Qwen-Image 2.1, Flux, Wan, SDXL, MOSS-Image, etc.)",
        feature2: "Provides quick selection of common aspect ratios",
        feature3: "Supports custom dimensions and aspect ratio locking",
        feature4: "Supports batch size setting",
        feature5: "Outputs latent space tensor",
        usageTitle: "Usage",
        presetMode: "Preset Mode",
        presetModeDesc: "Select model preset to automatically provide size options supported by that model",
        customMode: "Custom Mode",
        customModeDesc: "Manually input width and height, with option to lock aspect ratio",
        batchSize: "Batch Size",
        batchSizeDesc: "Set batch size for generated latent space",
        outputTitle: "Output",
        outputWidth: "Width: Output image width",
        outputHeight: "Height: Output image height",
        outputLatent: "Latent: Generated latent space tensor"
    }
};

function getLocale() {
    const comfyLocale = app?.ui?.settings?.getSettingValue?.('Comfy.Locale');
    return comfyLocale === 'zh-CN' || comfyLocale === 'zh' ? 'zh' : 'en';
}

function $t(key) {
    const locale = getLocale();
    return i18n[locale][key] || i18n['en'][key] || key;
}

function getDescriptionHTML() {
    return `<h3 style="margin:0 0 12px 0;color:#60a5fa;font-size:18px;font-weight:600;padding-bottom:8px;border-bottom:1px solid rgba(96, 165, 250, 0.2);letter-spacing:0.2px;">${$t('nodeTitle')}</h3>
<p style="margin:0 0 16px 0;color:#e2e8f0;">${$t('description')}</p>
<h4 style="margin:12px 0 8px 0;color:#38bdf8;font-size:14px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">${$t('featuresTitle')}</h4>
<ul style="margin:0;padding:0;">
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('feature1')}</li>
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('feature2')}</li>
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('feature3')}</li>
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('feature4')}</li>
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('feature5')}</li>
</ul>
<h4 style="margin:12px 0 8px 0;color:#38bdf8;font-size:14px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">${$t('usageTitle')}</h4>
<ul style="margin:0;padding:0;">
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;"><strong style="color:#f1f5f9;font-weight:500;">${$t('presetMode')}</strong>: <span style="color:#e2e8f0;">${$t('presetModeDesc')}</span></li>
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;"><strong style="color:#f1f5f9;font-weight:500;">${$t('customMode')}</strong>: <span style="color:#e2e8f0;">${$t('customModeDesc')}</span></li>
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;"><strong style="color:#f1f5f9;font-weight:500;">${$t('batchSize')}</strong>: <span style="color:#e2e8f0;">${$t('batchSizeDesc')}</span></li>
</ul>
<h4 style="margin:12px 0 8px 0;color:#38bdf8;font-size:14px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">${$t('outputTitle')}</h4>
<ul style="margin:0;padding:0;">
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('outputWidth')}</li>
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('outputHeight')}</li>
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('outputLatent')}</li>
</ul>`;
}

function createHelpPopup(description, onClose) {
    const docElement = document.createElement('div');
    docElement.style.cssText = `
        background: linear-gradient(135deg, rgba(15, 23, 42, 0.98) 0%, rgba(30, 41, 59, 0.98) 100%);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        position: absolute;
        color: #e2e8f0;
        font: 13px "Microsoft YaHei", "微软雅黑", "PingFang SC", "Hiragino Sans GB", sans-serif;
        line-height: 1.6;
        padding: 20px 24px 24px 24px;
        border-radius: 16px;
        border: 1px solid rgba(99, 179, 237, 0.3);
        z-index: 1000;
        overflow: hidden;
        max-width: 560px;
        max-height: 600px;
        min-width: 400px;
        box-shadow: 
            0 0 40px rgba(59, 130, 246, 0.15),
            0 20px 60px rgba(0, 0, 0, 0.4),
            inset 0 1px 0 rgba(255, 255, 255, 0.08);
    `;

    docElement.innerHTML = `<div style="overflow-y:auto;max-height:540px;padding-right:8px;scrollbar-width:thin;scrollbar-color:rgba(96,165,250,0.3) transparent;">${description}</div>`;

    document.body.appendChild(docElement);
    return docElement;
}

let aspectRatioPresetsCache = null;

const SWAP_BTN_LEFT = 14;
const SWAP_BTN_TOP = 20;
const SWAP_BTN_HEIGHT = 24;
const SWAP_STYLE_ID = "zhiai-aspect-swap-style";
const SWAP_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5h14.8"/><path d="M16 3.5 20 6.5l-4 3"/><path d="M20 17.5H5.2"/><path d="M8 14.5 4 17.5l4 3"/></svg>`;

function installSwapStyle() {
    if (document.getElementById(SWAP_STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = SWAP_STYLE_ID;
    style.textContent = `
.zhiai-aspect-swap {
    position: absolute;
    display: none;
    align-items: center;
    justify-content: center;
    gap: 5px;
    box-sizing: border-box;
    height: ${SWAP_BTN_HEIGHT}px;
    padding: 0 8px;
    border: 1px solid rgba(96, 165, 250, 0.35);
    border-radius: 7px;
    background: linear-gradient(160deg, rgba(30, 41, 59, 0.95), rgba(15, 23, 42, 0.95));
    color: #93c5fd;
    cursor: pointer;
    transform-origin: 0 0;
    transition: background 120ms ease, border-color 120ms ease, color 120ms ease;
    font: 600 12px/1 "Microsoft YaHei", "微软雅黑", "PingFang SC", "Hiragino Sans GB", sans-serif;
    letter-spacing: 0.2px;
    white-space: nowrap;
    user-select: none;
    -webkit-user-select: none;
    z-index: 600;
}
.zhiai-aspect-swap:hover {
    border-color: rgba(147, 197, 253, 0.85);
    background: linear-gradient(160deg, rgba(59, 130, 246, 0.4), rgba(30, 64, 175, 0.45));
    color: #eff6ff;
}
.zhiai-aspect-swap:focus { outline: none; }
.zhiai-aspect-swap.ignored {
    opacity: 0.35;
    filter: grayscale(0.6);
}
.zhiai-aspect-swap.ignored:hover {
    border-color: rgba(148, 163, 184, 0.35);
    background: linear-gradient(160deg, rgba(30, 41, 59, 0.95), rgba(15, 23, 42, 0.95));
    color: #94a3b8;
}
.zhiai-aspect-swap svg { display: block; width: 15px; height: 15px; flex: none; pointer-events: none; }
.zhiai-aspect-swap span { pointer-events: none; }
`;
    document.head.appendChild(style);
}

const swapButtonRecords = new Set();
let swapPruneTimer = null;

function isNodeInActiveGraph(node) {
    const graph = node?.graph;
    if (!graph || !Array.isArray(graph._nodes) || !graph._nodes.includes(node)) return false;
    const activeGraph = app.canvas?.graph ?? app.graph;
    const activeRoot = activeGraph?.rootGraph ?? activeGraph;
    const nodeRoot = graph.rootGraph ?? graph;
    return !activeRoot || nodeRoot === activeRoot;
}

function pruneOrphanSwapButtons() {
    const now = Date.now();
    for (const rec of Array.from(swapButtonRecords)) {
        const { btn, node } = rec;
        if (node._zhiaiSwapBtn !== btn) {
            btn.remove();
            swapButtonRecords.delete(rec);
            continue;
        }
        if (isNodeInActiveGraph(node)) {
            rec.detachedSince = 0;
        } else {
            if (!rec.detachedSince) rec.detachedSince = now;
            // 节点构造被取消 / 整图清空时不会触发 onRemoved，延迟兜底清理残留按钮
            if (now - rec.detachedSince > 800) {
                destroySwapButton(node);
                continue;
            }
        }
        // Node 2.0 下节点若已不在 DOM 中（如折叠进子图或整图移除），隐藏按钮
        if (rec.wasSyncedInDom) {
            const root = document.querySelector(`.lg-node[data-node-id="${node.id}"]`);
            if (!root && btn.style.display !== "none") btn.style.display = "none";
        }
    }
}

function ensureSwapPruneTimer() {
    if (swapPruneTimer) return;
    swapPruneTimer = setInterval(() => {
        if (swapButtonRecords.size > 0) pruneOrphanSwapButtons();
    }, 500);
}

function createSwapButton(node) {
    installSwapStyle();
    if (node._zhiaiSwapBtn) destroySwapButton(node);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "zhiai-aspect-swap";
    btn.innerHTML = `${SWAP_ICON}<span>${$t("swapLabel")}</span>`;
    btn.title = $t("swapTitle");
    btn.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        event.stopPropagation();
    });
    btn.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        node.swapAll?.();
    });
    document.body.appendChild(btn);
    const rec = { btn, node, detachedSince: 0, wasSyncedInDom: false };
    btn._zhiaiRecord = rec;
    swapButtonRecords.add(rec);
    ensureSwapPruneTimer();
    return btn;
}

function positionSwapButton(node, ctx) {
    const btn = node._zhiaiSwapBtn;
    if (!btn) return;
    if (btn._zhiaiRecord) {
        btn._zhiaiRecord.wasSyncedInDom = false;
    }
    const canvasEl = ctx && ctx.canvas;
    if (!canvasEl || node.flags?.collapsed || !canvasEl.width) {
        if (btn.style.display !== "none") btn.style.display = "none";
        return;
    }
    const rect = canvasEl.getBoundingClientRect();
    if (!rect.width || !rect.height) {
        if (btn.style.display !== "none") btn.style.display = "none";
        return;
    }
    const NEVER = LiteGraph?.NEVER ?? 2;
    const BYPASS = LiteGraph?.BYPASS ?? 4;
    const ignored = node.mode === NEVER || node.mode === BYPASS;
    if (btn.classList.contains("ignored") !== ignored) {
        btn.classList.toggle("ignored", ignored);
    }
    const matrix = new DOMMatrix()
        .scaleSelf(rect.width / canvasEl.width, rect.height / canvasEl.height)
        .multiplySelf(ctx.getTransform());
    const zoom = Math.hypot(matrix.a, matrix.b) || 1;
    const left = matrix.a * SWAP_BTN_LEFT + matrix.c * SWAP_BTN_TOP + matrix.e + rect.left;
    const top = matrix.b * SWAP_BTN_LEFT + matrix.d * SWAP_BTN_TOP + matrix.f + rect.top;
    const width = btn.offsetWidth * zoom;
    const height = btn.offsetHeight * zoom;
    const visible = left + width > rect.left && top + height > rect.top;
    if (!visible) {
        if (btn.style.display !== "none") btn.style.display = "none";
        return;
    }
    btn.style.left = `${left}px`;
    btn.style.top = `${top}px`;
    btn.style.transform = `scale(${zoom})`;
    if (btn.style.display !== "flex") btn.style.display = "flex";
}

function destroySwapButton(node) {
    const btn = node._zhiaiSwapBtn;
    if (!btn) return;
    node._zhiaiSwapBtn = null;
    if (btn._zhiaiRecord) {
        swapButtonRecords.delete(btn._zhiaiRecord);
        btn._zhiaiRecord = null;
    }
    btn.remove();
}

function syncWidgetInputs(node) {
    const widgets = node.widgets || [];
    for (const input of node.inputs || []) {
        if (!input || input.widget) continue;
        const widget = widgets.find(w => w && w.name === input.name);
        if (!widget) continue;
        input.widget = { name: widget.name };
    }
}

const ASPECT_WIDGET_KINDS = {
    preset_mode: "combo",
    aspect_category: "combo",
    aspect_size: "combo",
    custom_width: "int",
    custom_height: "int",
    aspect_lock: "bool",
    batch_size: "int",
};

const ASPECT_SAVED_LAYOUTS = [
    ["preset_mode", "aspect_category", "aspect_size", "custom_width", "custom_height", "aspect_lock", "batch_size"],
    ["preset_mode", "aspect_category", "aspect_size", "batch_size", "custom_width", "custom_height", "aspect_lock"],
    ["preset_mode", "custom_width", "custom_height", "aspect_lock", "batch_size", "aspect_category", "aspect_size"],
];

function aspectValueMatchesKind(kind, value) {
    if (kind === "combo") return typeof value === "string";
    if (kind === "bool") return typeof value === "boolean";
    if (kind === "int") {
        if (typeof value === "number") return Number.isFinite(value);
        return typeof value === "string" && value.trim() !== "" && !isNaN(Number(value));
    }
    return true;
}

function restoreAspectWidgetsByName(node, values) {
    if (!Array.isArray(values) || values.length === 0) return;
    let bestOrder = null;
    let bestScore = -1;
    for (const order of ASPECT_SAVED_LAYOUTS) {
        const count = Math.min(order.length, values.length);
        let score = 0;
        for (let i = 0; i < count; i++) {
            const kind = ASPECT_WIDGET_KINDS[order[i]];
            if (kind && aspectValueMatchesKind(kind, values[i])) score++;
        }
        if (score > bestScore) {
            bestScore = score;
            bestOrder = order;
        }
    }
    if (!bestOrder) return;
    const count = Math.min(bestOrder.length, values.length);
    if (bestScore < count - 1) return;
    for (let i = 0; i < count; i++) {
        const widget = node.widgets?.find(w => w && w.name === bestOrder[i]);
        if (widget) widget.value = values[i];
    }
}

app.registerExtension({
    name: "ImageAspectRatio",

    async setup() {
        try {
            const res = await fetch("/zhiai_nodes/aspect_ratio/presets");
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            aspectRatioPresetsCache = await res.json();
        } catch (e) {
            console.warn("[ImageAspectRatio] 预设数据加载失败，使用空数据回退：", e);
            aspectRatioPresetsCache = {};
        }
    },

    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name === "ImageAspectRatio") {
            const onNodeCreated = nodeType.prototype.onNodeCreated;
            nodeType.prototype.onNodeCreated = function () {
                const r = onNodeCreated ? onNodeCreated.apply(this, arguments) : undefined;
                
                this.initialized = true;
                this._imageAspectRatioHelp = false;
                this._imageAspectRatioLocale = getLocale();
                this._lastModeWasCustom = null;
                this._controlsRepositioned = false;
                
                this.lastCustomSize = { width: 1328, height: 1328 };
                this.lastPresetSize = null;

                for (const w of this.widgets || []) {
                    if (w.name === "custom_width" || w.name === "custom_height" || w.name === "aspect_lock") {
                        w.hidden = true;
                    }
                }

                this._zhiaiSwapBtn = createSwapButton(this);

                const PRESETS_DATA = aspectRatioPresetsCache || {};

                const ALL_CATEGORIES = [...new Set(
                    Object.values(PRESETS_DATA).flatMap(categories => Object.keys(categories))
                )].sort();

                const setComboOptions = (widget, values) => {
                    if (!widget) return;
                    if (Array.isArray(widget.options)) {
                        widget.options = values;
                    } else if (widget.options && Array.isArray(widget.options.values)) {
                        widget.options.values = values;
                    } else {
                        widget.options = values;
                    }
                };

                const getCategoriesByMode = (mode) => {
                    const data = PRESETS_DATA[mode];
                    if (!data) return [];
                    return Object.keys(data).sort();
                };

                const getSizesByCategory = (mode, category) => {
                    const data = PRESETS_DATA[mode];
                    if (!data || !data[category]) return [];
                    return data[category];
                };

                const applyCategoryOptionsByMode = (mode, categoryWidget) => {
                    const categories = getCategoriesByMode(mode);
                    setComboOptions(categoryWidget, categories);
                    if (categories.length > 0 && !categories.includes(categoryWidget.value)) {
                        categoryWidget.value = categories[0];
                    }
                    return categories;
                };

                const applySizeOptionsByCategory = (mode, category, sizeWidget) => {
                    const sizes = getSizesByCategory(mode, category);
                    setComboOptions(sizeWidget, sizes);
                    if (sizes.length > 0 && !sizes.includes(sizeWidget.value)) {
                        sizeWidget.value = sizes[0];
                    }
                    return sizes;
                };

                this.swapAll = function() {
                    const modeWidget = this.widgets.find(w => w.name === "preset_mode");
                    const categoryWidget = this.widgets.find(w => w.name === "aspect_category");
                    const sizeWidget = this.widgets.find(w => w.name === "aspect_size");
                    const widthWidget = this.widgets.find(w => w.name === "custom_width");
                    const heightWidget = this.widgets.find(w => w.name === "custom_height");
                    
                    if (!modeWidget) return;
                    
                    const isCustom = modeWidget.value === "Custom Size";
                    
                    if (isCustom) {
                        if (widthWidget && heightWidget) {
                            const currentWidth = parseInt(widthWidget.value) || 1328;
                            const currentHeight = parseInt(heightWidget.value) || 1328;
                            
                            widthWidget.value = currentHeight;
                            heightWidget.value = currentWidth;
                            
                            this.lastCustomSize = {
                                width: currentHeight,
                                height: currentWidth
                            };
                            
                            if (this.aspectRatio && this.aspectRatio > 0) {
                                this.aspectRatio = currentHeight / currentWidth;
                                this.lastWidth = currentHeight;
                                this.lastHeight = currentWidth;
                            }
                        }
                    } else {
                        if (categoryWidget && sizeWidget) {
                            const currentCategory = categoryWidget.value;
                            const currentSizeValue = sizeWidget.value;
                            const swappedCategory = this.getSwappedRatio(currentCategory);
                            
                            if (swappedCategory && swappedCategory !== currentCategory) {
                                const categories = getCategoriesByMode(modeWidget.value);
                                if (categories.includes(swappedCategory)) {
                                    categoryWidget.value = swappedCategory;
                                    
                                    const sizeMatch = currentSizeValue.match(/(\d+)\s*[x×]\s*(\d+)/i);
                                    let swappedSizeValue = null;
                                    
                                    if (sizeMatch) {
                                        const width = parseInt(sizeMatch[1]);
                                        const height = parseInt(sizeMatch[2]);
                                        const swappedSizeStr = `${height}x${width}`;
                                        
                                        const newSizes = getSizesByCategory(modeWidget.value, swappedCategory);
                                        swappedSizeValue = newSizes.find(s => {
                                            const m = s.match(/(\d+)\s*[x×]\s*(\d+)/i);
                                            return m && parseInt(m[1]) === height && parseInt(m[2]) === width;
                                        });
                                    }
                                    
                                    applySizeOptionsByCategory(modeWidget.value, swappedCategory, sizeWidget);
                                    
                                    if (swappedSizeValue) {
                                        sizeWidget.value = swappedSizeValue;
                                    }
                                }
                            }
                        }
                    }
                    
                    this.callback();
                    app.graph.setDirtyCanvas(true, true);
                };

                this.getSwappedRatio = function(ratio) {
                    const swapMap = {
                        "16:9": "9:16",
                        "9:16": "16:9",
                        "16:10": "10:16",
                        "10:16": "16:10",
                        "4:3": "3:4",
                        "3:4": "4:3",
                        "3:2": "2:3",
                        "2:3": "3:2",
                        "21:9": "9:21",
                        "9:21": "21:9",
                        "9:8": "8:9",
                        "8:9": "9:8",
                        "9:7": "7:9",
                        "7:9": "9:7",
                        "7:4": "4:7",
                        "4:7": "7:4",
                        "12:5": "5:12",
                        "5:12": "12:5",
                        "2.35:1": "1:2.35",
                        "1:2.35": "2.35:1",
                        "4:5": "5:4",
                        "5:4": "4:5",
                        "2:1": "1:2",
                        "1:2": "2:1",
                        "3:1": "1:3",
                        "1:3": "3:1",
                    };
                    return swapMap[ratio] || ratio;
                };

                this.repositionCustomControls = function(isCustom) {
                    if (this._lastModeWasCustom === isCustom && this._controlsRepositioned) {
                        return;
                    }
                    
                    this._lastModeWasCustom = isCustom;
                    this._controlsRepositioned = true;
                    
                    const widgets = this.widgets || [];
                    const modeIdx = widgets.findIndex(w => w && w.name === "preset_mode");
                    const categoryIdx = widgets.findIndex(w => w && w.name === "aspect_category");
                    const sizeIdx = widgets.findIndex(w => w && w.name === "aspect_size");
                    const widthIdx = widgets.findIndex(w => w && w.name === "custom_width");
                    const heightIdx = widgets.findIndex(w => w && w.name === "custom_height");
                    const lockIdx = widgets.findIndex(w => w && w.name === "aspect_lock");
                    
                    if (modeIdx < 0 || categoryIdx < 0 || sizeIdx < 0 || widthIdx < 0 || heightIdx < 0 || lockIdx < 0) return;
                    
                    const categoryWidget = widgets[categoryIdx];
                    const sizeWidget = widgets[sizeIdx];
                    const widthWidget = widgets[widthIdx];
                    const heightWidget = widgets[heightIdx];
                    const lockWidget = widgets[lockIdx];
                    
                    if (!isCustom) {
                        this.lastCustomSize = {
                            width: parseInt(widthWidget.value) || 1328,
                            height: parseInt(heightWidget.value) || 1328
                        };
                    }
                    
                    const indicesToRemove = [categoryIdx, sizeIdx, widthIdx, heightIdx, lockIdx].filter(idx => idx >= 0).sort((a, b) => b - a);
                    for (const idx of indicesToRemove) {
                        widgets.splice(idx, 1);
                    }
                    
                    if (isCustom) {
                        widgets.splice(modeIdx + 1, 0, widthWidget, heightWidget, lockWidget);
                        
                        categoryWidget.hidden = true;
                        sizeWidget.hidden = true;
                        widthWidget.hidden = false;
                        heightWidget.hidden = false;
                        lockWidget.hidden = false;
                        widthWidget.value = this.lastCustomSize.width;
                        heightWidget.value = this.lastCustomSize.height;
                        widgets.push(categoryWidget, sizeWidget);
                    } else {
                        widgets.splice(modeIdx + 1, 0, categoryWidget, sizeWidget);
                        
                        categoryWidget.hidden = false;
                        sizeWidget.hidden = false;
                        widthWidget.hidden = true;
                        heightWidget.hidden = true;
                        lockWidget.hidden = true;
                        widgets.push(widthWidget, heightWidget, lockWidget);
                    }
                    
                    syncWidgetInputs(this);
                    app.graph.setDirtyCanvas(true, true);
                };

                const originalCallback = this.callback;
                this.callback = function() {
                    if (originalCallback) {
                        originalCallback.apply(this, arguments);
                    }
                    
                    const categoryWidget = this.widgets.find(w => w.name === "aspect_category");
                    const sizeWidget = this.widgets.find(w => w.name === "aspect_size");
                    const widthWidget = this.widgets.find(w => w.name === "custom_width");
                    const heightWidget = this.widgets.find(w => w.name === "custom_height");
                    const lockWidget = this.widgets.find(w => w.name === "aspect_lock");
                    const modeWidget = this.widgets.find(w => w.name === "preset_mode");
                    
                    if (!categoryWidget || !sizeWidget || !widthWidget || !heightWidget || !lockWidget || !modeWidget) {
                        return;
                    }

                    const isCustom = modeWidget.value === "Custom Size";
                    
                    this.repositionCustomControls(isCustom);
                    
                    if (!isCustom) {
                        lockWidget.value = false;
                        this.aspectRatio = null;
                        return;
                    }
                    
                    if (widthWidget.value === '' || widthWidget.value === null || widthWidget.value === undefined) {
                        widthWidget.value = 1328;
                    }
                    if (heightWidget.value === '' || heightWidget.value === null || heightWidget.value === undefined) {
                        heightWidget.value = 1328;
                    }
                    
                    this.lastWidth = parseInt(widthWidget.value) || 1328;
                    this.lastHeight = parseInt(heightWidget.value) || 1328;
                };
                
                setTimeout(() => {
                    const widthWidget = this.widgets.find(w => w.name === "custom_width");
                    const heightWidget = this.widgets.find(w => w.name === "custom_height");
                    const categoryWidget = this.widgets.find(w => w.name === "aspect_category");
                    const sizeWidget = this.widgets.find(w => w.name === "aspect_size");
                    const lockWidget = this.widgets.find(w => w.name === "aspect_lock");
                    const modeWidget = this.widgets.find(w => w.name === "preset_mode");
                    const batchWidget = this.widgets.find(w => w.name === "batch_size");
                    
                    if (widthWidget && heightWidget && categoryWidget && sizeWidget && lockWidget && modeWidget) {
                        if (widthWidget.value === '' || widthWidget.value === null || widthWidget.value === undefined) {
                            widthWidget.value = 1328;
                        }
                        if (heightWidget.value === '' || heightWidget.value === null || heightWidget.value === undefined) {
                            heightWidget.value = 1328;
                        }
                        if (batchWidget && (batchWidget.value === '' || batchWidget.value === null || batchWidget.value === undefined || batchWidget.value === 1328 || typeof batchWidget.value === 'boolean' || batchWidget.value === 0 || batchWidget.value === '0')) {
                            batchWidget.value = 1;
                        }
                        
                        this.lastWidth = parseInt(widthWidget.value) || 1328;
                        this.lastHeight = parseInt(heightWidget.value) || 1328;
                        this.aspectRatio = this.lastHeight > 0 ? this.lastWidth / this.lastHeight : 1;
                        this.isUpdating = false;
                        
                        const originalCategoryCallback = categoryWidget.callback;
                        const originalSizeCallback = sizeWidget.callback;
                        const originalLockCallback = lockWidget.callback;
                        const originalModeCallback = modeWidget.callback;
                        
                        categoryWidget.callback = () => {
                            if (originalCategoryCallback) originalCategoryCallback.apply(categoryWidget, arguments);
                            applySizeOptionsByCategory(modeWidget.value, categoryWidget.value, sizeWidget);
                            this.callback();
                        };
                        
                        sizeWidget.callback = () => {
                            if (originalSizeCallback) originalSizeCallback.apply(sizeWidget, arguments);
                            this.callback();
                        };
                        
                        lockWidget.callback = () => {
                            if (originalLockCallback) originalLockCallback.apply(lockWidget, arguments);
                            if (lockWidget.value) {
                                const currentWidth = parseInt(widthWidget.value) || 1328;
                                const currentHeight = parseInt(heightWidget.value) || 1328;
                                if (currentHeight > 0) {
                                    this.aspectRatio = currentWidth / currentHeight;
                                    this.lastWidth = currentWidth;
                                    this.lastHeight = currentHeight;
                                } else {
                                    this.aspectRatio = 1;
                                    this.lastWidth = 1328;
                                    this.lastHeight = 1328;
                                }
                            }
                            this.lastCustomSize = {
                                width: parseInt(widthWidget.value) || 1328,
                                height: parseInt(heightWidget.value) || 1328
                            };
                            this.callback();
                        };

                        modeWidget.callback = () => {
                            if (originalModeCallback) originalModeCallback.apply(modeWidget, arguments);
                            
                            const isCustom = modeWidget.value === "Custom Size";
                            
                            if (this._lastModeWasCustom !== isCustom) {
                                this._controlsRepositioned = false;
                            }
                            
                            if (!isCustom) {
                                applyCategoryOptionsByMode(modeWidget.value, categoryWidget);
                                applySizeOptionsByCategory(modeWidget.value, categoryWidget.value, sizeWidget);
                            }
                            
                            this.repositionCustomControls(isCustom);
                            
                            this.callback();
                        };
                        
                        this.aspectRatioTimer = setInterval(() => {
                            if (lockWidget.value && modeWidget.value === "Custom Size") {
                                const currentWidth = parseInt(widthWidget.value) || 0;
                                const currentHeight = parseInt(heightWidget.value) || 0;
                                
                                if (!this.aspectRatio && currentWidth > 0 && currentHeight > 0) {
                                    this.aspectRatio = currentWidth / currentHeight;
                                    this.lastWidth = currentWidth;
                                    this.lastHeight = currentHeight;
                                }
                                
                                if (this.aspectRatio && (currentWidth !== this.lastWidth || currentHeight !== this.lastHeight)) {
                                    if (!this.isUpdating) {
                                        this.isUpdating = true;
                                        
                                        if (currentWidth !== this.lastWidth && currentWidth > 0) {
                                            const newHeight = Math.round(currentWidth / this.aspectRatio);
                                            if (!isNaN(newHeight) && newHeight > 0) {
                                                heightWidget.value = newHeight;
                                                this.lastHeight = newHeight;
                                            }
                                            this.lastWidth = currentWidth;
                                        } else if (currentHeight !== this.lastHeight && currentHeight > 0) {
                                            const newWidth = Math.round(currentHeight * this.aspectRatio);
                                            if (!isNaN(newWidth) && newWidth > 0) {
                                                widthWidget.value = newWidth;
                                                this.lastWidth = newWidth;
                                            }
                                            this.lastHeight = currentHeight;
                                        }
                                        
                                        this.lastCustomSize = {
                                            width: parseInt(widthWidget.value) || 1328,
                                            height: parseInt(heightWidget.value) || 1328
                                        };
                                        
                                        this.isUpdating = false;
                                    }
                                }
                            }
                        }, 100);
                        
                        applyCategoryOptionsByMode(modeWidget.value, categoryWidget);
                        applySizeOptionsByCategory(modeWidget.value, categoryWidget.value, sizeWidget);
                        
                        const isCustom = modeWidget.value === "Custom Size";
                        this.repositionCustomControls(isCustom);
                        
                        this.callback();
                    }
                }, 100);
                
                return r;
            };

            const onConfigure = nodeType.prototype.onConfigure;
            nodeType.prototype.onConfigure = function() {
                const info = arguments[0];
                if (Array.isArray(info?.widgets_values) && info.widgets_values.length > 0) {
                    restoreAspectWidgetsByName(this, info.widgets_values);
                }

                this._controlsRepositioned = false;
                this._lastModeWasCustom = null;
                
                const modeWidget = this.widgets?.find(w => w.name === "preset_mode");
                const isCustom = modeWidget?.value === "Custom Size";
                
                for (const w of this.widgets || []) {
                    if (isCustom) {
                        if (w.name === "aspect_category" || w.name === "aspect_size") {
                            w.hidden = true;
                        }
                    } else {
                        if (w.name === "custom_width" || w.name === "custom_height" || w.name === "aspect_lock") {
                            w.hidden = true;
                        }
                    }
                }
                
                if (onConfigure) {
                    onConfigure.apply(this, arguments);
                }
                
                syncWidgetInputs(this);
            };

            const iconSize = 24;
            const iconMargin = 4;
            let helpElement = null;
            let currentHelpLocale = null;

            const drawFg = nodeType.prototype.onDrawForeground;
            nodeType.prototype.onDrawForeground = function (ctx) {
                const currentLocale = getLocale();
                if (this._imageAspectRatioLocale !== currentLocale) {
                    this._imageAspectRatioLocale = currentLocale;
                }
                
                const r = drawFg ? drawFg.apply(this, arguments) : undefined;
                positionSwapButton(this, ctx);
                if (this.flags.collapsed) return r;

                const x = this.size[0] - iconSize - iconMargin;
                const y = -LiteGraph.NODE_TITLE_HEIGHT + (LiteGraph.NODE_TITLE_HEIGHT - iconSize) / 2;

                if (this._imageAspectRatioHelp && helpElement === null) {
                    currentHelpLocale = currentLocale;
                    helpElement = createHelpPopup(getDescriptionHTML(), () => {
                        this._imageAspectRatioHelp = false;
                        helpElement = null;
                    });
                }
                else if (!this._imageAspectRatioHelp && helpElement !== null) {
                    helpElement.remove();
                    helpElement = null;
                    currentHelpLocale = null;
                }
                else if (this._imageAspectRatioHelp && helpElement !== null && currentHelpLocale !== currentLocale) {
                    helpElement.querySelector('div').innerHTML = getDescriptionHTML();
                    currentHelpLocale = currentLocale;
                }

                if (this._imageAspectRatioHelp && helpElement !== null) {
                    const rect = ctx.canvas.getBoundingClientRect();
                    const scaleX = rect.width / ctx.canvas.width;
                    const scaleY = rect.height / ctx.canvas.height;

                    const transform = new DOMMatrix()
                        .scaleSelf(scaleX, scaleY)
                        .multiplySelf(ctx.getTransform())
                        .translateSelf(this.size[0] * scaleX * Math.max(1.0, window.devicePixelRatio), 0)
                        .translateSelf(10, -32);

                    const bcr = app.canvas.canvas.getBoundingClientRect();
                    helpElement.style.left = `${transform.e + bcr.x}px`;
                    helpElement.style.top = `${transform.f + bcr.y}px`;
                }

                const helpActive = !!(this._imageAspectRatioHelp || this._imageAspectRatioHelpHovered);

                ctx.save();
                ctx.translate(x, y);
                ctx.scale(iconSize / 32, iconSize / 32);
                drawNodeHelpButton(ctx, helpActive);
                
                ctx.restore();
                return r;
            };

            const mouseDown = nodeType.prototype.onMouseDown;
            nodeType.prototype.onMouseDown = function (e, localPos, canvas) {
                const r = mouseDown ? mouseDown.apply(this, arguments) : undefined;
                const iconX = this.size[0] - iconSize - iconMargin;
                const iconY = -LiteGraph.NODE_TITLE_HEIGHT + (LiteGraph.NODE_TITLE_HEIGHT - iconSize) / 2;
                if (
                    localPos[0] > iconX &&
                    localPos[0] < iconX + iconSize &&
                    localPos[1] > iconY &&
                    localPos[1] < iconY + iconSize
                ) {
                    hideTitleTip();
                    this._imageAspectRatioHelp = !this._imageAspectRatioHelp;
                    return true;
                }
                return r;
            };

            const mouseMove = nodeType.prototype.onMouseMove;
            nodeType.prototype.onMouseMove = function (e, localPos, canvas) {
                const r = mouseMove ? mouseMove.apply(this, arguments) : undefined;
                const iconX = this.size[0] - iconSize - iconMargin;
                const iconY = -LiteGraph.NODE_TITLE_HEIGHT + (LiteGraph.NODE_TITLE_HEIGHT - iconSize) / 2;
                const hovered = !!localPos
                    && localPos[0] > iconX && localPos[0] < iconX + iconSize
                    && localPos[1] > iconY && localPos[1] < iconY + iconSize;
                if (hovered !== this._imageAspectRatioHelpHovered) {
                    this._imageAspectRatioHelpHovered = hovered;
                    this.setDirtyCanvas(true, true);
                }
                titleTipHovered(hovered, getLocale() === "zh" ? "节点帮助" : "Node help", e);
                return r;
            };

            const mouseLeave = nodeType.prototype.onMouseLeave;
            nodeType.prototype.onMouseLeave = function () {
                const r = mouseLeave ? mouseLeave.apply(this, arguments) : undefined;
                if (this._imageAspectRatioHelpHovered) {
                    this._imageAspectRatioHelpHovered = false;
                    this.setDirtyCanvas(true, true);
                }
                hideTitleTip();
                return r;
            };

            const onRemoved = nodeType.prototype.onRemoved;
            nodeType.prototype.onRemoved = function () {
                const r = onRemoved ? onRemoved.apply(this, []) : undefined;
                if (this.aspectRatioTimer) {
                    clearInterval(this.aspectRatioTimer);
                    this.aspectRatioTimer = null;
                }
                if (helpElement) {
                    helpElement.remove();
                    helpElement = null;
                    currentHelpLocale = null;
                }
                destroySwapButton(this);
                return r;
            };

            // ===== Node 2.0 标题栏按钮 =====
            registerTitleActions("ImageAspectRatio", node => [
                {
                    id: "help",
                    draw: drawNodeHelpButton,
                    active: () => !!node._imageAspectRatioHelp || !!node._imageAspectRatioHelpHovered,
                    onClick: () => {
                        hideTitleTip();
                        node._imageAspectRatioHelp = !node._imageAspectRatioHelp;
                        if (node._imageAspectRatioHelp) {
                            if (!helpElement) {
                                currentHelpLocale = getLocale();
                                helpElement = createHelpPopup(getDescriptionHTML(), () => {
                                    node._imageAspectRatioHelp = false;
                                    helpElement = null;
                                });
                            }
                            placePopupDom(helpElement, node);
                        } else {
                            helpElement?.remove();
                            helpElement = null;
                            currentHelpLocale = null;
                        }
                        node.setDirtyCanvas?.(true, true);
                    },
                    tooltip: getLocale() === "zh" ? "节点帮助" : "Node help",
                },
            ]);

            // swap 按钮已是 DOM 元素，但旧版通过 canvas transform 定位；
            // Node 2.0 下改按节点 DOM 矩形定位。
            registerNodeDomSync("ImageAspectRatio", (node, root) => {
                const btn = node._zhiaiSwapBtn;
                if (!btn) return;
                const rec = btn._zhiaiRecord;
                if (rec) rec.wasSyncedInDom = true;
                if (node.flags?.collapsed || root.hasAttribute("data-collapsed")) {
                    btn.style.display = "none";
                    return;
                }
                const rect = root.getBoundingClientRect();
                if (!rect.width || !rect.height) { btn.style.display = "none"; return; }
                // Node 2.0 根元素包含标题栏，按钮坐标应以节点主体区域为原点
                const body = root.querySelector('[data-part="node-body"]');
                const bodyRect = body ? body.getBoundingClientRect() : rect;
                const originLeft = bodyRect.width ? bodyRect.left : rect.left;
                const originTop = bodyRect.height ? bodyRect.top : rect.top;
                const scale = rect.width / (node.size[0] || 1);
                const NEVER = LiteGraph?.NEVER ?? 2;
                const BYPASS = LiteGraph?.BYPASS ?? 4;
                const ignored = node.mode === NEVER || node.mode === BYPASS;
                btn.classList.toggle("ignored", ignored);
                btn.style.left = `${originLeft + SWAP_BTN_LEFT * scale}px`;
                btn.style.top = `${originTop + SWAP_BTN_TOP * scale}px`;
                btn.style.transform = `scale(${scale})`;
                btn.style.transformOrigin = "0 0";
                if (btn.style.display !== "flex") btn.style.display = "flex";
            });
            ensureTitleActionsObserver();
        }
    },
});