import { app } from "/scripts/app.js";
import { titleTipHovered, hideTitleTip } from "./node_title_icons.js";

// ===== Node 2.0（Vue 节点）标题栏动作挂载 =====
// 旧版画布通过 onDrawForeground 在 canvas 上自绘标题图标按钮，Node 2.0 的标题栏
// 由 Vue 渲染、不再走该回调，按钮会消失。本模块统一把「画布自绘按钮」以 DOM canvas
// 形式挂到 Vue 标题行，复用原有绘制函数保持 1:1 样式；旧版画布路径完全不受影响。

const ACTIONS_ATTR = "data-zhiai-title-actions";
const BUTTON_ATTR = "data-zhiai-title-button";
const ICON_SIZE = 24;
const DRAW_LOGICAL_SIZE = 32;

function createTitleCanvasButton({ cssWidth, cssHeight, draw, bleed = 0, isActive }) {
    const logicalWidth = DRAW_LOGICAL_SIZE;
    const logicalHeight = DRAW_LOGICAL_SIZE;
    const canvasCssWidth = cssWidth + bleed * 2;
    const canvasCssHeight = cssHeight + bleed * 2;
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.zhiaiTitleButton = "";
    button.style.cssText = `appearance:none;-webkit-appearance:none;position:relative;overflow:visible;display:block;flex:0 0 auto;box-sizing:border-box;width:${cssWidth}px;height:${cssHeight}px;min-width:0;min-height:0;margin:0;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none;outline:none;line-height:0;cursor:pointer;`;

    const canvas = document.createElement("canvas");
    canvas.style.cssText = `position:absolute;left:${-bleed}px;top:${-bleed}px;display:block;width:${canvasCssWidth}px;height:${canvasCssHeight}px;pointer-events:none;`;
    button.appendChild(canvas);

    let hovered = false;
    let lastActive = null;
    const render = () => {
        const rect = button.getBoundingClientRect();
        const displayScale = rect.width > 0 && cssWidth > 0 ? rect.width / cssWidth : 1;
        const ratio = (window.devicePixelRatio || 1) * displayScale;
        const pixelWidth = Math.max(1, Math.round(canvasCssWidth * ratio));
        const pixelHeight = Math.max(1, Math.round(canvasCssHeight * ratio));
        const active = hovered || isActive?.() === true;
        if (canvas.width === pixelWidth && canvas.height === pixelHeight && lastActive === active) return;
        if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
        if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
        const ctx = canvas.getContext("2d");
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(canvas.width / logicalWidth, 0, 0, canvas.height / logicalHeight, 0, 0);
        draw(ctx, active);
        lastActive = active;
    };
    button._zhiaiRender = render;

    const stop = event => event.stopPropagation();
    button.addEventListener("pointerdown", stop);
    button.addEventListener("pointerup", stop);
    button.addEventListener("mousedown", stop);
    button.addEventListener("mouseup", stop);
    button.addEventListener("dblclick", event => { event.preventDefault(); event.stopPropagation(); });
    button.addEventListener("pointerenter", () => { hovered = true; render(); });
    button.addEventListener("pointermove", event => { if (button._zhiaiTooltip) titleTipHovered(true, button._zhiaiTooltip, event); });
    button.addEventListener("pointerleave", () => { hovered = false; render(); hideTitleTip(); });
    button.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();
        hideTitleTip();
        button._zhiaiOnClick?.(button, event);
        render();
        scheduleTitleActionsScan();
    });
    render();
    return button;
}

function vueTitleNode(root) {
    const nodeId = root.dataset.nodeId;
    return app.graph?._nodes?.find(node => String(node.id) === String(nodeId)) ?? null;
}

// 同一节点类型可注册多个 provider（如 help + comment + settings），按注册顺序合并。
const providers = new Map(); // nodeType -> Array<(node) => actions[] | null>

// DOM 同步回调：每次扫描时对匹配节点执行（用于非标题栏的 DOM 覆盖层定位，如 swap 按钮）。
const domSyncCallbacks = new Map(); // nodeType -> Array<(node, root) => void>

export function registerNodeDomSync(nodeTypeName, fn) {
    const list = domSyncCallbacks.get(nodeTypeName) ?? [];
    list.push(fn);
    domSyncCallbacks.set(nodeTypeName, list);
    return () => {
        const current = domSyncCallbacks.get(nodeTypeName);
        if (!current) return;
        const next = current.filter(f => f !== fn);
        if (next.length) domSyncCallbacks.set(nodeTypeName, next);
        else domSyncCallbacks.delete(nodeTypeName);
    };
}

export function registerTitleActions(nodeTypeName, provider) {
    const list = providers.get(nodeTypeName) ?? [];
    list.push(provider);
    providers.set(nodeTypeName, list);
    return () => {
        const current = providers.get(nodeTypeName);
        if (!current) return;
        const next = current.filter(p => p !== provider);
        if (next.length) providers.set(nodeTypeName, next);
        else providers.delete(nodeTypeName);
    };
}

export function unregisterTitleActions(nodeTypeName) {
    providers.delete(nodeTypeName);
}

// signature 只反映按钮集合本身；悬停 / 弹窗打开等视觉态由 render() 读取，避免重建容器。
function actionsSignature(node, actions) {
    return JSON.stringify(actions.map(a => [a.id, typeof a.onClick]));
}

function mountActions(root, node, actions) {
    if (!actions || !actions.length) return;
    const row = root.querySelector('[data-part="node-header-row"]');
    if (!row) return; // 旧版画布无 Vue 标题行，不挂载
    if (node.flags?.collapsed || root.hasAttribute("data-collapsed")) {
        row.querySelector(`[${ACTIONS_ATTR}]`)?.remove();
        return;
    }
    const sig = actionsSignature(node, actions);
    const existing = row.querySelector(`[${ACTIONS_ATTR}]`);
    if (existing?._zhiaiNode === node && existing?._zhiaiSig === sig) {
        existing.querySelectorAll("button").forEach(b => b._zhiaiRender?.());
        return;
    }
    existing?.remove();

    const container = document.createElement("div");
    container.dataset.zhiaiTitleActions = "";
    container._zhiaiNode = node;
    container._zhiaiSig = sig;
    container.style.cssText = "position:relative;z-index:40;display:flex;align-items:center;justify-content:flex-end;gap:4px;flex:0 0 auto;margin:0 10px 0 4px;line-height:0;";

    for (const action of actions) {
        const button = createTitleCanvasButton({
            cssWidth: action.cssWidth || ICON_SIZE,
            cssHeight: action.cssHeight || ICON_SIZE,
            draw: (ctx, active) => action.draw(ctx, active),
            isActive: () => action.active?.() === true,
        });
        button.dataset.zhiaiTitleButton = action.id;
        button._zhiaiTooltip = action.tooltip;
        button._zhiaiOnClick = () => action.onClick?.(node);
        container.appendChild(button);
    }
    row.appendChild(container);
    container.querySelectorAll("button").forEach(b => b._zhiaiRender?.());
}

function scanTitleActions() {
    scanFrame = 0;
    for (const root of document.querySelectorAll(".lg-node")) {
        const node = vueTitleNode(root);
        if (!node) continue;
        const typeName = node.comfyClass || node.type;
        const providerList = providers.get(node.comfyClass) || providers.get(node.type);
        if (providerList) {
            const actions = [];
            for (const provider of providerList) {
                try {
                    const result = provider(node);
                    if (result && result.length) actions.push(...result);
                } catch { /* 单个 provider 出错不影响其它按钮 */ }
            }
            if (actions.length) mountActions(root, node, actions);
        }
        const syncList = domSyncCallbacks.get(node.comfyClass) || domSyncCallbacks.get(node.type);
        if (syncList) {
            for (const fn of syncList) {
                try { fn(node, root); } catch { /* ignore */ }
            }
        }
    }
}

let scanFrame = 0;
export function scheduleTitleActionsScan() {
    if (scanFrame) return;
    scanFrame = requestAnimationFrame(scanTitleActions);
}

let observer = null;
export function ensureTitleActionsObserver() {
    if (observer || !document.body) return;
    observer = new MutationObserver(() => scheduleTitleActionsScan());
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-collapsed", "style"] });
    window.addEventListener("resize", scheduleTitleActionsScan, { passive: true });
    if (document.fonts?.ready?.then) document.fonts.ready.then(() => scheduleTitleActionsScan()).catch(() => {});
    scheduleTitleActionsScan();
}
