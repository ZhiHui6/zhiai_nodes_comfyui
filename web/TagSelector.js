import { app } from "/scripts/app.js";
import { drawNodeHelpButton, drawNodeTitleChip, NODE_TITLE_GLYPH, NODE_TITLE_ACTION_TINTS, titleTipHovered, hideTitleTip } from "./node_title_icons.js";
import { api } from "/scripts/api.js";
import { i18n } from "./TagSelector/i18n/index.js";
import { tagI18n } from "./TagSelector/i18n/tags.js";
import { categoryTranslations } from "./TagSelector/i18n/categories.js";
import { getState, setState, resetState } from "./TagSelector/core/state.js";
import { PANEL_TOKENS } from "./panel_kit.js";

const ZS = {
    ...PANEL_TOKENS,
    action: {
        ...PANEL_TOKENS.action,
        primary: '#4B82F1',
        primaryHover: '#6796F4',
    },
    color: {
        ...PANEL_TOKENS.color,
        glassDeep: 'rgba(23, 36, 58, 0.94)',
        glassSunken: 'rgba(2, 6, 23, 0.28)',
        glassSunkenSoft: 'rgba(2, 6, 23, 0.18)',
        overlay: 'rgba(3, 8, 18, 0.64)',
        surface: 'linear-gradient(180deg, #0e1a2e, #070e1b)',
        surfaceBand: 'linear-gradient(180deg, rgba(59, 130, 246, 0.26), rgba(59, 130, 246, 0.08) 38px, transparent 38px)',
        chip: 'linear-gradient(180deg, rgba(96, 165, 250, 0.30), rgba(59, 130, 246, 0.20))',
        chipActive: 'linear-gradient(180deg, rgba(96, 165, 250, 0.42), rgba(59, 130, 246, 0.30))',
        chipInk: '#DBEAFE',
        fieldLabel: 'rgba(78, 148, 248, 0.25)',
        errorSoft: 'rgba(248, 113, 113, 0.12)',
        errorSoftHover: 'rgba(248, 113, 113, 0.2)',
        errorBorder: 'rgba(248, 113, 113, 0.4)',
        errorBorderHover: 'rgba(248, 113, 113, 0.6)',
        scrollThumb: 'rgba(147, 197, 253, 0.25)',
        scrollThumbHover: 'rgba(147, 197, 253, 0.45)'
    }
};
const ZT = ZS.color;
const ZR = ZS.radius;
const ZF = ZS.type;
const ZM = ZS.motion;

const TAG_CHIP_STATES = {
    idle: { background: ZT.glassSunken, borderColor: ZT.border, color: ZT.text, boxShadow: 'none' },
    hover: { background: ZT.glassHover, borderColor: ZT.borderHi, color: ZT.textBright, boxShadow: ZS.shadow.control },
    selected: { background: ZT.chip, borderColor: ZT.borderHi, color: ZT.chipInk, boxShadow: 'none' },
    selectedHover: { background: ZT.chipActive, borderColor: ZT.primaryLight, color: ZT.textBright, boxShadow: ZS.shadow.control }
};

function applyTagChipState(element, state) {
    const spec = TAG_CHIP_STATES[state] || TAG_CHIP_STATES.idle;
    element.style.background = spec.background;
    element.style.borderColor = spec.borderColor;
    element.style.color = spec.color;
    element.style.boxShadow = spec.boxShadow;
}

// 弹窗固定为随机标签视图的宽度：7 列预设卡片
// 额外宽度 = 分类侧栏 129 + tagContent padding 24 + 内容 padding 32
//          + 预设区块 padding/边框 34 + 滚动条与安全余量 31
const PRESET_GRID_COLUMNS = 7;
const PRESET_CARD_MIN_WIDTH = 180;
const PRESET_GRID_GAP = 12;
const RANDOM_DIALOG_CHROME_WIDTH = 252;
const RANDOM_DIALOG_WIDTH = PRESET_GRID_COLUMNS * PRESET_CARD_MIN_WIDTH
    + (PRESET_GRID_COLUMNS - 1) * PRESET_GRID_GAP
    + RANDOM_DIALOG_CHROME_WIDTH;

// 预设卡片统一主题色，仅用透明度区分选中与悬浮
const PRESET_FRAME_COLOR = ZT.primary;
const PRESET_FRAME_SOFT = 'rgba(59, 130, 246, 0.25)';
const PRESET_FRAME_GLOW = 'rgba(59, 130, 246, 0.32)';
const PRESET_FRAME_INSET = 'rgba(59, 130, 246, 0.12)';

function tagChipBaseStyle() {
    return `display: inline-flex; align-items: center; gap: 4px; height: ${ZS.controlHeight}; box-sizing: border-box; padding: 0 11px; border: 1px solid ${ZT.border}; border-radius: ${ZR.md}; background: ${ZT.glassSunken}; color: ${ZT.text}; font-size: ${ZF.label}; font-weight: 500; line-height: 1; cursor: pointer; user-select: none; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 200px;`;
}

const CATEGORY_TAB_LEVELS = {
    1: { height: '40px', padding: '0 14px', minWidth: '80px', fontSize: ZF.label },
    2: { height: '36px', padding: '0 12px', minWidth: '60px', fontSize: ZF.label },
    3: { height: '32px', padding: '0 10px', minWidth: '50px', fontSize: ZF.micro }
};

function applyCategoryTabStyle(tab, level = 1) {
    const spec = CATEGORY_TAB_LEVELS[level] || CATEGORY_TAB_LEVELS[1];
    tab.style.cssText = `display: flex; align-items: center; justify-content: center; height: ${spec.height}; box-sizing: border-box; padding: ${spec.padding}; min-width: ${spec.minWidth}; color: ${ZT.textLabel}; font-size: ${spec.fontSize}; font-weight: 500; white-space: normal; word-break: break-word; overflow-wrap: anywhere; text-align: center; cursor: pointer; position: relative; background: transparent; border: none; border-right: 1px solid ${ZT.border}; border-bottom: 2px solid transparent; transition: background ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing};`;
}

function setCategoryTabState(tab, active) {
    tab.classList.toggle('active', active);
    tab.style.background = active ? ZT.glassSoft : 'transparent';
    tab.style.color = active ? ZT.textBright : ZT.textLabel;
    tab.style.fontWeight = active ? '600' : '500';
    tab.style.borderBottom = `2px solid ${active ? ZT.primary : 'transparent'}`;
}

function applyNavRowDividers(container) {
    const items = container.children;
    for (const item of items) item.style.borderTop = 'none';
    if (!items || items.length < 2) {
        container.style.backgroundImage = 'none';
        return;
    }
    const rowHeight = items[0].offsetHeight;
    const firstTop = items[0].offsetTop;
    let rowCount = 1;
    for (const item of items) {
        const row = Math.round((item.offsetTop - firstTop) / rowHeight) + 1;
        if (row > rowCount) rowCount = row;
    }
    if (rowCount < 2) {
        container.style.backgroundImage = 'none';
        return;
    }
    const stops = ['transparent 0'];
    for (let r = 1; r < rowCount; r++) {
        const y = r * rowHeight;
        stops.push(`transparent ${y - 1}px`, `${ZT.border} ${y - 1}px`, `${ZT.border} ${y}px`, `transparent ${y}px`);
    }
    container.style.backgroundImage = `linear-gradient(to bottom, ${stops.join(', ')})`;
}

function refreshNavRowDividers() {
    if (!tagSelectorDialog) return;
    [tagSelectorDialog.subCategoryTabs, tagSelectorDialog.subSubCategoryTabs, tagSelectorDialog.subSubSubCategoryTabs]
        .forEach(el => { if (el) applyNavRowDividers(el); });
}

function applyCategoryItemStyle(item) {
    item.style.cssText = `position: relative; display: flex; align-items: center; justify-content: center; margin: 3px 8px; padding: 9px 12px; color: ${ZT.textLabel}; font-size: ${ZF.body}; font-weight: 500; text-align: center; cursor: pointer; background: transparent; border: 1px solid transparent; border-radius: ${ZR.md}; transition: background ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing};`;
}

function applyFooterButtonStyle(button, background, hoverBackground) {
    button.style.cssText = `background: ${background}; border: 1px solid ${background}; color: #fff; padding: 0 18px; border-radius: ${ZR.md}; cursor: pointer; font-family: ${ZS.font}; font-weight: 600; line-height: 1; height: 30px; width: auto; white-space: nowrap; font-size: ${ZF.label}; box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing};`;
    button.onmouseenter = () => {
        button.style.background = hoverBackground;
        button.style.borderColor = hoverBackground;
        button.style.boxShadow = ZS.shadow.control;
    };
    button.onmouseleave = () => {
        button.style.background = background;
        button.style.borderColor = background;
        button.style.boxShadow = 'none';
    };
}

function setCategoryItemState(item, active) {
    item.classList.toggle('active', active);
    item.style.background = active ? ZT.chip : 'transparent';
    item.style.color = active ? ZT.chipInk : ZT.textLabel;
    item.style.fontWeight = active ? '600' : '500';
    item.style.borderColor = active ? ZT.borderHi : 'transparent';
    item.style.boxShadow = active ? ZS.shadow.control : 'none';
}

const CONFIG = {
    ICON_SIZE: 24,
    ICON_MARGIN: 4,
    MAX_TAG_DISPLAY_LENGTH: 20,
    TOAST_DURATION: 3000,
    MAX_CACHE_SIZE: 100,
    DEBOUNCE_DELAY: 300,
    THROTTLE_DELAY: 50,
    MAX_WEIGHT: 2.0,
    MIN_WEIGHT: 0.1,
    WEIGHT_STEP: 0.1
};

const TagSelectorState = {
    currentNode: null,
    tagsData: null,
    dialog: null,
    selectedTags: new Map(),
    previousSelectedTags: new Map(),
    
    reset() {
        this.currentNode = null;
        this.selectedTags.clear();
        this.previousSelectedTags.clear();
    },
    
    setSelectedTags(tags) {
        this.selectedTags = tags;
    },
    
    getSelectedTags() {
        return this.selectedTags;
    }
};

class EventManager {
    constructor() {
        this.listeners = new Map();
        this.idCounter = 0;
    }
    
    add(element, event, handler, options = {}) {
        element.addEventListener(event, handler, options);
        const id = ++this.idCounter;
        this.listeners.set(id, { element, event, handler, options });
        return id;
    }
    
    remove(id) {
        const listener = this.listeners.get(id);
        if (listener) {
            listener.element.removeEventListener(listener.event, listener.handler);
            this.listeners.delete(id);
        }
    }
    
    clearAll() {
        this.listeners.forEach((_, id) => this.remove(id));
    }
    
    get size() {
        return this.listeners.size;
    }
}

class LRUCache {
    constructor(maxSize = CONFIG.MAX_CACHE_SIZE) {
        this.maxSize = maxSize;
        this.cache = new Map();
    }
    
    get(key) {
        if (!this.cache.has(key)) return undefined;
        const value = this.cache.get(key);
        this.cache.delete(key);
        this.cache.set(key, value);
        return value;
    }
    
    set(key, value) {
        if (this.cache.has(key)) {
            this.cache.delete(key);
        } else if (this.cache.size >= this.maxSize) {
            const firstKey = this.cache.keys().next().value;
            this.cache.delete(firstKey);
        }
        this.cache.set(key, value);
    }
    
    has(key) {
        return this.cache.has(key);
    }
    
    delete(key) {
        return this.cache.delete(key);
    }
    
    clear() {
        this.cache.clear();
    }
    
    get size() {
        return this.cache.size;
    }
}

const eventManager = new EventManager();
const tagsCache = new LRUCache(CONFIG.MAX_CACHE_SIZE);

const DOM = {
    el(tag, styles = '', text = '') {
        const e = document.createElement(tag);
        if (styles) e.style.cssText = styles;
        if (text) e.textContent = text;
        return e;
    },
    div(styles, text) { return this.el('div', styles, text); },
    span(styles, text) { return this.el('span', styles, text); },
    btn(styles, text, onClick) {
        const b = this.el('button', styles, text);
        if (onClick) b.onclick = onClick;
        return b;
    },
    input(styles, placeholder, type = 'text') {
        const i = this.el('input', styles);
        i.type = type;
        if (placeholder) i.placeholder = placeholder;
        return i;
    }
};

function createCustomDropdown(options = [], config = {}) {
    const {
        placeholder = '',
        selectedValue = '',
        marginBottom = '0px',
        width = '100%'
    } = config;

    const wrapper = document.createElement('div');
    wrapper.style.cssText = `position: relative; width: ${width}; margin-bottom: ${marginBottom};`;

    const trigger = document.createElement('div');
    trigger.style.cssText = `width: 100%; height: 26px; padding: 0 32px 0 10px; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; background: ${ZT.glassSunken}; color: ${ZT.text}; font-size: ${ZF.label}; cursor: pointer; user-select: none; transition: border-color ${ZM.fast} ${ZM.easing}, background ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing}; box-sizing: border-box; display: flex; align-items: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;`;

    const arrow = document.createElement('span');
    arrow.style.cssText = `position: absolute; right: 10px; top: 50%; width: 12px; height: 12px; display: flex; align-items: center; justify-content: center; transform: translateY(-50%); color: ${ZT.textDim}; transition: transform ${ZM.fast} ${ZM.easing}; pointer-events: none;`;
    arrow.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';

    const panel = document.createElement('div');
    panel.style.cssText = `position: absolute; top: calc(100% + 4px); left: 0; right: 0; background: ${ZT.glassDeep}; border: 1px solid ${ZT.borderHi}; border-radius: ${ZR.md}; box-shadow: ${ZS.shadow.panel}; backdrop-filter: ${ZS.blur.control}; z-index: 10000; max-height: 200px; overflow-y: auto; display: none; padding: 4px;`;
    panel.style.scrollbarWidth = 'thin';
    panel.style.scrollbarColor = `${ZT.scrollThumb} transparent`;

    let currentValue = selectedValue;
    let isOpen = false;

    function renderOptions() {
        panel.innerHTML = '';
        const allOptions = placeholder ? [{ value: '', label: placeholder }, ...options] : [...options];
        allOptions.forEach(opt => {
            const isCurrent = opt.value === currentValue;
            const item = document.createElement('div');
            item.style.cssText = `height: 26px; display: flex; align-items: center; padding: 0 9px; border-left: 2px solid ${isCurrent ? ZT.primary : 'transparent'}; border-radius: ${ZR.sm}; cursor: pointer; font-size: ${ZF.micro}; transition: background ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing}; color: ${isCurrent ? ZT.primaryLight : ZT.textLabel}; background: ${isCurrent ? ZT.glassSoft : 'transparent'}; font-weight: ${isCurrent ? '600' : '500'};`;
            item.textContent = opt.label;
            item.addEventListener('mouseenter', () => {
                if (opt.value !== currentValue) {
                    item.style.background = ZT.glassHover;
                    item.style.color = ZT.textBright;
                }
            });
            item.addEventListener('mouseleave', () => {
                if (opt.value !== currentValue) {
                    item.style.background = 'transparent';
                    item.style.color = ZT.textLabel;
                }
            });
            item.addEventListener('click', (e) => {
                e.stopPropagation();
                currentValue = opt.value;
                trigger.textContent = opt.label || placeholder;
                trigger.appendChild(arrow);
                closePanel();
                renderOptions();
            });
            panel.appendChild(item);
        });
    }

    function openPanel() {
        if (isOpen) return;
        isOpen = true;
        panel.style.display = 'block';
        arrow.style.transform = 'translateY(-50%) rotate(180deg)';
        trigger.style.borderColor = ZT.primary;
        trigger.style.background = ZT.glassSoft;
        trigger.style.color = ZT.textBright;
        renderOptions();
    }

    function closePanel() {
        if (!isOpen) return;
        isOpen = false;
        panel.style.display = 'none';
        arrow.style.transform = 'translateY(-50%)';
        trigger.style.borderColor = ZT.border;
        trigger.style.background = ZT.glassSunken;
        trigger.style.color = ZT.text;
    }

    trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isOpen) {
            closePanel();
        } else {
            openPanel();
        }
    });

    trigger.addEventListener('mouseenter', () => {
        if (!isOpen) {
            trigger.style.borderColor = ZT.borderHi;
            trigger.style.color = ZT.textBright;
        }
    });
    trigger.addEventListener('mouseleave', () => {
        if (!isOpen) {
            trigger.style.borderColor = ZT.border;
            trigger.style.color = ZT.text;
        }
    });

    document.addEventListener('click', (e) => {
        if (!wrapper.contains(e.target)) {
            closePanel();
        }
    });

    renderOptions();

    const initialOpt = options.find(o => o.value === selectedValue);
    trigger.textContent = initialOpt ? initialOpt.label : (placeholder || '');
    trigger.appendChild(arrow);

    wrapper.appendChild(trigger);
    wrapper.appendChild(panel);

    wrapper.value = currentValue;
    Object.defineProperty(wrapper, 'value', {
        get() { return currentValue; },
        set(v) {
            currentValue = v;
            const opt = options.find(o => o.value === v);
            trigger.textContent = opt ? opt.label : (placeholder || '');
            trigger.appendChild(arrow);
            renderOptions();
        }
    });

    wrapper.updateOptions = function(newOptions, newSelectedValue) {
        options.length = 0;
        newOptions.forEach(o => options.push(o));
        if (newSelectedValue !== undefined) {
            currentValue = newSelectedValue;
        }
        const opt = options.find(o => o.value === currentValue);
        trigger.textContent = opt ? opt.label : (placeholder || '');
        trigger.appendChild(arrow);
        renderOptions();
    };

    return wrapper;
}

const S = (strings, ...values) => {
    let result = strings[0];
    for (let i = 0; i < values.length; i++) {
        result += values[i] + strings[i + 1];
    }
    return result.replace(/\s+/g, ' ').trim();
};


function $tag(chineseName, value) {
    const locale = getLocale();
    if (locale === 'en' && tagI18n.en[chineseName]) {
        return tagI18n.en[chineseName];
    }
    return chineseName;
}

function getLocale() {
    const comfyLocale = app?.ui?.settings?.getSettingValue?.('Comfy.Locale');
    return comfyLocale === 'zh-CN' || comfyLocale === 'zh' ? 'zh' : 'en';
}

function $t(key) {
    const locale = getLocale();
    return i18n[locale][key] || i18n['en'][key] || key;
}

function getDescriptionHTML() {
    return `<h3 style="margin:0 0 12px 0;color:#60a5fa;font-size:18px;font-weight:600;padding-bottom:8px;border-bottom:1px solid rgba(96,165,250,0.2);letter-spacing:0.2px;">${$t('nodeTitle')}</h3>
<p style="margin:0 0 16px 0;color:#e2e8f0;">${$t('description')}</p>
<h4 style="margin:12px 0 8px 0;color:#38bdf8;font-size:14px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">${$t('featuresTitle')}</h4>
<ul style="margin:0;padding:0;">
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('feature1')}</li>
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('feature2')}</li>
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('feature3')}</li>
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('feature4')}</li>
</ul>
<h4 style="margin:12px 0 8px 0;color:#38bdf8;font-size:14px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">${$t('usageTitle')}</h4>
<ul style="margin:0;padding:0;">
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('usage1')}</li>
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('usage2')}</li>
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('usage3')}</li>
</ul>
<h4 style="margin:12px 0 8px 0;color:#38bdf8;font-size:14px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">${$t('paramsTitle')}</h4>
<ul style="margin:0;padding:0;">
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('paramTagEdit')}</li>
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('paramAutoRandom')}</li>
</ul>
<h4 style="margin:12px 0 8px 0;color:#38bdf8;font-size:14px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">${$t('randomTitle')}</h4>
<p style="margin:0 0 8px 0;color:#94a3b8;font-size:12px;">${$t('randomDesc')}</p>
<ul style="margin:0;padding:0;">
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('random1')}</li>
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('random2')}</li>
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('random3')}</li>
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('random4')}</li>
</ul>
<h4 style="margin:12px 0 8px 0;color:#38bdf8;font-size:14px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">${$t('inputTitle')}</h4>
<ul style="margin:0;padding:0;">
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('inputDesc')}</li>
</ul>
<h4 style="margin:12px 0 8px 0;color:#38bdf8;font-size:14px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">${$t('outputTitle')}</h4>
<ul style="margin:0;padding:0;">
<li style="margin:4px 0;padding-left:6px;list-style:none;position:relative;color:#e2e8f0;">${$t('outputDesc')}</li>
</ul>`;
}

function createHelpPopup(description) {
    const docElement = DOM.div(`background: linear-gradient(135deg, rgba(15,23,42,0.98) 0%, rgba(30,41,59,0.98) 100%); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); position: absolute; color: #e2e8f0; font: 13px "Microsoft YaHei", "微软雅黑", "PingFang SC", "Hiragino Sans GB", sans-serif; line-height: 1.6; padding: 20px 24px 24px 24px; border-radius: 16px; border: 1px solid rgba(99,179,237,0.3); z-index: 1000; overflow: hidden; max-width: 560px; max-height: 600px; min-width: 400px; box-shadow: 0 0 40px rgba(59,130,246,0.15), 0 20px 60px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.08);`);

    docElement.innerHTML = `<div style="overflow-y:auto;max-height:540px;padding-right:8px;scrollbar-width:thin;scrollbar-color:rgba(96,165,250,0.25) transparent;">${description}</div>`;

    document.body.appendChild(docElement);

    return docElement;
}

const commonStyles = {
    button: {
        base: {
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: ZS.controlHeight,
            padding: '0 12px',
            borderRadius: ZR.sm,
            border: '1px solid transparent',
            fontSize: ZF.label,
            fontWeight: '600',
            fontFamily: ZS.font,
            cursor: 'pointer',
            transition: `background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing}`,
            outline: 'none'
        },
        primary: {
            background: ZS.action.primary,
            borderColor: ZS.action.primary,
            color: '#fff'
        },
        primaryHover: {
            background: ZS.action.primaryHover,
            borderColor: ZS.action.primaryHover,
            boxShadow: ZS.shadow.control,
            transform: 'none'
        },
        danger: {
            background: ZS.action.danger,
            borderColor: ZS.action.danger,
            color: '#fff'
        },
        dangerHover: {
            background: ZS.action.dangerHover,
            borderColor: ZS.action.dangerHover,
            boxShadow: ZS.shadow.control,
            transform: 'none'
        }
    },
    tooltip: {
        base: {
            position: 'absolute',
            background: ZT.base,
            color: ZT.textBright,
            borderRadius: ZR.sm,
            border: `1px solid ${ZT.line}`,
            boxShadow: 'none',
            fontSize: ZF.micro,
            lineHeight: ZF.lhTight,
            transition: `opacity ${ZM.fast} ${ZM.easing}, transform ${ZM.fast} ${ZM.easing}`
        }
    },
    input: {
        base: {
            height: ZS.controlHeight,
            padding: '0 8px',
            borderRadius: ZR.sm,
            border: `1px solid ${ZT.border}`,
            background: ZT.glassSunken,
            color: ZT.text,
            fontSize: ZF.label,
            transition: `border-color ${ZM.fast} ${ZM.easing}, background ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing}`,
            outline: 'none',
            boxSizing: 'border-box'
        },
        focus: {
            borderColor: ZT.primary,
            boxShadow: `inset 0 0 0 1px ${ZT.primaryLight}`,
            background: ZT.glassSoft
        }
    },
    tag: {
        base: {
            display: 'inline-flex',
            alignItems: 'center',
            height: ZS.controlHeight,
            boxSizing: 'border-box',
            padding: '0 11px',
            background: ZT.glassSunken,
            color: ZT.text,
            border: `1px solid ${ZT.border}`,
            borderRadius: ZR.md,
            fontSize: ZF.label,
            fontWeight: '500',
            cursor: 'pointer',
            transition: `background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing}`,
            position: 'relative',
            userSelect: 'none'
        },
        selected: {
            background: ZT.chip,
            borderColor: ZT.borderHi,
            color: ZT.chipInk
        },
        hover: {
            background: ZT.glassHover,
            borderColor: ZT.borderHi,
            color: ZT.textBright
        }
    }
}

const TOAST_TYPE_STYLES = {
    success: { borderColor: ZT.success, color: ZT.success },
    error: { borderColor: ZT.error, color: ZT.error },
    warning: { borderColor: ZT.warn, color: ZT.warn },
    info: { borderColor: ZT.info, color: ZT.info }
};

const TOAST_BASE_STYLE = `position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); padding: 10px 14px; border-radius: ${ZR.sm}; background: ${ZT.glassDeep}; border: 1px solid ${ZT.borderHi}; color: ${ZT.textBright}; box-shadow: ${ZS.shadow.panel}; backdrop-filter: ${ZS.blur.control}; z-index: 10000; font-size: ${ZF.label}; font-weight: 600; max-width: 420px; word-wrap: break-word; animation: slideInCenter ${ZM.base} ${ZM.easing}; pointer-events: none;`;

function showToast(message, type = 'info', duration = CONFIG.TOAST_DURATION) {
    const existingToast = document.getElementById('custom-toast');
    if (existingToast) existingToast.remove();

    const toast = document.createElement('div');
    toast.id = 'custom-toast';
    
    const style = TOAST_TYPE_STYLES[type] || TOAST_TYPE_STYLES.info;
    toast.style.cssText = `${TOAST_BASE_STYLE} border-color: ${style.borderColor}; color: ${style.color};`;

    if (!document.getElementById('toast-animations')) {
        const styleSheet = document.createElement('style');
        styleSheet.id = 'toast-animations';
        styleSheet.textContent = `
            @keyframes slideInCenter {
                from { opacity: 0; transform: translate(-50%, -50%) translateY(6px); }
                to { opacity: 1; transform: translate(-50%, -50%) translateY(0); }
            }
            @keyframes slideOutCenter {
                from { opacity: 1; transform: translate(-50%, -50%) translateY(0); }
                to { opacity: 0; transform: translate(-50%, -50%) translateY(6px); }
            }
            @media (prefers-reduced-motion: reduce) {
                @keyframes slideInCenter { from { opacity: 0; } to { opacity: 1; } }
            }
        `;
        document.head.appendChild(styleSheet);
    }

    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = `slideOutCenter ${ZM.base} ${ZM.easing}`;
        setTimeout(() => {
            if (toast.parentNode) toast.remove();
        }, 300);
    }, duration);

    return toast;
}

window.updateCategoryRedDots = updateCategoryRedDots;
window.updateSelectedTagsOverview = updateSelectedTagsOverview;

function applyStyles(element, styles) {
    Object.assign(element.style, styles);
}

function setupButtonHoverEffect(element, normalStyles, hoverStyles) {
    applyStyles(element, normalStyles);
    
    element.addEventListener('mouseenter', () => {
        applyStyles(element, hoverStyles);
    });
    
    element.addEventListener('mouseleave', () => {
        applyStyles(element, normalStyles);
    });
}

function toggleTagEditClear(node) {
    const widget = node.widgets?.find(w => w.name === "tag_edit");
    const inputEl = widget?.inputEl;
    if (!inputEl) return;
    if (node._lastClearedTagEdit !== undefined) {
        inputEl.value = node._lastClearedTagEdit;
        widget.value = node._lastClearedTagEdit;
        node._lastClearedTagEdit = undefined;
        showToast($t('inputRestored'), 'success');
    } else {
        node._lastClearedTagEdit = inputEl.value;
        inputEl.value = "";
        widget.value = "";
        showToast($t('inputCleared'), 'success');
    }
    inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    node.setDirtyCanvas?.(true, true);
}

const TITLE_BTN_SIZE = 24;
const TITLE_BTN_MARGIN = 4;
const TITLE_BTN_GAP = 4;
const TITLE_BTN_GLYPH_SCALE = 0.75;
const TITLE_GLYPH_LINE_WIDTH = 2 / TITLE_BTN_GLYPH_SCALE;

const TITLE_BTN_TINTS = {
    insert: {
        top: "#3A486A",
        bottom: "#35405D",
        topActive: "#455880",
        bottomActive: "#3E4C72",
        stroke: "#76A4F6",
        strokeActive: "#A1C4FA",
        glyph: "#A1C4FA",
        glyphActive: "#D6E4FF",
    },
    clear: NODE_TITLE_ACTION_TINTS.clear,
    restore: NODE_TITLE_ACTION_TINTS.restore,
};

const _titleBtnPaths = new Map();

function titleBtnPath(kind) {
    const cached = _titleBtnPaths.get(kind);
    if (cached) return cached;
    const path = new Path2D();
    if (kind === "insert") {
        path.addPath(new Path2D("M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"));
        path.moveTo(7, 7);
        path.lineTo(7.01, 7);
    } else if (kind === "restore") {
        path.addPath(new Path2D("M1 4 1 10 7 10M23 4 23 10 17 10M20.49 15a9 9 0 1 1-2.12-9.36L23 10"));
    } else {
        path.addPath(new Path2D("M18 6 6 18M6 6 18 18"));
    }
    _titleBtnPaths.set(kind, path);
    return path;
}

function drawTitleBtn(ctx, kind, active) {
    const tint = TITLE_BTN_TINTS[kind];
    drawNodeTitleChip(ctx, active, tint);
    ctx.save();
    ctx.translate(16, 16);
    ctx.scale(TITLE_BTN_GLYPH_SCALE, TITLE_BTN_GLYPH_SCALE);
    ctx.translate(-12, -12);
    ctx.strokeStyle = tint ? (active ? tint.glyphActive : tint.glyph) : (active ? NODE_TITLE_GLYPH.active : NODE_TITLE_GLYPH.idle);
    ctx.lineWidth = TITLE_GLYPH_LINE_WIDTH;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(titleBtnPath(kind));
    ctx.restore();
}

let titleBtnSettings = loadNodeSettings();

function refreshTitleBtnSettings() {
    titleBtnSettings = loadNodeSettings();
}

function titleBtnKinds() {
    const kinds = [];
    if (titleBtnSettings.showInsertBtn !== false) kinds.push("insert");
    if (titleBtnSettings.showClearBtn !== false) kinds.push("clear");
    return kinds;
}

function titleBtnTop() {
    return -LiteGraph.NODE_TITLE_HEIGHT + (LiteGraph.NODE_TITLE_HEIGHT - TITLE_BTN_SIZE) / 2;
}

function titleBtnLeft(node, index, total) {
    const helpLeft = node.size[0] - TITLE_BTN_SIZE - TITLE_BTN_MARGIN;
    return helpLeft - TITLE_BTN_GAP - TITLE_BTN_SIZE - (total - 1 - index) * (TITLE_BTN_SIZE + TITLE_BTN_GAP);
}

function hitTitleBtn(node, localPos) {
    if (!localPos || node.flags?.collapsed) return null;
    const kinds = titleBtnKinds();
    const top = titleBtnTop();
    for (let i = 0; i < kinds.length; i++) {
        const left = titleBtnLeft(node, i, kinds.length);
        if (localPos[0] >= left && localPos[0] <= left + TITLE_BTN_SIZE
            && localPos[1] >= top && localPos[1] <= top + TITLE_BTN_SIZE) {
            return kinds[i];
        }
    }
    return null;
}

function titleBtnTip(node, kind) {
    if (kind === "insert") return $t('insertTagBtnTooltip');
    return $t(node._lastClearedTagEdit !== undefined ? 'restoreInputBtnTooltip' : 'clearInputBtnTooltip');
}

function titleBtnAnchor(node, kind) {
    const kinds = titleBtnKinds();
    const index = kinds.indexOf(kind);
    const canvasEl = app.canvas?.canvas;
    const ds = app.canvas?.ds ?? app.canvas;
    const scale = typeof ds?.scale === "number" && ds.scale ? ds.scale : 1;
    const offset = ds?.offset ?? [0, 0];
    const bcr = canvasEl?.getBoundingClientRect() ?? { left: 0, top: 0 };
    const left = bcr.left + (node.pos[0] + titleBtnLeft(node, index, kinds.length) + (offset[0] ?? 0)) * scale;
    const top = bcr.top + (node.pos[1] + titleBtnTop() + (offset[1] ?? 0)) * scale;
    const size = TITLE_BTN_SIZE * scale;
    const rect = { left, top, width: size, height: size, right: left + size, bottom: top + size, x: left, y: top };
    return { getBoundingClientRect: () => rect };
}

const TAG_OPEN_BTN_HEIGHT = 21;
const TAG_OPEN_BTN_PAD_X = 4;
const TAG_OPEN_BTN_FONT = "12px 'Microsoft YaHei','PingFang SC','Hiragino Sans GB',sans-serif";
const TAG_OPEN_BTN_GAP = 8;
const TAG_OPEN_BTN_MIN_LEFT = 8;
const TAG_OPEN_BTN_ICON = 14;
const TAG_OPEN_BTN_ICON_GAP = 0;

let _openBtnIconPath = null;
function tagOpenBtnIconPath() {
    if (!_openBtnIconPath) {
        _openBtnIconPath = new Path2D("M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z");
    }
    return _openBtnIconPath;
}

let _openBtnMeasureCtx = null;
function tagOpenBtnTextWidth() {
    if (!_openBtnMeasureCtx) {
        _openBtnMeasureCtx = document.createElement("canvas").getContext("2d");
    }
    _openBtnMeasureCtx.font = TAG_OPEN_BTN_FONT;
    return _openBtnMeasureCtx.measureText($t('openTagSelector')).width;
}

function tagOpenBtnRect(node) {
    const width = TAG_OPEN_BTN_PAD_X * 2 + TAG_OPEN_BTN_ICON + TAG_OPEN_BTN_ICON_GAP
        + tagOpenBtnTextWidth();
    const top = -LiteGraph.NODE_TITLE_HEIGHT + (LiteGraph.NODE_TITLE_HEIGHT - TAG_OPEN_BTN_HEIGHT) / 2;
    const kinds = titleBtnKinds();
    const iconsLeft = kinds.length
        ? titleBtnLeft(node, 0, kinds.length)
        : node.size[0] - TITLE_BTN_SIZE - TITLE_BTN_MARGIN - TITLE_BTN_GAP;
    let left = iconsLeft - TAG_OPEN_BTN_GAP - width;
    if (left < TAG_OPEN_BTN_MIN_LEFT) left = TAG_OPEN_BTN_MIN_LEFT;
    return { left, top, width, height: TAG_OPEN_BTN_HEIGHT };
}

function hitTagOpenBtn(node, localPos) {
    if (!localPos || node.flags?.collapsed) return false;
    const rect = tagOpenBtnRect(node);
    return localPos[0] >= rect.left && localPos[0] <= rect.left + rect.width
        && localPos[1] >= rect.top && localPos[1] <= rect.top + rect.height;
}

function drawTagOpenBtn(ctx, node, active, rectOverride) {
    const rect = rectOverride || tagOpenBtnRect(node);
    const grad = ctx.createLinearGradient(0, rect.top, 0, rect.top + rect.height);
    grad.addColorStop(0, active ? "#455880" : "#3A486A");
    grad.addColorStop(1, active ? "#3E4C72" : "#35405D");
    ctx.beginPath();
    ctx.roundRect(rect.left, rect.top, rect.width, rect.height, 6);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = active ? "#A1C4FA" : "#76A4F6";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = TAG_OPEN_BTN_FONT;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = active ? "#EAF2FF" : "#D6E4FF";
    ctx.fillText($t('openTagSelector'), rect.left + TAG_OPEN_BTN_PAD_X + TAG_OPEN_BTN_ICON + TAG_OPEN_BTN_ICON_GAP, rect.top + rect.height / 2 + 1);
    const iconScale = TAG_OPEN_BTN_ICON / 24;
    ctx.save();
    ctx.translate(rect.left + TAG_OPEN_BTN_PAD_X, rect.top + (rect.height - TAG_OPEN_BTN_ICON) / 2);
    ctx.scale(iconScale, iconScale);
    ctx.strokeStyle = active ? "#EAF2FF" : "#D6E4FF";
    ctx.lineWidth = TITLE_GLYPH_LINE_WIDTH;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(tagOpenBtnIconPath());
    ctx.restore();
}

const VUE_TITLE_NODE_SELECTOR = '.lg-node[data-node-type="TagSelector"]';
const VUE_TITLE_ACTIONS_SELECTOR = '[data-zhiai-tag-title-actions]';
let mountVueTitleActions = null;
let vueTitleObserver = null;
let vueTitleScanFrame = 0;

function vueTitleNode(root) {
    const nodeId = root.dataset.nodeId;
    return app.graph?._nodes?.find(node => String(node.id) === String(nodeId)) ?? null;
}

function scanVueTitleActions() {
    vueTitleScanFrame = 0;
    if (!mountVueTitleActions) return;
    for (const root of document.querySelectorAll(VUE_TITLE_NODE_SELECTOR)) {
        const node = vueTitleNode(root);
        if (node) mountVueTitleActions(root, node);
    }
}

function scheduleVueTitleActionsScan() {
    if (vueTitleScanFrame) return;
    vueTitleScanFrame = requestAnimationFrame(scanVueTitleActions);
}

function ensureVueTitleActionsObserver() {
    if (vueTitleObserver || !document.body) return;
    vueTitleObserver = new MutationObserver(mutations => {
        let shouldScan = false;
        for (const mutation of mutations) {
            if (mutation.type === 'attributes') {
                shouldScan = true;
                break;
            }
            if (mutation.target instanceof Element && mutation.target.closest(VUE_TITLE_ACTIONS_SELECTOR)) continue;
            for (const added of mutation.addedNodes) {
                if (!(added instanceof Element)) continue;
                if (added.matches(VUE_TITLE_NODE_SELECTOR)
                    || added.closest(VUE_TITLE_NODE_SELECTOR)
                    || added.querySelector(VUE_TITLE_NODE_SELECTOR)) {
                    shouldScan = true;
                    break;
                }
            }
            if (shouldScan) break;
        }
        if (shouldScan) scheduleVueTitleActionsScan();
    });
    vueTitleObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-collapsed', 'style']
    });
    window.addEventListener('resize', scheduleVueTitleActionsScan, { passive: true });
    if (document.fonts?.ready?.then) document.fonts.ready.then(() => scheduleVueTitleActionsScan()).catch(() => {});
    scheduleVueTitleActionsScan();
}

function createVueTitleCanvasButton({ name, logicalWidth, logicalHeight, cssWidth, cssHeight, label, draw, onClick, tooltip, bleed = 0 }) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.zhiaiTagTitleButton = name;
    button.setAttribute('aria-label', label);
    button.style.cssText = `appearance:none;-webkit-appearance:none;position:relative;overflow:visible;display:block;flex:0 0 auto;box-sizing:border-box;width:${cssWidth}px;height:${cssHeight}px;min-width:0;min-height:0;margin:0;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none;outline:none;line-height:0;cursor:pointer;`;

    const canvasCssWidth = cssWidth + bleed * 2;
    const canvasCssHeight = cssHeight + bleed * 2;
    const canvas = document.createElement('canvas');
    canvas.style.cssText = `position:absolute;left:${-bleed}px;top:${-bleed}px;display:block;width:${canvasCssWidth}px;height:${canvasCssHeight}px;pointer-events:none;`;
    button.appendChild(canvas);

    let hovered = false;
    let lastHovered = null;
    const render = () => {
        const rect = button.getBoundingClientRect();
        const displayScale = rect.width > 0 && cssWidth > 0 ? rect.width / cssWidth : 1;
        const ratio = (window.devicePixelRatio || 1) * displayScale;
        const pixelWidth = Math.max(1, Math.round(canvasCssWidth * ratio));
        const pixelHeight = Math.max(1, Math.round(canvasCssHeight * ratio));
        if (canvas.width === pixelWidth && canvas.height === pixelHeight && lastHovered === hovered) return;
        if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
        if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
        const ctx = canvas.getContext('2d');
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(canvas.width / logicalWidth, 0, 0, canvas.height / logicalHeight, 0, 0);
        draw(ctx, hovered);
        lastHovered = hovered;
    };
    button._zhiaiRender = render;

    const stop = event => event.stopPropagation();
    button.addEventListener('pointerdown', stop);
    button.addEventListener('pointerup', stop);
    button.addEventListener('mousedown', stop);
    button.addEventListener('mouseup', stop);
    button.addEventListener('dblclick', event => {
        event.preventDefault();
        event.stopPropagation();
    });
    button.addEventListener('pointerenter', () => {
        hovered = true;
        render();
    });
    button.addEventListener('pointermove', event => {
        if (tooltip) titleTipHovered(true, tooltip(), event);
    });
    button.addEventListener('pointerleave', () => {
        hovered = false;
        render();
        hideTitleTip();
    });
    button.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        hideTitleTip();
        onClick(button, event);
    });
    render();
    return button;
}

function triggerTitleBtn(node, kind, anchorEl = null) {
    const widget = node.widgets?.find(w => w.name === "tag_edit");
    if (!widget) return;
    if (kind === "insert") showCustomTagInsertSelector(anchorEl || titleBtnAnchor(node, kind), widget, node);
    else toggleTagEditClear(node);
}

function applyInputBtnVisibility() {
    refreshTitleBtnSettings();
    for (const node of app.graph?._nodes ?? []) {
        if (node.comfyClass === "TagSelector") node.setDirtyCanvas?.(true, true);
    }
    app.graph?.setDirtyCanvas?.(true, true);
    scheduleVueTitleActionsScan();
}

app.registerExtension({
    name: "zhiai.TagSelector",
    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name === "TagSelector") {
            const iconSize = 24;
            const iconMargin = 4;
            let helpElement = null;
            let currentHelpLocale = null;
            let vueHelpNode = null;
            let vueHelpRoot = null;
            let vueHelpFrame = 0;

            const stopVueHelp = () => {
                if (vueHelpFrame) cancelAnimationFrame(vueHelpFrame);
                vueHelpFrame = 0;
                vueHelpNode = null;
                vueHelpRoot = null;
                if (helpElement) {
                    helpElement.remove();
                    helpElement = null;
                    currentHelpLocale = null;
                }
            };

            const updateVueHelp = () => {
                vueHelpFrame = 0;
                if (!vueHelpNode?._tagSelectorHelp || !vueHelpRoot?.isConnected) {
                    if (vueHelpNode && !vueHelpRoot?.isConnected) vueHelpNode._tagSelectorHelp = false;
                    stopVueHelp();
                    return;
                }
                const locale = getLocale();
                if (!helpElement) helpElement = createHelpPopup(getDescriptionHTML());
                if (currentHelpLocale !== locale) {
                    helpElement.querySelector('div').innerHTML = getDescriptionHTML();
                    currentHelpLocale = locale;
                }
                helpElement.style.position = 'fixed';
                const header = vueHelpRoot.querySelector('.lg-node-header') || vueHelpRoot;
                const rect = header.getBoundingClientRect();
                const preferredLeft = rect.right + 10;
                const fallbackLeft = rect.left - helpElement.offsetWidth - 10;
                const left = Math.max(8, Math.min(
                    preferredLeft + helpElement.offsetWidth <= window.innerWidth - 8 ? preferredLeft : fallbackLeft,
                    window.innerWidth - helpElement.offsetWidth - 8
                ));
                const top = Math.max(8, Math.min(rect.top - 32, window.innerHeight - helpElement.offsetHeight - 8));
                helpElement.style.left = `${left}px`;
                helpElement.style.top = `${top}px`;
                vueHelpFrame = requestAnimationFrame(updateVueHelp);
            };

            const toggleVueHelp = (node, root) => {
                node._tagSelectorHelp = !node._tagSelectorHelp;
                if (node._tagSelectorHelp) {
                    if (vueHelpNode && vueHelpNode !== node) {
                        const previousNode = vueHelpNode;
                        const previousRoot = vueHelpRoot;
                        previousNode._tagSelectorHelp = false;
                        if (previousRoot?.isConnected) mountVueTitleActions?.(previousRoot, previousNode);
                    }
                    vueHelpNode = node;
                    vueHelpRoot = root;
                } else if (vueHelpNode === node) {
                    vueHelpNode = null;
                    vueHelpRoot = null;
                }
                if (vueHelpFrame) cancelAnimationFrame(vueHelpFrame);
                vueHelpFrame = 0;
                updateVueHelp();
            };

            mountVueTitleActions = (root, node) => {
                const row = root.querySelector('[data-part="node-header-row"]');
                if (!row) return;
                const existing = row.querySelector(VUE_TITLE_ACTIONS_SELECTOR);
                if (node.flags?.collapsed || root.hasAttribute('data-collapsed')) {
                    existing?.remove();
                    if (vueHelpNode === node) {
                        node._tagSelectorHelp = false;
                        updateVueHelp();
                    }
                    return;
                }

                const kinds = titleBtnKinds();
                const signature = JSON.stringify([
                    getLocale(),
                    kinds,
                    node._lastClearedTagEdit !== undefined,
                    !!node._tagSelectorHelp,
                    Math.round(node.size[0]),
                    Math.round(tagOpenBtnTextWidth() * 100)
                ]);
                if (existing?._zhiaiNode === node && existing?._zhiaiSignature === signature) {
                    existing.querySelectorAll('button').forEach(button => button._zhiaiRender?.());
                    return;
                }
                existing?.remove();

                const container = document.createElement('div');
                container.dataset.zhiaiTagTitleActions = '';
                container._zhiaiNode = node;
                container._zhiaiSignature = signature;
                container.style.cssText = 'position:relative;z-index:40;display:flex;align-items:center;justify-content:flex-end;gap:4px;flex:0 0 auto;margin:0 10px 0 4px;line-height:0;';

                const openRect = tagOpenBtnRect(node);
                const openBleed = 1;
                const openButton = createVueTitleCanvasButton({
                    name: 'open',
                    logicalWidth: openRect.width + openBleed * 2,
                    logicalHeight: openRect.height + openBleed * 2,
                    cssWidth: openRect.width,
                    cssHeight: openRect.height,
                    bleed: openBleed,
                    label: $t('openTagSelector'),
                    draw: (ctx, active) => {
                        ctx.save();
                        ctx.translate(openBleed, openBleed);
                        drawTagOpenBtn(ctx, node, active, { left: 0, top: 0, width: openRect.width, height: openRect.height });
                        ctx.restore();
                    },
                    onClick: () => openTagSelector(node)
                });
                openButton.style.marginRight = '4px';
                container.appendChild(openButton);

                kinds.forEach(kind => {
                    const drawKind = kind === 'clear' && node._lastClearedTagEdit !== undefined ? 'restore' : kind;
                    container.appendChild(createVueTitleCanvasButton({
                        name: drawKind,
                        logicalWidth: 32,
                        logicalHeight: 32,
                        cssWidth: TITLE_BTN_SIZE,
                        cssHeight: TITLE_BTN_SIZE,
                        label: titleBtnTip(node, kind),
                        draw: (ctx, active) => drawTitleBtn(ctx, drawKind, active),
                        tooltip: () => titleBtnTip(node, kind),
                        onClick: button => {
                            triggerTitleBtn(node, kind, button);
                            if (kind === 'clear') mountVueTitleActions?.(root, node);
                        }
                    }));
                });

                container.appendChild(createVueTitleCanvasButton({
                    name: 'help',
                    logicalWidth: 32,
                    logicalHeight: 32,
                    cssWidth: iconSize,
                    cssHeight: iconSize,
                    label: getLocale() === 'zh' ? '节点帮助' : 'Node help',
                    draw: (ctx, active) => drawNodeHelpButton(ctx, active || !!node._tagSelectorHelp),
                    tooltip: () => getLocale() === 'zh' ? '节点帮助' : 'Node help',
                    onClick: () => {
                        toggleVueHelp(node, root);
                        mountVueTitleActions?.(root, node);
                    }
                }));
                row.appendChild(container);
                container.querySelectorAll('button').forEach(button => button._zhiaiRender?.());
            };
            ensureVueTitleActionsObserver();

            const onDrawForeground = nodeType.prototype.onDrawForeground;
            nodeType.prototype.onDrawForeground = function (ctx) {
                const r = onDrawForeground ? onDrawForeground.apply(this, arguments) : undefined;
                if (this.flags.collapsed) return r;

                const currentLocale = getLocale();

                if (this._tagSelectorHelp && helpElement === null) {
                    currentHelpLocale = currentLocale;
                    helpElement = createHelpPopup(getDescriptionHTML());
                }
                else if (!this._tagSelectorHelp && helpElement !== null) {
                    helpElement.remove();
                    helpElement = null;
                    currentHelpLocale = null;
                }
                else if (this._tagSelectorHelp && helpElement !== null && currentHelpLocale !== currentLocale) {
                    helpElement.querySelector('div').innerHTML = getDescriptionHTML();
                    currentHelpLocale = currentLocale;
                }

                if (this._tagSelectorHelp && helpElement !== null) {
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

                ctx.save();
                const kinds = titleBtnKinds();
                for (let i = 0; i < kinds.length; i++) {
                    const kind = kinds[i] === "clear" && this._lastClearedTagEdit !== undefined ? "restore" : kinds[i];
                    ctx.save();
                    ctx.translate(titleBtnLeft(this, i, kinds.length), titleBtnTop());
                    ctx.scale(TITLE_BTN_SIZE / 32, TITLE_BTN_SIZE / 32);
                    drawTitleBtn(ctx, kind, this._tagTitleHovered === kinds[i]);
                    ctx.restore();
                }

                drawTagOpenBtn(ctx, this, !!this._tagOpenBtnHovered);

                const x = this.size[0] - iconSize - iconMargin;
                const y = -LiteGraph.NODE_TITLE_HEIGHT + (LiteGraph.NODE_TITLE_HEIGHT - iconSize) / 2;
                const helpActive = !!(this._tagSelectorHelp || this._tagSelectorHelpHovered);

                ctx.save();
                ctx.translate(x, y);
                ctx.scale(iconSize / 32, iconSize / 32);
                drawNodeHelpButton(ctx, helpActive);
                
                ctx.restore();
                ctx.restore();
                return r;
            };

            const mouseDown = nodeType.prototype.onMouseDown;
            nodeType.prototype.onMouseDown = function (e, localPos, canvas) {
                const r = mouseDown ? mouseDown.apply(this, arguments) : undefined;
                if (hitTagOpenBtn(this, localPos)) {
                    openTagSelector(this);
                    return true;
                }
                const btnKind = hitTitleBtn(this, localPos);
                if (btnKind) {
                    hideTitleTip();
                    triggerTitleBtn(this, btnKind);
                    return true;
                }
                const iconX = this.size[0] - iconSize - iconMargin;
                const iconY = -LiteGraph.NODE_TITLE_HEIGHT + (LiteGraph.NODE_TITLE_HEIGHT - iconSize) / 2;
                if (
                    localPos[0] > iconX &&
                    localPos[0] < iconX + iconSize &&
                    localPos[1] > iconY &&
                    localPos[1] < iconY + iconSize
                ) {
                    this._tagSelectorHelp = !this._tagSelectorHelp;
                    return true;
                }
                return r;
            };

            const mouseMove = nodeType.prototype.onMouseMove;
            nodeType.prototype.onMouseMove = function (e, localPos, canvas) {
                const r = mouseMove ? mouseMove.apply(this, arguments) : undefined;
                const openHovered = hitTagOpenBtn(this, localPos);
                if (openHovered !== this._tagOpenBtnHovered) {
                    this._tagOpenBtnHovered = openHovered;
                    this.setDirtyCanvas(true, true);
                }
                const btnKind = hitTitleBtn(this, localPos);
                if (btnKind !== this._tagTitleHovered) {
                    this._tagTitleHovered = btnKind;
                    this.setDirtyCanvas(true, true);
                }
                const iconX = this.size[0] - iconSize - iconMargin;
                const iconY = -LiteGraph.NODE_TITLE_HEIGHT + (LiteGraph.NODE_TITLE_HEIGHT - iconSize) / 2;
                const hovered = !!localPos
                    && localPos[0] > iconX && localPos[0] < iconX + iconSize
                    && localPos[1] > iconY && localPos[1] < iconY + iconSize;
                if (hovered !== this._tagSelectorHelpHovered) {
                    this._tagSelectorHelpHovered = hovered;
                    this.setDirtyCanvas(true, true);
                }
                if (hovered) titleTipHovered(true, getLocale() === "zh" ? "节点帮助" : "Node help", e);
                else if (btnKind) titleTipHovered(true, titleBtnTip(this, btnKind), e);
                else titleTipHovered(false, getLocale() === "zh" ? "节点帮助" : "Node help", e);
                return r;
            };

            const mouseLeave = nodeType.prototype.onMouseLeave;
            nodeType.prototype.onMouseLeave = function () {
                const r = mouseLeave ? mouseLeave.apply(this, arguments) : undefined;
                if (this._tagOpenBtnHovered || this._tagSelectorHelpHovered || this._tagTitleHovered) {
                    this._tagOpenBtnHovered = false;
                    this._tagSelectorHelpHovered = false;
                    this._tagTitleHovered = null;
                    this.setDirtyCanvas(true, true);
                }
                hideTitleTip();
                return r;
            };

            const onRemoved = nodeType.prototype.onRemoved;
            nodeType.prototype.onRemoved = function () {
                const r = onRemoved ? onRemoved.apply(this, []) : undefined;
                if (vueHelpNode === this) {
                    this._tagSelectorHelp = false;
                    stopVueHelp();
                }
                if (helpElement) {
                    helpElement.remove();
                    helpElement = null;
                    currentHelpLocale = null;
                }
                return r;
            };
        }
    },
    nodeCreated(node) {
        if (node.comfyClass === "TagSelector") {
            node._lastClearedTagEdit = undefined;
            node._tagOpenBtnHovered = false;
            node._tagTitleHovered = null;
            refreshTitleBtnSettings();
            preloadTagsData();
            scheduleVueTitleActionsScan();
        }
    }
});

let tagSelectorDialog = null;
let currentNode = null;
let tagsData = null;
let tagsDataPromise = null;
let tagsPreloadStarted = false;
let tagSelectorOpening = false;
let customTagCategories = [];
let currentPreviewImage = null;
let currentPreviewImageName = null;

const DEBUG = false;
const log = DEBUG ? console.log : () => {};
const warn = DEBUG ? console.warn : () => {};
const errorLog = DEBUG ? console.error : () => {};

const PerformanceUtils = {
    throttle(fn, limit = 100) {
        let inThrottle = false;
        let lastArgs = null;
        return function(...args) {
            if (!inThrottle) {
                fn.apply(this, args);
                inThrottle = true;
                setTimeout(() => {
                    inThrottle = false;
                    if (lastArgs) {
                        fn.apply(this, lastArgs);
                        lastArgs = null;
                    }
                }, limit);
            } else {
                lastArgs = args;
            }
        };
    },

    debounce(fn, wait = 100) {
        let timeoutId = null;
        return function(...args) {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => fn.apply(this, args), wait);
        };
    },

    requestAnimationFrameThrottle(fn) {
        let rafId = null;
        let lastArgs = null;
        return function(...args) {
            lastArgs = args;
            if (rafId === null) {
                rafId = requestAnimationFrame(() => {
                    fn.apply(this, lastArgs);
                    rafId = null;
                    lastArgs = null;
                });
            }
        };
    },

    createFragment() {
        return document.createDocumentFragment();
    },

    batchAppend(parent, children) {
        const fragment = this.createFragment();
        children.forEach(child => fragment.appendChild(child));
        parent.appendChild(fragment);
    },

    memoize(fn, resolver) {
        const cache = new Map();
        const memoized = function(...args) {
            const key = resolver ? resolver(...args) : JSON.stringify(args);
            if (cache.has(key)) {
                return cache.get(key);
            }
            const result = fn.apply(this, args);
            cache.set(key, result);
            return result;
        };
        memoized.cache = cache;
        return memoized;
    },

    weakMemoize(fn) {
        const cache = new WeakMap();
        return function(key, ...args) {
            if (cache.has(key)) {
                return cache.get(key);
            }
            const result = fn.call(this, key, ...args);
            cache.set(key, result);
            return result;
        };
    },

    createObjectPool(factory, reset, initialSize = 10) {
        const pool = [];
        for (let i = 0; i < initialSize; i++) {
            pool.push(factory());
        }
        return {
            acquire() {
                return pool.length > 0 ? pool.pop() : factory();
            },
            release(obj) {
                reset(obj);
                if (pool.length < initialSize * 2) {
                    pool.push(obj);
                }
            },
            getPoolSize() {
                return pool.length;
            }
        };
    }
};

const domCache = new Map();
const searchCache = new Map();
const MAX_CACHE_SIZE = 100;

function getCachedElement(selector, parent = document) {
    const cacheKey = `${parent === document ? 'doc' : parent.id || 'parent'}_${selector}`;
    if (domCache.has(cacheKey)) {
        const el = domCache.get(cacheKey);
        if (el && el.parentNode) {
            return el;
        }
        domCache.delete(cacheKey);
    }
    const el = parent.querySelector(selector);
    if (el) {
        if (domCache.size > MAX_CACHE_SIZE) {
            const firstKey = domCache.keys().next().value;
            domCache.delete(firstKey);
        }
        domCache.set(cacheKey, el);
    }
    return el;
}

function clearDomCache() {
    domCache.clear();
}

function clearSearchCache() {
    searchCache.clear();
}

const STYLES = {
    section: 'background: rgba(15,23,42,0.5); border: 1px solid rgba(59,130,246,0.3); border-radius: 8px; padding: 12px;',
    sectionBlue: 'background: rgba(37,99,235,0.1); border: 1px solid rgba(37,99,235,0.3); border-radius: 8px; padding: 12px;',
    titleH3: `color: #60a5fa; font-size: ${ZF.title}; font-weight: 600; margin: 0 0 8px 0;`,
    titleH4: 'color: ${color}; font-size: 14px; font-weight: 600; margin: 0 0 12px 0; padding-bottom: 8px; border-bottom: 1px solid ${color}30;',
    input: 'width: 60px; padding: 4px 6px; border: 1px solid rgba(59,130,246,0.4); border-radius: 4px; background: rgba(15,23,42,0.3); color: #e2e8f0; font-size: 12px;',
    label: 'color: #94a3b8; font-size: 12px;',
    textLight: 'color: #e2e8f0; font-size: 14px;'
};

function createSection(styleKey = 'section', className = '') {
    const section = document.createElement('div');
    if (className) section.classList.add(className);
    section.style.cssText = STYLES[styleKey] || STYLES.section;
    return section;
}

function createTitle(text, level = 'h3') {
    const title = document.createElement(level);
    title.textContent = text;
    title.style.cssText = level === 'h3' ? STYLES.titleH3 : STYLES.titleH4;
    return title;
}

function $tc(categoryName) {
    const locale = getLocale();
    return categoryTranslations[locale][categoryName] || categoryName;
}

function $tcReverse(englishCategoryName) {
    const locale = getLocale();
    if (locale !== 'en') return englishCategoryName;
    
    const enTranslations = categoryTranslations.en;
    for (const [chineseName, englishName] of Object.entries(enTranslations)) {
        if (englishName === englishCategoryName) {
            return chineseName;
        }
    }
    return englishCategoryName;
}

const ADULT_CATEGORY_SETTINGS = {
    '涩影湿.涩暗示': { enabled: true, weight: 2, count: 1 },
    '涩影湿.涩行为.行为类型': { enabled: true, weight: 3, count: 2 },
    '涩影湿.涩行为.身体部位': { enabled: true, weight: 2, count: 1 },
    '涩影湿.涩行为.道具与玩具': { enabled: true, weight: 1, count: 1 },
    '涩影湿.涩行为.束缚与调教': { enabled: true, weight: 1, count: 1 },
    '涩影湿.涩行为.特殊癖好与情境': { enabled: true, weight: 1, count: 1 },
    '涩影湿.涩行为.视觉风格与特定元素': { enabled: true, weight: 1, count: 1 },
    '涩影湿.涩行为.欲望表情': { enabled: true, weight: 2, count: 1 }
};

function normalizeAdultCategories(settings, overrides) {
    if (!settings) return;
    const source = overrides || settings.adultCategories || {};
    const adultCategories = {};
    Object.entries(ADULT_CATEGORY_SETTINGS).forEach(([path, defaults]) => {
        adultCategories[path] = { ...defaults, ...(source[path] || {}) };
    });
    settings.adultCategories = adultCategories;
}

function cloneAdultCategories() {
    return JSON.parse(JSON.stringify(ADULT_CATEGORY_SETTINGS));
}

function setAdultSectionEnabled(section, enabled) {
    section.style.opacity = enabled ? '1' : '0.45';
    section.querySelectorAll('input').forEach(input => {
        input.disabled = !enabled;
    });
}

function updateAdultSettingsState(root = document) {
    const enabled = randomSettings.includeNSFW === true;
    if (root.classList && root.classList.contains('adult-categories-section')) {
        setAdultSectionEnabled(root, enabled);
    }
    root.querySelectorAll('.adult-categories-section').forEach(section => {
        setAdultSectionEnabled(section, enabled);
    });
    root.querySelectorAll('.adult-category-item').forEach(item => {
        item.style.opacity = enabled ? '1' : '0.45';
        item.querySelectorAll('input').forEach(input => {
            input.disabled = !enabled;
        });
    });
}

const PRESET_KEY_MAP = {
    '自定义': 'customPreset',
    '人物肖像': 'portrait',
    '风景场景': 'landscape',
    '艺术创作': 'artCreation',
    '太空科幻': 'spaceSciFi',
    '中国风': 'chineseStyle',
    '科幻赛博': 'cyberpunk',
    '二次元动漫': 'anime',
    '游戏角色': 'gameCharacter',
    '玄幻修仙': 'fantasy',
    '艺术写真': 'artPhoto',
    '电影海报': 'moviePoster',
    '电商产品': 'ecommerce',
    '萌宠': 'cutePets'
};

let extractorSettings = {
    seed: -1,
    excluded: '',
    customPrompt: ''
};

let randomSettings = {
    categories: {
        '常规标签.画质': { enabled: true, weight: 2, count: 1 },
        '常规标签.摄影': { enabled: true, weight: 2, count: 1 },
        '常规标签.构图': { enabled: true, weight: 2, count: 1 },
        '常规标签.光影': { enabled: true, weight: 2, count: 1 },
        '艺术题材.艺术家风格': { enabled: true, weight: 1, count: 1 },
        '艺术题材.艺术流派': { enabled: true, weight: 1, count: 1 },
        '艺术题材.技法形式': { enabled: true, weight: 1, count: 1 },
        '艺术题材.媒介与效果': { enabled: true, weight: 1, count: 1 },
        '艺术题材.装饰图案': { enabled: true, weight: 1, count: 1 },
        '艺术题材.色彩与质感': { enabled: true, weight: 1, count: 1 },
        '人物类.角色.动漫角色': { enabled: true, weight: 2, count: 1 },
        '人物类.角色.游戏角色': { enabled: true, weight: 1, count: 1 },
        '人物类.角色.二次元虚拟偶像': { enabled: true, weight: 1, count: 1 },
        '人物类.角色.3D动画角色': { enabled: true, weight: 1, count: 1 },
        '人物类.外貌与特征': { enabled: true, weight: 2, count: 2 },
        '人物类.人设.职业': { enabled: true, weight: 1, count: 1 },
        '人物类.人设.性别/年龄': { enabled: true, weight: 1, count: 1 },
        '人物类.人设.胸部': { enabled: true, weight: 1, count: 1 },
        '人物类.人设.脸型': { enabled: true, weight: 1, count: 1 },
        '人物类.人设.鼻子': { enabled: true, weight: 1, count: 1 },
        '人物类.人设.嘴巴': { enabled: true, weight: 1, count: 1 },
        '人物类.人设.皮肤': { enabled: true, weight: 1, count: 1 },
        '人物类.人设.体型': { enabled: true, weight: 1, count: 1 },
        '人物类.人设.眉毛': { enabled: true, weight: 1, count: 1 },
        '人物类.人设.头发': { enabled: true, weight: 2, count: 1 },
        '人物类.人设.眼睛': { enabled: true, weight: 2, count: 1 },
        '人物类.人设.瞳孔': { enabled: true, weight: 1, count: 1 },
        '人物类.服饰': { enabled: true, weight: 2, count: 2 },
        '人物类.服饰.常服': { enabled: true, weight: 2, count: 1 },
        '人物类.服饰.泳装': { enabled: true, weight: 1, count: 1 },
        '人物类.服饰.运动装': { enabled: true, weight: 1, count: 1 },
        '人物类.服饰.内衣': { enabled: true, weight: 1, count: 1 },
        '人物类.服饰.配饰': { enabled: true, weight: 1, count: 1 },
        '人物类.服饰.鞋类': { enabled: true, weight: 1, count: 1 },
        '人物类.服饰.睡衣': { enabled: true, weight: 1, count: 1 },
        '人物类.服饰.帽子': { enabled: true, weight: 1, count: 1 },
        '人物类.服饰.制服COS': { enabled: true, weight: 1, count: 1 },
        '人物类.服饰.传统服饰': { enabled: true, weight: 1, count: 1 },
        '动作/表情.姿态动作': { enabled: true, weight: 2, count: 1 },
        '动作/表情.多人互动': { enabled: true, weight: 1, count: 1 },
        '动作/表情.手部': { enabled: true, weight: 1, count: 1 },
        '动作/表情.腿部': { enabled: true, weight: 1, count: 1 },
        '动作/表情.眼神': { enabled: true, weight: 1, count: 1 },
        '动作/表情.表情': { enabled: true, weight: 2, count: 1 },
        '动作/表情.嘴型': { enabled: true, weight: 1, count: 1 },
        '道具.翅膀': { enabled: true, weight: 1, count: 1 },
        '道具.尾巴': { enabled: true, weight: 1, count: 1 },
        '道具.耳朵': { enabled: true, weight: 1, count: 1 },
        '道具.角': { enabled: true, weight: 1, count: 1 },
        '场景类.光线环境': { enabled: true, weight: 2, count: 1 },
        '场景类.情感与氛围': { enabled: true, weight: 2, count: 1 },
        '场景类.背景环境': { enabled: true, weight: 1, count: 1 },
        '场景类.反射效果': { enabled: true, weight: 1, count: 1 },
        '场景类.室外': { enabled: true, weight: 2, count: 1 },
        '场景类.城市': { enabled: true, weight: 1, count: 1 },
        '场景类.建筑': { enabled: true, weight: 2, count: 1 },
        '场景类.室内装饰': { enabled: true, weight: 1, count: 1 },
        '场景类.自然景观': { enabled: true, weight: 2, count: 1 },
        '场景类.人造景观': { enabled: true, weight: 1, count: 1 },
        '动物生物.动物': { enabled: false, weight: 1, count: 1 },
        '动物生物.幻想生物': { enabled: false, weight: 1, count: 1 },
        '动物生物.行为动态': { enabled: false, weight: 1, count: 1 }
    },
    excludedCategories: ['自定义'],
    adultCategories: cloneAdultCategories(),
    includeNSFW: false,
    limitMode: 'fill',
    totalTagsRange: { min: 12, max: 20 },
    randomSource: 'regular'
};

const BASE_CATEGORIES = {
    '常规标签.画质': { enabled: true, weight: 1, count: 1 },
    '常规标签.摄影': { enabled: true, weight: 1, count: 1 },
    '常规标签.构图': { enabled: true, weight: 1, count: 1 },
    '常规标签.光影': { enabled: true, weight: 1, count: 1 },
    '艺术题材.艺术家风格': { enabled: true, weight: 1, count: 1 },
    '艺术题材.艺术流派': { enabled: true, weight: 1, count: 1 },
    '艺术题材.技法形式': { enabled: true, weight: 1, count: 1 },
    '艺术题材.媒介与效果': { enabled: true, weight: 1, count: 1 },
    '艺术题材.装饰图案': { enabled: true, weight: 1, count: 1 },
    '艺术题材.色彩与质感': { enabled: true, weight: 1, count: 1 },
    '人物类.角色.动漫角色': { enabled: true, weight: 1, count: 1 },
    '人物类.角色.游戏角色': { enabled: true, weight: 1, count: 1 },
    '人物类.角色.二次元虚拟偶像': { enabled: true, weight: 1, count: 1 },
    '人物类.角色.3D动画角色': { enabled: true, weight: 1, count: 1 },
    '人物类.外貌与特征': { enabled: true, weight: 1, count: 1 },
    '人物类.人设.职业': { enabled: true, weight: 1, count: 1 },
    '人物类.人设.性别/年龄': { enabled: true, weight: 1, count: 1 },
    '人物类.人设.胸部': { enabled: true, weight: 1, count: 1 },
    '人物类.人设.脸型': { enabled: true, weight: 1, count: 1 },
    '人物类.人设.鼻子': { enabled: true, weight: 1, count: 1 },
    '人物类.人设.嘴巴': { enabled: true, weight: 1, count: 1 },
    '人物类.人设.皮肤': { enabled: true, weight: 1, count: 1 },
    '人物类.人设.体型': { enabled: true, weight: 1, count: 1 },
    '人物类.人设.眉毛': { enabled: true, weight: 1, count: 1 },
    '人物类.人设.头发': { enabled: true, weight: 1, count: 1 },
    '人物类.人设.眼睛': { enabled: true, weight: 1, count: 1 },
    '人物类.人设.瞳孔': { enabled: true, weight: 1, count: 1 },
    '人物类.服饰': { enabled: true, weight: 1, count: 1 },
    '人物类.服饰.常服': { enabled: true, weight: 1, count: 1 },
    '人物类.服饰.泳装': { enabled: true, weight: 1, count: 1 },
    '人物类.服饰.运动装': { enabled: true, weight: 1, count: 1 },
    '人物类.服饰.内衣': { enabled: true, weight: 1, count: 1 },
    '人物类.服饰.配饰': { enabled: true, weight: 1, count: 1 },
    '人物类.服饰.鞋类': { enabled: true, weight: 1, count: 1 },
    '人物类.服饰.睡衣': { enabled: true, weight: 1, count: 1 },
    '人物类.服饰.帽子': { enabled: true, weight: 1, count: 1 },
    '人物类.服饰.制服COS': { enabled: true, weight: 1, count: 1 },
    '人物类.服饰.传统服饰': { enabled: true, weight: 1, count: 1 },
    '动作/表情.姿态动作': { enabled: true, weight: 1, count: 1 },
    '动作/表情.多人互动': { enabled: true, weight: 1, count: 1 },
    '动作/表情.手部': { enabled: true, weight: 1, count: 1 },
    '动作/表情.腿部': { enabled: true, weight: 1, count: 1 },
    '动作/表情.眼神': { enabled: true, weight: 1, count: 1 },
    '动作/表情.表情': { enabled: true, weight: 1, count: 1 },
    '动作/表情.嘴型': { enabled: true, weight: 1, count: 1 },
    '道具.翅膀': { enabled: true, weight: 1, count: 1 },
    '道具.尾巴': { enabled: true, weight: 1, count: 1 },
    '道具.耳朵': { enabled: true, weight: 1, count: 1 },
    '道具.角': { enabled: true, weight: 1, count: 1 },
    '场景类.光线环境': { enabled: true, weight: 1, count: 1 },
    '场景类.情感与氛围': { enabled: true, weight: 1, count: 1 },
    '场景类.背景环境': { enabled: true, weight: 1, count: 1 },
    '场景类.反射效果': { enabled: true, weight: 1, count: 1 },
    '场景类.室外': { enabled: true, weight: 1, count: 1 },
    '场景类.城市': { enabled: true, weight: 1, count: 1 },
    '场景类.建筑': { enabled: true, weight: 1, count: 1 },
    '场景类.室内装饰': { enabled: true, weight: 1, count: 1 },
    '场景类.自然景观': { enabled: true, weight: 1, count: 1 },
    '场景类.人造景观': { enabled: true, weight: 1, count: 1 },
    '动物生物.动物': { enabled: true, weight: 1, count: 1 },
    '动物生物.幻想生物': { enabled: true, weight: 1, count: 1 },
    '动物生物.行为动态': { enabled: true, weight: 1, count: 1 }
};

function makeCategories(overrides) {
    const categories = {};
    for (const [key, defaults] of Object.entries(BASE_CATEGORIES)) {
        categories[key] = { ...defaults, ...(overrides[key] || {}) };
    }
    return categories;
}

function resetRandomSettings() {
    randomSettings = {
        categories: makeCategories({
            '常规标签.画质': { weight: 2 },
            '常规标签.摄影': { weight: 2 },
            '常规标签.构图': { weight: 2 },
            '常规标签.光影': { weight: 2 },
            '人物类.角色.动漫角色': { weight: 2 },
            '人物类.外貌与特征': { weight: 2, count: 2 },
            '人物类.人设.头发': { weight: 2 },
            '人物类.人设.眼睛': { weight: 2 },
            '人物类.服饰': { weight: 2, count: 2 },
            '人物类.服饰.常服': { weight: 2 },
            '动作/表情.姿态动作': { weight: 2 },
            '动作/表情.表情': { weight: 2 },
            '场景类.光线环境': { weight: 2 },
            '场景类.情感与氛围': { weight: 2 },
            '场景类.室外': { weight: 2 },
            '场景类.建筑': { weight: 2 },
            '场景类.自然景观': { weight: 2 },
            '动物生物.动物': { enabled: false },
            '动物生物.幻想生物': { enabled: false },
            '动物生物.行为动态': { enabled: false }
        }),
        excludedCategories: ['自定义'],
        adultCategories: cloneAdultCategories(),
        includeNSFW: false,
        limitMode: 'fill',
        totalTagsRange: { min: 12, max: 20 },
        randomSource: 'regular'
    };
}

const randomPresets = {
    '自定义': {
        descriptionKey: 'descDefault',
        icon: '✏️',
        color: '#22c55e',
        settings: {
            categories: makeCategories({}),
            excludedCategories: ['自定义'],
            includeNSFW: false,
            totalTagsRange: { min: 15, max: 25 }
        }
    },
    '人物肖像': {
        descriptionKey: 'descPortrait',
        icon: '👤',
        color: '#1e40af',
        settings: {
            categories: makeCategories({
                '常规标签.画质': { weight: 5, count: 2 },
                '常规标签.摄影': { weight: 3 },
                '常规标签.构图': { weight: 3 },
                '常规标签.光影': { weight: 4 },
                '艺术题材.艺术家风格': { weight: 2 },
                '艺术题材.艺术流派': { enabled: false },
                '艺术题材.技法形式': { weight: 2 },
                '艺术题材.媒介与效果': { weight: 2 },
                '艺术题材.装饰图案': { enabled: false },
                '艺术题材.色彩与质感': { weight: 3 },
                '人物类.角色.动漫角色': { enabled: false },
                '人物类.角色.游戏角色': { enabled: false },
                '人物类.角色.二次元虚拟偶像': { enabled: false },
                '人物类.角色.3D动画角色': { enabled: false },
                '人物类.外貌与特征': { weight: 4, count: 3 },
                '人物类.人设.性别/年龄': { weight: 3 },
                '人物类.人设.胸部': { weight: 2 },
                '人物类.人设.脸型': { weight: 3 },
                '人物类.人设.鼻子': { weight: 2 },
                '人物类.人设.嘴巴': { weight: 3 },
                '人物类.人设.皮肤': { weight: 3 },
                '人物类.人设.体型': { weight: 2 },
                '人物类.人设.眉毛': { weight: 3 },
                '人物类.人设.头发': { weight: 4, count: 2 },
                '人物类.人设.眼睛': { weight: 4, count: 2 },
                '人物类.人设.瞳孔': { weight: 3 },
                '人物类.服饰': { weight: 2 },
                '人物类.服饰.常服': { weight: 2 },
                '人物类.服饰.泳装': { enabled: false },
                '人物类.服饰.运动装': { enabled: false },
                '人物类.服饰.内衣': { enabled: false },
                '人物类.服饰.配饰': { weight: 2 },
                '人物类.服饰.鞋类': { enabled: false },
                '人物类.服饰.睡衣': { enabled: false },
                '人物类.服饰.帽子': { weight: 2 },
                '人物类.服饰.制服COS': { enabled: false },
                '人物类.服饰.传统服饰': { weight: 2 },
                '动作/表情.姿态动作': { weight: 2 },
                '动作/表情.多人互动': { enabled: false },
                '动作/表情.手部': { weight: 2 },
                '动作/表情.腿部': { enabled: false },
                '动作/表情.眼神': { weight: 4 },
                '动作/表情.表情': { weight: 4 },
                '动作/表情.嘴型': { weight: 3 },
                '道具.翅膀': { enabled: false },
                '道具.尾巴': { enabled: false },
                '道具.耳朵': { enabled: false },
                '道具.角': { enabled: false },
                '场景类.光线环境': { weight: 4 },
                '场景类.情感与氛围': { weight: 3 },
                '场景类.背景环境': { weight: 2 },
                '场景类.反射效果': { weight: 2 },
                '场景类.室外': { enabled: false },
                '场景类.城市': { enabled: false },
                '场景类.建筑': { enabled: false },
                '场景类.室内装饰': { weight: 2 },
                '场景类.自然景观': { enabled: false },
                '场景类.人造景观': { enabled: false },
                '动物生物.动物': { enabled: false },
                '动物生物.幻想生物': { enabled: false },
                '动物生物.行为动态': { enabled: false }
            }),
            excludedCategories: ['自定义'],
            includeNSFW: false,
            totalTagsRange: { min: 12, max: 18 }
        }
    },
    '风景场景': {
        descriptionKey: 'descLandscape',
        icon: '🏞️',
        color: '#047857',
        settings: {
            categories: makeCategories({
                '常规标签.画质': { weight: 5, count: 2 },
                '常规标签.摄影': { weight: 3 },
                '常规标签.构图': { weight: 4 },
                '常规标签.光影': { weight: 4 },
                '艺术题材.艺术家风格': { weight: 2 },
                '艺术题材.艺术流派': { weight: 2 },
                '艺术题材.技法形式': { weight: 2 },
                '艺术题材.媒介与效果': { weight: 2 },
                '艺术题材.装饰图案': { enabled: false },
                '艺术题材.色彩与质感': { weight: 4 },
                '人物类.角色.动漫角色': { enabled: false },
                '人物类.角色.游戏角色': { enabled: false },
                '人物类.角色.二次元虚拟偶像': { enabled: false },
                '人物类.角色.3D动画角色': { enabled: false },
                '人物类.外貌与特征': { enabled: false },
                '人物类.人设.职业': { enabled: false },
                '人物类.人设.性别/年龄': { enabled: false },
                '人物类.人设.胸部': { enabled: false },
                '人物类.人设.脸型': { enabled: false },
                '人物类.人设.鼻子': { enabled: false },
                '人物类.人设.嘴巴': { enabled: false },
                '人物类.人设.皮肤': { enabled: false },
                '人物类.人设.体型': { enabled: false },
                '人物类.人设.眉毛': { enabled: false },
                '人物类.人设.头发': { enabled: false },
                '人物类.人设.眼睛': { enabled: false },
                '人物类.人设.瞳孔': { enabled: false },
                '人物类.服饰': { enabled: false },
                '人物类.服饰.常服': { enabled: false },
                '人物类.服饰.泳装': { enabled: false },
                '人物类.服饰.运动装': { enabled: false },
                '人物类.服饰.内衣': { enabled: false },
                '人物类.服饰.配饰': { enabled: false },
                '人物类.服饰.鞋类': { enabled: false },
                '人物类.服饰.睡衣': { enabled: false },
                '人物类.服饰.帽子': { enabled: false },
                '人物类.服饰.制服COS': { enabled: false },
                '人物类.服饰.传统服饰': { enabled: false },
                '动作/表情.姿态动作': { enabled: false },
                '动作/表情.多人互动': { enabled: false },
                '动作/表情.手部': { enabled: false },
                '动作/表情.腿部': { enabled: false },
                '动作/表情.眼神': { enabled: false },
                '动作/表情.表情': { enabled: false },
                '动作/表情.嘴型': { enabled: false },
                '道具.翅膀': { enabled: false },
                '道具.尾巴': { enabled: false },
                '道具.耳朵': { enabled: false },
                '道具.角': { enabled: false },
                '场景类.光线环境': { weight: 4 },
                '场景类.情感与氛围': { weight: 4 },
                '场景类.背景环境': { weight: 4 },
                '场景类.反射效果': { weight: 3 },
                '场景类.室外': { weight: 4 },
                '场景类.城市': { weight: 3 },
                '场景类.建筑': { weight: 4 },
                '场景类.室内装饰': { weight: 3 },
                '场景类.自然景观': { weight: 4, count: 2 },
                '场景类.人造景观': { weight: 3 },
                '动物生物.动物': { weight: 2 },
                '动物生物.幻想生物': { weight: 2 },
                '动物生物.行为动态': { weight: 2 }
            }),
            excludedCategories: ['自定义'],
            includeNSFW: false,
            totalTagsRange: { min: 14, max: 22 }
        }
    },
    '艺术创作': {
        descriptionKey: 'descArtCreation',
        icon: '🎨',
        color: '#f59e0b',
        settings: {
            categories: {
                '常规标签.画质': { enabled: true, weight: 4, count: 2 },
                '常规标签.摄影': { enabled: true, weight: 2, count: 1 },
                '常规标签.构图': { enabled: true, weight: 3, count: 1 },
                '常规标签.光影': { enabled: true, weight: 3, count: 1 },
                '艺术题材.艺术家风格': { enabled: true, weight: 4, count: 1 },
                '艺术题材.艺术流派': { enabled: true, weight: 4, count: 1 },
                '艺术题材.技法形式': { enabled: true, weight: 4, count: 1 },
                '艺术题材.媒介与效果': { enabled: true, weight: 3, count: 1 },
                '艺术题材.装饰图案': { enabled: true, weight: 3, count: 1 },
                '艺术题材.色彩与质感': { enabled: true, weight: 4, count: 1 },
                '人物类.角色.动漫角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.游戏角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.二次元虚拟偶像': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.3D动画角色': { enabled: false, weight: 1, count: 1 },
                '人物类.外貌与特征': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.职业': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.性别/年龄': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.胸部': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.脸型': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.鼻子': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.嘴巴': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.皮肤': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.体型': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.眉毛': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.头发': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.眼睛': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.瞳孔': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.常服': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.泳装': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.运动装': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.内衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.配饰': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.鞋类': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.睡衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.帽子': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.制服COS': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.传统服饰': { enabled: true, weight: 2, count: 1 },
                '动作/表情.姿态动作': { enabled: true, weight: 2, count: 1 },
                '动作/表情.多人互动': { enabled: false, weight: 1, count: 1 },
                '动作/表情.手部': { enabled: true, weight: 2, count: 1 },
                '动作/表情.腿部': { enabled: true, weight: 2, count: 1 },
                '动作/表情.眼神': { enabled: true, weight: 2, count: 1 },
                '动作/表情.表情': { enabled: true, weight: 2, count: 1 },
                '动作/表情.嘴型': { enabled: true, weight: 2, count: 1 },
                '道具.翅膀': { enabled: true, weight: 2, count: 1 },
                '道具.尾巴': { enabled: true, weight: 2, count: 1 },
                '道具.耳朵': { enabled: true, weight: 2, count: 1 },
                '道具.角': { enabled: true, weight: 2, count: 1 },
                '场景类.光线环境': { enabled: true, weight: 3, count: 1 },
                '场景类.情感与氛围': { enabled: true, weight: 4, count: 1 },
                '场景类.背景环境': { enabled: true, weight: 3, count: 1 },
                '场景类.反射效果': { enabled: true, weight: 2, count: 1 },
                '场景类.室外': { enabled: true, weight: 2, count: 1 },
                '场景类.城市': { enabled: true, weight: 2, count: 1 },
                '场景类.建筑': { enabled: true, weight: 2, count: 1 },
                '场景类.室内装饰': { enabled: true, weight: 2, count: 1 },
                '场景类.自然景观': { enabled: true, weight: 2, count: 1 },
                '场景类.人造景观': { enabled: true, weight: 2, count: 1 },
                '动物生物.动物': { enabled: true, weight: 2, count: 1 },
                '动物生物.幻想生物': { enabled: true, weight: 2, count: 1 },
                '动物生物.行为动态': { enabled: true, weight: 2, count: 1 }
            },
            excludedCategories: ['自定义'],
            includeNSFW: false,
            totalTagsRange: { min: 14, max: 22 }
        }
    },
    '太空科幻': {
        descriptionKey: 'descSpaceSciFi',
        icon: '🚀',
        color: '#0ea5e9',
        settings: {
            categories: {
                '常规标签.画质': { enabled: true, weight: 4, count: 2 },
                '常规标签.摄影': { enabled: true, weight: 3, count: 1 },
                '常规标签.构图': { enabled: true, weight: 3, count: 1 },
                '常规标签.光影': { enabled: true, weight: 4, count: 1 },
                '艺术题材.艺术家风格': { enabled: true, weight: 2, count: 1 },
                '艺术题材.艺术流派': { enabled: false, weight: 1, count: 1 },
                '艺术题材.技法形式': { enabled: true, weight: 2, count: 1 },
                '艺术题材.媒介与效果': { enabled: true, weight: 3, count: 1 },
                '艺术题材.装饰图案': { enabled: false, weight: 1, count: 1 },
                '艺术题材.色彩与质感': { enabled: true, weight: 3, count: 1 },
                '人物类.角色.动漫角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.游戏角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.二次元虚拟偶像': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.3D动画角色': { enabled: false, weight: 1, count: 1 },
                '人物类.外貌与特征': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.职业': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.性别/年龄': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.胸部': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.脸型': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.鼻子': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.嘴巴': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.皮肤': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.体型': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.眉毛': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.头发': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.眼睛': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.瞳孔': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰': { enabled: true, weight: 3, count: 1 },
                '人物类.服饰.常服': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.泳装': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.运动装': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.内衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.配饰': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.鞋类': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.睡衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.帽子': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.制服COS': { enabled: true, weight: 3, count: 1 },
                '人物类.服饰.传统服饰': { enabled: false, weight: 1, count: 1 },
                '动作/表情.姿态动作': { enabled: true, weight: 2, count: 1 },
                '动作/表情.多人互动': { enabled: false, weight: 1, count: 1 },
                '动作/表情.手部': { enabled: true, weight: 2, count: 1 },
                '动作/表情.腿部': { enabled: true, weight: 2, count: 1 },
                '动作/表情.眼神': { enabled: true, weight: 2, count: 1 },
                '动作/表情.表情': { enabled: true, weight: 2, count: 1 },
                '动作/表情.嘴型': { enabled: true, weight: 2, count: 1 },
                '道具.翅膀': { enabled: false, weight: 1, count: 1 },
                '道具.尾巴': { enabled: false, weight: 1, count: 1 },
                '道具.耳朵': { enabled: false, weight: 1, count: 1 },
                '道具.角': { enabled: false, weight: 1, count: 1 },
                '场景类.光线环境': { enabled: true, weight: 4, count: 1 },
                '场景类.情感与氛围': { enabled: true, weight: 3, count: 1 },
                '场景类.背景环境': { enabled: true, weight: 3, count: 1 },
                '场景类.反射效果': { enabled: true, weight: 2, count: 1 },
                '场景类.室外': { enabled: true, weight: 4, count: 1 },
                '场景类.城市': { enabled: false, weight: 1, count: 1 },
                '场景类.建筑': { enabled: true, weight: 3, count: 1 },
                '场景类.室内装饰': { enabled: true, weight: 3, count: 1 },
                '场景类.自然景观': { enabled: false, weight: 1, count: 1 },
                '场景类.人造景观': { enabled: true, weight: 4, count: 1 },
                '动物生物.动物': { enabled: false, weight: 1, count: 1 },
                '动物生物.幻想生物': { enabled: true, weight: 2, count: 1 },
                '动物生物.行为动态': { enabled: false, weight: 1, count: 1 }
            },
            excludedCategories: ['自定义'],
            includeNSFW: false,
            totalTagsRange: { min: 14, max: 22 }
        }
    },
    '中国风': {
        descriptionKey: 'descChineseStyle',
        icon: '🏮',
        color: '#dc2626',
        settings: {
            categories: {
                '常规标签.画质': { enabled: true, weight: 4, count: 2 },
                '常规标签.摄影': { enabled: true, weight: 3, count: 1 },
                '常规标签.构图': { enabled: true, weight: 3, count: 1 },
                '常规标签.光影': { enabled: true, weight: 3, count: 1 },
                '艺术题材.艺术家风格': { enabled: true, weight: 2, count: 1 },
                '艺术题材.艺术流派': { enabled: true, weight: 3, count: 1 },
                '艺术题材.技法形式': { enabled: true, weight: 3, count: 1 },
                '艺术题材.媒介与效果': { enabled: true, weight: 2, count: 1 },
                '艺术题材.装饰图案': { enabled: true, weight: 3, count: 1 },
                '艺术题材.色彩与质感': { enabled: true, weight: 3, count: 1 },
                '人物类.角色.动漫角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.游戏角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.二次元虚拟偶像': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.3D动画角色': { enabled: false, weight: 1, count: 1 },
                '人物类.外貌与特征': { enabled: true, weight: 3, count: 2 },
                '人物类.人设.职业': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.性别/年龄': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.胸部': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.脸型': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.鼻子': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.嘴巴': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.皮肤': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.体型': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.眉毛': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.头发': { enabled: true, weight: 4, count: 1 },
                '人物类.人设.眼睛': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.瞳孔': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰': { enabled: true, weight: 4, count: 2 },
                '人物类.服饰.常服': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.泳装': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.运动装': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.内衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.配饰': { enabled: true, weight: 3, count: 1 },
                '人物类.服饰.鞋类': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.睡衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.帽子': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.制服COS': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.传统服饰': { enabled: true, weight: 4, count: 2 },
                '动作/表情.姿态动作': { enabled: true, weight: 3, count: 1 },
                '动作/表情.多人互动': { enabled: false, weight: 1, count: 1 },
                '动作/表情.手部': { enabled: true, weight: 2, count: 1 },
                '动作/表情.腿部': { enabled: true, weight: 2, count: 1 },
                '动作/表情.眼神': { enabled: true, weight: 3, count: 1 },
                '动作/表情.表情': { enabled: true, weight: 3, count: 1 },
                '动作/表情.嘴型': { enabled: true, weight: 2, count: 1 },
                '道具.翅膀': { enabled: false, weight: 1, count: 1 },
                '道具.尾巴': { enabled: false, weight: 1, count: 1 },
                '道具.耳朵': { enabled: false, weight: 1, count: 1 },
                '道具.角': { enabled: false, weight: 1, count: 1 },
                '场景类.光线环境': { enabled: true, weight: 3, count: 1 },
                '场景类.情感与氛围': { enabled: true, weight: 4, count: 1 },
                '场景类.背景环境': { enabled: true, weight: 3, count: 1 },
                '场景类.反射效果': { enabled: true, weight: 2, count: 1 },
                '场景类.室外': { enabled: true, weight: 3, count: 1 },
                '场景类.城市': { enabled: false, weight: 1, count: 1 },
                '场景类.建筑': { enabled: true, weight: 3, count: 1 },
                '场景类.室内装饰': { enabled: true, weight: 3, count: 1 },
                '场景类.自然景观': { enabled: true, weight: 3, count: 1 },
                '场景类.人造景观': { enabled: true, weight: 2, count: 1 },
                '动物生物.动物': { enabled: false, weight: 1, count: 1 },
                '动物生物.幻想生物': { enabled: false, weight: 1, count: 1 },
                '动物生物.行为动态': { enabled: false, weight: 1, count: 1 }
            },
            excludedCategories: ['自定义'],
            includeNSFW: false,
            totalTagsRange: { min: 16, max: 24 }
        }
    },
    '科幻赛博': {
        descriptionKey: 'descCyberpunk',
        icon: '🤖',
        color: '#a855f7',
        settings: {
            categories: {
                '常规标签.画质': { enabled: true, weight: 3, count: 1 },
                '常规标签.摄影': { enabled: true, weight: 2, count: 1 },
                '常规标签.构图': { enabled: true, weight: 2, count: 1 },
                '常规标签.光影': { enabled: true, weight: 3, count: 1 },
                '艺术题材.艺术家风格': { enabled: true, weight: 1, count: 1 },
                '艺术题材.艺术流派': { enabled: true, weight: 1, count: 1 },
                '艺术题材.技法形式': { enabled: true, weight: 1, count: 1 },
                '艺术题材.媒介与效果': { enabled: true, weight: 2, count: 1 },
                '艺术题材.装饰图案': { enabled: false, weight: 1, count: 1 },
                '艺术题材.色彩与质感': { enabled: true, weight: 3, count: 1 },
                '人物类.角色.动漫角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.游戏角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.二次元虚拟偶像': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.3D动画角色': { enabled: false, weight: 1, count: 1 },
                '人物类.外貌与特征': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.职业': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.性别/年龄': { enabled: true, weight: 1, count: 1 },
                '人物类.人设.胸部': { enabled: true, weight: 1, count: 1 },
                '人物类.人设.脸型': { enabled: true, weight: 1, count: 1 },
                '人物类.人设.鼻子': { enabled: true, weight: 1, count: 1 },
                '人物类.人设.嘴巴': { enabled: true, weight: 1, count: 1 },
                '人物类.人设.皮肤': { enabled: true, weight: 1, count: 1 },
                '人物类.人设.体型': { enabled: true, weight: 1, count: 1 },
                '人物类.人设.眉毛': { enabled: true, weight: 1, count: 1 },
                '人物类.人设.头发': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.眼睛': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.瞳孔': { enabled: true, weight: 1, count: 1 },
                '人物类.服饰': { enabled: true, weight: 3, count: 2 },
                '人物类.服饰.常服': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.泳装': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.运动装': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.内衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.配饰': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.鞋类': { enabled: true, weight: 1, count: 1 },
                '人物类.服饰.睡衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.帽子': { enabled: true, weight: 1, count: 1 },
                '人物类.服饰.制服COS': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.传统服饰': { enabled: false, weight: 1, count: 1 },
                '动作/表情.姿态动作': { enabled: true, weight: 2, count: 1 },
                '动作/表情.多人互动': { enabled: false, weight: 1, count: 1 },
                '动作/表情.手部': { enabled: true, weight: 1, count: 1 },
                '动作/表情.腿部': { enabled: true, weight: 1, count: 1 },
                '动作/表情.眼神': { enabled: true, weight: 1, count: 1 },
                '动作/表情.表情': { enabled: true, weight: 1, count: 1 },
                '动作/表情.嘴型': { enabled: true, weight: 1, count: 1 },
                '道具.翅膀': { enabled: false, weight: 1, count: 1 },
                '道具.尾巴': { enabled: false, weight: 1, count: 1 },
                '道具.耳朵': { enabled: true, weight: 1, count: 1 },
                '道具.角': { enabled: false, weight: 1, count: 1 },
                '场景类.光线环境': { enabled: true, weight: 3, count: 1 },
                '场景类.情感与氛围': { enabled: true, weight: 3, count: 1 },
                '场景类.背景环境': { enabled: true, weight: 2, count: 1 },
                '场景类.反射效果': { enabled: true, weight: 2, count: 1 },
                '场景类.室外': { enabled: true, weight: 2, count: 1 },
                '场景类.城市': { enabled: true, weight: 3, count: 1 },
                '场景类.建筑': { enabled: true, weight: 2, count: 1 },
                '场景类.室内装饰': { enabled: true, weight: 1, count: 1 },
                '场景类.自然景观': { enabled: false, weight: 1, count: 1 },
                '场景类.人造景观': { enabled: true, weight: 2, count: 1 },
                '动物生物.动物': { enabled: false, weight: 1, count: 1 },
                '动物生物.幻想生物': { enabled: false, weight: 1, count: 1 },
                '动物生物.行为动态': { enabled: false, weight: 1, count: 1 }
            },
            excludedCategories: ['自定义'],
            includeNSFW: false,
            totalTagsRange: { min: 12, max: 20 }
        }
    },
    '二次元动漫': {
        descriptionKey: 'descAnime',
        icon: '🌸',
        color: '#0d9488',
        settings: {
            categories: {
                '常规标签.画质': { enabled: true, weight: 3, count: 1 },
                '常规标签.摄影': { enabled: true, weight: 2, count: 1 },
                '常规标签.构图': { enabled: true, weight: 2, count: 1 },
                '常规标签.光影': { enabled: true, weight: 2, count: 1 },
                '艺术题材.艺术家风格': { enabled: true, weight: 1, count: 1 },
                '艺术题材.艺术流派': { enabled: false, weight: 1, count: 1 },
                '艺术题材.技法形式': { enabled: true, weight: 2, count: 1 },
                '艺术题材.媒介与效果': { enabled: true, weight: 2, count: 1 },
                '艺术题材.装饰图案': { enabled: true, weight: 1, count: 1 },
                '艺术题材.色彩与质感': { enabled: true, weight: 2, count: 1 },
                '人物类.角色.动漫角色': { enabled: true, weight: 3, count: 2 },
                '人物类.角色.游戏角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.二次元虚拟偶像': { enabled: true, weight: 3, count: 1 },
                '人物类.角色.3D动画角色': { enabled: true, weight: 1, count: 1 },
                '人物类.外貌与特征': { enabled: true, weight: 2, count: 2 },
                '人物类.人设.职业': { enabled: true, weight: 1, count: 1 },
                '人物类.人设.性别/年龄': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.胸部': { enabled: true, weight: 1, count: 1 },
                '人物类.人设.脸型': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.鼻子': { enabled: true, weight: 1, count: 1 },
                '人物类.人设.嘴巴': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.皮肤': { enabled: true, weight: 1, count: 1 },
                '人物类.人设.体型': { enabled: true, weight: 1, count: 1 },
                '人物类.人设.眉毛': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.头发': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.眼睛': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.瞳孔': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰': { enabled: true, weight: 2, count: 2 },
                '人物类.服饰.常服': { enabled: true, weight: 1, count: 1 },
                '人物类.服饰.泳装': { enabled: true, weight: 1, count: 1 },
                '人物类.服饰.运动装': { enabled: true, weight: 1, count: 1 },
                '人物类.服饰.内衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.配饰': { enabled: true, weight: 1, count: 1 },
                '人物类.服饰.鞋类': { enabled: true, weight: 1, count: 1 },
                '人物类.服饰.睡衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.帽子': { enabled: true, weight: 1, count: 1 },
                '人物类.服饰.制服COS': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.传统服饰': { enabled: false, weight: 1, count: 1 },
                '动作/表情.姿态动作': { enabled: true, weight: 2, count: 1 },
                '动作/表情.多人互动': { enabled: false, weight: 1, count: 1 },
                '动作/表情.手部': { enabled: true, weight: 1, count: 1 },
                '动作/表情.腿部': { enabled: true, weight: 1, count: 1 },
                '动作/表情.眼神': { enabled: true, weight: 2, count: 1 },
                '动作/表情.表情': { enabled: true, weight: 3, count: 1 },
                '动作/表情.嘴型': { enabled: true, weight: 2, count: 1 },
                '道具.翅膀': { enabled: true, weight: 1, count: 1 },
                '道具.尾巴': { enabled: true, weight: 1, count: 1 },
                '道具.耳朵': { enabled: true, weight: 1, count: 1 },
                '道具.角': { enabled: true, weight: 1, count: 1 },
                '场景类.光线环境': { enabled: true, weight: 2, count: 1 },
                '场景类.情感与氛围': { enabled: true, weight: 2, count: 1 },
                '场景类.背景环境': { enabled: true, weight: 1, count: 1 },
                '场景类.反射效果': { enabled: false, weight: 1, count: 1 },
                '场景类.室外': { enabled: true, weight: 1, count: 1 },
                '场景类.城市': { enabled: true, weight: 1, count: 1 },
                '场景类.建筑': { enabled: true, weight: 1, count: 1 },
                '场景类.室内装饰': { enabled: true, weight: 1, count: 1 },
                '场景类.自然景观': { enabled: false, weight: 1, count: 1 },
                '场景类.人造景观': { enabled: true, weight: 1, count: 1 },
                '动物生物.动物': { enabled: false, weight: 1, count: 1 },
                '动物生物.幻想生物': { enabled: true, weight: 1, count: 1 },
                '动物生物.行为动态': { enabled: false, weight: 1, count: 1 }
            },
            excludedCategories: ['自定义'],
            includeNSFW: false,
            totalTagsRange: { min: 12, max: 20 }
        }
    },
    '游戏角色': {
        descriptionKey: 'descGameCharacter',
        icon: '🎮',
        color: '#6366f1',
        settings: {
            categories: {
                '常规标签.画质': { enabled: true, weight: 3, count: 1 },
                '常规标签.摄影': { enabled: true, weight: 3, count: 1 },
                '常规标签.构图': { enabled: true, weight: 2, count: 1 },
                '常规标签.光影': { enabled: true, weight: 3, count: 1 },
                '艺术题材.艺术家风格': { enabled: true, weight: 1, count: 1 },
                '艺术题材.艺术流派': { enabled: false, weight: 1, count: 1 },
                '艺术题材.技法形式': { enabled: true, weight: 2, count: 1 },
                '艺术题材.媒介与效果': { enabled: true, weight: 2, count: 1 },
                '艺术题材.装饰图案': { enabled: false, weight: 1, count: 1 },
                '艺术题材.色彩与质感': { enabled: true, weight: 3, count: 1 },
                '人物类.角色.动漫角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.游戏角色': { enabled: true, weight: 3, count: 2 },
                '人物类.角色.二次元虚拟偶像': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.3D动画角色': { enabled: true, weight: 2, count: 1 },
                '人物类.外貌与特征': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.职业': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.性别/年龄': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.胸部': { enabled: true, weight: 1, count: 1 },
                '人物类.人设.脸型': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.鼻子': { enabled: true, weight: 1, count: 1 },
                '人物类.人设.嘴巴': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.皮肤': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.体型': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.眉毛': { enabled: true, weight: 1, count: 1 },
                '人物类.人设.头发': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.眼睛': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.瞳孔': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰': { enabled: true, weight: 3, count: 2 },
                '人物类.服饰.常服': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.泳装': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.运动装': { enabled: true, weight: 1, count: 1 },
                '人物类.服饰.内衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.配饰': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.鞋类': { enabled: true, weight: 1, count: 1 },
                '人物类.服饰.睡衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.帽子': { enabled: true, weight: 1, count: 1 },
                '人物类.服饰.制服COS': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.传统服饰': { enabled: false, weight: 1, count: 1 },
                '动作/表情.姿态动作': { enabled: true, weight: 3, count: 1 },
                '动作/表情.多人互动': { enabled: true, weight: 1, count: 1 },
                '动作/表情.手部': { enabled: true, weight: 2, count: 1 },
                '动作/表情.腿部': { enabled: true, weight: 1, count: 1 },
                '动作/表情.眼神': { enabled: true, weight: 2, count: 1 },
                '动作/表情.表情': { enabled: true, weight: 2, count: 1 },
                '动作/表情.嘴型': { enabled: true, weight: 1, count: 1 },
                '道具.翅膀': { enabled: true, weight: 1, count: 1 },
                '道具.尾巴': { enabled: true, weight: 1, count: 1 },
                '道具.耳朵': { enabled: true, weight: 1, count: 1 },
                '道具.角': { enabled: true, weight: 1, count: 1 },
                '场景类.光线环境': { enabled: true, weight: 3, count: 1 },
                '场景类.情感与氛围': { enabled: true, weight: 2, count: 1 },
                '场景类.背景环境': { enabled: true, weight: 2, count: 1 },
                '场景类.反射效果': { enabled: true, weight: 2, count: 1 },
                '场景类.室外': { enabled: true, weight: 2, count: 1 },
                '场景类.城市': { enabled: true, weight: 1, count: 1 },
                '场景类.建筑': { enabled: true, weight: 1, count: 1 },
                '场景类.室内装饰': { enabled: true, weight: 1, count: 1 },
                '场景类.自然景观': { enabled: false, weight: 1, count: 1 },
                '场景类.人造景观': { enabled: true, weight: 2, count: 1 },
                '动物生物.动物': { enabled: false, weight: 1, count: 1 },
                '动物生物.幻想生物': { enabled: true, weight: 1, count: 1 },
                '动物生物.行为动态': { enabled: false, weight: 1, count: 1 }
            },
            excludedCategories: ['自定义'],
            includeNSFW: false,
            totalTagsRange: { min: 14, max: 22 }
        }
    },
    '玄幻修仙': {
        descriptionKey: 'descFantasy',
        icon: '🗡️',
        color: '#e11d48',
        settings: {
            categories: {
                '常规标签.画质': { enabled: true, weight: 4, count: 2 },
                '常规标签.摄影': { enabled: true, weight: 3, count: 1 },
                '常规标签.构图': { enabled: true, weight: 3, count: 1 },
                '常规标签.光影': { enabled: true, weight: 4, count: 1 },
                '艺术题材.艺术家风格': { enabled: true, weight: 2, count: 1 },
                '艺术题材.艺术流派': { enabled: true, weight: 3, count: 1 },
                '艺术题材.技法形式': { enabled: true, weight: 3, count: 1 },
                '艺术题材.媒介与效果': { enabled: true, weight: 2, count: 1 },
                '艺术题材.装饰图案': { enabled: true, weight: 3, count: 1 },
                '艺术题材.色彩与质感': { enabled: true, weight: 3, count: 1 },
                '人物类.角色.动漫角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.游戏角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.二次元虚拟偶像': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.3D动画角色': { enabled: false, weight: 1, count: 1 },
                '人物类.外貌与特征': { enabled: true, weight: 3, count: 2 },
                '人物类.人设.职业': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.性别/年龄': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.胸部': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.脸型': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.鼻子': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.嘴巴': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.皮肤': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.体型': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.眉毛': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.头发': { enabled: true, weight: 4, count: 1 },
                '人物类.人设.眼睛': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.瞳孔': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰': { enabled: true, weight: 4, count: 2 },
                '人物类.服饰.常服': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.泳装': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.运动装': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.内衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.配饰': { enabled: true, weight: 3, count: 1 },
                '人物类.服饰.鞋类': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.睡衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.帽子': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.制服COS': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.传统服饰': { enabled: true, weight: 4, count: 2 },
                '动作/表情.姿态动作': { enabled: true, weight: 4, count: 1 },
                '动作/表情.多人互动': { enabled: false, weight: 1, count: 1 },
                '动作/表情.手部': { enabled: true, weight: 3, count: 1 },
                '动作/表情.腿部': { enabled: true, weight: 2, count: 1 },
                '动作/表情.眼神': { enabled: true, weight: 3, count: 1 },
                '动作/表情.表情': { enabled: true, weight: 3, count: 1 },
                '动作/表情.嘴型': { enabled: true, weight: 2, count: 1 },
                '道具.翅膀': { enabled: false, weight: 1, count: 1 },
                '道具.尾巴': { enabled: false, weight: 1, count: 1 },
                '道具.耳朵': { enabled: false, weight: 1, count: 1 },
                '道具.角': { enabled: true, weight: 2, count: 1 },
                '场景类.光线环境': { enabled: true, weight: 4, count: 1 },
                '场景类.情感与氛围': { enabled: true, weight: 4, count: 1 },
                '场景类.背景环境': { enabled: true, weight: 3, count: 1 },
                '场景类.反射效果': { enabled: true, weight: 2, count: 1 },
                '场景类.室外': { enabled: true, weight: 4, count: 1 },
                '场景类.城市': { enabled: false, weight: 1, count: 1 },
                '场景类.建筑': { enabled: true, weight: 3, count: 1 },
                '场景类.室内装饰': { enabled: true, weight: 2, count: 1 },
                '场景类.自然景观': { enabled: true, weight: 3, count: 1 },
                '场景类.人造景观': { enabled: true, weight: 3, count: 1 },
                '动物生物.动物': { enabled: false, weight: 1, count: 1 },
                '动物生物.幻想生物': { enabled: true, weight: 3, count: 1 },
                '动物生物.行为动态': { enabled: true, weight: 2, count: 1 }
            },
            excludedCategories: ['自定义'],
            includeNSFW: false,
            totalTagsRange: { min: 16, max: 26 }
        }
    },
    '艺术写真': {
        descriptionKey: 'descArtPhoto',
        icon: '📸',
        color: '#1d4ed8',
        settings: {
            categories: {
                '常规标签.画质': { enabled: true, weight: 4, count: 2 },
                '常规标签.摄影': { enabled: true, weight: 4, count: 1 },
                '常规标签.构图': { enabled: true, weight: 4, count: 1 },
                '常规标签.光影': { enabled: true, weight: 4, count: 1 },
                '艺术题材.艺术家风格': { enabled: true, weight: 2, count: 1 },
                '艺术题材.艺术流派': { enabled: false, weight: 1, count: 1 },
                '艺术题材.技法形式': { enabled: true, weight: 2, count: 1 },
                '艺术题材.媒介与效果': { enabled: true, weight: 2, count: 1 },
                '艺术题材.装饰图案': { enabled: false, weight: 1, count: 1 },
                '艺术题材.色彩与质感': { enabled: true, weight: 3, count: 1 },
                '人物类.角色.动漫角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.游戏角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.二次元虚拟偶像': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.3D动画角色': { enabled: false, weight: 1, count: 1 },
                '人物类.外貌与特征': { enabled: true, weight: 4, count: 2 },
                '人物类.人设.职业': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.性别/年龄': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.胸部': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.脸型': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.鼻子': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.嘴巴': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.皮肤': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.体型': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.眉毛': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.头发': { enabled: true, weight: 4, count: 1 },
                '人物类.人设.眼睛': { enabled: true, weight: 4, count: 1 },
                '人物类.人设.瞳孔': { enabled: true, weight: 3, count: 1 },
                '人物类.服饰': { enabled: true, weight: 4, count: 2 },
                '人物类.服饰.常服': { enabled: true, weight: 3, count: 1 },
                '人物类.服饰.泳装': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.运动装': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.内衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.配饰': { enabled: true, weight: 3, count: 1 },
                '人物类.服饰.鞋类': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.睡衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.帽子': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.制服COS': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.传统服饰': { enabled: true, weight: 2, count: 1 },
                '动作/表情.姿态动作': { enabled: true, weight: 4, count: 1 },
                '动作/表情.多人互动': { enabled: false, weight: 1, count: 1 },
                '动作/表情.手部': { enabled: true, weight: 3, count: 1 },
                '动作/表情.腿部': { enabled: true, weight: 2, count: 1 },
                '动作/表情.眼神': { enabled: true, weight: 3, count: 1 },
                '动作/表情.表情': { enabled: true, weight: 4, count: 1 },
                '动作/表情.嘴型': { enabled: true, weight: 3, count: 1 },
                '道具.翅膀': { enabled: false, weight: 1, count: 1 },
                '道具.尾巴': { enabled: false, weight: 1, count: 1 },
                '道具.耳朵': { enabled: false, weight: 1, count: 1 },
                '道具.角': { enabled: false, weight: 1, count: 1 },
                '场景类.光线环境': { enabled: true, weight: 4, count: 1 },
                '场景类.情感与氛围': { enabled: true, weight: 3, count: 1 },
                '场景类.背景环境': { enabled: true, weight: 3, count: 1 },
                '场景类.反射效果': { enabled: true, weight: 3, count: 1 },
                '场景类.室外': { enabled: true, weight: 3, count: 1 },
                '场景类.城市': { enabled: true, weight: 2, count: 1 },
                '场景类.建筑': { enabled: true, weight: 2, count: 1 },
                '场景类.室内装饰': { enabled: true, weight: 3, count: 1 },
                '场景类.自然景观': { enabled: true, weight: 2, count: 1 },
                '场景类.人造景观': { enabled: true, weight: 2, count: 1 },
                '动物生物.动物': { enabled: false, weight: 1, count: 1 },
                '动物生物.幻想生物': { enabled: false, weight: 1, count: 1 },
                '动物生物.行为动态': { enabled: false, weight: 1, count: 1 }
            },
            excludedCategories: ['自定义'],
            includeNSFW: false,
            totalTagsRange: { min: 16, max: 24 }
        }
    },
    '电影海报': {
        descriptionKey: 'descMoviePoster',
        icon: '🎬',
        color: '#64748b',
        settings: {
            categories: {
                '常规标签.画质': { enabled: true, weight: 4, count: 2 },
                '常规标签.摄影': { enabled: true, weight: 4, count: 1 },
                '常规标签.构图': { enabled: true, weight: 4, count: 1 },
                '常规标签.光影': { enabled: true, weight: 4, count: 1 },
                '艺术题材.艺术家风格': { enabled: true, weight: 3, count: 1 },
                '艺术题材.艺术流派': { enabled: true, weight: 2, count: 1 },
                '艺术题材.技法形式': { enabled: true, weight: 3, count: 1 },
                '艺术题材.媒介与效果': { enabled: true, weight: 3, count: 1 },
                '艺术题材.装饰图案': { enabled: false, weight: 1, count: 1 },
                '艺术题材.色彩与质感': { enabled: true, weight: 4, count: 1 },
                '人物类.角色.动漫角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.游戏角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.二次元虚拟偶像': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.3D动画角色': { enabled: false, weight: 1, count: 1 },
                '人物类.外貌与特征': { enabled: true, weight: 4, count: 1 },
                '人物类.人设.职业': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.性别/年龄': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.胸部': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.脸型': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.鼻子': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.嘴巴': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.皮肤': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.体型': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.眉毛': { enabled: true, weight: 2, count: 1 },
                '人物类.人设.头发': { enabled: true, weight: 3, count: 1 },
                '人物类.人设.眼睛': { enabled: true, weight: 4, count: 1 },
                '人物类.人设.瞳孔': { enabled: true, weight: 3, count: 1 },
                '人物类.服饰': { enabled: true, weight: 4, count: 1 },
                '人物类.服饰.常服': { enabled: true, weight: 3, count: 1 },
                '人物类.服饰.泳装': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.运动装': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.内衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.配饰': { enabled: true, weight: 3, count: 1 },
                '人物类.服饰.鞋类': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.睡衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.帽子': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.制服COS': { enabled: true, weight: 3, count: 1 },
                '人物类.服饰.传统服饰': { enabled: true, weight: 3, count: 1 },
                '动作/表情.姿态动作': { enabled: true, weight: 4, count: 1 },
                '动作/表情.多人互动': { enabled: true, weight: 3, count: 1 },
                '动作/表情.手部': { enabled: true, weight: 3, count: 1 },
                '动作/表情.腿部': { enabled: true, weight: 2, count: 1 },
                '动作/表情.眼神': { enabled: true, weight: 4, count: 1 },
                '动作/表情.表情': { enabled: true, weight: 4, count: 1 },
                '动作/表情.嘴型': { enabled: true, weight: 3, count: 1 },
                '道具.翅膀': { enabled: false, weight: 1, count: 1 },
                '道具.尾巴': { enabled: false, weight: 1, count: 1 },
                '道具.耳朵': { enabled: false, weight: 1, count: 1 },
                '道具.角': { enabled: false, weight: 1, count: 1 },
                '场景类.光线环境': { enabled: true, weight: 4, count: 1 },
                '场景类.情感与氛围': { enabled: true, weight: 4, count: 1 },
                '场景类.背景环境': { enabled: true, weight: 4, count: 1 },
                '场景类.反射效果': { enabled: true, weight: 3, count: 1 },
                '场景类.室外': { enabled: true, weight: 4, count: 1 },
                '场景类.城市': { enabled: true, weight: 3, count: 1 },
                '场景类.建筑': { enabled: true, weight: 3, count: 1 },
                '场景类.室内装饰': { enabled: true, weight: 3, count: 1 },
                '场景类.自然景观': { enabled: true, weight: 3, count: 1 },
                '场景类.人造景观': { enabled: true, weight: 3, count: 1 },
                '动物生物.动物': { enabled: false, weight: 1, count: 1 },
                '动物生物.幻想生物': { enabled: false, weight: 1, count: 1 },
                '动物生物.行为动态': { enabled: false, weight: 1, count: 1 }
            },
            excludedCategories: ['自定义'],
            includeNSFW: false,
            totalTagsRange: { min: 18, max: 28 }
        }
    },
    '电商产品': {
        descriptionKey: 'descEcommerce',
        icon: '🛒',
        color: '#ca8a04',
        settings: {
            categories: {
                '常规标签.画质': { enabled: true, weight: 3, count: 1 },
                '常规标签.摄影': { enabled: true, weight: 3, count: 1 },
                '常规标签.构图': { enabled: true, weight: 3, count: 1 },
                '常规标签.光影': { enabled: true, weight: 2, count: 1 },
                '艺术题材.艺术家风格': { enabled: false, weight: 1, count: 1 },
                '艺术题材.艺术流派': { enabled: false, weight: 1, count: 1 },
                '艺术题材.技法形式': { enabled: false, weight: 1, count: 1 },
                '艺术题材.媒介与效果': { enabled: true, weight: 1, count: 1 },
                '艺术题材.装饰图案': { enabled: false, weight: 1, count: 1 },
                '艺术题材.色彩与质感': { enabled: true, weight: 2, count: 1 },
                '人物类.角色.动漫角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.游戏角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.二次元虚拟偶像': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.3D动画角色': { enabled: false, weight: 1, count: 1 },
                '人物类.外貌与特征': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.职业': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.性别/年龄': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.胸部': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.脸型': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.鼻子': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.嘴巴': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.皮肤': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.体型': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.眉毛': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.头发': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.眼睛': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.瞳孔': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.常服': { enabled: true, weight: 1, count: 1 },
                '人物类.服饰.泳装': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.运动装': { enabled: true, weight: 1, count: 1 },
                '人物类.服饰.内衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.配饰': { enabled: true, weight: 2, count: 1 },
                '人物类.服饰.鞋类': { enabled: true, weight: 1, count: 1 },
                '人物类.服饰.睡衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.帽子': { enabled: true, weight: 1, count: 1 },
                '人物类.服饰.制服COS': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.传统服饰': { enabled: false, weight: 1, count: 1 },
                '动作/表情.姿态动作': { enabled: true, weight: 1, count: 1 },
                '动作/表情.多人互动': { enabled: false, weight: 1, count: 1 },
                '动作/表情.手部': { enabled: true, weight: 1, count: 1 },
                '动作/表情.腿部': { enabled: false, weight: 1, count: 1 },
                '动作/表情.眼神': { enabled: false, weight: 1, count: 1 },
                '动作/表情.表情': { enabled: false, weight: 1, count: 1 },
                '动作/表情.嘴型': { enabled: false, weight: 1, count: 1 },
                '道具.翅膀': { enabled: false, weight: 1, count: 1 },
                '道具.尾巴': { enabled: false, weight: 1, count: 1 },
                '道具.耳朵': { enabled: false, weight: 1, count: 1 },
                '道具.角': { enabled: false, weight: 1, count: 1 },
                '场景类.光线环境': { enabled: true, weight: 2, count: 1 },
                '场景类.情感与氛围': { enabled: false, weight: 1, count: 1 },
                '场景类.背景环境': { enabled: true, weight: 2, count: 1 },
                '场景类.反射效果': { enabled: true, weight: 2, count: 1 },
                '场景类.室外': { enabled: false, weight: 1, count: 1 },
                '场景类.城市': { enabled: false, weight: 1, count: 1 },
                '场景类.建筑': { enabled: false, weight: 1, count: 1 },
                '场景类.室内装饰': { enabled: true, weight: 2, count: 1 },
                '场景类.自然景观': { enabled: false, weight: 1, count: 1 },
                '场景类.人造景观': { enabled: false, weight: 1, count: 1 },
                '动物生物.动物': { enabled: false, weight: 1, count: 1 },
                '动物生物.幻想生物': { enabled: false, weight: 1, count: 1 },
                '动物生物.行为动态': { enabled: false, weight: 1, count: 1 }
            },
            excludedCategories: ['自定义'],
            includeNSFW: false,
            totalTagsRange: { min: 10, max: 18 }
        }
    },
    '萌宠': {
        descriptionKey: 'descCutePets',
        icon: '🐾',
        color: '#be185d',
        settings: {
            categories: {
                '常规标签.画质': { enabled: true, weight: 3, count: 1 },
                '常规标签.摄影': { enabled: true, weight: 3, count: 1 },
                '常规标签.构图': { enabled: true, weight: 2, count: 1 },
                '常规标签.光影': { enabled: true, weight: 2, count: 1 },
                '艺术题材.艺术家风格': { enabled: false, weight: 1, count: 1 },
                '艺术题材.艺术流派': { enabled: false, weight: 1, count: 1 },
                '艺术题材.技法形式': { enabled: false, weight: 1, count: 1 },
                '艺术题材.媒介与效果': { enabled: true, weight: 1, count: 1 },
                '艺术题材.装饰图案': { enabled: false, weight: 1, count: 1 },
                '艺术题材.色彩与质感': { enabled: true, weight: 2, count: 1 },
                '人物类.角色.动漫角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.游戏角色': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.二次元虚拟偶像': { enabled: false, weight: 1, count: 1 },
                '人物类.角色.3D动画角色': { enabled: false, weight: 1, count: 1 },
                '人物类.外貌与特征': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.职业': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.性别/年龄': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.胸部': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.脸型': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.鼻子': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.嘴巴': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.皮肤': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.体型': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.眉毛': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.头发': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.眼睛': { enabled: false, weight: 1, count: 1 },
                '人物类.人设.瞳孔': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.常服': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.泳装': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.运动装': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.内衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.配饰': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.鞋类': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.睡衣': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.帽子': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.制服COS': { enabled: false, weight: 1, count: 1 },
                '人物类.服饰.传统服饰': { enabled: false, weight: 1, count: 1 },
                '动作/表情.姿态动作': { enabled: true, weight: 2, count: 1 },
                '动作/表情.多人互动': { enabled: false, weight: 1, count: 1 },
                '动作/表情.手部': { enabled: false, weight: 1, count: 1 },
                '动作/表情.腿部': { enabled: false, weight: 1, count: 1 },
                '动作/表情.眼神': { enabled: false, weight: 1, count: 1 },
                '动作/表情.表情': { enabled: true, weight: 2, count: 1 },
                '动作/表情.嘴型': { enabled: false, weight: 1, count: 1 },
                '道具.翅膀': { enabled: false, weight: 1, count: 1 },
                '道具.尾巴': { enabled: true, weight: 2, count: 1 },
                '道具.耳朵': { enabled: true, weight: 2, count: 1 },
                '道具.角': { enabled: false, weight: 1, count: 1 },
                '场景类.光线环境': { enabled: true, weight: 2, count: 1 },
                '场景类.情感与氛围': { enabled: true, weight: 3, count: 1 },
                '场景类.背景环境': { enabled: true, weight: 2, count: 1 },
                '场景类.反射效果': { enabled: true, weight: 1, count: 1 },
                '场景类.室外': { enabled: true, weight: 2, count: 1 },
                '场景类.城市': { enabled: false, weight: 1, count: 1 },
                '场景类.建筑': { enabled: false, weight: 1, count: 1 },
                '场景类.室内装饰': { enabled: true, weight: 2, count: 1 },
                '场景类.自然景观': { enabled: true, weight: 2, count: 1 },
                '场景类.人造景观': { enabled: false, weight: 1, count: 1 },
                '动物生物.动物': { enabled: true, weight: 3, count: 2 },
                '动物生物.幻想生物': { enabled: false, weight: 1, count: 1 },
                '动物生物.行为动态': { enabled: true, weight: 2, count: 1 }
            },
            excludedCategories: ['自定义'],
            includeNSFW: false,
            totalTagsRange: { min: 12, max: 20 }
        }
    }
};



function ensureTagsData() {
    if (tagsData) return Promise.resolve(tagsData);
    if (!tagsDataPromise) {
        tagsDataPromise = (async () => {
            await loadTagsData();
            await loadCustomTagCategories();
        })().finally(() => {
            tagsDataPromise = null;
        });
    }
    return tagsDataPromise.then(() => tagsData);
}

// 节点创建后空闲时预载标签数据，避免首次打开标签选择器时等待数据加载
function preloadTagsData() {
    if (tagsPreloadStarted || tagsData) return;
    tagsPreloadStarted = true;
    const start = () => {
        ensureTagsData().catch(() => {});
    };
    if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(start, { timeout: 2000 });
    } else {
        setTimeout(start, 600);
    }
}

function showTagSelectorLoading() {
    const dialog = tagSelectorDialog;
    if (!dialog || !dialog.tagContent) return;
    dialog.tagContent.innerHTML = '';
    const placeholder = DOM.div(`display: flex; align-items: center; justify-content: center; height: 100%; color: ${ZT.textDim}; font-size: ${ZF.label}; letter-spacing: 0.04em;`);
    placeholder.textContent = $t('loading');
    dialog.tagContent.appendChild(placeholder);
}

async function openTagSelector(node) {
    currentNode = node;

    if (!tagSelectorDialog) {
        createTagSelectorDialog();
    }

    tagSelectorDialog.style.display = 'block';
    tagSelectorDialog.classList.remove('zs-overlay-exit');
    tagSelectorDialog.classList.add('zs-overlay-enter');

    if (tagSelectorDialog.dialogElement) {
        tagSelectorDialog.dialogElement.classList.remove('zs-dialog-exit');
        tagSelectorDialog.dialogElement.classList.add('zs-dialog-enter');
    }

    if (tagSelectorDialog.keydownHandler) {

        document.removeEventListener('keydown', tagSelectorDialog.keydownHandler);
        document.addEventListener('keydown', tagSelectorDialog.keydownHandler);
    }

    if (tagSelectorOpening) return;
    tagSelectorOpening = true;

    try {
        if (!tagsData) {
            showTagSelectorLoading();
            await ensureTagsData();
            if (!tagsData || Object.keys(tagsData).length === 0) {
                tagSelectorDialog.tagContent.innerHTML = '';
            }
        }

        if (tagsData && Object.keys(tagsData).length > 0) {
            initializeCategoryList();
        }

        loadExistingTags();
        updateSelectedTags();

        requestAnimationFrame(refreshNavRowDividers);
    } finally {
        tagSelectorOpening = false;
    }
}

const inspirationSubCache = new Map();
const inspirationSubPromises = new Map();
const loadedInspirationSubs = new Set();

function isInspirationSubLoaded(name) {
    if (loadedInspirationSubs.has(name)) return true;
    return tagsData?.['灵感发现']?.[name] != null;
}

function mergeCachedInspirationData() {
    if (!tagsData || Object.keys(tagsData).length === 0) return;
    const inspiration = tagsData['灵感发现'] || {};
    Object.keys(inspiration).forEach((name) => {
        if (inspiration[name] != null) {
            inspirationSubCache.set(name, inspiration[name]);
            loadedInspirationSubs.add(name);
        }
    });
    inspirationSubCache.forEach((data, name) => {
        inspiration[name] = data;
    });
    tagsData['灵感发现'] = inspiration;
}

// 灵感发现分组体积很大，按分组懒加载，避免首屏加载全量数据
async function ensureInspirationSub(name) {
    if (!tagsData) {
        await ensureTagsData();
    }
    if (!tagsData) return false;
    if (isInspirationSubLoaded(name)) return true;

    let promise = inspirationSubPromises.get(name);
    if (!promise) {
        promise = (async () => {
            const response = await fetch(`/zhiai/tags/inspiration/${encodeURIComponent(name)}`);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const rawData = await response.json();
            const converted = convertTagsFormat(rawData);
            const subData = converted?.['灵感发现']?.[name] ?? [];
            if (!tagsData['灵感发现']) tagsData['灵感发现'] = {};
            tagsData['灵感发现'][name] = subData;
            inspirationSubCache.set(name, subData);
            loadedInspirationSubs.add(name);
            window.tagsData = tagsData;
            clearSearchCache();
        })().finally(() => {
            inspirationSubPromises.delete(name);
        });
        inspirationSubPromises.set(name, promise);
    }

    try {
        await promise;
    } catch (error) {
        console.error('Error loading inspiration group:', name, error);
        return false;
    }

    if (tagSelectorDialog && tagSelectorDialog.style.display === 'block') {
        updateCategoryRedDots();
    }
    return true;
}

async function loadTagsData() {
    try {
        const response = await fetch('/zhiai/tags');
        if (response.ok) {
            const rawData = await response.json();
            tagsData = convertTagsFormat(rawData);
            window.tagsData = tagsData; 
        } else {
            console.warn('Failed to load tags from server, using default data');
            tagsData = getDefaultTagsData();
            window.tagsData = tagsData; 
        }
    } catch (error) {
        console.error('Error loading tags:', error);
        tagsData = getDefaultTagsData();
        window.tagsData = tagsData;
    }
    clearSearchCache();
    clearTagsCache();
    mergeCachedInspirationData();
}

// 自定义标签变更后只刷新轻量的用户标签，避免重新拉取全量标签数据
async function refreshCustomTagsData() {
    if (!tagsData) {
        await ensureTagsData();
    }
    try {
        const response = await fetch('/zhiai/user_tags');
        if (!response.ok) return false;
        const rawData = await response.json();
        const converted = convertTagsFormat({ '自定义': { '我的标签': rawData || {} } });
        if (!tagsData) tagsData = {};
        tagsData['自定义'] = converted['自定义'];
        window.tagsData = tagsData;
        clearSearchCache();
        return true;
    } catch (error) {
        console.error('Error refreshing custom tags:', error);
        return false;
    }
}

async function loadCustomTagCategories() {
    try {
        const response = await fetch('/zhiai/user_tag_categories');
        if (response.ok) {
            customTagCategories = await response.json();
        } else {
            customTagCategories = [];
        }
    } catch (error) {
        console.error('Error loading custom tag categories:', error);
        customTagCategories = [];
    }
}

async function saveCustomTagCategories(categories) {
    try {
        const response = await fetch('/zhiai/user_tag_categories', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ categories })
        });
        if (response.ok) {
            customTagCategories = categories;
            return true;
        }
        return false;
    } catch (error) {
        console.error('Error saving custom tag categories:', error);
        return false;
    }
}

function convertTagsFormat(rawData) {
    const convertNode = (node, isCustomCategory = false) => {
        if (Array.isArray(node)) {
            return node;
        }
        if (node && typeof node === 'object') {
            
            if (isCustomCategory && node.hasOwnProperty('我的标签')) {
                const customTags = node['我的标签'];
                const result = {};
                for (const [tagName, tagData] of Object.entries(customTags)) {
                    
                    result[tagName] = {
                        display: tagName,
                        value: typeof tagData === 'string' ? tagData : (tagData.content || tagName)
                    };
                    if (typeof tagData === 'object' && tagData.category) {
                        result[tagName].category = tagData.category;
                    }
                }
                return { '我的标签': Object.values(result) };
            }
            
            const values = Object.values(node);
            const allString = values.every(v => typeof v === 'string');
            if (allString) {
                if (isCustomCategory) {
                    
                    return Object.entries(node).map(([tagName, tagData]) => {
                        const tagObj = {
                            display: tagName,
                            value: typeof tagData === 'string' ? tagData : (tagData.content || tagName)
                        };
                        if (typeof tagData === 'object' && tagData.category) {
                            tagObj.category = tagData.category;
                        }
                        return tagObj;
                    });
                }
                return Object.entries(node).map(([chineseName, englishValue]) => ({ display: chineseName, value: englishValue }));
            }
            const result = {};
            for (const [k, v] of Object.entries(node)) {
                result[k] = convertNode(v, isCustomCategory);
            }
            return result;
        }
        return node;
    };
    const converted = {};
    for (const [mainCategory, subCategories] of Object.entries(rawData)) {
        const isCustom = mainCategory === '自定义';
        converted[mainCategory] = convertNode(subCategories, isCustom);
    }
    return converted;
}

function hasDeepNesting(obj) {
    for (const value of Object.values(obj)) {
        if (typeof value === 'object' && value !== null) {
            return true;
        }
    }
    return false;
}

function getDefaultTagsData() {
    return {};
}

const TARGET_RANGE_MIN = 1;
const TARGET_RANGE_MAX = 50;

function clampTargetRange(range) {
    const clamp = (value, fallback) => {
        const num = parseInt(value, 10);
        if (!Number.isFinite(num)) return fallback;
        return Math.max(TARGET_RANGE_MIN, Math.min(TARGET_RANGE_MAX, num));
    };
    let min = clamp(range?.min, 15);
    let max = clamp(range?.max, 25);
    if (min > max) [min, max] = [max, min];
    return { min, max };
}

function normalizeLimitMode(settings) {
    if (!settings) return 'fill';
    if (!['none', 'fill', 'exact'].includes(settings.limitMode)) {
        settings.limitMode = 'fill';
    }
    settings.totalTagsRange = clampTargetRange(settings.totalTagsRange);
    return settings.limitMode;
}

const INSPIRATION_SOURCE_PREFIX = 'inspiration.';
const RANDOM_SOURCE_REGULAR = 'regular';
const RANDOM_SOURCE_INSPIRATION = 'inspiration';
const RANDOM_SOURCE_EXTRACTOR = 'extractor';
const INSPIRATION_SOURCE_GROUPS = ['智爱', 'KOOK', '大呲花', '纯境', '涩境'];
const INSPIRATION_ADULT_SOURCE = `${INSPIRATION_SOURCE_PREFIX}涩境`;
function orderInspirationGroups(groups) {
    const rank = new Map(INSPIRATION_SOURCE_GROUPS.map((group, index) => [group, index]));
    return [...groups].sort((a, b) => (rank.get(a) ?? 999) - (rank.get(b) ?? 999));
}

let randomSourceDropdownRefresh = null;

function isInspirationSubgroupSource(source) {
    return typeof source === 'string'
        && source.startsWith(INSPIRATION_SOURCE_PREFIX)
        && source.length > INSPIRATION_SOURCE_PREFIX.length;
}

function isValidRandomSource(source) {
    return source === RANDOM_SOURCE_REGULAR
        || source === RANDOM_SOURCE_INSPIRATION
        || source === RANDOM_SOURCE_EXTRACTOR
        || isInspirationSubgroupSource(source);
}

function normalizeRandomSource(settings) {
    if (!settings) return RANDOM_SOURCE_REGULAR;
    if (!isValidRandomSource(settings.randomSource)) {
        settings.randomSource = RANDOM_SOURCE_REGULAR;
    } else if (settings.randomSource === INSPIRATION_ADULT_SOURCE
        && settings.includeNSFW !== true) {
        settings.randomSource = RANDOM_SOURCE_INSPIRATION;
    }
    return settings.randomSource;
}

function getRandomSourceGroups() {
    const groups = Object.keys(tagsData?.['灵感发现'] || {});
    return groups.length ? orderInspirationGroups(groups) : [...INSPIRATION_SOURCE_GROUPS];
}

async function loadRandomSettings() {
    try {
        const response = await fetch('/zhiai/random_settings');
        if (response.ok) {
            const data = await response.json();
            if (data) {
                randomSettings = { ...randomSettings, ...data };
                normalizeLimitMode(randomSettings);
                normalizeAdultCategories(randomSettings);
                normalizeRandomSource(randomSettings);
                log('Random settings loaded:', randomSettings);
            }
        }
    } catch (error) {
        warn('Failed to load random settings:', error);
    }
}

async function loadExtractorSettings() {
    try {
        const response = await fetch('/zhiai/extractor_settings');
        if (response.ok) {
            const data = await response.json();
            if (data) {
                extractorSettings = { ...extractorSettings, ...data };
            }
        }
    } catch (error) {}
}

async function saveExtractorSettings() {
    try {
        await fetch('/zhiai/extractor_settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ enabled: true, ...extractorSettings })
        });
    } catch (error) {}
}

async function requestCharacterPrompt(options = {}) {
    const seed = Number.isFinite(options.seed) ? options.seed : (extractorSettings.seed ?? -1);
    const excluded = options.excluded ?? extractorSettings.excluded ?? '';
    const customPrompt = options.customPrompt ?? extractorSettings.customPrompt ?? '';
    try {
        const response = await fetch('/zhiai/cosplay-prompt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ seed, excluded, custom_prompt: customPrompt })
        });
        const result = await response.json();
        return {
            success: !!(result && result.success),
            prompt: (result && result.prompt) || '',
            error: (result && result.error) || ''
        };
    } catch (error) {
        return { success: false, prompt: '', error: error.message };
    }
}

async function saveRandomSettings() {
    try {
        await fetch('/zhiai/random_settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(randomSettings)
        });
        log('Random settings saved');
    } catch (error) {
        errorLog('Failed to save random settings:', error);
    }
}

function isRandomCategoryActive(setting) {
    if (!setting || setting.enabled !== true) return false;
    const weight = Math.max(0, Math.min(10, Number(setting.weight) || 0));
    const count = Math.max(0, Math.min(10, parseInt(setting.count, 10) || 0));
    return weight > 0 && count > 0;
}

const INSPIRATION_ADULT_PATH = '灵感发现.涩境';
const INSPIRATION_GATED_PATHS = [INSPIRATION_ADULT_PATH];

function isInspirationAdultPath(path) {
    return INSPIRATION_GATED_PATHS.includes(path);
}

function isInspirationAdultBlocked(path) {
    if (!isInspirationAdultPath(path)) return false;
    return !adultContentEnabled || randomSettings.includeNSFW !== true;
}

function generateRegularRandomTags() {
    let generatedTags = [];
    const usedTags = new Set();

    let enabledCategories = Object.keys(randomSettings.categories).filter(
        categoryPath => randomSettings.categories[categoryPath].enabled
    );

    if (randomSettings.includeNSFW && adultContentEnabled) {
        enabledCategories.push(
            ...Object.keys(randomSettings.adultCategories || {}).filter(
                path => randomSettings.adultCategories[path].enabled
            )
        );
    }

    enabledCategories = enabledCategories.filter(path => !path.startsWith('灵感发现.'));

    if (enabledCategories.length === 0) {
        alert($t('noCategoriesEnabled'));
        return [];
    }

    enabledCategories.forEach(categoryPath => {
        const setting = randomSettings.categories[categoryPath]
            || randomSettings.adultCategories?.[categoryPath]
            || { weight: 3, count: 1 };
        const weight = Math.max(0, Math.min(10, Number(setting.weight) || 0));
        const count = Math.max(0, Math.min(10, parseInt(setting.count, 10) || 0));
        if (weight <= 0 || count <= 0) return;
        if (isInspirationAdultBlocked(categoryPath)) return;
        if (Math.random() >= weight / 10) return;

        const tags = getTagsFromCategoryPath(categoryPath);
        if (tags.length > 0) {
            const randomTags = getRandomTagsFromArray(tags, count);
            randomTags.forEach(tag => {
                const tagKey = tag.value || tag.display;
                if (!usedTags.has(tagKey)) {
                    usedTags.add(tagKey);
                    generatedTags.push(tag);
                }
            });
        }
    });

    const limitMode = normalizeLimitMode(randomSettings);
    if (limitMode !== 'none') {
        const { min, max } = randomSettings.totalTagsRange;
        const targetCount = Math.floor(Math.random() * (max - min + 1)) + min;

        if (generatedTags.length < targetCount) {
            const pool = getTagsFromEnabledCategories();
            const remainingTags = pool.filter(tag => {
                const tagKey = tag.value || tag.display;
                return !usedTags.has(tagKey);
            });

            const additionalCount = Math.min(targetCount - generatedTags.length, remainingTags.length);
            const additionalTags = getRandomTagsFromArray(remainingTags, additionalCount);

            additionalTags.forEach(tag => {
                const tagKey = tag.value || tag.display;
                usedTags.add(tagKey);
                generatedTags.push(tag);
            });
        } else if (limitMode === 'exact' && generatedTags.length > targetCount) {
            const indices = generatedTags.map((_, index) => index);
            for (let i = indices.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [indices[i], indices[j]] = [indices[j], indices[i]];
            }
            const keep = new Set(indices.slice(0, targetCount));
            generatedTags = generatedTags.filter((_, index) => keep.has(index));
        }

        showToast(
            $t('generatedCount').replace('{count}', generatedTags.length).replace('{min}', min).replace('{max}', max),
            'success'
        );
    }

    return generatedTags;
}

function applyGeneratedTagsToSelection(generatedTags) {
    if (!generatedTags.length) return;

    if (window.selectedTags) {
        window.selectedTags.clear();
    }

    generatedTags.forEach(tag => {
        const tagValue = tag.value || tag.display;
        if (window.selectedTags) {
            window.selectedTags.set(tagValue, 1.0);
        }
    });

    if (window.updateSelectedTags) {
        window.updateSelectedTags();
    }
    if (window.updateSelectedTagsOverview) {
        window.updateSelectedTagsOverview();
    }
    if (window.updateCategoryRedDots) {
        window.updateCategoryRedDots();
    }
}

function applyGeneratedPromptToSelection(prompt, displayName) {
    if (!prompt || !window.selectedTags) return;

    window.selectedTags.clear();
    selectedTagDisplays.clear();
    window.selectedTags.set(prompt, 1.0);
    if (displayName) selectedTagDisplays.set(prompt, displayName);

    if (window.updateSelectedTags) {
        window.updateSelectedTags();
    }
    if (window.updateSelectedTagsOverview) {
        window.updateSelectedTagsOverview();
    }
    if (window.updateCategoryRedDots) {
        window.updateCategoryRedDots();
    }
}

async function generateRandomCombination() {
    if (!window.tagsData) {
        alert($t('noTagsData'));
        return;
    }

    const source = normalizeRandomSource(randomSettings);

    if (source === RANDOM_SOURCE_EXTRACTOR) {
        showToast($t('characterFetching'), 'info', 2000);
        await loadExtractorSettings();
        const result = await requestCharacterPrompt();
        if (result && result.success && result.prompt) {
            applyGeneratedPromptToSelection(result.prompt, $t('randomSourceExtractor'));
            showToast($t('randomSourceApplied'), 'success');
        } else {
            showToast($t('characterFetchFailed') + ((result && result.error) || ''), 'error');
        }
        return;
    }

    if (source === RANDOM_SOURCE_INSPIRATION || isInspirationSubgroupSource(source)) {
        let requestedGroup = isInspirationSubgroupSource(source)
            ? source.slice(INSPIRATION_SOURCE_PREFIX.length)
            : null;
        if (requestedGroup && !getRandomSourceGroups().includes(requestedGroup)) {
            showToast($t('randomSourceInvalidFallback'), 'info');
            requestedGroup = null;
            randomSettings.randomSource = RANDOM_SOURCE_INSPIRATION;
            saveRandomSettings();
        }
        if (requestedGroup === '涩境' && randomSettings.includeNSFW !== true) {
            showToast($t('randomSourceAdultLocked'), 'error');
            return;
        }
        showToast($t('loading'), 'info', 1500);
        const groups = (requestedGroup
            ? [requestedGroup]
            : getRandomSourceGroups()
                .filter((group) => group !== '涩境' || randomSettings.includeNSFW === true))
            .sort(() => Math.random() - 0.5);

        for (const group of groups) {
            const ok = await ensureInspirationSub(group);
            if (!ok) continue;
            const items = tagsData?.['灵感发现']?.[group] || [];
            if (!items.length) continue;
            const picked = items[Math.floor(Math.random() * items.length)];
            const prompt = picked && (picked.value || picked.display);
            if (prompt) {
                applyGeneratedPromptToSelection(
                    prompt,
                    `${$t('randomSourceInspiration')} · ${$tc(group)}`
                );
                showToast($t('randomSourceApplied'), 'success');
                return;
            }
        }
        showToast($t('emptyCategoryTags'), 'error');
        return;
    }

    applyGeneratedTagsToSelection(generateRegularRandomTags());
}

function getTagsFromCategoryPath(categoryPath) {
    if (!window.tagsData) return [];
    
    if (tagsCache.has(categoryPath)) {
        return tagsCache.get(categoryPath);
    }
    
    const pathParts = categoryPath.split('.');
    let current = window.tagsData;
    
    for (const part of pathParts) {
        if (current && current[part]) {
            current = current[part];
        } else {
            return [];
        }
    }
    
    const tags = extractAllTagsFromObject(current);
    tagsCache.set(categoryPath, tags);
    return tags;
}

const clearTagsCache = () => tagsCache.clear();

function extractAllTagsFromObject(obj) {
    const tags = [];
    
    function extract(current, parentPath = '') {
        if (typeof current === 'object' && current !== null) {
            if (Array.isArray(current)) {
                current.forEach(tag => {
                    if (typeof tag === 'object' && tag.display && tag.value) {
                        tags.push(tag);
                    } else if (typeof tag === 'string') {
                        tags.push({ display: tag, value: tag });
                    }
                });
            } else {
                Object.entries(current).forEach(([key, value]) => {
                    const currentPath = parentPath ? `${parentPath}.${key}` : key;
                    
                    if (typeof value === 'string') {
                        tags.push({
                            display: key,
                            value: value,
                            category: parentPath || '未分类'
                        });
                    } else if (typeof value === 'object') {
                        extract(value, currentPath);
                    }
                });
            }
        }
    }
    
    extract(obj);
    return tags;
}

// 补足时只使用已启用分类（含成人开关开启后的成人分类）中的标签
function getTagsFromEnabledCategories() {
    if (!window.tagsData) return [];

    const paths = Object.keys(randomSettings.categories || {})
        .filter(path => isRandomCategoryActive(randomSettings.categories[path]))
        .filter(path => !path.startsWith('灵感发现.'))
        .filter(path => !isInspirationAdultBlocked(path));
    if (randomSettings.includeNSFW && adultContentEnabled) {
        paths.push(
            ...Object.keys(randomSettings.adultCategories || {})
                .filter(path => isRandomCategoryActive(randomSettings.adultCategories[path]))
        );
    }

    const seen = new Set();
    const tags = [];
    paths.forEach(path => {
        getTagsFromCategoryPath(path).forEach(tag => {
            const tagKey = tag.value || tag.display;
            if (!seen.has(tagKey)) {
                seen.add(tagKey);
                tags.push(tag);
            }
        });
    });
    return tags;
}

function getRandomTagsFromArray(tags, count) {
    if (tags.length === 0 || count <= 0) return [];
    
    const shuffled = [...tags];
    const n = shuffled.length;
    const resultCount = Math.min(count, n);
    
    for (let i = n - 1; i > n - 1 - resultCount; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    
    return shuffled.slice(n - resultCount);
}

function findTagsByCategory(categoryName) {
    const results = [];
    
    if (!tagsData) return results;
    
    const searchInObject = (obj, path = '') => {
        for (const [key, value] of Object.entries(obj)) {
            const currentPath = path ? `${path}.${key}` : key;
            
            if (key === categoryName || currentPath === categoryName) {
                if (Array.isArray(value)) {
                    results.push(...value);
                }
            }
            
            if (typeof value === 'object' && value !== null) {
                searchInObject(value, currentPath);
            }
        }
    };
    
    searchInObject(tagsData);
    return results;
}

function createTagSelectorDialog() {
    (function injectDialogAnimationStyle(){
        const styleId = 'zs-dialog-animation-style';
        if (!document.getElementById(styleId)) {
            const styleEl = document.createElement('style');
            styleEl.id = styleId;
            styleEl.textContent = `
                @keyframes zsDialogFadeIn {
                    from {
                        opacity: 0;
                    }
                    to {
                        opacity: 1;
                    }
                }
                @keyframes zsDialogSlideIn {
                    from {
                        opacity: 0;
                        transform: translateY(10px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
                @keyframes zsDialogFadeOut {
                    from {
                        opacity: 1;
                    }
                    to {
                        opacity: 0;
                    }
                }
                @keyframes zsDialogSlideOut {
                    from {
                        opacity: 1;
                        transform: translateY(0);
                    }
                    to {
                        opacity: 0;
                        transform: translateY(10px);
                    }
                }
                .zs-overlay-enter {
                    animation: zsDialogFadeIn ${ZM.base} ${ZM.easing} forwards;
                }
                .zs-overlay-exit {
                    animation: zsDialogFadeOut ${ZM.fast} ${ZM.easing} forwards;
                }
                .zs-dialog-enter {
                    animation: zsDialogSlideIn ${ZM.slow} ${ZM.easing} forwards;
                }
                .zs-dialog-exit {
                    animation: zsDialogSlideOut ${ZM.fast} ${ZM.easing} forwards;
                }
                @media (prefers-reduced-motion: reduce) {
                    .zs-overlay-enter, .zs-overlay-exit, .zs-dialog-enter, .zs-dialog-exit {
                        animation-duration: 1ms;
                    }
                }
                .zs-dialog button:focus-visible {
                    outline: 2px solid ${ZT.primaryLight};
                    outline-offset: 2px;
                }
                .zs-dialog button:disabled {
                    opacity: .55;
                    cursor: not-allowed;
                }
            `;
            document.head.appendChild(styleEl);
        }
    })();

    const overlay = DOM.div(`position: fixed; inset: 0; background: ${ZT.overlay}; z-index: 10000; display: none; backdrop-filter: ${ZS.blur.panel}; -webkit-backdrop-filter: ${ZS.blur.panel};`);
    overlay.addEventListener('contextmenu', (event) => event.preventDefault());

    const dialog = document.createElement('div');
    const screenHeight = window.innerHeight;
    const screenWidth = window.innerWidth;
    const dialogHeight = Math.min(screenHeight * 0.95, 1000);
    const dialogWidth = dialogHeight * (16 / 9);
    const aspectWidth = Math.min(dialogWidth, screenWidth * 0.95);
    const finalWidth = Math.min(RANDOM_DIALOG_WIDTH, screenWidth * 0.95);
    const finalHeight = aspectWidth * (9 / 16);
    const left = (screenWidth - finalWidth) / 2;
    const top = (screenHeight - finalHeight) / 2;

    dialog.style.cssText = `position: fixed; top: ${top}px; left: ${left}px; width: ${finalWidth}px; height: ${finalHeight}px; min-width: 800px; min-height: 600px; background: ${ZT.surfaceBand}, ${ZT.surface}; border: 1px solid ${ZT.line}; border-radius: ${ZR.lg}; box-shadow: ${ZS.shadow.panel}; z-index: 10001; display: flex; flex-direction: column; font-family: ${ZS.font}; font-size: ${ZF.body}; line-height: ${ZF.lhTight}; color: ${ZT.text}; overflow: hidden; backdrop-filter: ${ZS.blur.panel}; -webkit-backdrop-filter: ${ZS.blur.panel};`;
    dialog.classList.add('zs-dialog');

const header = DOM.div(`height: 38px; padding: 0 10px 0 12px; display: flex; align-items: center; justify-content: space-between; gap: 16px; background: transparent; border-bottom: 1px solid ${ZT.border}; border-radius: ${ZR.lg} ${ZR.lg} 0 0; user-select: none; flex-shrink: 0;`);

const title = DOM.el('span', `color: ${ZT.textBright}; font-size: ${ZF.title}; font-weight: 600; line-height: 1; display: flex; align-items: center; gap: 8px; white-space: nowrap;`);
    title.innerHTML = $t('tagSelectorTitle');

    const titleGroup = DOM.div(`display: flex; align-items: center; gap: 8px; flex-shrink: 0;`);
    const titleIcon = DOM.div(`width: 22px; height: 22px; border-radius: ${ZR.sm}; display: flex; align-items: center; justify-content: center; color: ${ZT.primaryLight}; background: ${ZT.glassSoft}; border: 1px solid ${ZT.border};`);
    titleIcon.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1"/></svg>';
    titleGroup.appendChild(titleIcon);
    titleGroup.appendChild(title);

    const closeBtn = document.createElement('button');
    closeBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display: block; pointer-events: none;"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;

    applyStyles(closeBtn, {
        ...commonStyles.button.base,
        ...commonStyles.button.danger,
        padding: '0',
        width: ZS.controlHeight,
        height: ZS.controlHeight,
        minWidth: ZS.controlHeight,
        borderRadius: ZR.sm,
        fontSize: ZF.title,
        fontWeight: '600',
        lineHeight: '1',
        verticalAlign: 'middle',
        position: 'relative',
        top: '0',
        margin: '0',
        transition: `background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing}, transform ${ZM.base} ${ZM.easing}`
    });
    
    const closeBtnNormalStyle = {
        ...commonStyles.button.danger
    };
    
    const closeBtnHoverStyle = {
        ...commonStyles.button.dangerHover
    };
    
    setupButtonHoverEffect(closeBtn, closeBtnNormalStyle, closeBtnHoverStyle);

    closeBtn.addEventListener('mouseenter', () => {
        closeBtn.style.transform = 'rotate(90deg)';
    });
    closeBtn.addEventListener('mouseleave', () => {
        closeBtn.style.transform = 'rotate(0deg)';
    });
    
    const closeDialog = () => {
        overlay.classList.remove('zs-overlay-enter');
        dialog.classList.remove('zs-dialog-enter');
        overlay.classList.add('zs-overlay-exit');
        dialog.classList.add('zs-dialog-exit');
        
        const handleAnimationEnd = () => {
            overlay.style.display = 'none';
            overlay.classList.remove('zs-overlay-exit');
            dialog.classList.remove('zs-dialog-exit');
            overlay.removeEventListener('animationend', handleAnimationEnd);
            dialog.removeEventListener('animationend', handleAnimationEnd);
        };
        
        overlay.addEventListener('animationend', handleAnimationEnd);
        dialog.addEventListener('animationend', handleAnimationEnd);

        if (tagSelectorDialog && tagSelectorDialog.keydownHandler) {
            document.removeEventListener('keydown', tagSelectorDialog.keydownHandler);
        }

        if (tagSelectorDialog && tagSelectorDialog.tagContent && tagSelectorDialog.tagContent._delegatedEvents) {
            const events = tagSelectorDialog.tagContent._delegatedEvents;
            tagSelectorDialog.tagContent.removeEventListener('mouseover', events.mouseover);
            tagSelectorDialog.tagContent.removeEventListener('mouseout', events.mouseout);
            tagSelectorDialog.tagContent.removeEventListener('click', events.click);
            tagSelectorDialog.tagContent._delegatedEvents = null;
        }

        clearTagTooltip();

        if (previewPopup && previewPopup.style.display === 'block') {
            previewPopup.style.display = 'none';

            enableMainUIInteraction();
        }

        const settingsPanel = document.getElementById('settings-dropdown-panel');
        if (settingsPanel) {
            settingsPanel.remove();
        }

        const categoryPanel = document.getElementById('category-dropdown-panel');
        if (categoryPanel) {
            setCategoryDropdownAnchorState(categoryPanel._anchorEl, false);
            categoryPanel.remove();
        }
    };
    
    closeBtn.onclick = closeDialog;

    const searchBoxContainer = DOM.div(`display: flex; align-items: center; justify-content: center; flex: 1; gap: 4px;`);

    const closeButtonContainer = DOM.div(`display: flex; align-items: center;`);

    const searchContainer = DOM.div(`display: flex; align-items: center; gap: 6px; height: 26px; background: ${ZT.glassSunken}; border: 1px solid ${ZT.border}; padding: 0 10px; border-radius: ${ZR.sm}; width: 240px; min-width: 240px; max-width: 240px; transition: border-color ${ZM.fast} ${ZM.easing}, background ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing};`);

    const iconWrapper = DOM.div(`width: 16px; height: 16px; display: flex; align-items: center; justify-content: center; pointer-events: none; color: ${ZT.textDim};`);
    iconWrapper.innerHTML = `
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
            <circle cx="11" cy="11" r="7"/>
            <line x1="16.2" y1="16.2" x2="21" y2="21"/>
        </svg>
    `;

    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.setAttribute('data-role', 'tag-search');
    searchInput.placeholder = $t('searchPlaceholder');
    searchInput.style.cssText = `flex: 1; background: transparent; border: none; outline: none; color: ${ZT.textBright}; font-family: ${ZS.font}; font-size: ${ZF.label}; width: 100%; min-width: 65px; font-weight: 500; height: ${ZS.controlHeight};`;

    (function injectTagSearchPlaceholderStyle(){
        const styleId = 'zs-tag-search-placeholder-style';
        if (!document.getElementById(styleId)) {
            const styleEl = document.createElement('style');
            styleEl.id = styleId;
            styleEl.textContent = `
                [data-role="tag-search"]::placeholder {
                    color: ${ZT.textFaint} !important;
                    opacity: 1;
                    font-weight: 500;
                    letter-spacing: 0.2px;
                    transition: opacity ${ZM.fast} ${ZM.easing};
                }
                [data-role="tag-search"].hide-placeholder::placeholder {
                    opacity: 0;
                }
            `;
            document.head.appendChild(styleEl);
        }
    })();
    const clearSearchBtn = document.createElement('button');
    clearSearchBtn.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="6.4" y1="6.4" x2="17.6" y2="17.6"/><line x1="17.6" y1="6.4" x2="6.4" y2="17.6"/></svg>';
    clearSearchBtn.title = $t('clearSearchTitle');

    applyStyles(clearSearchBtn, {
        ...commonStyles.button.base,
        background: ZT.errorSoft,
        borderColor: ZT.errorBorder,
        color: ZT.error,
        width: '18px',
        height: '18px',
        minWidth: '18px',
        borderRadius: ZR.sm,
        padding: '0',
        display: 'none',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: '1',
        fontWeight: '600',
        fontSize: ZF.micro,
        whiteSpace: 'nowrap'
    });

    const clearSearchBtnNormalStyle = {
        background: ZT.errorSoft,
        borderColor: ZT.errorBorder,
        color: ZT.error,
        transform: 'translateY(0)'
    };
    
    const clearSearchBtnHoverStyle = {
        background: ZT.errorSoftHover,
        borderColor: ZT.errorBorderHover,
        color: ZT.error,
        transform: 'translateY(0)'
    };
    
    setupButtonHoverEffect(clearSearchBtn, clearSearchBtnNormalStyle, clearSearchBtnHoverStyle);

    const scopeToggle = DOM.div(`display: flex; align-items: center; gap: 2px; padding: 2px; border-radius: ${ZR.sm}; background: ${ZT.glassSunken}; border: 1px solid ${ZT.border}; flex-shrink: 0;`);
    let searchScope = localStorage.getItem('zhiai_tag_search_scope') === 'group' ? 'group' : 'all';
    const scopeButtons = ['all', 'group'].map((scope) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = scope === 'all' ? $t('searchScopeAll') : $t('searchScopeGroup');
        btn.title = scope === 'all' ? $t('searchScopeAllTitle') : $t('searchScopeGroupTitle');
        btn.style.cssText = `border: none; background: transparent; color: ${ZT.textDim}; font-family: ${ZS.font}; font-size: ${ZF.micro}; font-weight: 600; height: 20px; padding: 0 6px; border-radius: calc(${ZR.sm} - 2px); cursor: pointer; transition: background ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing}; white-space: nowrap; line-height: 1;`;
        btn.onclick = (e) => {
            e.stopPropagation();
            if (searchScope === scope) return;
            searchScope = scope;
            localStorage.setItem('zhiai_tag_search_scope', scope);
            if (tagSelectorDialog) tagSelectorDialog.searchScope = scope;
            applyScopeUI();
            if (tagSelectorDialog && tagSelectorDialog.activeSearchQuery) {
                handleSearch(tagSelectorDialog.activeSearchQuery);
            }
        };
        scopeToggle.appendChild(btn);
        return { scope, btn };
    });
    function applyScopeUI() {
        scopeButtons.forEach(({ scope, btn }) => {
            const active = scope === searchScope;
            btn.style.background = active ? ZS.action.primary : 'transparent';
            btn.style.color = active ? '#fff' : ZT.textDim;
        });
    }
    applyScopeUI();

    searchContainer.addEventListener('click', () => searchInput.focus());
    const baseBorder = `1px solid ${ZT.border}`;
    searchInput.addEventListener('focus', () => {
        searchContainer.style.border = `1px solid ${ZT.primary}`;
        searchContainer.style.boxShadow = 'none';
        searchContainer.style.outline = 'none';
        searchContainer.style.outlineOffset = '0px';
        searchContainer.style.background = ZT.glassSoft;
        searchInput.classList.add('hide-placeholder');
    });
    searchInput.addEventListener('blur', () => {
        searchContainer.style.border = baseBorder;
        searchContainer.style.boxShadow = 'none';
        searchContainer.style.outline = 'none';
        searchContainer.style.background = ZT.glassSunken;
        searchInput.classList.remove('hide-placeholder');
    });

    [searchContainer, searchInput, clearSearchBtn].forEach(el => {
        el.addEventListener('mousedown', e => e.stopPropagation());
        el.addEventListener('click', e => e.stopPropagation());
    });
    clearSearchBtn.onclick = (e) => {
        e.stopPropagation();
        searchInput.value = '';
        clearSearchBtn.style.display = 'none';
        handleSearch('');
        searchInput.focus();
    };
    searchInput.addEventListener('input', () => {
        clearSearchBtn.style.display = searchInput.value.trim() ? 'inline-flex' : 'none';
    });
    searchInput.addEventListener('keydown', (e) => {
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === 'Enter') {
            e.preventDefault();
            handleSearch(searchInput.value.trim());
        }
    });
    searchBoxContainer.appendChild(scopeToggle);
    searchContainer.appendChild(iconWrapper);
    searchContainer.appendChild(searchInput);
    searchContainer.appendChild(clearSearchBtn);

    searchBoxContainer.appendChild(searchContainer);
    closeButtonContainer.appendChild(closeBtn);

    header.appendChild(titleGroup);
    header.appendChild(searchBoxContainer);
    header.appendChild(closeButtonContainer);


    const selectedOverview = DOM.div(`background: ${ZT.glassSunken}; border-bottom: 1px solid ${ZT.border}; display: flex; flex-direction: column; justify-content: center; transition: background ${ZM.base} ${ZM.easing}; min-height: 60px; flex: 0 0 auto; max-height: 36%; overflow: hidden;`);

    const overviewTitle = DOM.div(`padding: 10px 16px 8px; font-weight: 600; color: #e2e8f0; font-size: 14px; display: flex; justify-content: flex-start; align-items: center; gap: 10px; letter-spacing: 0.02em;`);

    const overviewTitleText = DOM.el('span', `text-align: left; line-height: ${ZF.lhTight};`);
    overviewTitleText.innerHTML = $t('selectedTags');


    const hintText = document.createElement('span');
    hintText.style.cssText = `color: #60a5fa; font-size: 14px; font-weight: 400; font-style: normal;`;
    hintText.textContent = $t('noTagsSelected');

    const selectedCount = document.createElement('span');
    selectedCount.style.cssText = `background: ${ZT.primaryDeep}; color: #fff; padding: 2px 10px; border-radius: ${ZR.pill}; font-size: ${ZF.micro}; font-weight: 600; line-height: 1.5; display: none;`;
    selectedCount.textContent = '0';

    overviewTitle.appendChild(overviewTitleText);
    overviewTitle.appendChild(hintText);
    overviewTitle.appendChild(selectedCount);

    const selectedTagsList = DOM.div(`display: flex; flex-wrap: wrap; align-content: flex-start; gap: 6px; padding: 0 16px 12px 16px; flex: 1 1 auto; min-height: 0; overflow-y: auto; max-height: 340px; display: none; scrollbar-width: thin; scrollbar-color: ${ZT.scrollThumb} transparent;`);
    
    const scrollbarStyle = document.createElement('style');
    scrollbarStyle.textContent = `
        *::-webkit-scrollbar {
            width: 6px;
            height: 6px;
        }
        
        *::-webkit-scrollbar-track {
            background: transparent;
            border-radius: ${ZR.pill};
        }
        
        *::-webkit-scrollbar-thumb {
            background: ${ZT.scrollThumb};
            border-radius: ${ZR.pill};
        }
        
        *::-webkit-scrollbar-thumb:hover {
            background: ${ZT.scrollThumbHover};
        }
    `;
    document.head.appendChild(scrollbarStyle);

    selectedOverview.appendChild(overviewTitle);
    selectedOverview.appendChild(selectedTagsList);


    const content = DOM.div(`flex: 1; display: flex; overflow: hidden; background: ${ZT.surface};`);

    const categoryList = DOM.div(`flex: 0 0 128px; width: 128px; min-width: 128px; max-width: 128px; background: #0A1B33; overflow-y: auto; border-right: 1px solid rgba(96, 165, 250, 0.30);`);

    const rightPanel = DOM.div(`flex: 1; display: flex; flex-direction: column; min-width: 0; overflow: hidden;`);

    const subCategoryTabs = DOM.div(`background: #0F1D31; display: flex; flex-wrap: wrap; overflow: visible; min-height: 40px; border-bottom: 1px solid ${ZT.border};`);

    const subSubCategoryTabs = DOM.div(`background: #14283F; display: none; flex-wrap: wrap; overflow: visible; min-height: 36px; border-bottom: 1px solid ${ZT.border};`);

    const subSubSubCategoryTabs = DOM.div(`background: #1A3352; display: none; flex-wrap: wrap; overflow: visible; min-height: 32px; border-bottom: 1px solid ${ZT.border};`);

    const tagContent = DOM.div(`flex: 1; padding: 12px; overflow-y: auto; background: ${ZT.surface};`);

    const footer = DOM.div(`background: linear-gradient(0deg, rgba(59, 130, 246, 0.26), rgba(59, 130, 246, 0.12) 100%); border-top: 1px solid ${ZT.border}; padding: 0 16px; display: flex; justify-content: flex-start; align-items: center; border-radius: 0 0 ${ZR.lg} ${ZR.lg}; column-gap: 8px; min-height: 56px; height: 56px; flex-shrink: 0; position: relative;`);

    const customTagsSection = document.createElement('div');
    customTagsSection.className = 'custom-tags-section';
    customTagsSection.style.cssText = `border: none; padding: 0; background: none; display: none; flex-direction: column; min-width: 280px; width: auto; flex-shrink: 1; flex: none; justify-content: center; align-items: center; height: 100%;`;

    const singleLineContainer = DOM.div(`display: flex; gap: 6px; align-items: center; background: ${ZT.surface}; border-radius: ${ZR.md}; box-shadow: ${ZS.shadow.control}; padding: 4px 8px; position: relative; overflow: hidden; border: 1px solid ${ZT.line};`);

    const styleElement = document.createElement('style');
    styleElement.textContent = `
        .tag-input::placeholder {
            color: ${ZT.textFaint} !important;
            opacity: 1 !important;
        }
        .tag-input:-ms-input-placeholder {
            color: ${ZT.textFaint} !important;
            opacity: 1 !important;
        }
        .tag-input::-ms-input-placeholder {
            color: ${ZT.textFaint} !important;
            opacity: 1 !important;
        }
        .tag-input.hide-placeholder::placeholder {
            opacity: 0 !important;
        }
        .tag-input.hide-placeholder:-ms-input-placeholder {
            opacity: 0 !important;
        }
        .tag-input.hide-placeholder::-ms-input-placeholder {
            opacity: 0 !important;
        }
    `;

    document.head.appendChild(styleElement);
    const customTagsTitle = DOM.div(`color: ${ZT.primaryLight}; font-size: ${ZF.label}; font-weight: 600; text-align: left; letter-spacing: 0.04em; white-space: nowrap; flex-shrink: 0; padding-right: 2px; margin-right: 2px;`);

    customTagsTitle.textContent = $t('customTagsTitle');
    const verticalSeparator = DOM.div(`width: 1px; height: 22px; background: ${ZT.border}; margin: 0 8px; flex-shrink: 0;`);

    const inputForm = DOM.div(`display: flex; align-items: center; flex-wrap: nowrap; flex: 1; justify-content: flex-start; gap: 30px;`);

    const nameInputContainer = DOM.div(`display: flex; align-items: center; gap: 2px; flex: none; min-width: auto; margin: 0; padding: 0;`);

    const nameLabel = document.createElement('label');
    nameLabel.style.cssText = `color: ${ZT.textLabel}; font-size: ${ZF.label}; font-weight: 600; white-space: nowrap; min-width: 0; width: fit-content; margin: 0; padding: 0;`;
    nameLabel.textContent = $t('tagName');
    const nameInput = document.createElement('input');
    nameInput.className = 'tag-input';
    nameInput.type = 'text';
    nameInput.placeholder = $t('tagNamePlaceholder');
    nameInput.maxLength = 18;
    nameInput.style.cssText = `background: ${ZT.glassSunken}; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; padding: 0 8px; color: ${ZT.textBright}; font-family: ${ZS.font}; font-size: ${ZF.label}; caret-color: ${ZT.primaryLight}; outline: none; transition: border-color ${ZM.fast} ${ZM.easing}, background ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing}; width: 120px; min-width: 120px; height: ${ZS.controlHeight}; margin: 0; box-sizing: border-box;`;
    nameInput.addEventListener('focus', () => {
        nameInput.style.borderColor = ZT.primary;
        nameInput.style.boxShadow = 'none';
        nameInput.style.outline = `2px solid ${ZT.primaryLight}`;
        nameInput.style.outlineOffset = '0px';
        nameInput.style.background = ZT.glassSoft;
        nameInput.classList.add('hide-placeholder');
    });
    nameInput.addEventListener('blur', () => {
        nameInput.style.borderColor = ZT.border;
        nameInput.style.boxShadow = 'none';
        nameInput.style.outline = 'none';
        nameInput.style.background = ZT.glassSunken;
        nameInput.classList.remove('hide-placeholder');
    });
    nameInputContainer.appendChild(nameLabel);
    nameInputContainer.appendChild(nameInput);

    const contentInputContainer = DOM.div(`display: flex; align-items: center; gap: 2px; flex: none; min-width: auto; margin: 0; padding: 0;`);

    const contentLabel = document.createElement('label');
    contentLabel.style.cssText = `color: ${ZT.textLabel}; font-size: ${ZF.label}; font-weight: 600; white-space: nowrap; min-width: 0; width: fit-content; margin: 0; padding: 0;`;
    contentLabel.textContent = $t('tagContent');
    const contentInput = document.createElement('input');
    contentInput.className = 'tag-input';
    contentInput.type = 'text';
    contentInput.placeholder = $t('tagContentPlaceholder');
    contentInput.readOnly = true;
    contentInput.style.cssText = `background: ${ZT.glassSunken}; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; padding: 0 8px; color: ${ZT.textBright}; font-family: ${ZS.font}; font-size: ${ZF.label}; caret-color: transparent; outline: none; transition: border-color ${ZM.fast} ${ZM.easing}, background ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing}; width: 140px; min-width: 140px; height: ${ZS.controlHeight}; margin: 0; box-sizing: border-box; cursor: pointer;`;

    let previewPopup = null;
    let previewTextarea = null;

    function createPreviewPopup() {
        if (previewPopup) return;

        previewPopup = document.createElement('div');
        previewPopup.style.cssText = `position: fixed; background: ${ZT.surfaceBand}, ${ZT.surface}; border: 1px solid ${ZT.line}; border-radius: ${ZR.lg}; padding: 14px 14px 6px 14px; z-index: 10002; display: none; box-shadow: ${ZS.shadow.panel}; backdrop-filter: ${ZS.blur.panel}; -webkit-backdrop-filter: ${ZS.blur.panel};`;

        const titleBar = document.createElement('div');
        titleBar.style.cssText = `display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;`;

        const title = document.createElement('span');
        title.textContent = $t('enterTagContent');
        title.style.cssText = `color: ${ZT.textBright}; font-size: ${ZF.title}; font-weight: 600;`;

        const closeButton = document.createElement('button');
        closeButton.textContent = '×';
        closeButton.style.cssText = `background: ${ZS.action.danger}; border: 1px solid ${ZS.action.danger}; color: #fff; font-size: ${ZF.title}; font-weight: 600; cursor: pointer; padding: 0; width: ${ZS.controlHeight}; height: ${ZS.controlHeight}; display: flex; align-items: center; justify-content: center; border-radius: ${ZR.sm}; transition: background ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing};`;

        closeButton.addEventListener('mouseenter', () => {
            closeButton.style.background = ZS.action.dangerHover;
            closeButton.style.boxShadow = ZS.shadow.control;
        });

        closeButton.addEventListener('mouseleave', () => {
            closeButton.style.background = ZS.action.danger;
            closeButton.style.boxShadow = 'none';
        });

        closeButton.onclick = () => {
            previewPopup.style.display = 'none';

            enableMainUIInteraction();
        };

        titleBar.appendChild(title);
        titleBar.appendChild(closeButton);

        previewTextarea = document.createElement('textarea');
        previewTextarea.style.cssText = `width: 100%; height: 350px; background: ${ZT.glassSunken}; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; padding: 10px 12px; color: ${ZT.text}; font-size: ${ZF.body}; font-family: ${ZS.font}; line-height: ${ZF.lhBase}; resize: none; outline: none; box-sizing: border-box;`;

        previewTextarea.addEventListener('input', () => {
            contentInput.value = previewTextarea.value;
        });

        const charCount = document.createElement('div');
        charCount.style.cssText = `text-align: right; color: ${ZT.textFaint}; font-size: ${ZF.micro}; margin-top: 8px; margin-bottom: 0;`;

        previewTextarea.addEventListener('input', () => {
            const length = previewTextarea.value.length;
            charCount.textContent = `字符数: ${length}`;
            if (length > 200) {
                charCount.style.color = ZT.error;
            } else if (length > 100) {
                charCount.style.color = ZT.warn;
            } else {
                charCount.style.color = ZT.textFaint;
            }
        });

        previewPopup.appendChild(titleBar);
        previewPopup.appendChild(previewTextarea);
        previewPopup.appendChild(charCount);
        document.body.appendChild(previewPopup);
    }

    function showPreviewPopup() {
        createPreviewPopup();

        previewTextarea.value = contentInput.value;

        const length = previewTextarea.value.length;
        const charCount = previewPopup.querySelector('div:last-child');
        charCount.textContent = `字符数: ${length}`;

        const inputRect = contentInput.getBoundingClientRect();
        const dialogRect = tagSelectorDialog.getBoundingClientRect();
        const categoryList = document.querySelector('.category-list');
        const categoryListWidth = categoryList ? categoryList.getBoundingClientRect().width : 140;
        const contentAreaLeft = dialogRect.left + categoryListWidth + 20;
        const contentAreaTop = dialogRect.top + 120;
        const contentAreaWidth = dialogRect.width - categoryListWidth - 40;
        const contentAreaHeight = dialogRect.height - 200;
        const popupWidth = Math.min(contentAreaWidth * 0.8, 600);
        const popupHeight = Math.min(contentAreaHeight * 0.75, 450);
        const left = contentAreaLeft + (contentAreaWidth - popupWidth) / 2;
        const top = contentAreaTop + (contentAreaHeight - popupHeight) / 2;

        previewPopup.style.left = left + 'px';
        previewPopup.style.top = top + 'px';
        previewPopup.style.width = popupWidth + 'px';
        previewPopup.style.height = popupHeight + 'px';
        previewPopup.style.display = 'block';

        disableMainUIInteraction();
        
        setTimeout(() => {
            previewTextarea.focus();
            previewTextarea.setSelectionRange(previewTextarea.value.length, previewTextarea.value.length);
        }, 100);
    }

    function checkContentLength() {
        if (previewPopup && previewPopup.style.display === 'block') {
            return;
        }
        
        const content = contentInput.value;
        const inputWidth = contentInput.offsetWidth;
        const textWidth = getTextWidth(content, contentInput);

        if (textWidth > inputWidth * 0.9 || content.length > 15) {
            showPreviewPopup();
        }
    }

    function getTextWidth(text, element) {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        const computedStyle = window.getComputedStyle(element);
        context.font = `${computedStyle.fontSize} ${computedStyle.fontFamily}`;
        return context.measureText(text).width;
    }

    contentInput.addEventListener('click', () => {
        showPreviewPopup();
    });

    contentInput.addEventListener('focus', () => {
        contentInput.style.borderColor = ZT.primary;
        contentInput.style.boxShadow = 'none';
        contentInput.style.outline = `2px solid ${ZT.primaryLight}`;
        contentInput.style.outlineOffset = '0px';
        contentInput.style.background = ZT.glassSoft;
        contentInput.classList.add('hide-placeholder');
    });

    contentInput.addEventListener('blur', () => {
        contentInput.style.borderColor = ZT.border;
        contentInput.style.boxShadow = 'none';
        contentInput.style.outline = 'none';
        contentInput.style.background = ZT.glassSunken;
        contentInput.classList.remove('hide-placeholder');
    });

    contentInput.addEventListener('dblclick', () => {
        showPreviewPopup();
    });

    contentInputContainer.appendChild(contentLabel);
    contentInputContainer.appendChild(contentInput);

    const previewContainer = DOM.div(`display: flex; align-items: center; gap: 8px; margin: 0; flex: none; min-width: auto;`);

    const previewLabel = document.createElement('label');
    previewLabel.textContent = $t('previewImage');
    previewLabel.style.cssText = `color: ${ZT.textLabel}; font-size: ${ZF.label}; font-weight: 600; white-space: nowrap; margin: 0; padding: 0; min-width: 50px;`;

    const previewInput = document.createElement('input');
    previewInput.type = 'file';
    previewInput.accept = 'image/*';
    previewInput.style.cssText = `display: none;`;

    const fileNameDisplay = document.createElement('span');
    fileNameDisplay.textContent = $t('noImageLoaded');
    fileNameDisplay.style.cssText = `background: ${ZT.glassSunken}; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; padding: 0 8px; color: ${ZT.textFaint}; font-size: ${ZF.micro}; width: 123px; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; display: inline-block; vertical-align: middle; height: ${ZS.controlHeight}; line-height: 22px; cursor: pointer; position: relative; left: -15px; box-sizing: border-box;`;

    const thumbnailWindow = DOM.div(`width: ${ZS.controlHeight}; height: ${ZS.controlHeight}; background: ${ZT.glassSunken}; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; display: flex; align-items: center; justify-content: center; overflow: hidden; margin-left: -18px; flex-shrink: 0;`);

    const thumbnailImg = document.createElement('img');
    thumbnailImg.style.cssText = `max-width: 100%; max-height: 100%; object-fit: cover; border-radius: ${ZR.sm}; display: none;`;

    const thumbnailPlaceholder = DOM.div(`width: 100%; height: 100%; background: ${ZT.glassSoft}; border-radius: ${ZR.sm}; display: flex; align-items: center; justify-content: center; color: ${ZT.textGhost}; font-size: ${ZF.label}; font-weight: 600;`);
    thumbnailPlaceholder.innerHTML = '✕';

    thumbnailWindow.appendChild(thumbnailImg);
    thumbnailWindow.appendChild(thumbnailPlaceholder);

   const actionButton = DOM.btn(`background: ${ZS.action.primary}; border: 1px solid ${ZS.action.primary}; color: #fff; padding: 0 10px; border-radius: ${ZR.sm}; cursor: pointer; font-size: ${ZF.label}; font-weight: 600; line-height: 1; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing}; height: ${ZS.controlHeight}; margin-left: 0; white-space: nowrap;`, $t('load'));
    function updateActionButton() {
        if (currentPreviewImage) {            actionButton.textContent = $t('clear');
            actionButton.style.background = ZS.action.danger;
            actionButton.style.borderColor = ZS.action.danger;
        } else {            actionButton.textContent = $t('load');
            actionButton.style.background = ZS.action.primary;
            actionButton.style.borderColor = ZS.action.primary;
        }
    }

    actionButton.addEventListener('mouseenter', () => {
        if (currentPreviewImage) {            actionButton.style.background = ZS.action.dangerHover;
            actionButton.style.boxShadow = ZS.shadow.control;
            actionButton.style.borderColor = ZS.action.dangerHover;
        } else {
            actionButton.style.background = ZS.action.primaryHover;
            actionButton.style.boxShadow = ZS.shadow.control;
            actionButton.style.borderColor = ZS.action.primaryHover;
        }
    });

    actionButton.addEventListener('mouseleave', () => {
        if (currentPreviewImage) {
            actionButton.style.background = ZS.action.danger;
            actionButton.style.borderColor = ZS.action.danger;
            actionButton.style.boxShadow = 'none';
        } else {
            actionButton.style.background = ZS.action.primary;
            actionButton.style.borderColor = ZS.action.primary;
            actionButton.style.boxShadow = 'none';
        }
    });

    actionButton.addEventListener('click', () => {
        if (currentPreviewImage) {
            currentPreviewImage = null;
            currentPreviewImageName = null;   
            previewInput.value = '';         
            fileNameDisplay.textContent = $t('noImageLoaded');
            fileNameDisplay.style.color = ZT.textFaint;
            thumbnailImg.style.display = 'none';
            thumbnailPlaceholder.style.display = 'flex';
            updateActionButton();
        } else {
            previewInput.click();
        }
    });

    previewInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                currentPreviewImage = event.target.result;
                currentPreviewImageName = file.name;
                fileNameDisplay.textContent = file.name;
                fileNameDisplay.style.color = ZT.textBright;
                thumbnailImg.src = currentPreviewImage;
                thumbnailImg.style.display = 'block';
                thumbnailPlaceholder.style.display = 'none';
                updateActionButton();
            };
            reader.readAsDataURL(file);
        }
    });

    const previewSeparator = DOM.div(`width: 1px; height: 22px; background: ${ZT.border}; margin: 0 6px; flex-shrink: 0;`);

    previewContainer.appendChild(previewLabel);
    previewContainer.appendChild(fileNameDisplay);
    previewContainer.appendChild(thumbnailWindow);
    previewContainer.appendChild(actionButton);
    previewContainer.appendChild(previewSeparator);
    previewContainer.appendChild(previewInput);

    const addButton = DOM.btn(`background: ${ZS.action.success}; border: 1px solid ${ZS.action.success}; color: #fff; padding: 0 10px; border-radius: ${ZR.sm}; cursor: pointer; font-size: ${ZF.label}; font-weight: 600; line-height: 1; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing}; height: ${ZS.controlHeight}; width: 70px; min-width: 70px; white-space: nowrap; text-align: center; margin-left: -28px; flex-shrink: 0;`, $t('saveTag'));
    addButton.addEventListener('mouseenter', () => {
        addButton.style.background = ZS.action.successHover;
        addButton.style.boxShadow = ZS.shadow.control;
        addButton.style.borderColor = ZS.action.successHover;
        addButton.style.transform = 'none';
    });
    addButton.addEventListener('mouseleave', () => {
        addButton.style.background = ZS.action.success;
        addButton.style.borderColor = ZS.action.success;
        addButton.style.boxShadow = 'none';
        addButton.style.transform = 'none';
    });

    addButton.onclick = async () => {
        const name = nameInput.value.trim();
        const content = contentInput.value.trim();

        if (!name || !content) {
            showToast($t('pleaseFillComplete'), 'warning');
            return;
        }

        try {
            const requestData = { name, content };
            
            if (currentPreviewImage) {
                requestData.preview_image = currentPreviewImage;
            }

            const response = await fetch('/zhiai/user_tags', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestData)
            });

            const result = await response.json();

            if (response.ok) {
                nameInput.value = '';
                contentInput.value = '';

                currentPreviewImage = null;
                currentPreviewImageName = null;
                previewInput.value = '';
                
                if (thumbnailImg) {
                    thumbnailImg.style.display = 'none';
                }
                if (thumbnailPlaceholder) {
                    thumbnailPlaceholder.style.display = 'flex';
                }
                if (fileNameDisplay) {
                    fileNameDisplay.textContent = $t('noImageLoaded');
                    fileNameDisplay.style.color = ZT.textFaint;
                }
                
                updateActionButton();
                
                await refreshCustomTagsData();
                
                const activeCategory = tagSelectorDialog.activeCategory;
                
                initializeCategoryList();
                
                if (activeCategory === '自定义') {

                    const categoryItems = tagSelectorDialog.categoryList.querySelectorAll('div');
                    for (let item of categoryItems) {
                        if (item.textContent === '自定义') {
                            item.click();
                            break;
                        }
                    }
                }

                showToast($t('tagAddedSuccess'), 'success');
            } else {
                showToast(result.error || $t('addFailed'), 'error');
            }
        } catch (error) {
            console.error('Error adding custom tag:', error);
            showToast($t('addFailed'), 'error');
        }
    };

    inputForm.appendChild(nameInputContainer);
    inputForm.appendChild(contentInputContainer);
    inputForm.appendChild(previewContainer);
    inputForm.appendChild(addButton);
    singleLineContainer.appendChild(customTagsTitle);
    singleLineContainer.appendChild(verticalSeparator);
    singleLineContainer.appendChild(inputForm);
    customTagsSection.appendChild(singleLineContainer);

    const rightButtonsSection = DOM.div(`display: flex; align-items: center; gap: 12px; margin-left: 20px; margin-right: 8px; flex-shrink: 0;`);

    const clearButtonContainer = DOM.div(`display: flex; align-items: center; margin-left: auto; z-index: 10; gap: 12px;`);

    const quickRandomBtn = document.createElement('button');
    quickRandomBtn.innerHTML = `<span style="font-size: ${ZF.label}; font-weight: 600; display: block;">${$t('quickRandom')}</span>`;
    applyFooterButtonStyle(quickRandomBtn, ZS.action.primary, ZS.action.primaryHover);
    quickRandomBtn.onclick = () => {
        if (window.generateRandomCombination) {
            window.generateRandomCombination();
        }
    };

    const restoreBtn = document.createElement('button');
    restoreBtn.innerHTML = `<span style="font-size: ${ZF.label}; font-weight: 600; display: block;">${$t('restoreSelection')}</span>`;
    applyFooterButtonStyle(restoreBtn, ZS.action.primary, ZS.action.primaryHover);
    restoreBtn.onclick = () => {
        restoreSelectedTags();
    };

    const clearBtn = document.createElement('button');
    clearBtn.innerHTML = `<span style="font-size: ${ZF.label}; font-weight: 600; display: block;">${$t('clearSelection')}</span>`;
    applyFooterButtonStyle(clearBtn, ZS.action.danger, ZS.action.dangerHover);
    clearBtn.onclick = () => {
        if (tagSelectorDialog.activeCategory === '随机标签') {
            if (!window.selectedTags || window.selectedTags.size === 0) {
                return;
            }
        }
        clearSelectedTags();
    };

    const characterFetchBtn = document.createElement('button');
    characterFetchBtn.id = 'character-fetch-btn';
    characterFetchBtn.innerHTML = `<span style="font-size: ${ZF.label}; font-weight: 600; display: block;">${$t('characterFetchBtn')}</span>`;
    characterFetchBtn.style.cssText = `background: ${ZS.action.primary}; border: 1px solid ${ZS.action.primary}; color: #fff; padding: 0 18px; border-radius: ${ZR.md}; cursor: pointer; font-family: ${ZS.font}; font-weight: 600; line-height: 1; height: 30px; width: auto; white-space: nowrap; font-size: ${ZF.label}; box-sizing: border-box; align-items: center; justify-content: center; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing}; display: none;`;
    characterFetchBtn.addEventListener('mouseenter', () => {
        characterFetchBtn.style.background = ZS.action.primaryHover;
        characterFetchBtn.style.borderColor = ZS.action.primaryHover;
        characterFetchBtn.style.boxShadow = ZS.shadow.control;
    });
    characterFetchBtn.addEventListener('mouseleave', () => {
        characterFetchBtn.style.background = ZS.action.primary;
        characterFetchBtn.style.borderColor = ZS.action.primary;
        characterFetchBtn.style.boxShadow = 'none';
    });

    const characterAddBtn = document.createElement('button');
    characterAddBtn.id = 'character-add-btn';
    characterAddBtn.innerHTML = `<span style="font-size: ${ZF.label}; font-weight: 600; display: block;">${$t('characterAddToTags')}</span>`;
    characterAddBtn.style.cssText = `background: ${ZS.action.success}; border: 1px solid ${ZS.action.success}; color: #fff; padding: 0 18px; border-radius: ${ZR.md}; cursor: pointer; font-family: ${ZS.font}; font-weight: 600; line-height: 1; height: 30px; width: auto; white-space: nowrap; font-size: ${ZF.label}; box-sizing: border-box; align-items: center; justify-content: center; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing}; display: none;`;
    characterAddBtn.addEventListener('mouseenter', () => {
        if (characterAddBtn.disabled) return;
        characterAddBtn.style.background = ZS.action.successHover;
        characterAddBtn.style.borderColor = ZS.action.successHover;
        characterAddBtn.style.boxShadow = ZS.shadow.control;
    });
    characterAddBtn.addEventListener('mouseleave', () => {
        if (characterAddBtn.disabled) return;
        characterAddBtn.style.background = ZS.action.success;
        characterAddBtn.style.borderColor = ZS.action.success;
        characterAddBtn.style.boxShadow = 'none';
    });

    const setCharacterAddEnabled = (enabled) => {
        characterAddBtn.disabled = !enabled;
        characterAddBtn.style.opacity = enabled ? '1' : '0.5';
        characterAddBtn.style.cursor = enabled ? 'pointer' : 'not-allowed';
    };

    clearButtonContainer.appendChild(quickRandomBtn);
    clearButtonContainer.appendChild(restoreBtn);
    clearButtonContainer.appendChild(clearBtn);
    clearButtonContainer.appendChild(characterFetchBtn);
    clearButtonContainer.appendChild(characterAddBtn);
    const tagCountBar = DOM.div(`display: none; align-items: center; gap: 7px; padding: 4px 10px; background: ${ZT.glassSunkenSoft}; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; color: ${ZT.textDim}; font-size: ${ZF.micro}; font-weight: 600; line-height: 1.5; white-space: nowrap; flex-shrink: 0; letter-spacing: 0.01em; position: absolute; right: 100%; top: 50%; transform: translateY(-50%); margin-right: 20px;`);

    const tagCountPageEl = document.createElement('span');

    const tagCountSepEl = document.createElement('span');
    tagCountSepEl.textContent = '/';
    tagCountSepEl.style.cssText = `color: ${ZT.borderHi}; font-weight: 400; display: none;`;

    const tagCountTotalEl = document.createElement('span');
    tagCountTotalEl.style.display = 'none';

    tagCountBar.appendChild(tagCountPageEl);
    tagCountBar.appendChild(tagCountSepEl);
    tagCountBar.appendChild(tagCountTotalEl);

    const pagerBar = DOM.div(`display: none; align-items: center; gap: 4px; flex-shrink: 0; position: relative;`);

    const pagerButtonStyle = `box-sizing: border-box; height: 26px; min-width: 26px; padding: 0 6px; display: inline-flex; align-items: center; justify-content: center; background: ${ZT.glassSunkenSoft}; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; color: ${ZT.textDim}; font-family: ${ZS.font}; font-size: ${ZF.label}; font-weight: 600; line-height: 1; cursor: pointer; user-select: none; outline: none; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing};`;

    const pagerFirstBtn = document.createElement('button');
    pagerFirstBtn.type = 'button';
    pagerFirstBtn.textContent = '«';
    pagerFirstBtn.title = $t('pagerFirst');
    pagerFirstBtn.style.cssText = pagerButtonStyle;

    const pagerPrevBtn = document.createElement('button');
    pagerPrevBtn.type = 'button';
    pagerPrevBtn.textContent = '‹';
    pagerPrevBtn.title = $t('pagerPrev');
    pagerPrevBtn.style.cssText = pagerButtonStyle;

    const pagerNums = DOM.div(`display: flex; align-items: center; gap: 4px;`);

    const pagerNextBtn = document.createElement('button');
    pagerNextBtn.type = 'button';
    pagerNextBtn.textContent = '›';
    pagerNextBtn.title = $t('pagerNext');
    pagerNextBtn.style.cssText = pagerButtonStyle;

    const pagerLastBtn = document.createElement('button');
    pagerLastBtn.type = 'button';
    pagerLastBtn.textContent = '»';
    pagerLastBtn.title = $t('pagerLast');
    pagerLastBtn.style.cssText = pagerButtonStyle;

    [pagerFirstBtn, pagerPrevBtn, pagerNextBtn, pagerLastBtn].forEach(btn => {
        btn.addEventListener('mouseenter', () => {
            if (btn.disabled) return;
            btn.style.background = ZT.glassHover;
            btn.style.borderColor = ZT.borderHi;
            btn.style.color = ZT.textBright;
        });
        btn.addEventListener('mouseleave', () => {
            btn.style.background = ZT.glassSunkenSoft;
            btn.style.borderColor = ZT.border;
            btn.style.color = ZT.textDim;
        });
    });

    pagerBar.appendChild(pagerFirstBtn);
    pagerBar.appendChild(pagerPrevBtn);
    pagerBar.appendChild(pagerNums);
    pagerBar.appendChild(pagerNextBtn);
    pagerBar.appendChild(pagerLastBtn);

    const footerRightSection = DOM.div(`position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); display: flex; align-items: center; gap: 8px; flex-shrink: 0; z-index: 11;`);
    footerRightSection.appendChild(tagCountBar);
    footerRightSection.appendChild(pagerBar);

    footer.appendChild(rightButtonsSection);
    footer.appendChild(clearButtonContainer);
    footer.appendChild(footerRightSection);
    rightPanel.appendChild(selectedOverview);
    rightPanel.appendChild(subCategoryTabs);
    rightPanel.appendChild(subSubCategoryTabs);
    rightPanel.appendChild(subSubSubCategoryTabs);
    rightPanel.appendChild(tagContent);
    content.appendChild(categoryList);
    content.appendChild(rightPanel);
    dialog.appendChild(header);
    dialog.appendChild(content);
    dialog.appendChild(footer);
    overlay.appendChild(dialog);

    tagSelectorDialog = overlay;
    tagSelectorDialog.dialogElement = dialog;
    tagSelectorDialog.footerElement = footer;
    tagSelectorDialog.closeDialog = closeDialog;
    tagSelectorDialog.clearButtonContainer = clearButtonContainer;
    tagSelectorDialog.clearBtn = clearBtn;
    tagSelectorDialog.quickRandomBtn = quickRandomBtn;
    tagSelectorDialog.restoreBtn = restoreBtn;
    tagSelectorDialog.characterFetchBtn = characterFetchBtn;
    tagSelectorDialog.characterAddBtn = characterAddBtn;
    tagSelectorDialog.categoryList = categoryList;
    tagSelectorDialog.rightPanel = rightPanel;
    tagSelectorDialog.subCategoryTabs = subCategoryTabs;
    tagSelectorDialog.subSubCategoryTabs = subSubCategoryTabs;
    tagSelectorDialog.subSubSubCategoryTabs = subSubSubCategoryTabs;
    tagSelectorDialog.tagContent = tagContent;
    tagSelectorDialog.selectedOverview = selectedOverview;
    tagSelectorDialog.selectedCount = selectedCount;
    tagSelectorDialog.selectedTagsList = selectedTagsList;
    tagSelectorDialog.hintText = hintText;
    tagSelectorDialog.tagCountBar = tagCountBar;
    tagSelectorDialog.tagCountPageEl = tagCountPageEl;
    tagSelectorDialog.tagCountSepEl = tagCountSepEl;
    tagSelectorDialog.tagCountTotalEl = tagCountTotalEl;
    tagSelectorDialog.pagerBar = pagerBar;
    tagSelectorDialog.pagerFirstBtn = pagerFirstBtn;
    tagSelectorDialog.pagerPrevBtn = pagerPrevBtn;
    tagSelectorDialog.pagerNums = pagerNums;
    tagSelectorDialog.pagerNextBtn = pagerNextBtn;
    tagSelectorDialog.pagerLastBtn = pagerLastBtn;
    tagSelectorDialog.searchInput = searchInput;
    tagSelectorDialog.searchScope = searchScope;
    tagSelectorDialog.searchContainer = searchContainer;
    tagSelectorDialog.titleElement = title;
    tagSelectorDialog.activeCategory = null;
    tagSelectorDialog.activeSubCategory = null;
    tagSelectorDialog.activeSubSubCategory = null;
    tagSelectorDialog.activeSubSubSubCategory = null;
    tagSelectorDialog.overviewTitleText = overviewTitleText;

    let lastFetchedPrompt = '';

    characterFetchBtn.addEventListener('click', async () => {
        const seedInput = document.getElementById('character-seed-input');
        const excludedInput = document.getElementById('character-excluded-input');
        const customInput = document.getElementById('character-custom-input');

        const seed = parseInt(seedInput?.value) || -1;
        const excluded = excludedInput?.value?.trim() || '';
        const customPrompt = customInput?.value?.trim() || '';

        extractorSettings.seed = seed;
        extractorSettings.excluded = excluded;
        extractorSettings.customPrompt = customPrompt;
        saveExtractorSettings();

        characterFetchBtn.disabled = true;
        characterFetchBtn.style.opacity = '0.7';
        if (tagSelectorDialog.characterMessageArea) {
            tagSelectorDialog.characterMessageArea.innerHTML = `<span style="animation: spin 1s linear infinite;">⏳</span> ${$t('characterFetching')}`;
            tagSelectorDialog.characterMessageArea.style.cssText = `
                margin-top: auto;
                padding: 10px 14px;
                border-radius: 8px;
                font-size: 13px;
                display: flex;
                align-items: center;
                gap: 8px;
                transition: all 0.3s ease;
                background: rgba(59, 130, 246, 0.15);
                border: 1px solid rgba(59, 130, 246, 0.4);
                color: #60a5fa;
            `;
        }

        try {
            const result = await requestCharacterPrompt({ seed, excluded, customPrompt });

            if (result.success) {
                tagSelectorDialog.lastFetchedPrompt = result.prompt;
                
                const historyItem = {
                    prompt: result.prompt,
                    timestamp: new Date().toLocaleTimeString()
                };
                tagSelectorDialog.characterHistory.unshift(historyItem);
                if (tagSelectorDialog.characterHistory.length > 10) {
                    tagSelectorDialog.characterHistory.pop();
                }
                localStorage.setItem('zhiai_character_history', JSON.stringify(tagSelectorDialog.characterHistory));

                updateCharacterHistoryList();
                
                if (tagSelectorDialog.characterResultText) {
                    tagSelectorDialog.characterResultText.textContent = result.prompt;
                    tagSelectorDialog.characterResultText.style.display = 'block';
                }
                if (tagSelectorDialog.characterEmptyState) tagSelectorDialog.characterEmptyState.style.display = 'none';
                characterAddBtn.style.display = 'inline-flex';
                setCharacterAddEnabled(true);
                
                if (tagSelectorDialog.characterMessageArea) {
                    tagSelectorDialog.characterMessageArea.innerHTML = '<span>✓</span> ' + $t('characterFetchSuccess');
                    tagSelectorDialog.characterMessageArea.style.cssText = `
                        margin-top: auto;
                        padding: 10px 14px;
                        border-radius: 8px;
                        font-size: 13px;
                        display: flex;
                        align-items: center;
                        gap: 8px;
                        transition: all 0.3s ease;
                        background: rgba(34, 197, 94, 0.15);
                        border: 1px solid rgba(34, 197, 94, 0.4);
                        color: #22c55e;
                    `;
                    setTimeout(() => {
                        if (tagSelectorDialog.characterMessageArea) {
                            tagSelectorDialog.characterMessageArea.style.display = 'none';
                        }
                    }, 3000);
                }
            } else {
                if (tagSelectorDialog.characterMessageArea) {
                    tagSelectorDialog.characterMessageArea.innerHTML = '<span>✗</span> ' + $t('characterFetchFailed') + (result.error || 'Unknown error');
                    tagSelectorDialog.characterMessageArea.style.cssText = `
                        margin-top: auto;
                        padding: 10px 14px;
                        border-radius: 8px;
                        font-size: 13px;
                        display: flex;
                        align-items: center;
                        gap: 8px;
                        transition: all 0.3s ease;
                        background: rgba(239, 68, 68, 0.15);
                        border: 1px solid rgba(239, 68, 68, 0.4);
                        color: #ef4444;
                    `;
                }
            }
        } catch (error) {
            if (tagSelectorDialog.characterMessageArea) {
                tagSelectorDialog.characterMessageArea.innerHTML = '<span>✗</span> ' + $t('characterFetchFailed') + error.message;
                tagSelectorDialog.characterMessageArea.style.cssText = `
                    margin-top: auto;
                    padding: 10px 14px;
                    border-radius: 8px;
                    font-size: 13px;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    transition: all 0.3s ease;
                    background: rgba(239, 68, 68, 0.15);
                    border: 1px solid rgba(239, 68, 68, 0.4);
                    color: #ef4444;
                `;
            }
        } finally {
            characterFetchBtn.disabled = false;
            characterFetchBtn.style.opacity = '1';
        }
    });

    characterAddBtn.addEventListener('click', () => {
        if (tagSelectorDialog.lastFetchedPrompt && currentNode) {
            const tagEditWidget = currentNode.widgets.find(w => w.name === 'tag_edit');
            if (tagEditWidget) {
                tagEditWidget.value = tagSelectorDialog.lastFetchedPrompt;
                if (tagEditWidget.callback) {
                    tagEditWidget.callback(tagEditWidget.value);
                }
            }
            if (tagSelectorDialog.closeDialog) {
                tagSelectorDialog.closeDialog();
            }
        }
    });

    document.body.appendChild(overlay);

    const handleKeyDown = (e) => {
        if (tagSelectorDialog && tagSelectorDialog.activeCategory === '随机标签') {
            return;
        }

        if (e.key === 'Escape') {

            if (previewPopup && previewPopup.style.display === 'block') {
                previewPopup.style.display = 'none';

                enableMainUIInteraction();
                return;
            }
        }
    };

    document.addEventListener('keydown', handleKeyDown);
    tagSelectorDialog.keydownHandler = handleKeyDown;

    const handleResize = debounce(() => {
        if (tagSelectorDialog && tagSelectorDialog.style.display === 'block') {
            const dialog = tagSelectorDialog.querySelector('div');
            if (dialog) {

                let x = parseInt(dialog.style.left) || 0;
                let y = parseInt(dialog.style.top) || 0;

                const screenPadding = 100;

                if (x + dialog.offsetWidth > window.innerWidth + screenPadding) {
                    dialog.style.left = (window.innerWidth - dialog.offsetWidth + screenPadding) + 'px';
                }

                if (y + dialog.offsetHeight > window.innerHeight + screenPadding) {
                    dialog.style.top = (window.innerHeight - dialog.offsetHeight + screenPadding) + 'px';
                }
            }
        }
    }, 100);

    window.addEventListener('resize', handleResize);
    
    let currentDialogLocale = null;
    const checkLocaleChange = () => {
        if (tagSelectorDialog && tagSelectorDialog.style.display === 'block') {
            const newLocale = getLocale();
            if (currentDialogLocale !== newLocale) {
                currentDialogLocale = newLocale;
                refreshAllTagDisplays();
                if (tagSelectorDialog.categoryList) {
                    const categoryItems = tagSelectorDialog.categoryList.querySelectorAll('div[data-original-name]');
                    categoryItems.forEach(item => {
                        const originalName = item.dataset.originalName;
                        if (originalName) {
                            item.textContent = $tc(originalName);
                        }
                    });
                }
            }
        }
    };
    
    const localeCheckInterval = setInterval(checkLocaleChange, 500);
    tagSelectorDialog.localeCheckInterval = localeCheckInterval;
    
    overlay.onclick = (e) => {
    };
}

let adultContentEnabled = false;
let adultContentUnlocked = false;
let adultUnlockTimestamp = 0;
let adultFailedAttempts = 0;
let adultLockoutUntil = 0;

const ADULT_MAX_FAILED_ATTEMPTS = 5;
const ADULT_LOCKOUT_DURATION = 30000;
const ADULT_STORAGE_SALT = 'zhiai_adult_v2_salt_2024';

window.adultContentEnabled = adultContentEnabled;
window.adultContentUnlocked = adultContentUnlocked;

function updateWindowAdultStatus() {
    window.adultContentEnabled = adultContentEnabled;
    window.adultContentUnlocked = adultContentUnlocked;
}

function _adultStorageHash(data) {
    let hash = 5381;
    const str = data + ADULT_STORAGE_SALT;
    for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) + hash) + str.charCodeAt(i);
        hash = hash & hash;
    }
    return hash.toString(36);
}

function loadAdultContentSettings() {
    try {
        const raw = localStorage.getItem('zhiai_adult_settings');
        if (!raw) return;
        const parsed = JSON.parse(raw);
        const expectedHash = _adultStorageHash(
            String(parsed.enabled) + String(parsed.unlocked) + String(parsed.timestamp || 0)
        );
        if (parsed._sig !== expectedHash) {
            localStorage.removeItem('zhiai_adult_settings');
            return;
        }
        adultContentEnabled = parsed.enabled || false;
        adultContentUnlocked = parsed.unlocked || false;
        adultUnlockTimestamp = parsed.timestamp || 0;
        updateWindowAdultStatus();
    } catch (e) {
        localStorage.removeItem('zhiai_adult_settings');
    }
}

function saveAdultContentSettings() {
    try {
        const data = {
            enabled: adultContentEnabled,
            unlocked: adultContentUnlocked,
            timestamp: adultUnlockTimestamp
        };
        data._sig = _adultStorageHash(
            String(data.enabled) + String(data.unlocked) + String(data.timestamp)
        );
        localStorage.setItem('zhiai_adult_settings', JSON.stringify(data));
    } catch (e) {}
}

loadAdultContentSettings();

function _generateVerificationCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 4; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

function showAdultUnlockDialog(onUnlock) {
    if (adultLockoutUntil > Date.now()) {
        const remaining = Math.ceil((adultLockoutUntil - Date.now()) / 1000);
        showToast(`验证已锁定，请 ${remaining} 秒后再试`, 'error');
        return;
    }

    const verificationCode = _generateVerificationCode();
    const locale = getLocale();
    const isZh = locale === 'zh';

    const overlay = DOM.div(`position: fixed; inset: 0; z-index: 20000; display: flex; align-items: center; justify-content: center; background: ${ZT.overlay}; backdrop-filter: ${ZS.blur.control};`);

    const dialog = DOM.div(`background: ${ZT.surfaceBand}, ${ZT.surface}; border: 1px solid ${ZT.errorBorder}; border-radius: ${ZR.lg}; padding: 20px; max-width: 500px; width: 90%; max-height: 80vh; overflow-y: auto; box-shadow: ${ZS.shadow.panel};`);

    const title = document.createElement('h2');
    title.textContent = $t('adultContentWarning');
    title.style.cssText = `color: ${ZT.textBright}; font-size: ${ZF.display}; font-weight: 600; margin: 0 0 14px 0; text-align: center;`;

    const warning = document.createElement('div');
    warning.innerHTML = `
        <div style="background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3); border-radius: 8px; padding: 16px; margin-bottom: 16px;">
            <p style="color: #fca5a5; font-size: 14px; line-height: 1.6; margin: 0 0 12px 0;">
                <strong>${$t('adultWarningTitle')}</strong>
            </p>
            <p style="color: #fca5a5; font-size: 13px; line-height: 1.6; margin: 0 0 8px 0;">
                ${$t('adultWarningDesc')}
            </p>
            <ul style="color: #fca5a5; font-size: 13px; line-height: 1.6; margin: 8px 0; padding-left: 20px;">
                <li>${$t('adultWarningMinor')}</li>
                <li>${$t('adultWarningUncomfortable')}</li>
                <li>${$t('adultWarningPublic')}</li>
            </ul>
        </div>
        
        <div style="background: rgba(59,130,246,0.1); border: 1px solid rgba(59,130,246,0.3); border-radius: 8px; padding: 16px; margin-bottom: 16px;">
            <p style="color: #93c5fd; font-size: 13px; line-height: 1.6; margin: 0 0 8px 0;">
                <strong>${$t('adultNoticeTitle')}</strong>
            </p>
            <ul style="color: #93c5fd; font-size: 13px; line-height: 1.6; margin: 8px 0; padding-left: 20px;">
                <li>${$t('adultNotice1')}</li>
                <li>${$t('adultNotice2')}</li>
                <li>${$t('adultNotice3')}</li>
                <li>${$t('adultNotice4')}</li>
                <li>${$t('adultNotice5')}</li>
                <li>${$t('adultNotice6')}</li>
            </ul>
        </div>

        <div style="background: rgba(34,197,94,0.1); border: 1px solid rgba(34,197,94,0.3); border-radius: 8px; padding: 16px; margin-bottom: 16px;">
            <p style="color: #86efac; font-size: 13px; line-height: 1.6; margin: 0 0 8px 0;">
                <strong>${$t('adultUnlockFeaturesTitle')}</strong>
            </p>
            <ul style="color: #86efac; font-size: 13px; line-height: 1.6; margin: 8px 0; padding-left: 20px;">
                <li>${$t('adultUnlockFeature1')}</li>
                <li>${$t('adultUnlockFeature2')}</li>
                <li>${$t('adultUnlockFeature3')}</li>
                <li>${$t('adultUnlockFeature4')}</li>
            </ul>
        </div>
    `;

    const checkboxContainer = DOM.div(`display: flex; align-items: flex-start; gap: 8px; margin-bottom: 16px;`);

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = 'adult-consent-checkbox';
    checkbox.style.cssText = `width: 16px; height: 16px; margin-top: 2px; cursor: pointer; accent-color: ${ZT.error};`;

    const checkboxLabel = document.createElement('label');
    checkboxLabel.htmlFor = 'adult-consent-checkbox';
    checkboxLabel.textContent = $t('adultContentAgreement');
    checkboxLabel.style.cssText = `color: ${ZT.text}; font-size: ${ZF.label}; line-height: ${ZF.lhBase}; cursor: pointer;`;

    checkboxContainer.appendChild(checkbox);
    checkboxContainer.appendChild(checkboxLabel);

    const inputContainer = DOM.div(`margin-bottom: 20px;`);

    const inputLabel = document.createElement('div');
    inputLabel.innerHTML = `
        <span style="color: #fca5a5; font-size: 13px; font-weight: 500;">${$t('enterVerification')}</span>
        <span style="color: #ef4444; font-size: 18px; font-weight: 700; background: rgba(239,68,68,0.15); padding: 2px 8px; border-radius: 4px; letter-spacing: 3px; font-family: monospace;">${verificationCode}</span>
    `;
    inputLabel.style.cssText = `margin-bottom: 8px; display: flex; align-items: center; gap: 8px;`;

    const textInput = document.createElement('input');
    textInput.type = 'text';
    textInput.placeholder = isZh ? '请输入上方验证码' : 'Enter the code above';
    textInput.autocomplete = 'off';
    textInput.spellcheck = false;
    textInput.style.cssText = `width: 100%; padding: 0 12px; height: 30px; border: 1px solid ${ZT.errorBorder}; border-radius: ${ZR.sm}; background: ${ZT.glassSunken}; color: ${ZT.text}; font-family: ${ZS.font}; font-size: ${ZF.label}; box-sizing: border-box; outline: none; transition: border-color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing}; user-select: none; -webkit-user-select: none; -moz-user-select: none; -ms-user-select: none;`;
    textInput.onfocus = () => {
        textInput.style.borderColor = ZT.error;
        textInput.style.boxShadow = ZT.errorSoft;
    };
    textInput.onblur = () => {
        textInput.style.borderColor = ZT.errorBorder;
        textInput.style.boxShadow = 'none';
    };
    textInput.onpaste = (e) => {
        e.preventDefault();
        return false;
    };
    textInput.oncopy = (e) => {
        e.preventDefault();
        return false;
    };
    textInput.oncut = (e) => {
        e.preventDefault();
        return false;
    };
    textInput.oncontextmenu = (e) => {
        e.preventDefault();
        return false;
    };

    inputContainer.appendChild(inputLabel);
    inputContainer.appendChild(textInput);

    const errorMsg = document.createElement('div');
    errorMsg.style.cssText = `color: ${ZT.error}; font-size: ${ZF.micro}; margin-top: 4px; min-height: 18px; display: none;`;

    const buttonContainer = DOM.div(`display: flex; gap: 12px; justify-content: center;`);

    const cancelBtn = DOM.btn(`padding: 0 20px; height: 30px; border: 1px solid ${ZT.borderHi}; border-radius: ${ZR.md}; background: transparent; color: ${ZT.textDim}; font-size: ${ZF.label}; font-weight: 600; font-family: ${ZS.font}; cursor: pointer; transition: background ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing};`, $t('cancel'));
    cancelBtn.onmouseenter = () => {
        cancelBtn.style.background = ZT.glassHover;
        cancelBtn.style.color = ZT.textBright;
    };
    cancelBtn.onmouseleave = () => {
        cancelBtn.style.background = 'transparent';
        cancelBtn.style.color = ZT.textDim;
    };
    cancelBtn.onclick = () => {
        if (countdownInterval) {
            clearInterval(countdownInterval);
        }
        document.body.removeChild(overlay);
    };

    const confirmBtn = document.createElement('button');
    confirmBtn.textContent = $t('confirmOpen') + ' (12)';
    confirmBtn.disabled = true;
    confirmBtn.style.cssText = `padding: 0 20px; height: 30px; border: 1px solid ${ZS.action.neutral}; border-radius: ${ZR.md}; background: ${ZS.action.neutral}; color: #fff; font-size: ${ZF.label}; font-weight: 600; font-family: ${ZS.font}; cursor: not-allowed; transition: background ${ZM.fast} ${ZM.easing}; opacity: 0.5;`;

    let countdown = 12;
    let countdownInterval = null;
    let countdownFinished = false;

    function startCountdown() {
        countdownInterval = setInterval(() => {
            countdown--;
            if (countdown > 0) {
                confirmBtn.textContent = `${$t('confirmOpen')} (${countdown})`;
            } else {
                clearInterval(countdownInterval);
                countdownFinished = true;
                confirmBtn.textContent = $t('confirmOpen');
                updateConfirmButton();
            }
        }, 1000);
    }

    startCountdown();

    function updateConfirmButton() {
        const isChecked = checkbox.checked;
        const isTextValid = textInput.value.trim().toUpperCase() === verificationCode;
        const canConfirm = isChecked && isTextValid && countdownFinished;

        confirmBtn.disabled = !canConfirm;
        confirmBtn.style.background = canConfirm ? ZS.action.danger : ZS.action.neutral;
        confirmBtn.style.borderColor = canConfirm ? ZS.action.danger : ZS.action.neutral;
        confirmBtn.style.cursor = canConfirm ? 'pointer' : 'not-allowed';
        confirmBtn.style.opacity = canConfirm ? '1' : '0.5';
    }

    checkbox.onchange = updateConfirmButton;
    textInput.oninput = function() {
        textInput.value = textInput.value.toUpperCase();
        errorMsg.style.display = 'none';
        updateConfirmButton();
    };

    confirmBtn.onmouseenter = () => {
        if (!confirmBtn.disabled) {
            confirmBtn.style.background = ZS.action.dangerHover;
            confirmBtn.style.transform = 'scale(1.02)';
        }
    };
    confirmBtn.onmouseleave = () => {
        if (!confirmBtn.disabled) {
            confirmBtn.style.background = ZS.action.danger;
            confirmBtn.style.transform = 'scale(1)';
        }
    };
    confirmBtn.onclick = () => {
        if (!confirmBtn.disabled) {
            if (textInput.value.trim().toUpperCase() !== verificationCode) {
                adultFailedAttempts++;
                errorMsg.textContent = isZh
                    ? `验证码错误，剩余尝试次数: ${ADULT_MAX_FAILED_ATTEMPTS - adultFailedAttempts}`
                    : `Invalid code, attempts remaining: ${ADULT_MAX_FAILED_ATTEMPTS - adultFailedAttempts}`;
                errorMsg.style.display = 'block';
                textInput.value = '';
                textInput.style.borderColor = ZT.error;
                updateConfirmButton();

                if (adultFailedAttempts >= ADULT_MAX_FAILED_ATTEMPTS) {
                    adultLockoutUntil = Date.now() + ADULT_LOCKOUT_DURATION;
                    adultFailedAttempts = 0;
                    document.body.removeChild(overlay);
                    showToast(isZh ? '验证失败次数过多，已锁定30秒' : 'Too many failed attempts, locked for 30s', 'error');
                }
                return;
            }

            adultFailedAttempts = 0;
            adultContentUnlocked = true;
            adultContentEnabled = true;
            adultUnlockTimestamp = Date.now();
            updateWindowAdultStatus();
            saveAdultContentSettings();
            document.body.removeChild(overlay);
            if (onUnlock) onUnlock();
        }
    };

    buttonContainer.appendChild(cancelBtn);
    buttonContainer.appendChild(confirmBtn);

    dialog.appendChild(title);
    dialog.appendChild(warning);
    dialog.appendChild(checkboxContainer);
    dialog.appendChild(inputContainer);
    dialog.appendChild(errorMsg);
    dialog.appendChild(buttonContainer);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
}

function showConfirmDialog(titleText, messageText, onConfirm, confirmText = '确定', cancelText = '取消') {
    const overlay = DOM.div(`position: fixed; inset: 0; z-index: 20000; display: flex; align-items: center; justify-content: center; background: ${ZT.overlay}; backdrop-filter: ${ZS.blur.control};`);

    const dialog = DOM.div(`background: ${ZT.surfaceBand}, ${ZT.surface}; border: 1px solid ${ZT.line}; border-radius: ${ZR.lg}; padding: 20px; max-width: 400px; width: 90%; box-shadow: ${ZS.shadow.panel};`);

    const title = document.createElement('h2');
    title.textContent = titleText;
    title.style.cssText = `color: ${ZT.textBright}; font-size: ${ZF.title}; font-weight: 600; margin: 0 0 12px 0; text-align: center;`;

    const message = document.createElement('div');
    message.textContent = messageText;
    message.style.cssText = `color: ${ZT.textDim}; font-size: ${ZF.body}; line-height: ${ZF.lhBase}; margin-bottom: 20px; text-align: center;`;

    const buttonContainer = DOM.div(`display: flex; gap: 12px; justify-content: center;`);

    const cancelBtn = DOM.btn(`padding: 0 20px; height: 30px; border: 1px solid ${ZT.borderHi}; border-radius: ${ZR.md}; background: transparent; color: ${ZT.textDim}; font-size: ${ZF.label}; font-weight: 600; font-family: ${ZS.font}; cursor: pointer; transition: background ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing};`, cancelText);
    cancelBtn.onmouseenter = () => {
        cancelBtn.style.background = ZT.glassHover;
        cancelBtn.style.color = ZT.textBright;
    };
    cancelBtn.onmouseleave = () => {
        cancelBtn.style.background = 'transparent';
        cancelBtn.style.color = ZT.textDim;
    };
    cancelBtn.onclick = () => {
        document.body.removeChild(overlay);
    };

    const confirmBtn = DOM.btn(`padding: 0 20px; height: 30px; border: 1px solid ${ZS.action.primary}; border-radius: ${ZR.md}; background: ${ZS.action.primary}; color: #fff; font-size: ${ZF.label}; font-weight: 600; font-family: ${ZS.font}; cursor: pointer; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing};`, confirmText);
    confirmBtn.onmouseenter = () => {
        confirmBtn.style.background = ZS.action.primaryHover;
        confirmBtn.style.borderColor = ZS.action.primaryHover;
        confirmBtn.style.boxShadow = ZS.shadow.control;
    };
    confirmBtn.onmouseleave = () => {
        confirmBtn.style.background = ZS.action.primary;
        confirmBtn.style.borderColor = ZS.action.primary;
        confirmBtn.style.boxShadow = 'none';
    };
    confirmBtn.onclick = () => {
        document.body.removeChild(overlay);
        if (onConfirm) onConfirm();
    };

    buttonContainer.appendChild(cancelBtn);
    buttonContainer.appendChild(confirmBtn);

    dialog.appendChild(title);
    dialog.appendChild(message);
    dialog.appendChild(buttonContainer);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
}

function showAdultCloseConfirmDialog(onConfirm) {
    const overlay = DOM.div(`position: fixed; inset: 0; z-index: 20000; display: flex; align-items: center; justify-content: center; background: ${ZT.overlay}; backdrop-filter: ${ZS.blur.control};`);

    const dialog = DOM.div(`background: ${ZT.surfaceBand}, ${ZT.surface}; border: 1px solid ${ZT.line}; border-radius: ${ZR.lg}; padding: 20px; max-width: 400px; width: 90%; box-shadow: ${ZS.shadow.panel};`);

    const title = document.createElement('h2');
    title.textContent = $t('confirmCloseAdultTitle');
    title.style.cssText = `color: ${ZT.textBright}; font-size: ${ZF.title}; font-weight: 600; margin: 0 0 12px 0; text-align: center;`;

    const message = document.createElement('div');
    message.textContent = $t('confirmCloseAdultMessage');
    message.style.cssText = `color: ${ZT.textDim}; font-size: ${ZF.body}; line-height: ${ZF.lhBase}; margin-bottom: 20px; text-align: center;`;

    const buttonContainer = DOM.div(`display: flex; gap: 12px; justify-content: center;`);

    const cancelBtn = DOM.btn(`padding: 0 20px; height: 30px; border: 1px solid ${ZT.borderHi}; border-radius: ${ZR.md}; background: transparent; color: ${ZT.textDim}; font-size: ${ZF.label}; font-weight: 600; font-family: ${ZS.font}; cursor: pointer; transition: background ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing};`, $t('confirmCloseAdultCancel'));
    cancelBtn.onmouseenter = () => {
        cancelBtn.style.background = ZT.glassHover;
        cancelBtn.style.color = ZT.textBright;
    };
    cancelBtn.onmouseleave = () => {
        cancelBtn.style.background = 'transparent';
        cancelBtn.style.color = ZT.textDim;
    };
    cancelBtn.onclick = () => {
        document.body.removeChild(overlay);
    };

    const confirmBtn = DOM.btn(`padding: 0 20px; height: 30px; border: 1px solid ${ZS.action.primary}; border-radius: ${ZR.md}; background: ${ZS.action.primary}; color: #fff; font-size: ${ZF.label}; font-weight: 600; font-family: ${ZS.font}; cursor: pointer; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing};`, $t('confirmCloseAdultConfirm'));
    confirmBtn.onmouseenter = () => {
        confirmBtn.style.background = ZS.action.primaryHover;
        confirmBtn.style.borderColor = ZS.action.primaryHover;
        confirmBtn.style.boxShadow = ZS.shadow.control;
    };
    confirmBtn.onmouseleave = () => {
        confirmBtn.style.background = ZS.action.primary;
        confirmBtn.style.borderColor = ZS.action.primary;
        confirmBtn.style.boxShadow = 'none';
    };
    confirmBtn.onclick = () => {
        document.body.removeChild(overlay);
        if (onConfirm) onConfirm();
    };

    buttonContainer.appendChild(cancelBtn);
    buttonContainer.appendChild(confirmBtn);

    dialog.appendChild(title);
    dialog.appendChild(message);
    dialog.appendChild(buttonContainer);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
}

function loadNodeSettings() {
    try {
        const saved = localStorage.getItem('zhiai_tag_selector_node_settings');
        if (saved) {
            const settings = JSON.parse(saved);
            return {
                showInsertBtn: settings.showInsertBtn !== false && settings.showInputBtns !== false,
                showClearBtn: settings.showClearBtn !== false && settings.showInputBtns !== false
            };
        }
    } catch (e) {}
    return { showInsertBtn: true, showClearBtn: true };
}

function saveNodeSettings(settings) {
    try {
        localStorage.setItem('zhiai_tag_selector_node_settings', JSON.stringify(settings));
    } catch (e) {}
}

function createSettingsToggle(initialEnabled, onChange) {
    const toggle = DOM.div(`display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 3px 10px; border-radius: ${ZR.sm}; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}; flex-shrink: 0;`);
    let enabled = initialEnabled;

    const updateStyle = () => {
        toggle.style.background = enabled ? ZS.action.primary : ZT.glassSunken;
        toggle.style.border = `1px solid ${enabled ? ZS.action.primary : ZT.border}`;
        toggleText.textContent = enabled ? $t('switchOn') : $t('switchOff');
        toggleText.style.color = enabled ? '#fff' : ZT.textFaint;
    };

    const toggleText = document.createElement('span');
    toggleText.style.cssText = `font-size: ${ZF.micro}; font-weight: 600; transition: color ${ZM.fast} ${ZM.easing}; white-space: nowrap;`;
    toggle.appendChild(toggleText);
    updateStyle();

    toggle.onclick = () => {
        enabled = !enabled;
        updateStyle();
        onChange(enabled);
    };

    toggle.onmouseenter = () => {
        toggle.style.background = enabled ? ZS.action.primaryHover : ZT.glassHover;
    };
    toggle.onmouseleave = () => {
        toggle.style.background = enabled ? ZS.action.primary : ZT.glassSunken;
    };

    return toggle;
}

async function showInspirationSelector(anchorEl, tagEditWidget) {
    const existing = document.getElementById('inspiration-selector-panel');
    if (existing) {
        existing.remove();
        return;
    }

    if (!tagsData) {
        await ensureTagsData();
    }

    if (!tagsData) {
        showToast($t('dataLoadFailed'), 'error');
        return;
    }

    const inspirationCategories = tagsData['灵感发现'] || {};
    let categoryNames = Object.keys(inspirationCategories);

    if (!adultContentEnabled) {
        categoryNames = categoryNames.filter(cat => cat !== '涩境');
    }

    for (const name of categoryNames) {
        if (!isInspirationSubLoaded(name)) {
            await ensureInspirationSub(name);
        }
    }
    
    const inspirationSets = [];
    categoryNames.forEach(cat => {
        const subCategoryData = inspirationCategories[cat];
        if (subCategoryData) {
            Object.values(subCategoryData).forEach(tag => {
                inspirationSets.push({
                    name: tag.display || tag.name || tag.value,
                    value: tag.value,
                    category: cat
                });
            });
        }
    });

    const panel = document.createElement('div');
    panel.id = 'inspiration-selector-panel';
    panel.style.cssText = `position: fixed; background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border: 1px solid rgba(59,130,246,0.4); border-radius: 8px; padding: 8px; width: 360px; height: 360px; color: #e2e8f0; box-shadow: 0 12px 40px rgba(0,0,0,0.5); z-index: 10001; display: flex; flex-direction: column; overflow: hidden; gap: 6px;`;

    const rect = anchorEl.getBoundingClientRect();
    panel.style.top = (rect.bottom + 4) + 'px';
    panel.style.left = rect.left + 'px';

    const titleBar = DOM.div(`display: flex; align-items: center; justify-content: space-between; padding: 0px 4px 0px 10px; font-size: 12px; font-weight: 700; color: #38bdf8; border-radius: 6px; flex-shrink: 0; letter-spacing: 0.5px; line-height: 1.1;`);
    const titleText = DOM.span(`text-align: center; flex: 1;`);
    titleText.textContent = $t('insertInspirationSet');
    titleBar.appendChild(titleText);
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;
    closeBtn.style.cssText = `background: none; border: none; color: #64748b; cursor: pointer; padding: 2px; border-radius: 3px; display: flex; align-items: center; justify-content: center; transition: all 0.15s ease;`;
    closeBtn.onmouseenter = () => { closeBtn.style.color = '#e2e8f0'; closeBtn.style.background = 'rgba(239,68,68,0.2)'; };
    closeBtn.onmouseleave = () => { closeBtn.style.color = '#64748b'; closeBtn.style.background = 'none'; };
    closeBtn.onclick = () => { panel.remove(); };
    titleBar.appendChild(closeBtn);
    panel.appendChild(titleBar);

    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.placeholder = $t('searchTags');
    searchInput.style.cssText = `width: 100%; background: rgba(30,41,59,0.8); border: 1px solid rgba(59,130,246,0.3); border-radius: 6px; padding: 6px 10px; color: #e2e8f0; font-size: 12px; outline: none; transition: border-color 0.2s; flex-shrink: 0;`;
    searchInput.onfocus = () => { searchInput.style.borderColor = 'rgba(59,130,246,0.6)'; };
    searchInput.onblur = () => { searchInput.style.borderColor = 'rgba(59,130,246,0.3)'; };
    panel.appendChild(searchInput);

    const mainContent = DOM.div(`display: flex; flex: 1; min-height: 0; gap: 6px;`);

    const catSidebar = DOM.div(`width: 90px; flex-shrink: 0; background: rgba(15,23,42,0.5); border-radius: 6px; overflow-y: auto; display: flex; flex-direction: column; gap: 2px; padding: 4px;`);

    const listContainer = DOM.div(`flex: 1; overflow-y: auto; min-height: 0;`);

    mainContent.appendChild(catSidebar);
    mainContent.appendChild(listContainer);
    panel.appendChild(mainContent);

    let selectedCatValue = '';

    const renderSidebar = () => {
        catSidebar.innerHTML = '';

        const allItem = DOM.div(`padding: 7px 8px; font-size: 11px; color: ${selectedCatValue === '' ? '#93c5fd' : '#94a3b8'}; cursor: pointer; border-radius: 4px; transition: all 0.15s ease; background: ${selectedCatValue === '' ? 'rgba(59,130,246,0.2)' : 'transparent'}; font-weight: ${selectedCatValue === '' ? '600' : '400'}; border-left: 2px solid ${selectedCatValue === '' ? '#3b82f6' : 'transparent'};`);
        allItem.textContent = $t('allCategories');
        allItem.onmouseenter = () => { if (selectedCatValue !== '') { allItem.style.background = 'rgba(59,130,246,0.1)'; allItem.style.color = '#93c5fd'; } };
        allItem.onmouseleave = () => { if (selectedCatValue !== '') { allItem.style.background = 'transparent'; allItem.style.color = '#94a3b8'; } };
        allItem.onclick = () => { selectedCatValue = ''; renderSidebar(); renderList(); };
        catSidebar.appendChild(allItem);

        categoryNames.forEach(cat => {
            const item = DOM.div(`padding: 7px 8px; font-size: 11px; color: ${selectedCatValue === cat ? '#93c5fd' : '#94a3b8'}; cursor: pointer; border-radius: 4px; transition: all 0.15s ease; background: ${selectedCatValue === cat ? 'rgba(59,130,246,0.2)' : 'transparent'}; font-weight: ${selectedCatValue === cat ? '600' : '400'}; border-left: 2px solid ${selectedCatValue === cat ? '#3b82f6' : 'transparent'}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`);
            item.textContent = cat;
            item.title = cat;
            item.onmouseenter = () => { if (selectedCatValue !== cat) { item.style.background = 'rgba(59,130,246,0.1)'; item.style.color = '#93c5fd'; } };
            item.onmouseleave = () => { if (selectedCatValue !== cat) { item.style.background = 'transparent'; item.style.color = '#94a3b8'; } };
            item.onclick = () => { selectedCatValue = cat; renderSidebar(); renderList(); };
            catSidebar.appendChild(item);
        });
    };

    const renderList = () => {
        listContainer.innerHTML = '';
        const keyword = searchInput.value.trim().toLowerCase();

        let filteredSets = inspirationSets;
        if (selectedCatValue && selectedCatValue !== '') {
            filteredSets = inspirationSets.filter(set => set.category === selectedCatValue);
        }

        filteredSets = filteredSets.filter(set => {
            if (!keyword) return true;
            return set.name.toLowerCase().includes(keyword) || set.value.toLowerCase().includes(keyword);
        });

        if (filteredSets.length === 0) {
            const emptyMsg = DOM.div(`text-align: center; color: #64748b; padding: 16px 8px; font-size: 12px;`);
            emptyMsg.textContent = $t('noInspirationFound');
            listContainer.appendChild(emptyMsg);
            return;
        }

        filteredSets.forEach((set, index) => {
            if (index > 0) {
                const divider = DOM.div(`height: 1px; background: rgba(59,130,246,0.15); margin: 4px 0;`);
                listContainer.appendChild(divider);
            }

            const item = DOM.div(`padding: 6px 10px; font-size: 12px; color: #e2e8f0; cursor: pointer; border-radius: 4px; transition: all 0.2s ease; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: flex; align-items: center; gap: 6px;`);

            let catTag = null;
            if (selectedCatValue === '' && set.category) {
                catTag = DOM.div(`background: rgba(59,130,246,0.25); color: #60a5fa; padding: 1px 6px; border-radius: 3px; font-size: 10px; font-weight: 500; white-space: nowrap; flex-shrink: 0; transition: all 0.2s ease;`);
                catTag.textContent = set.category;
                item.appendChild(catTag);
            }

            const displayText = DOM.span(`overflow: hidden; text-overflow: ellipsis; white-space: nowrap; transition: color 0.2s ease;`);
            displayText.textContent = set.name;
            item.appendChild(displayText);

            item.title = set.value;

            item.onmouseenter = () => {
                item.style.background = 'rgba(59,130,246,0.15)';
                displayText.style.color = '#93c5fd';
                if (catTag) {
                    catTag.style.background = 'rgba(59,130,246,0.35)';
                    catTag.style.color = '#93c5fd';
                }
            };
            item.onmouseleave = () => {
                item.style.background = 'transparent';
                displayText.style.color = '#e2e8f0';
                if (catTag) {
                    catTag.style.background = 'rgba(59,130,246,0.25)';
                    catTag.style.color = '#60a5fa';
                }
            };
            item.onclick = () => {
                const inputEl = tagEditWidget.inputEl;
                if (inputEl.value) {
                    inputEl.value = set.value + ", " + inputEl.value;
                } else {
                    inputEl.value = set.value;
                }
                tagEditWidget.value = inputEl.value;
                inputEl.dispatchEvent(new Event('input', { bubbles: true }));
                panel.remove();
                showToast($t('inspirationInserted'), 'success', 1500);
            };

            listContainer.appendChild(item);
        });
    };

    searchInput.addEventListener('input', renderList);

    renderSidebar();
    renderList();

    const backdrop = document.createElement('div');
    backdrop.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;z-index:10000;';
    document.body.appendChild(backdrop);
    document.body.appendChild(panel);

    const origRemove = panel.remove.bind(panel);
    panel.remove = () => {
        origRemove();
        if (backdrop.parentNode) backdrop.remove();
    };
    backdrop.onclick = () => panel.remove();

    setTimeout(() => { searchInput.focus(); }, 50);
}

async function fetchUserTags() {
    try {
        const response = await fetch('/zhiai/user_tags');
        if (!response.ok) return null;
        const rawData = await response.json();
        if (!rawData || typeof rawData !== 'object') return null;
        return Object.entries(rawData).map(([tagName, tagData]) => {
            const tag = {
                display: tagName,
                value: typeof tagData === 'string' ? tagData : ((tagData && tagData.content) || tagName)
            };
            if (tagData && typeof tagData === 'object' && tagData.category) {
                tag.category = tagData.category;
            }
            return tag;
        });
    } catch (error) {
        console.error('Error loading user tags:', error);
        return null;
    }
}

async function showCustomTagInsertSelector(anchorEl, tagEditWidget, node) {
    const existing = document.getElementById('custom-tag-insert-panel');
    if (existing) {
        existing.remove();
        return;
    }

    // 插入面板只需要用户自定义标签，按需轻量加载，避免拉取全量标签数据
    const fetchedCustomTags = await fetchUserTags();
    // 每次打开都拉取最新的分类组别，避免新建分类后菜单不更新
    await loadCustomTagCategories();

    const panel = document.createElement('div');
    panel.id = 'custom-tag-insert-panel';
    panel.style.cssText = `position: fixed; background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border: 1px solid rgba(59,130,246,0.4); border-radius: 8px; padding: 8px; width: 360px; height: 360px; color: #e2e8f0; box-shadow: 0 12px 40px rgba(0,0,0,0.5); z-index: 10001; display: flex; flex-direction: column; overflow: hidden; gap: 6px;`;

    const rect = anchorEl.getBoundingClientRect();
    panel.style.top = (rect.bottom + 4) + 'px';
    panel.style.left = rect.left + 'px';

    const titleBar = DOM.div(`display: flex; align-items: center; justify-content: space-between; padding: 0px 4px 0px 10px; font-size: 12px; font-weight: 700; color: #38bdf8; border-radius: 6px; flex-shrink: 0; letter-spacing: 0.5px; line-height: 1.1;`);
    const titleText = DOM.span(`text-align: center; flex: 1;`);
    titleText.textContent = $t('insertCustomTag');
    titleBar.appendChild(titleText);
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;
    closeBtn.style.cssText = `background: none; border: none; color: #64748b; cursor: pointer; padding: 2px; border-radius: 3px; display: flex; align-items: center; justify-content: center; transition: all 0.15s ease;`;
    closeBtn.onmouseenter = () => { closeBtn.style.color = '#e2e8f0'; closeBtn.style.background = 'rgba(239,68,68,0.2)'; };
    closeBtn.onmouseleave = () => { closeBtn.style.color = '#64748b'; closeBtn.style.background = 'none'; };
    closeBtn.onclick = () => { panel.remove(); };
    titleBar.appendChild(closeBtn);
    panel.appendChild(titleBar);

    const customTags = fetchedCustomTags
        ?? (tagsData?.['自定义']?.['我的标签'] || []);

    const grouped = {};
    grouped[''] = [];
    customTags.forEach(tag => {
        const cat = tag.category || '';
        if (!grouped[cat]) grouped[cat] = [];
        grouped[cat].push(tag);
    });

    // 侧栏分类 = 已有标签的分类 ∪ 已设定的分类组别（即使该分类下暂无标签也显示）
    const catSet = new Set(Object.keys(grouped).filter(Boolean));
    customTagCategories.forEach(cat => {
        if (cat) catSet.add(cat);
    });

    const sortedCats = [...catSet].sort((a, b) => a.localeCompare(b));

    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.placeholder = $t('searchTags');
    searchInput.style.cssText = `width: 100%; background: rgba(30,41,59,0.8); border: 1px solid rgba(59,130,246,0.3); border-radius: 6px; padding: 6px 10px; color: #e2e8f0; font-size: 12px; outline: none; transition: border-color 0.2s; flex-shrink: 0;`;
    searchInput.onfocus = () => { searchInput.style.borderColor = 'rgba(59,130,246,0.6)'; };
    searchInput.onblur = () => { searchInput.style.borderColor = 'rgba(59,130,246,0.3)'; };
    panel.appendChild(searchInput);

    const mainContent = DOM.div(`display: flex; flex: 1; min-height: 0; gap: 6px;`);

    const catSidebar = DOM.div(`width: 90px; flex-shrink: 0; background: rgba(15,23,42,0.5); border-radius: 6px; overflow-y: auto; display: flex; flex-direction: column; gap: 2px; padding: 4px;`);

    const listContainer = DOM.div(`flex: 1; overflow-y: auto; min-height: 0;`);

    mainContent.appendChild(catSidebar);
    mainContent.appendChild(listContainer);
    panel.appendChild(mainContent);

    let selectedCatValue = '';

    const renderSidebar = () => {
        catSidebar.innerHTML = '';

        const allItem = DOM.div(`padding: 7px 8px; font-size: 11px; color: ${selectedCatValue === '' ? '#93c5fd' : '#94a3b8'}; cursor: pointer; border-radius: 4px; transition: all 0.15s ease; background: ${selectedCatValue === '' ? 'rgba(59,130,246,0.2)' : 'transparent'}; font-weight: ${selectedCatValue === '' ? '600' : '400'}; border-left: 2px solid ${selectedCatValue === '' ? '#3b82f6' : 'transparent'};`);
        allItem.textContent = $t('allCategories');
        allItem.onmouseenter = () => { if (selectedCatValue !== '') { allItem.style.background = 'rgba(59,130,246,0.1)'; allItem.style.color = '#93c5fd'; } };
        allItem.onmouseleave = () => { if (selectedCatValue !== '') { allItem.style.background = 'transparent'; allItem.style.color = '#94a3b8'; } };
        allItem.onclick = () => { selectedCatValue = ''; renderSidebar(); renderList(); };
        catSidebar.appendChild(allItem);

        const uncItem = DOM.div(`padding: 7px 8px; font-size: 11px; color: ${selectedCatValue === '__uncategorized__' ? '#93c5fd' : '#94a3b8'}; cursor: pointer; border-radius: 4px; transition: all 0.15s ease; background: ${selectedCatValue === '__uncategorized__' ? 'rgba(59,130,246,0.2)' : 'transparent'}; font-weight: ${selectedCatValue === '__uncategorized__' ? '600' : '400'}; border-left: 2px solid ${selectedCatValue === '__uncategorized__' ? '#3b82f6' : 'transparent'}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`);
        uncItem.textContent = $t('uncategorized');
        uncItem.title = $t('uncategorized');
        uncItem.onmouseenter = () => { if (selectedCatValue !== '__uncategorized__') { uncItem.style.background = 'rgba(59,130,246,0.1)'; uncItem.style.color = '#93c5fd'; } };
        uncItem.onmouseleave = () => { if (selectedCatValue !== '__uncategorized__') { uncItem.style.background = 'transparent'; uncItem.style.color = '#94a3b8'; } };
        uncItem.onclick = () => { selectedCatValue = '__uncategorized__'; renderSidebar(); renderList(); };
        catSidebar.appendChild(uncItem);

        sortedCats.forEach(cat => {
            if (!cat) return;
            const item = DOM.div(`padding: 7px 8px; font-size: 11px; color: ${selectedCatValue === cat ? '#93c5fd' : '#94a3b8'}; cursor: pointer; border-radius: 4px; transition: all 0.15s ease; background: ${selectedCatValue === cat ? 'rgba(59,130,246,0.2)' : 'transparent'}; font-weight: ${selectedCatValue === cat ? '600' : '400'}; border-left: 2px solid ${selectedCatValue === cat ? '#3b82f6' : 'transparent'}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`);
            item.textContent = cat;
            item.title = cat;
            item.onmouseenter = () => { if (selectedCatValue !== cat) { item.style.background = 'rgba(59,130,246,0.1)'; item.style.color = '#93c5fd'; } };
            item.onmouseleave = () => { if (selectedCatValue !== cat) { item.style.background = 'transparent'; item.style.color = '#94a3b8'; } };
            item.onclick = () => { selectedCatValue = cat; renderSidebar(); renderList(); };
            catSidebar.appendChild(item);
        });
    };

    const renderList = () => {
        listContainer.innerHTML = '';
        const keyword = searchInput.value.trim().toLowerCase();

        let filteredCats = sortedCats;
        if (selectedCatValue === '__uncategorized__') {
            filteredCats = [''];
        } else if (selectedCatValue) {
            filteredCats = sortedCats.filter(c => c === selectedCatValue);
        }

        let hasResults = false;
        const allTags = [];

        filteredCats.forEach(cat => {
            const tags = (grouped[cat] || []).filter(tag => {
                if (!keyword) return true;
                return tag.display.toLowerCase().includes(keyword) || tag.value.toLowerCase().includes(keyword);
            });

            if (tags.length === 0) return;
            hasResults = true;

            tags.forEach(tag => {
                allTags.push(tag);
            });
        });

        allTags.forEach((tag, index) => {
                const item = DOM.div(`padding: 6px 10px; font-size: 12px; color: #e2e8f0; cursor: pointer; border-radius: 4px; transition: all 0.2s ease; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; display: flex; align-items: center; gap: 6px;`);
                
                if (index > 0) {
                    const divider = DOM.div(`height: 1px; background: rgba(59,130,246,0.15); margin: 4px 0;`);
                    listContainer.appendChild(divider);
                }
                
                let catTag = null;
                if (selectedCatValue === '' && tag.category) {
                    catTag = DOM.div(`background: rgba(59,130,246,0.25); color: #60a5fa; padding: 1px 6px; border-radius: 3px; font-size: 10px; font-weight: 500; white-space: nowrap; flex-shrink: 0; transition: all 0.2s ease;`);
                    catTag.textContent = tag.category;
                    item.appendChild(catTag);
                }
                
                const displayText = DOM.span(`overflow: hidden; text-overflow: ellipsis; white-space: nowrap; transition: color 0.2s ease;`);
                displayText.textContent = tag.display;
                item.appendChild(displayText);
                
                item.title = tag.value;

                item.onmouseenter = () => {
                    item.style.background = 'rgba(59,130,246,0.15)';
                    displayText.style.color = '#93c5fd';
                    if (catTag) {
                        catTag.style.background = 'rgba(59,130,246,0.35)';
                        catTag.style.color = '#93c5fd';
                    }
                };
                item.onmouseleave = () => {
                    item.style.background = 'transparent';
                    displayText.style.color = '#e2e8f0';
                    if (catTag) {
                        catTag.style.background = 'rgba(59,130,246,0.25)';
                        catTag.style.color = '#60a5fa';
                    }
                };
                item.onclick = () => {
                    const inputEl = tagEditWidget.inputEl;
                    inputEl.value = tag.value;
                    tagEditWidget.value = inputEl.value;
                    inputEl.dispatchEvent(new Event('input', { bubbles: true }));
                    panel.remove();
                    showToast($t('tagInserted'), 'info', 1500);
                };

                listContainer.appendChild(item);
            });

        if (!hasResults) {
            const emptyMsg = DOM.div(`text-align: center; color: #64748b; padding: 16px 8px; font-size: 12px;`);
            if (keyword) {
                emptyMsg.textContent = $t('noTagsFound');
            } else if (selectedCatValue === '__uncategorized__') {
                emptyMsg.textContent = $t('noCustomTagsToInsert');
            } else if (selectedCatValue) {
                emptyMsg.textContent = $t('emptyCategoryTags');
            } else {
                emptyMsg.textContent = customTags.length === 0 ? $t('noCustomTagsToInsert') : $t('noTagsFound');
            }
            listContainer.appendChild(emptyMsg);
        }
    };

    searchInput.addEventListener('input', renderList);

    renderSidebar();
    renderList();

    const backdrop = document.createElement('div');
    backdrop.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;z-index:10000;';
    document.body.appendChild(backdrop);
    document.body.appendChild(panel);

    const origRemove = panel.remove.bind(panel);
    panel.remove = () => {
        origRemove();
        if (backdrop.parentNode) backdrop.remove();
    };
    backdrop.onclick = () => panel.remove();

    setTimeout(() => { searchInput.focus(); }, 50);
}

function showSettingsDropdown(anchorEl) {
    const existing = document.getElementById('settings-dropdown-panel');
    if (existing) {
        existing.remove();
        return;
    }

    const panel = document.createElement('div');
    panel.id = 'settings-dropdown-panel';
    panel.style.cssText = `position: fixed; background: linear-gradient(180deg, rgba(59, 130, 246, 0.26), rgba(59, 130, 246, 0.08) 28px, transparent 28px), ${ZT.surface}; border: 1px solid ${ZT.line}; border-radius: ${ZR.lg}; padding: 6px 12px 10px; width: 320px; color: ${ZT.text}; box-shadow: 0 8px 20px rgba(2, 6, 23, 0.86), 0 2px 6px rgba(2, 6, 23, 0.68), inset 0 1px 0 rgba(255, 255, 255, 0.07); backdrop-filter: ${ZS.blur.control}; z-index: 10001; display: flex; flex-direction: column; overflow: hidden; gap: 6px;`;

    const rect = anchorEl.getBoundingClientRect();
    panel.style.bottom = (window.innerHeight - rect.top + 6) + 'px';
    panel.style.left = rect.left + 'px';

    const header = DOM.div(`height: 18px; margin: 0 0 2px 0; padding: 0; display: flex; align-items: center; justify-content: flex-start; gap: 6px; font-size: ${ZF.title}; font-weight: 600; color: ${ZT.textBright}; text-align: left;`);

    const headerIcon = createTitleIconSvg(EXTRACTOR_GEAR_ICON_SVG);
    headerIcon.style.cssText = 'display: inline-flex; align-items: center; justify-content: center; flex: none; color: inherit; opacity: 0.85;';

    const headerText = DOM.span('');
    headerText.textContent = $t('nodeSettings');

    header.appendChild(headerIcon);
    header.appendChild(headerText);
    panel.appendChild(header);

    const nodeSettings = loadNodeSettings();

    const insertBtnRow = DOM.div(`display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; background: ${ZT.glassSunken}; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm};`);
    const insertBtnLeft = DOM.div(`display: flex; flex-direction: column; gap: 2px;`);
    const insertBtnLabel = DOM.span(`font-size: ${ZF.label}; font-weight: 600; color: ${ZT.text};`);
    insertBtnLabel.textContent = $t('showInsertBtn');
    insertBtnLeft.appendChild(insertBtnLabel);
    const insertBtnDesc = DOM.span(`font-size: ${ZF.micro}; color: ${ZT.textFaint};`);
    insertBtnDesc.textContent = $t('showInsertBtnDesc');
    insertBtnLeft.appendChild(insertBtnDesc);
    insertBtnRow.appendChild(insertBtnLeft);
    const insertBtnToggle = createSettingsToggle(nodeSettings.showInsertBtn !== false, (enabled) => {
        nodeSettings.showInsertBtn = enabled;
        saveNodeSettings(nodeSettings);
        applyInputBtnVisibility();
    });
    insertBtnRow.appendChild(insertBtnToggle);
    panel.appendChild(insertBtnRow);

    const clearBtnRow = DOM.div(`display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; background: ${ZT.glassSunken}; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm};`);
    const clearBtnLeft = DOM.div(`display: flex; flex-direction: column; gap: 2px;`);
    const clearBtnLabel = DOM.span(`font-size: ${ZF.label}; font-weight: 600; color: ${ZT.text};`);
    clearBtnLabel.textContent = $t('showClearBtn');
    clearBtnLeft.appendChild(clearBtnLabel);
    const clearBtnDesc = DOM.span(`font-size: ${ZF.micro}; color: ${ZT.textFaint};`);
    clearBtnDesc.textContent = $t('showClearBtnDesc');
    clearBtnLeft.appendChild(clearBtnDesc);
    clearBtnRow.appendChild(clearBtnLeft);
    const clearBtnToggle = createSettingsToggle(nodeSettings.showClearBtn !== false, (enabled) => {
        nodeSettings.showClearBtn = enabled;
        saveNodeSettings(nodeSettings);
        applyInputBtnVisibility();
    });
    clearBtnRow.appendChild(clearBtnToggle);
    panel.appendChild(clearBtnRow);

    const adultRow = DOM.div(`display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; background: ${adultContentEnabled ? ZT.errorSoft : ZT.glassSunken}; border: 1px solid ${adultContentEnabled ? ZT.errorBorder : ZT.border}; border-radius: ${ZR.sm};`);

    const adultLeft = DOM.div(`display: flex; flex-direction: column; gap: 2px;`);

    const adultLabel = DOM.span(`font-size: ${ZF.label}; font-weight: 600; color: ${adultContentEnabled ? ZT.error : ZT.text};`);
    adultLabel.textContent = $t('adultContentSetting');
    adultLeft.appendChild(adultLabel);

    const adultDesc = DOM.span(`font-size: ${ZF.micro}; color: ${ZT.textFaint};`);
    adultDesc.textContent = $t('adultContentDesc');
    adultLeft.appendChild(adultDesc);

    adultRow.appendChild(adultLeft);

    const adultToggle = DOM.div(`display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 3px 10px; border-radius: ${ZR.sm}; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}; background: ${adultContentEnabled ? ZS.action.danger : ZT.glassSoft}; border: 1px solid ${adultContentEnabled ? ZS.action.danger : ZT.border}; flex-shrink: 0;`);

    const adultToggleText = document.createElement('span');
    adultToggleText.textContent = adultContentEnabled ? $t('adultContentEnabled') : $t('adultContentDisabled');
    adultToggleText.style.cssText = `color: ${adultContentEnabled ? '#fff' : ZT.textDim}; font-size: ${ZF.micro}; font-weight: 600; transition: color ${ZM.fast} ${ZM.easing}; white-space: nowrap;`;
    adultToggle.appendChild(adultToggleText);
    adultRow.appendChild(adultToggle);

    adultToggle.onclick = () => {
        if (!adultContentEnabled) {
            panel.remove();
            showAdultUnlockDialog(() => {
                initializeCategoryList();
            });
        } else {
            panel.remove();
            showAdultCloseConfirmDialog(() => {
                adultContentEnabled = false;
                adultContentUnlocked = false;
                adultUnlockTimestamp = 0;
                if (randomSettings.includeNSFW) {
                    randomSettings.includeNSFW = false;
                    if (randomSettings.randomSource === INSPIRATION_ADULT_SOURCE) {
                        randomSettings.randomSource = RANDOM_SOURCE_INSPIRATION;
                    }
                    saveRandomSettings();
                }
                if (randomSourceDropdownRefresh) randomSourceDropdownRefresh();
                let inspirationDisabled = false;
                INSPIRATION_GATED_PATHS.forEach(path => {
                    const setting = randomSettings.categories?.[path];
                    if (setting && setting.enabled) {
                        setting.enabled = false;
                        inspirationDisabled = true;
                    }
                });
                if (inspirationDisabled) saveRandomSettings();
                document.querySelectorAll('.zhiai-nsfw-toggle').forEach(toggle => {
                    if (!toggle.checked) return;
                    toggle.checked = false;
                    toggle.dispatchEvent(new Event('change'));
                });
                updateWindowAdultStatus();
                saveAdultContentSettings();
                initializeCategoryList();
            });
        }
    };

    adultToggle.onmouseenter = () => {
        adultToggle.style.background = adultContentEnabled ? ZS.action.dangerHover : ZT.glassHover;
    };
    adultToggle.onmouseleave = () => {
        adultToggle.style.background = adultContentEnabled ? ZS.action.danger : ZT.glassSoft;
    };

    panel.appendChild(adultRow);

    document.body.appendChild(panel);
}

function createAdultToggleButton() {
    const wrapper = DOM.div(`margin-top: auto; padding: 8px 12px; display: flex; flex-direction: column; align-items: center; gap: 4px; position: relative; border-top: 1px solid rgba(148,163,184,0.2); background: ${adultContentEnabled ? 'linear-gradient(180deg, rgba(127,29,29,0.4) 0%, rgba(69,10,10,0.6) 100%)' : 'linear-gradient(135deg, #2d3748 0%, #1e293b 100%)'}; border: 1px solid ${adultContentEnabled ? 'rgba(239,68,68,0.8)' : 'rgba(100,116,139,0.4)'}; border-radius: 8px; margin: 8px 4px; transition: all 0.3s ease; box-shadow: ${adultContentEnabled ? '0 0 12px rgba(239,68,68,0.35), inset 0 0 16px rgba(239,68,68,0.12)' : '0 2px 8px rgba(0,0,0,0.2)'};`);

    const titleSection = DOM.div(`display: flex; align-items: center; justify-content: center; gap: 2px; padding-bottom: 4px; width: 100%;`);

    const titleIcon = document.createElement('span');
    titleIcon.textContent = '🔞';
    titleIcon.style.cssText = `font-size: 13px; filter: ${adultContentEnabled ? 'grayscale(0%)' : 'grayscale(100%)'}; opacity: ${adultContentEnabled ? '1' : '0.4'}; transition: all 0.3s ease;`;

    const title = document.createElement('span');
    title.textContent = $t('adultContent');
    title.style.cssText = `color: ${adultContentEnabled ? 'rgba(252,165,165,0.9)' : 'rgba(148,163,184,0.7)'}; font-size: 11px; font-weight: 500; letter-spacing: 0.5px; white-space: nowrap; flex-shrink: 0;`;

    titleSection.appendChild(titleIcon);
    titleSection.appendChild(title);

    const button = DOM.div(`display: inline-flex; align-items: center; justify-content: center; cursor: pointer; padding: 3px 6px; border-radius: 4px; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); background: ${adultContentEnabled ? 'rgba(239,68,68,0.85)' : 'rgba(59,130,246,0.2)'}; border: 1px solid ${adultContentEnabled ? 'rgba(239,68,68,0.9)' : 'rgba(59,130,246,0.6)'}; width: fit-content;`);

    const buttonText = document.createElement('span');
    buttonText.textContent = adultContentEnabled ? $t('unlock') : $t('lock');
    buttonText.style.cssText = `color: ${adultContentEnabled ? '#ffffff' : '#60a5fa'}; font-size: 12px; font-weight: 500; transition: all 0.3s ease;`;

    button.appendChild(buttonText);
    wrapper.appendChild(titleSection);
    wrapper.appendChild(button);

    button.onclick = () => {
        if (!adultContentEnabled) {
            showAdultUnlockDialog(() => {
                updateAdultToggleUI(titleIcon, title, button, buttonText, wrapper);
                initializeCategoryList();
            });
        } else {
            showAdultCloseConfirmDialog(() => {
                adultContentEnabled = false;
                adultContentUnlocked = false;
                adultUnlockTimestamp = 0;
                if (randomSettings.includeNSFW) {
                    randomSettings.includeNSFW = false;
                    if (randomSettings.randomSource === INSPIRATION_ADULT_SOURCE) {
                        randomSettings.randomSource = RANDOM_SOURCE_INSPIRATION;
                    }
                    saveRandomSettings();
                }
                if (randomSourceDropdownRefresh) randomSourceDropdownRefresh();
                let inspirationDisabled = false;
                INSPIRATION_GATED_PATHS.forEach(path => {
                    const setting = randomSettings.categories?.[path];
                    if (setting && setting.enabled) {
                        setting.enabled = false;
                        inspirationDisabled = true;
                    }
                });
                if (inspirationDisabled) saveRandomSettings();
                document.querySelectorAll('.zhiai-nsfw-toggle').forEach(toggle => {
                    if (!toggle.checked) return;
                    toggle.checked = false;
                    toggle.dispatchEvent(new Event('change'));
                });
                updateWindowAdultStatus();
                saveAdultContentSettings();
                updateAdultToggleUI(titleIcon, title, button, buttonText, wrapper);
                initializeCategoryList();
            });
        }
    };

    button.onmouseenter = () => {
        button.style.transform = 'scale(1.02)';
        button.style.background = adultContentEnabled
            ? 'rgba(220,38,38,0.95)'
            : 'rgba(59,130,246,0.35)';
    };

    button.onmouseleave = () => {
        button.style.transform = 'scale(1)';
        button.style.background = adultContentEnabled
            ? 'rgba(239,68,68,0.85)'
            : 'rgba(59,130,246,0.2)';
    };

    return wrapper;
}

function updateAdultToggleUI(titleIcon, title, button, buttonText, wrapper) {
    titleIcon.style.filter = adultContentEnabled ? 'grayscale(0%)' : 'grayscale(100%)';
    titleIcon.style.opacity = adultContentEnabled ? '1' : '0.4';
    title.style.color = adultContentEnabled ? 'rgba(252,165,165,0.9)' : 'rgba(148,163,184,0.7)';

    buttonText.textContent = adultContentEnabled ? $t('unlock') : $t('lock');
    buttonText.style.color = adultContentEnabled ? '#ffffff' : '#60a5fa';

    button.style.background = adultContentEnabled
        ? 'rgba(239,68,68,0.85)'
        : 'rgba(59,130,246,0.2)';
    button.style.borderColor = adultContentEnabled ? 'rgba(239,68,68,0.9)' : 'rgba(59,130,246,0.6)';

    if (wrapper) {
        wrapper.style.background = adultContentEnabled 
            ? 'linear-gradient(180deg, rgba(127,29,29,0.4) 0%, rgba(69,10,10,0.6) 100%)'
            : 'linear-gradient(135deg, #2d3748 0%, #1e293b 100%)';
        wrapper.style.borderColor = adultContentEnabled ? 'rgba(239,68,68,0.8)' : 'rgba(100,116,139,0.4)';
        wrapper.style.boxShadow = adultContentEnabled ? '0 0 12px rgba(239,68,68,0.35), inset 0 0 16px rgba(239,68,68,0.12)' : '0 2px 8px rgba(0,0,0,0.2)';
    }
}

const EXTRACTOR_HEADER_ICON_SVG = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>';
const EXTRACTOR_GEAR_ICON_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
const EXTRACTOR_DOC_ICON_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>';

function extractorSectionTitleHtml(svg, text) {
    return `<span style="display: inline-flex; align-items: center; color: inherit;">${svg}</span>${text}`;
}

let characterExtractorPanel = null;

async function showCharacterExtractor() {
    await loadExtractorSettings();

    restoreDialogWidth(tagSelectorDialog);
    hideTagCountInfo();

    const subCategoryTabs = tagSelectorDialog.subCategoryTabs;
    subCategoryTabs.innerHTML = '';
    subCategoryTabs.style.display = 'none';

    if (tagSelectorDialog.subSubCategoryTabs) {
        tagSelectorDialog.subSubCategoryTabs.style.display = 'none';
        tagSelectorDialog.subSubCategoryTabs.innerHTML = '';
    }
    if (tagSelectorDialog.subSubSubCategoryTabs) {
        tagSelectorDialog.subSubSubCategoryTabs.style.display = 'none';
        tagSelectorDialog.subSubSubCategoryTabs.innerHTML = '';
    }

    if (tagSelectorDialog.clearButtonContainer) {
        tagSelectorDialog.clearButtonContainer.style.display = 'flex';
    }
    if (tagSelectorDialog.restoreBtn) {
        tagSelectorDialog.restoreBtn.style.display = 'none';
    }
    if (tagSelectorDialog.managementButtonsContainer) {
        tagSelectorDialog.managementButtonsContainer.style.display = 'none';
    }
    if (tagSelectorDialog.formButtonsContainer) {
        tagSelectorDialog.formButtonsContainer.style.display = 'none';
    }
    if (tagSelectorDialog.quickRandomBtn) {
        tagSelectorDialog.quickRandomBtn.style.display = 'none';
    }
    if (tagSelectorDialog.clearBtn) {
        tagSelectorDialog.clearBtn.style.display = 'none';
    }
    if (tagSelectorDialog.characterFetchBtn) {
        tagSelectorDialog.characterFetchBtn.style.display = 'inline-flex';
    }
    if (tagSelectorDialog.characterAddBtn) {
        tagSelectorDialog.characterAddBtn.style.display = 'inline-flex';
        tagSelectorDialog.characterAddBtn.disabled = !tagSelectorDialog.lastFetchedPrompt;
        tagSelectorDialog.characterAddBtn.style.opacity = tagSelectorDialog.lastFetchedPrompt ? '1' : '0.5';
        tagSelectorDialog.characterAddBtn.style.cursor = tagSelectorDialog.lastFetchedPrompt ? 'pointer' : 'not-allowed';
    }

    tagSelectorDialog.selectedOverview.classList.add('character-extractor-mode');
    tagSelectorDialog.selectedOverview.dataset.originalDisplay = tagSelectorDialog.selectedOverview.style.display;
    tagSelectorDialog.selectedOverview.dataset.originalOpacity = tagSelectorDialog.selectedOverview.style.opacity || '1';
    tagSelectorDialog.selectedOverview.dataset.originalMinHeight = tagSelectorDialog.selectedOverview.style.minHeight || '';
    
    tagSelectorDialog.selectedOverview.style.position = 'relative';
    tagSelectorDialog.selectedOverview.style.minHeight = '60px';
    tagSelectorDialog.selectedOverview.style.maxHeight = '60px';

    if (tagSelectorDialog.selectedTagsList) {
        tagSelectorDialog.selectedTagsList.style.display = 'none';
    }
    if (tagSelectorDialog.hintText) {
        tagSelectorDialog.hintText.style.display = 'none';
    }
    if (tagSelectorDialog.selectedCount) {
        tagSelectorDialog.selectedCount.style.display = 'none';
    }

    if (!tagSelectorDialog.characterExtractorHint) {
        const hintOverlay = document.createElement('div');
        hintOverlay.className = 'character-extractor-hint-overlay';
        hintOverlay.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            display: flex;
            flex-direction: row;
            justify-content: flex-start;
            align-items: center;
            background: #0D1426;
            border-radius: 0;
            z-index: 10;
            padding: 10px 16px 8px;
            gap: 10px;
        `;

        const overviewTitleText = DOM.el('span', `text-align: left; line-height: ${ZF.lhTight}; font-size: 14px; font-weight: 600; color: #e2e8f0; letter-spacing: 0.02em;`);
        overviewTitleText.innerHTML = $t('selectedTags');

        const hintText = document.createElement('span');
        hintText.style.cssText = `color: rgb(0, 225, 255); font-size: 14px; font-weight: 400; font-style: normal;`;
        hintText.textContent = $t('characterExtractorHint');

        hintOverlay.appendChild(overviewTitleText);
        hintOverlay.appendChild(hintText);

        tagSelectorDialog.selectedOverview.style.position = 'relative';
        tagSelectorDialog.selectedOverview.appendChild(hintOverlay);
        tagSelectorDialog.characterExtractorHint = hintOverlay;
    } else {
        tagSelectorDialog.characterExtractorHint.style.display = 'flex';
    }

    const tagContent = tagSelectorDialog.tagContent;
    tagContent.innerHTML = '';
    tagContent.style.padding = '0';
    tagContent.style.display = '';
    tagContent.style.flexDirection = '';
    tagContent.style.overflow = '';

    characterExtractorPanel = document.createElement('div');
    characterExtractorPanel.className = 'character-extractor-panel';
    characterExtractorPanel.style.cssText = `
        display: flex;
        flex-direction: column;
        height: 100%;
        background: rgba(15,23,42,0.5);
        border-radius: 0;
        border: none;
        overflow: hidden;
        box-sizing: border-box;
    `;

    const headerSection = document.createElement('div');
    headerSection.style.cssText = `
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 16px 20px;
        border-bottom: 1px solid rgba(59,130,246,0.3);
        background: rgba(37,99,235,0.1);
    `;

    const icon = document.createElement('div');
    icon.innerHTML = EXTRACTOR_HEADER_ICON_SVG;
    icon.style.cssText = `display: flex; align-items: center; justify-content: center; flex: none; width: 42px; height: 42px; box-sizing: border-box; border-radius: ${ZR.md}; overflow: hidden; color: ${ZT.primaryLight}; border: 1px solid ${ZT.borderHi}; background: radial-gradient(circle at 50% 42%, rgba(96, 165, 250, 0.34), rgba(59, 130, 246, 0.12) 62%, rgba(9, 17, 32, 0.55)); box-shadow: inset 0 0 12px rgba(96, 165, 250, 0.18);`;

    const titleContainer = document.createElement('div');
    titleContainer.style.cssText = 'flex: 1;';

    const title = document.createElement('div');
    title.style.cssText = 'color: #60a5fa; font-size: 18px; font-weight: 600;';
    title.textContent = $t('characterExtractor');

    const desc = document.createElement('div');
    desc.style.cssText = 'color: #94a3b8; font-size: 12px; margin-top: 4px;';
    desc.textContent = $t('characterExtractorDesc');

    titleContainer.appendChild(title);
    titleContainer.appendChild(desc);

    headerSection.appendChild(icon);
    headerSection.appendChild(titleContainer);
    characterExtractorPanel.appendChild(headerSection);

    const mainContent = document.createElement('div');
    mainContent.style.cssText = `
        display: flex;
        flex: 1;
        overflow: hidden;
    `;

    const leftPanel = document.createElement('div');
    leftPanel.style.cssText = `
        width: 45%;
        display: flex;
        flex-direction: column;
        padding: 20px;
        border-right: 1px solid rgba(59,130,246,0.2);
        gap: 16px;
        overflow-y: auto;
    `;

    const settingsTitle = document.createElement('div');
    settingsTitle.style.cssText = 'color: #e2e8f0; font-size: 14px; font-weight: 600; display: flex; align-items: center; gap: 8px;';
    settingsTitle.innerHTML = extractorSectionTitleHtml(EXTRACTOR_GEAR_ICON_SVG, $t('extractorSettings'));
    leftPanel.appendChild(settingsTitle);

    const form = document.createElement('div');
    form.style.cssText = 'display: flex; flex-direction: column; gap: 12px;';

    const createInputRow = (labelKey, inputId, placeholderKey, inputType = 'text', defaultValue = '', tipKey = '') => {
        const row = document.createElement('div');
        row.style.cssText = 'display: flex; flex-direction: column; gap: 4px;';
        
        const label = document.createElement('label');
        label.textContent = $t(labelKey);
        label.style.cssText = 'color: #e2e8f0; font-size: 13px; font-weight: 500;';
        row.appendChild(label);
        
        let tipText = null;
        if (tipKey) {
            tipText = document.createElement('div');
            tipText.textContent = $t(tipKey);
            tipText.style.cssText = 'color: #60a5fa; font-size: 12px; line-height: 1.4; font-weight: 500;';
            row.appendChild(tipText);
        }
        
        const input = document.createElement('input');
        input.type = inputType;
        input.id = inputId;
        input.value = defaultValue;
        input.placeholder = $t(placeholderKey);
        input.style.cssText = `
            width: 100%;
            background: rgba(15,23,42,0.3);
            border: 1px solid rgba(59,130,246,0.4);
            border-radius: 8px;
            padding: 10px 14px;
            color: white;
            font-size: 14px;
            outline: none;
            transition: all 0.2s ease;
            box-sizing: border-box;
            margin-top: 2px;
        `;
        input.addEventListener('focus', () => {
            input.style.borderColor = '#3b82f6';
            input.style.boxShadow = '0 0 0 3px rgba(59,130,246,0.2)';
        });
        input.addEventListener('blur', () => {
            input.style.borderColor = 'rgba(59,130,246,0.4)';
            input.style.boxShadow = 'none';
            if (inputId === 'character-seed-input') {
                extractorSettings.seed = parseInt(input.value) || -1;
            } else if (inputId === 'character-excluded-input') {
                extractorSettings.excluded = input.value.trim();
            } else if (inputId === 'character-custom-input') {
                extractorSettings.customPrompt = input.value.trim();
            }
            saveExtractorSettings();
        });
        
        row.appendChild(input);
        
        row._label = label;
        row._input = input;
        row._tipText = tipText;
        row._labelKey = labelKey;
        row._placeholderKey = placeholderKey;
        row._tipKey = tipKey;
        
        return row;
    };

    const seedRow = createInputRow('characterSeed', 'character-seed-input', 'characterSeedPlaceholder', 'number', String(extractorSettings.seed), 'characterSeedTip');
    const excludedRow = createInputRow('characterExcluded', 'character-excluded-input', 'characterExcludedPlaceholder', 'text', extractorSettings.excluded, 'characterExcludedTip');
    const customPromptRow = createInputRow('characterCustomPrompt', 'character-custom-input', 'characterCustomPromptPlaceholder', 'text', extractorSettings.customPrompt, 'characterCustomPromptTip');
    
    tagSelectorDialog.characterExtractorSeedRow = seedRow;
    tagSelectorDialog.characterExtractorExcludedRow = excludedRow;
    tagSelectorDialog.characterExtractorCustomRow = customPromptRow;

    form.appendChild(seedRow);
    form.appendChild(excludedRow);
    form.appendChild(customPromptRow);

    const resetBtn = document.createElement('button');
    resetBtn.textContent = $t('resetDefaults') || '恢复默认';
    resetBtn.style.cssText = `
        margin-left: auto;
        padding: 8px 16px;
        background: rgba(59, 130, 246, 0.2);
        border: 1px solid rgba(59, 130, 246, 0.4);
        border-radius: 6px;
        color: #60a5fa;
        font-size: 13px;
        cursor: pointer;
        transition: all 0.2s ease;
    `;
    resetBtn.onmouseenter = () => {
        resetBtn.style.background = 'rgba(59, 130, 246, 0.35)';
        resetBtn.style.borderColor = 'rgba(59, 130, 246, 0.6)';
    };
    resetBtn.onmouseleave = () => {
        resetBtn.style.background = 'rgba(59, 130, 246, 0.2)';
        resetBtn.style.borderColor = 'rgba(59, 130, 246, 0.4)';
    };
    resetBtn.onclick = () => {
        extractorSettings.seed = -1;
        extractorSettings.excluded = '';
        extractorSettings.customPrompt = '';
        saveExtractorSettings();
        const seedInput = document.getElementById('character-seed-input');
        const excludedInput = document.getElementById('character-excluded-input');
        const customInput = document.getElementById('character-custom-input');
        if (seedInput) seedInput.value = '-1';
        if (excludedInput) excludedInput.value = '';
        if (customInput) customInput.value = '';
    };
    const resetBtnContainer = document.createElement('div');
    resetBtnContainer.style.cssText = `
        display: flex;
        justify-content: flex-end;
        margin-top: 12px;
    `;
    resetBtnContainer.appendChild(resetBtn);
    form.appendChild(resetBtnContainer);

    leftPanel.appendChild(form);

    const messageArea = document.createElement('div');
    messageArea.id = 'character-message-area';
    messageArea.style.cssText = `
        margin-top: auto;
        padding: 10px 14px;
        border-radius: 8px;
        font-size: 13px;
        display: none;
        align-items: center;
        gap: 8px;
        transition: all 0.3s ease;
    `;
    leftPanel.appendChild(messageArea);
    tagSelectorDialog.characterMessageArea = messageArea;

    const rightPanel = document.createElement('div');
    rightPanel.style.cssText = `
        flex: 1;
        display: flex;
        flex-direction: column;
        padding: 20px;
        gap: 12px;
        overflow-y: auto;
    `;

    const previewTitle = document.createElement('div');
    previewTitle.style.cssText = 'color: #e2e8f0; font-size: 14px; font-weight: 600; display: flex; align-items: center; gap: 8px;';
    previewTitle.innerHTML = extractorSectionTitleHtml(EXTRACTOR_DOC_ICON_SVG, $t('characterResult'));
    rightPanel.appendChild(previewTitle);

    const resultContainer = document.createElement('div');
    resultContainer.style.cssText = `
        display: flex;
        flex-direction: column;
        gap: 12px;
        flex: 1;
        overflow: hidden;
    `;

    const historySection = document.createElement('div');
    historySection.style.cssText = `
        display: flex;
        flex-direction: column;
        gap: 8px;
        height: 246px;
        flex-shrink: 0;
        padding: 12px;
        background: rgba(15,23,42,0.3);
        border: 1px solid rgba(59,130,246,0.3);
        border-radius: 10px;
    `;

    const historyHeader = document.createElement('div');
    historyHeader.style.cssText = 'display: flex; justify-content: space-between; align-items: center; padding-bottom: 8px; border-bottom: 1px solid rgba(59,130,246,0.3);';

    const historyTitle = document.createElement('div');
    historyTitle.style.cssText = 'color: #94a3b8; font-size: 12px; font-weight: 500;';
    historyTitle.textContent = $t('historyTitle');

    const clearAllBtn = document.createElement('button');
    clearAllBtn.textContent = $t('clearAllHistory');
    clearAllBtn.style.cssText = `
        background: ${ZS.action.danger};
        border: 1px solid ${ZS.action.danger};
        border-radius: 4px;
        color: #ffffff;
        font-size: 11px;
        font-weight: 500;
        padding: 4px 8px;
        cursor: pointer;
        transition: background 0.2s ease, border-color 0.2s ease;
        display: flex;
        align-items: center;
        justify-content: center;
        line-height: 1;
        margin-left: auto;
        margin-right: 4px;
    `;
    clearAllBtn.onmouseenter = () => {
        clearAllBtn.style.background = ZS.action.dangerHover;
        clearAllBtn.style.borderColor = ZS.action.dangerHover;
    };
    clearAllBtn.onmouseleave = () => {
        clearAllBtn.style.background = ZS.action.danger;
        clearAllBtn.style.borderColor = ZS.action.danger;
    };
    clearAllBtn.onclick = () => {
        if (tagSelectorDialog.characterHistory && tagSelectorDialog.characterHistory.length > 0) {
            showConfirmDialog($t('confirmClearHistoryTitle'), $t('confirmClearHistoryMessage'), () => {
                tagSelectorDialog.characterHistory = [];
                localStorage.removeItem('zhiai_character_history');
                updateCharacterHistoryList();
            });
        }
    };

    historyHeader.appendChild(historyTitle);
    historyHeader.appendChild(clearAllBtn);
    historySection.appendChild(historyHeader);

    const historyList = document.createElement('div');
    historyList.id = 'history-list';
    historyList.style.cssText = `
        display: flex;
        flex-direction: column;
        gap: 4px;
        overflow-y: auto;
        padding-right: 4px;
        flex: 1;
    `;
    historySection.appendChild(historyList);

    const resultArea = document.createElement('div');
    resultArea.id = 'result-area';
    resultArea.style.cssText = `
        display: flex;
        flex-direction: column;
        gap: 8px;
        flex: 1;
        padding: 14px;
        background: rgba(15,23,42,0.3);
        border: 1px solid rgba(59,130,246,0.3);
        border-radius: 10px;
        overflow-y: auto;
    `;

    const emptyState = document.createElement('div');
    emptyState.className = 'empty-state';
    emptyState.style.cssText = `
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        color: #64748b;
        font-size: 14px;
        gap: 12px;
    `;
    emptyState.innerHTML = `
        <div style="font-size: 48px; opacity: 0.3;">📋</div>
        <div>${$t('characterEmptyState')}</div>
    `;

    const resultText = document.createElement('div');
    resultText.id = 'result-text';
    resultText.style.cssText = `
        color: #e2e8f0;
        font-size: 14px;
        line-height: 1.6;
        word-break: break-all;
        white-space: pre-wrap;
        display: none;
    `;

    resultArea.appendChild(emptyState);
    resultArea.appendChild(resultText);
    resultContainer.appendChild(historySection);
    resultContainer.appendChild(resultArea);
    rightPanel.appendChild(resultContainer);

    mainContent.appendChild(leftPanel);
    mainContent.appendChild(rightPanel);
    characterExtractorPanel.appendChild(mainContent);

    tagSelectorDialog.characterResultArea = resultArea;
    tagSelectorDialog.characterResultText = resultText;
    tagSelectorDialog.characterEmptyState = emptyState;
    tagSelectorDialog.characterResultContainer = resultContainer;
    tagSelectorDialog.characterHistoryList = historyList;
    tagSelectorDialog.characterExtractorTitle = title;
    tagSelectorDialog.characterExtractorDesc = desc;
    tagSelectorDialog.characterExtractorSettingsTitle = settingsTitle;
    tagSelectorDialog.characterExtractorPreviewTitle = previewTitle;
    tagSelectorDialog.characterExtractorHistoryTitle = historyTitle;
    tagSelectorDialog.characterExtractorClearAllBtn = clearAllBtn;
    tagSelectorDialog.characterExtractorResetBtn = resetBtn;
    
    if (!tagSelectorDialog.characterHistory) {
        const savedHistory = localStorage.getItem('zhiai_character_history');
        if (savedHistory) {
            try {
                tagSelectorDialog.characterHistory = JSON.parse(savedHistory);
            } catch (e) {
                tagSelectorDialog.characterHistory = [];
            }
        } else {
            tagSelectorDialog.characterHistory = [];
        }
    }

    tagContent.appendChild(characterExtractorPanel);

    setTimeout(() => {
        updateCharacterHistoryList();
    }, 0);
}

function updateCharacterHistoryList() {
    if (!tagSelectorDialog.characterHistoryList) return;
    
    const historyList = tagSelectorDialog.characterHistoryList;
    historyList.innerHTML = '';
    
    if (!tagSelectorDialog.characterHistory || tagSelectorDialog.characterHistory.length === 0) {
        historyList.style.display = 'none';
        return;
    }
    
    historyList.style.display = 'flex';
    
    tagSelectorDialog.characterHistory.forEach((item, index) => {
        const historyItem = document.createElement('div');
        historyItem.style.cssText = `
            position: relative;
            padding: 8px 12px;
            background: rgba(59,130,246,0.1);
            border: 1px solid rgba(59,130,246,0.2);
            border-radius: 6px;
            cursor: pointer;
            transition: all 0.2s ease;
            display: flex;
            align-items: center;
            gap: 8px;
        `;

        const timeLabel = document.createElement('span');
        timeLabel.style.cssText = 'color: #60a5fa; font-size: 11px; font-weight: 500; min-width: 50px;';
        timeLabel.textContent = item.timestamp;

        const promptPreview = document.createElement('span');
        promptPreview.style.cssText = 'color: #94a3b8; font-size: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;';
        promptPreview.textContent = item.prompt;

        const saveBtnContainer = document.createElement('div');
        saveBtnContainer.style.cssText = 'position: relative; display: inline-block;';

        const saveBtn = document.createElement('button');
        saveBtn.innerHTML = '💾';
        saveBtn.style.cssText = `
            background: ${ZS.action.primary};
            border: 1px solid ${ZS.action.primary};
            border-radius: 6px;
            color: #fff;
            font-size: 12px;
            width: 24px;
            height: 24px;
            cursor: pointer;
            transition: all 0.2s ease;
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 0;
        `;

        const tooltip = document.createElement('div');
        tooltip.textContent = $t('saveToCustom');
        tooltip.style.cssText = `
            position: fixed;
            background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
            color: #e2e8f0;
            font-size: 12px;
            font-weight: 500;
            padding: 6px 12px;
            border-radius: 8px;
            border: 1px solid rgba(59,130,246,0.4);
            box-shadow: 0 4px 16px rgba(0,0,0,0.4), 0 0 0 1px rgba(59,130,246,0.1);
            white-space: nowrap;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.2s ease;
            z-index: 99999;
            visibility: hidden;
        `;

        const tooltipArrow = document.createElement('div');
        tooltipArrow.style.cssText = `
            position: absolute;
            top: 100%;
            left: 50%;
            transform: translateX(-50%);
            width: 0;
            height: 0;
            border-left: 5px solid transparent;
            border-right: 5px solid transparent;
            border-top: 5px solid #3B82F6;
        `;
        tooltip.appendChild(tooltipArrow);

        document.body.appendChild(tooltip);

        const updateTooltipPosition = () => {
            const rect = saveBtn.getBoundingClientRect();
            const tooltipHeight = tooltip.offsetHeight;
            tooltip.style.left = `${rect.left + rect.width / 2}px`;
            tooltip.style.top = `${rect.top - tooltipHeight - 8}px`;
            tooltip.style.transform = 'translateX(-50%)';
        };

        saveBtnContainer.appendChild(saveBtn);

        let tooltipTimeout = null;

        saveBtn.onmouseenter = () => {
            saveBtn.style.background = ZS.action.primaryHover;
            saveBtn.style.borderColor = ZS.action.primaryHover;
            tooltipTimeout = setTimeout(() => {
                updateTooltipPosition();
                tooltip.style.visibility = 'visible';
                tooltip.style.opacity = '1';
            }, 800);
        };
        saveBtn.onmouseleave = () => {
            saveBtn.style.background = ZS.action.primary;
            saveBtn.style.borderColor = ZS.action.primary;
            if (tooltipTimeout) {
                clearTimeout(tooltipTimeout);
                tooltipTimeout = null;
            }
            tooltip.style.opacity = '0';
            setTimeout(() => {
                if (tooltip.style.opacity === '0') {
                    tooltip.style.visibility = 'hidden';
                }
            }, 200);
        };
        saveBtn.onclick = (e) => {
            e.stopPropagation();
            showSaveToCustomDialog(item.prompt);
        };

        const deleteBtnContainer = document.createElement('div');
        deleteBtnContainer.style.cssText = 'position: relative; display: inline-block;';

        const deleteBtn = document.createElement('button');
        deleteBtn.innerHTML = '🗑️';
        deleteBtn.style.cssText = `
            background: ${ZS.action.danger};
            border: 1px solid ${ZS.action.danger};
            border-radius: 6px;
            color: #fff;
            font-size: 13px;
            width: 24px;
            height: 24px;
            cursor: pointer;
            transition: all 0.2s ease;
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 0;
        `;

        const deleteTooltip = document.createElement('div');
        deleteTooltip.textContent = $t('delete');
        deleteTooltip.style.cssText = `
            position: fixed;
            background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
            color: #e2e8f0;
            font-size: 12px;
            font-weight: 500;
            padding: 6px 12px;
            border-radius: 8px;
            border: 1px solid rgba(59,130,246,0.4);
            box-shadow: 0 4px 16px rgba(0,0,0,0.4), 0 0 0 1px rgba(59,130,246,0.1);
            white-space: nowrap;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.2s ease;
            z-index: 99999;
            visibility: hidden;
        `;

        const deleteTooltipArrow = document.createElement('div');
        deleteTooltipArrow.style.cssText = `
            position: absolute;
            top: 100%;
            left: 50%;
            transform: translateX(-50%);
            width: 0;
            height: 0;
            border-left: 5px solid transparent;
            border-right: 5px solid transparent;
            border-top: 5px solid #3B82F6;
        `;
        deleteTooltip.appendChild(deleteTooltipArrow);
        document.body.appendChild(deleteTooltip);

        const updateDeleteTooltipPosition = () => {
            const rect = deleteBtn.getBoundingClientRect();
            const tooltipHeight = deleteTooltip.offsetHeight;
            deleteTooltip.style.left = `${rect.left + rect.width / 2}px`;
            deleteTooltip.style.top = `${rect.top - tooltipHeight - 8}px`;
            deleteTooltip.style.transform = 'translateX(-50%)';
        };

        deleteBtnContainer.appendChild(deleteBtn);

        let deleteTooltipTimeout = null;

        deleteBtn.onmouseenter = () => {
            deleteBtn.style.background = ZS.action.dangerHover;
            deleteBtn.style.borderColor = ZS.action.dangerHover;
            deleteTooltipTimeout = setTimeout(() => {
                updateDeleteTooltipPosition();
                deleteTooltip.style.visibility = 'visible';
                deleteTooltip.style.opacity = '1';
            }, 800);
        };
        deleteBtn.onmouseleave = () => {
            deleteBtn.style.background = ZS.action.danger;
            deleteBtn.style.borderColor = ZS.action.danger;
            if (deleteTooltipTimeout) {
                clearTimeout(deleteTooltipTimeout);
                deleteTooltipTimeout = null;
            }
            deleteTooltip.style.opacity = '0';
            setTimeout(() => {
                if (deleteTooltip.style.opacity === '0') {
                    deleteTooltip.style.visibility = 'hidden';
                }
            }, 200);
        };
        deleteBtn.onclick = (e) => {
            e.stopPropagation();
            if (deleteTooltipTimeout) {
                clearTimeout(deleteTooltipTimeout);
                deleteTooltipTimeout = null;
            }
            deleteTooltip.style.opacity = '0';
            deleteTooltip.style.visibility = 'hidden';
            tagSelectorDialog.characterHistory.splice(index, 1);
            localStorage.setItem('zhiai_character_history', JSON.stringify(tagSelectorDialog.characterHistory));
            updateCharacterHistoryList();
        };

        const btnContainer = document.createElement('div');
        btnContainer.style.cssText = 'position: absolute; right: 8px; top: 50%; transform: translateY(-50%); display: flex; gap: 4px; flex-shrink: 0; opacity: 0; pointer-events: none; transition: opacity 0.2s ease;';
        btnContainer.appendChild(saveBtnContainer);
        btnContainer.appendChild(deleteBtnContainer);

        historyItem.appendChild(timeLabel);
        historyItem.appendChild(promptPreview);
        historyItem.appendChild(btnContainer);

        historyItem.onmouseenter = () => {
            historyItem.style.background = 'rgba(59,130,246,0.2)';
            historyItem.style.borderColor = 'rgba(59,130,246,0.4)';
            btnContainer.style.opacity = '1';
            btnContainer.style.pointerEvents = 'auto';
        };

        historyItem.onmouseleave = () => {
            btnContainer.style.opacity = '0';
            btnContainer.style.pointerEvents = 'none';
            if (tagSelectorDialog.lastFetchedPrompt === item.prompt) {
                historyItem.style.borderColor = '#3b82f6';
                historyItem.style.background = 'rgba(59,130,246,0.25)';
            } else {
                historyItem.style.background = 'rgba(59,130,246,0.1)';
                historyItem.style.borderColor = 'rgba(59,130,246,0.2)';
            }
        };

        historyItem.onclick = () => {
            tagSelectorDialog.lastFetchedPrompt = item.prompt;
            if (tagSelectorDialog.characterResultText) {
                tagSelectorDialog.characterResultText.textContent = item.prompt;
                tagSelectorDialog.characterResultText.style.display = 'block';
            }
            if (tagSelectorDialog.characterEmptyState) {
                tagSelectorDialog.characterEmptyState.style.display = 'none';
            }
            if (tagSelectorDialog.characterAddBtn) {
                tagSelectorDialog.characterAddBtn.style.display = 'inline-flex';
                tagSelectorDialog.characterAddBtn.disabled = false;
                tagSelectorDialog.characterAddBtn.style.opacity = '1';
                tagSelectorDialog.characterAddBtn.style.cursor = 'pointer';
            }

            historyList.querySelectorAll('div').forEach(el => {
                el.style.borderColor = 'rgba(59,130,246,0.2)';
                el.style.background = 'rgba(59,130,246,0.1)';
            });
            historyItem.style.borderColor = '#3b82f6';
            historyItem.style.background = 'rgba(59,130,246,0.25)';
        };

        if (tagSelectorDialog.lastFetchedPrompt === item.prompt) {
            historyItem.style.borderColor = '#3b82f6';
            historyItem.style.background = 'rgba(59,130,246,0.25)';
        }

        historyList.appendChild(historyItem);
    });
}

function restoreSelectedTagsOverview() {
    if (tagSelectorDialog.selectedOverview && tagSelectorDialog.selectedOverview.classList.contains('character-extractor-mode')) {
        tagSelectorDialog.selectedOverview.classList.remove('character-extractor-mode');
        tagSelectorDialog.selectedOverview.style.opacity = tagSelectorDialog.selectedOverview.dataset.originalOpacity || '1';
        tagSelectorDialog.selectedOverview.style.maxHeight = '';
        tagSelectorDialog.selectedOverview.style.minHeight = tagSelectorDialog.selectedOverview.dataset.originalMinHeight || '60px';
        
        if (tagSelectorDialog.characterExtractorHint) {
            tagSelectorDialog.characterExtractorHint.style.display = 'none';
        }
        if (tagSelectorDialog.characterFetchBtn) {
            tagSelectorDialog.characterFetchBtn.style.display = 'none';
        }
        if (tagSelectorDialog.characterAddBtn) {
            tagSelectorDialog.characterAddBtn.style.display = 'none';
        }
        if (tagSelectorDialog.clearBtn) {
            tagSelectorDialog.clearBtn.style.display = 'inline-flex';
        }
        if (tagSelectorDialog.tagContent) {
            tagSelectorDialog.tagContent.style.padding = '12px';
        }
        if (tagSelectorDialog.subCategoryTabs) {
            tagSelectorDialog.subCategoryTabs.style.display = 'flex';
        }

        if (tagSelectorDialog.hintText) {
            if (selectedTags.size > 0) {
                tagSelectorDialog.hintText.style.display = 'none';
                if (tagSelectorDialog.selectedCount) {
                    tagSelectorDialog.selectedCount.style.display = 'inline-block';
                }
                if (tagSelectorDialog.selectedTagsList) {
                    tagSelectorDialog.selectedTagsList.style.display = 'flex';
                }
            } else {
                tagSelectorDialog.hintText.style.display = 'inline-block';
            }
        }
    }
}

function initializeCategoryList() {
    loadAdultContentSettings();
    
    const categoryList = tagSelectorDialog.categoryList;
    categoryList.innerHTML = '';
    
    const categoriesContainer = DOM.div(`display: flex; flex-direction: column; height: 100%;`);

    const scrollContainer = DOM.div(`flex: 1; overflow-y: auto;`);
    tagSelectorDialog.categoryScrollContainer = scrollContainer;
    
    let allCategories = [...Object.keys(tagsData), '随机标签', '角色提取器'];
    
    if (!adultContentEnabled) {
        allCategories = allCategories.filter(cat => cat !== '涩影湿' && cat !== '角色提取器');
    }
    
    const customOrder = ['常规标签', '艺术题材', '人物类', '动物生物', '场景类', '涩影湿', '随机标签', '灵感发现', '角色提取器', '自定义'];
    allCategories.sort((a, b) => {
        const aIndex = customOrder.indexOf(a);
        const bIndex = customOrder.indexOf(b);
        if (aIndex === -1 && bIndex === -1) return 0;
        if (aIndex === -1) return 1;
        if (bIndex === -1) return -1;
        return aIndex - bIndex;
    });

    allCategories.forEach((category, index) => {
        const categoryItem = document.createElement('div');
        applyCategoryItemStyle(categoryItem);
        categoryItem.textContent = $tc(category);
        categoryItem.dataset.originalName = category;
        categoryItem.onmouseenter = () => {
            if (!categoryItem.classList.contains('active')) {
                categoryItem.style.background = ZT.glassHover;
                categoryItem.style.color = ZT.textBright;
            }
        };
        categoryItem.onmouseleave = () => {
            if (!categoryItem.classList.contains('active')) {
                categoryItem.style.background = 'transparent';
                categoryItem.style.color = ZT.textLabel;
            }
        };

        categoryItem.onclick = () => {
            scrollContainer.querySelectorAll('.active').forEach(item => setCategoryItemState(item, false));

            setCategoryItemState(categoryItem, true);

            tagSelectorDialog.activeCategory = category;
            tagSelectorDialog.activeSubCategory = null;
            tagSelectorDialog.activeSubSubCategory = null;
            tagSelectorDialog.activeSubSubSubCategory = null;

            saveViewState();

            if (category === '随机标签') {
                restoreSelectedTagsOverview();
                if (window.openRandomGeneratorDialog) {
                    window.openRandomGeneratorDialog(tagSelectorDialog);
                }
            } else if (category === '角色提取器') {
                showCharacterExtractor();
            } else {
                showSubCategories(category);
            }
        };

        scrollContainer.appendChild(categoryItem);

        if (category === '随机标签') {
            const divider = DOM.div(`height: 1px; background: ${ZT.border}; margin: 6px 12px; flex-shrink: 0;`);
            scrollContainer.appendChild(divider);
        }
    });

    categoriesContainer.appendChild(scrollContainer);

    const settingsBtn = DOM.div(`margin: 0 8px 0 0; height: 30px; display: flex; align-items: center; justify-content: center; gap: 6px; flex-shrink: 0; cursor: pointer; background: #1A3558; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; padding: 0 10px; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing};`);
    settingsBtn.id = 'zhiai-category-settings-btn';

    const settingsBtnIcon = document.createElement('span');
    settingsBtnIcon.style.cssText = `display: flex; align-items: center; justify-content: center; color: ${ZT.textDim};`;
    settingsBtnIcon.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
    settingsBtn.appendChild(settingsBtnIcon);

    const settingsBtnText = document.createElement('span');
    settingsBtnText.textContent = $t('settings');
    settingsBtnText.style.cssText = `color: ${ZT.textDim}; font-size: ${ZF.micro}; font-weight: 600;`;
    settingsBtn.appendChild(settingsBtnText);

    settingsBtn.onmouseenter = () => {
        settingsBtn.style.background = '#264A78';
        settingsBtn.style.borderColor = ZT.borderHi;
        settingsBtnText.style.color = ZT.textBright;
    };
    settingsBtn.onmouseleave = () => {
        settingsBtn.style.background = '#1A3558';
        settingsBtn.style.borderColor = ZT.border;
        settingsBtnText.style.color = ZT.textDim;
    };
    settingsBtn.onclick = () => {
        const existing = document.getElementById('settings-dropdown-panel');
        if (existing) {
            existing.remove();
        } else {
            showSettingsDropdown(settingsBtn);
        }
    };

    const footer = tagSelectorDialog.footerElement;
    if (footer) {
        const existingSettingsBtn = footer.querySelector('#zhiai-category-settings-btn');
        if (existingSettingsBtn) {
            existingSettingsBtn.remove();
        }
        footer.insertBefore(settingsBtn, footer.firstChild);
    } else {
        categoriesContainer.appendChild(settingsBtn);
    }

    categoryList.appendChild(categoriesContainer);

    updateCategoryRedDots();

    restoreViewState();
}

function restoreViewState() {
    const scrollContainer = tagSelectorDialog.categoryScrollContainer;
    if (!scrollContainer) return;

    const savedState = loadViewState();
    if (!savedState || !savedState.activeCategory) {
        const firstCategory = scrollContainer.querySelector('div[data-original-name]');
        if (firstCategory) {
            setTimeout(() => firstCategory.click(), 0);
        }
        return;
    }

    const categoryItems = scrollContainer.querySelectorAll('div[data-original-name]');
    let targetCategoryItem = null;
    categoryItems.forEach(item => {
        if (item.dataset.originalName === savedState.activeCategory) {
            targetCategoryItem = item;
        }
    });

    if (!targetCategoryItem) {
        const firstCategory = categoryItems[0];
        if (firstCategory) {
            setTimeout(() => firstCategory.click(), 0);
        }
        return;
    }

    tagSelectorDialog.activeCategory = savedState.activeCategory;
    tagSelectorDialog.activeSubCategory = savedState.activeSubCategory;
    tagSelectorDialog.activeSubSubCategory = savedState.activeSubSubCategory;
    tagSelectorDialog.activeSubSubSubCategory = savedState.activeSubSubSubCategory;

    categoryItems.forEach(item => {
        setCategoryItemState(item, false);
    });

    setCategoryItemState(targetCategoryItem, true);

    const category = savedState.activeCategory;
    if (category === '随机标签') {
        restoreSelectedTagsOverview();
        if (window.openRandomGeneratorDialog) {
            window.openRandomGeneratorDialog(tagSelectorDialog);
        }
    } else if (category === '角色提取器') {
        showCharacterExtractor();
    } else {
        restoreSubCategories(category, savedState);
    }
}

function restoreSubCategories(category, savedState) {
    restoreSelectedTagsOverview();

    const subCategoryTabs = tagSelectorDialog.subCategoryTabs;
    subCategoryTabs.innerHTML = '';

    if (tagSelectorDialog.subSubCategoryTabs) {
        tagSelectorDialog.subSubCategoryTabs.style.display = 'none';
        tagSelectorDialog.subSubCategoryTabs.innerHTML = '';
    }
    if (tagSelectorDialog.subSubSubCategoryTabs) {
        tagSelectorDialog.subSubSubCategoryTabs.style.display = 'none';
        tagSelectorDialog.subSubSubCategoryTabs.innerHTML = '';
    }

    const categoriesToShowClearButton = ['常规标签', '艺术题材', '人物类', '场景类', '动物生物', '灵感发现', '涩影湿'];
    if (tagSelectorDialog.clearButtonContainer) {
        if (categoriesToShowClearButton.includes(category)) {
            tagSelectorDialog.clearButtonContainer.style.display = 'flex';
        } else {
            tagSelectorDialog.clearButtonContainer.style.display = 'none';
        }
    }

    if (tagSelectorDialog.restoreBtn) {
        if (categoriesToShowClearButton.includes(category)) {
            tagSelectorDialog.restoreBtn.style.display = 'inline-flex';
        } else {
            tagSelectorDialog.restoreBtn.style.display = 'none';
        }
    }
    if (tagSelectorDialog.managementButtonsContainer) {
        tagSelectorDialog.managementButtonsContainer.style.display = 'none';
    }
    if (tagSelectorDialog.formButtonsContainer) {
        tagSelectorDialog.formButtonsContainer.style.display = 'none';
    }

    if (tagSelectorDialog.quickRandomBtn) {
        tagSelectorDialog.quickRandomBtn.style.display = 'none';
    }

    const subCategories = tagsData[category];
    let subCategoryKeys = Object.keys(subCategories);
    if (category === '自定义' && !subCategoryKeys.includes('标签管理')) {
        subCategoryKeys = [...subCategoryKeys, '标签管理'];
    }
    if (category === '灵感发现' && !adultContentEnabled) {
        subCategoryKeys = subCategoryKeys.filter(cat => cat !== '涩境');
    }
    if (category === '灵感发现') {
        subCategoryKeys = orderInspirationGroups(subCategoryKeys);
    }

    let targetSubCategoryTab = null;

    subCategoryKeys.forEach((subCategory, index) => {

        const tab = document.createElement('div');
        applyCategoryTabStyle(tab, 1);
        tab.textContent = $tc(subCategory);

        tab.onmouseenter = () => {
            if (!tab.classList.contains('active')) {
                tab.style.background = ZT.glassHover;
                tab.style.color = ZT.textBright;
            }
        };
        tab.onmouseleave = () => {
            if (!tab.classList.contains('active')) {
                tab.style.background = 'transparent';
                tab.style.color = ZT.textLabel;
            }
        };

        tab.onclick = async () => {
            subCategoryTabs.querySelectorAll('.active').forEach(item => setCategoryTabState(item, false));

            setCategoryTabState(tab, true);

            tagSelectorDialog.activeSubCategory = subCategory;
            tagSelectorDialog.activeSubSubCategory = null;
            tagSelectorDialog.activeSubSubSubCategory = null;

            saveViewState();

            if (category === '灵感发现' && !isInspirationSubLoaded(subCategory)) {
                showTagSelectorLoading();
                const ok = await ensureInspirationSub(subCategory);
                if (!ok) return;
                if (tagSelectorDialog.activeCategory !== category
                    || tagSelectorDialog.activeSubCategory !== subCategory) return;
            }

            if (category === '自定义' && subCategory === '标签管理') {
                showCustomTagManagement();
            } else {
                const subCategoryData = tagsData[category][subCategory];

                if (category === '自定义') {
                    showTags(category, subCategory);
                } else if (Array.isArray(subCategoryData)) {
                    showTags(category, subCategory);
                } else {
                    showSubSubCategories(category, subCategory);
                }
            }
        };

        subCategoryTabs.appendChild(tab);

        if (savedState.activeSubCategory && subCategory === savedState.activeSubCategory) {
            targetSubCategoryTab = tab;
        }
    });

    if (targetSubCategoryTab) {
        targetSubCategoryTab.click();
    } else if (subCategoryKeys.length > 0) {
        const firstTab = subCategoryTabs.querySelector('div');
        if (firstTab) {
            firstTab.click();
        }
    }

    applyNavRowDividers(subCategoryTabs);
    updateCategoryRedDots();
}

function showSubCategories(category) {
    restoreDialogWidth(tagSelectorDialog);
    restoreSelectedTagsOverview();
    hideTagCountInfo();
    
    const subCategoryTabs = tagSelectorDialog.subCategoryTabs;
    subCategoryTabs.innerHTML = '';

    if (tagSelectorDialog.subSubCategoryTabs) {
        tagSelectorDialog.subSubCategoryTabs.style.display = 'none';
        tagSelectorDialog.subSubCategoryTabs.innerHTML = '';
    }
    if (tagSelectorDialog.subSubSubCategoryTabs) {
        tagSelectorDialog.subSubSubCategoryTabs.style.display = 'none';
        tagSelectorDialog.subSubSubCategoryTabs.innerHTML = '';
    }
    
    const categoriesToShowClearButton = ['常规标签', '艺术题材', '人物类', '场景类', '动物生物', '灵感发现', '涩影湿'];
    if (tagSelectorDialog.clearButtonContainer) {
        if (categoriesToShowClearButton.includes(category)) {
            tagSelectorDialog.clearButtonContainer.style.display = 'flex';
        } else {
            tagSelectorDialog.clearButtonContainer.style.display = 'none';
        }
    }
    
    if (tagSelectorDialog.restoreBtn) {
        if (categoriesToShowClearButton.includes(category)) {
            tagSelectorDialog.restoreBtn.style.display = 'inline-flex';
        } else {
            tagSelectorDialog.restoreBtn.style.display = 'none';
        }
    }
    if (tagSelectorDialog.managementButtonsContainer) {
        tagSelectorDialog.managementButtonsContainer.style.display = 'none';
    }
    if (tagSelectorDialog.formButtonsContainer) {
        tagSelectorDialog.formButtonsContainer.style.display = 'none';
    }
    
    if (tagSelectorDialog.quickRandomBtn) {
        tagSelectorDialog.quickRandomBtn.style.display = 'none';
    }
    const subCategories = tagsData[category];
    
    let subCategoryKeys = Object.keys(subCategories);
    if (category === '自定义' && !subCategoryKeys.includes('标签管理')) {
        subCategoryKeys = [...subCategoryKeys, '标签管理'];
    }
    if (category === '灵感发现' && !adultContentEnabled) {
        subCategoryKeys = subCategoryKeys.filter(cat => cat !== '涩境');
    }
    if (category === '灵感发现') {
        subCategoryKeys = orderInspirationGroups(subCategoryKeys);
    }
    
    subCategoryKeys.forEach((subCategory, index) => {
        const tab = document.createElement('div');
        applyCategoryTabStyle(tab, 1);
        tab.textContent = $tc(subCategory);

        tab.onmouseenter = () => {
            if (!tab.classList.contains('active')) {
                tab.style.background = ZT.glassHover;
                tab.style.color = ZT.textBright;
            }
        };
        tab.onmouseleave = () => {
            if (!tab.classList.contains('active')) {
                tab.style.background = 'transparent';
                tab.style.color = ZT.textLabel;
            }
        };

        tab.onclick = async () => {

            subCategoryTabs.querySelectorAll('.active').forEach(item => setCategoryTabState(item, false));

            setCategoryTabState(tab, true);

            tagSelectorDialog.activeSubCategory = subCategory;
            tagSelectorDialog.activeSubSubCategory = null;
            tagSelectorDialog.activeSubSubSubCategory = null;

            saveViewState();

            if (category === '灵感发现' && !isInspirationSubLoaded(subCategory)) {
                showTagSelectorLoading();
                const ok = await ensureInspirationSub(subCategory);
                if (!ok) return;
                if (tagSelectorDialog.activeCategory !== category
                    || tagSelectorDialog.activeSubCategory !== subCategory) return;
            }

            if (category === '自定义' && subCategory === '标签管理') {
                showCustomTagManagement();
            } else {
                const subCategoryData = tagsData[category][subCategory];

                if (category === '自定义') {
                    showTags(category, subCategory);
                } else if (Array.isArray(subCategoryData)) {
                    showTags(category, subCategory);
                } else {
                    showSubSubCategories(category, subCategory);
                }
            }
        };

        subCategoryTabs.appendChild(tab);

        if (index === 0) {
            tab.click();
        }
    });

    applyNavRowDividers(subCategoryTabs);
    updateCategoryRedDots();
}

function showSubSubCategories(category, subCategory) {
    hideTagCountInfo();
    if (tagSelectorDialog.selectedTagsList && tagSelectorDialog.hintText && tagSelectorDialog.selectedCount) {
        tagSelectorDialog.hintText.textContent = $t('noTagsSelected');
        if (selectedTags.size > 0) {
            tagSelectorDialog.hintText.style.display = 'none';
            tagSelectorDialog.selectedCount.style.display = 'inline-block';
            tagSelectorDialog.selectedTagsList.style.display = 'flex';
        } else {
            tagSelectorDialog.hintText.style.display = 'inline-block';
            tagSelectorDialog.selectedCount.style.display = 'none';
            tagSelectorDialog.selectedTagsList.style.display = 'none';
        }
    }

    const subSubCategoryTabs = tagSelectorDialog.subSubCategoryTabs;
    subSubCategoryTabs.innerHTML = '';
    subSubCategoryTabs.style.display = 'flex';

    if (tagSelectorDialog.subSubSubCategoryTabs) {
        tagSelectorDialog.subSubSubCategoryTabs.style.display = 'none';
        tagSelectorDialog.subSubSubCategoryTabs.innerHTML = '';
    }

    const subSubCategories = tagsData[category][subCategory];
    Object.keys(subSubCategories).forEach((subSubCategory, index) => {
        const tab = document.createElement('div');
        applyCategoryTabStyle(tab, 2);
        tab.textContent = $tc(subSubCategory);

        tab.onmouseenter = () => {
            if (!tab.classList.contains('active')) {
                tab.style.background = ZT.glassHover;
                tab.style.color = ZT.textBright;
            }
        };
        tab.onmouseleave = () => {
            if (!tab.classList.contains('active')) {
                tab.style.background = 'transparent';
                tab.style.color = ZT.textLabel;
            }
        };

        tab.onclick = () => {

            subSubCategoryTabs.querySelectorAll('.active').forEach(item => setCategoryTabState(item, false));

            setCategoryTabState(tab, true);

            tagSelectorDialog.activeSubSubCategory = subSubCategory;
            tagSelectorDialog.activeSubSubSubCategory = null;

            saveViewState();

            const subSubCategoryData = tagsData[category][subCategory][subSubCategory];
            if (Array.isArray(subSubCategoryData)) {

                if (tagSelectorDialog.subSubSubCategoryTabs) {
                    tagSelectorDialog.subSubSubCategoryTabs.style.display = 'none';
                    tagSelectorDialog.subSubSubCategoryTabs.innerHTML = '';
                }
                showTagsFromSubSub(category, subCategory, subSubCategory);
            } else {

                showSubSubSubCategories(category, subCategory, subSubCategory);
            }
        };

        subSubCategoryTabs.appendChild(tab);

        if (index === 0) {
            tab.click();
        }
    });

    applyNavRowDividers(subSubCategoryTabs);
    updateCategoryRedDots();
}

function showSubSubSubCategories(category, subCategory, subSubCategory) {
    const el = tagSelectorDialog.subSubSubCategoryTabs;
    if (!el) return;

    hideTagCountInfo();
    el.innerHTML = '';
    el.style.display = 'flex';

    const map = tagsData?.[category]?.[subCategory]?.[subSubCategory];
    if (!map) {
        el.style.display = 'none';
        return;
    }

    if (Array.isArray(map)) {
        el.style.display = 'none';
        showTagsFromSubSub(category, subCategory, subSubCategory);
        return;
    }

    Object.keys(map).forEach((name, index) => {
        const tab = document.createElement('div');
        applyCategoryTabStyle(tab, 3);
        tab.textContent = $tc(name);

        tab.onmouseenter = () => {
            if (!tab.classList.contains('active')) {
                tab.style.background = ZT.glassHover;
                tab.style.color = ZT.textBright;
            }
        };
        tab.onmouseleave = () => {
            if (!tab.classList.contains('active')) {
                tab.style.background = 'transparent';
                tab.style.color = ZT.textLabel;
            }
        };

        tab.onclick = () => {
            el.querySelectorAll('.active').forEach(item => setCategoryTabState(item, false));
            setCategoryTabState(tab, true);

            tagSelectorDialog.activeSubSubSubCategory = name;

            saveViewState();

            showTagsFromSubSubSub(category, subCategory, subSubCategory, name);
        };

        el.appendChild(tab);
        if (index === 0) tab.click();
    });

    applyNavRowDividers(el);
    updateCategoryRedDots();
}

function createTagContainer() {
    const tagContainer = document.createElement('div');

    applyStyles(tagContainer, {
        display: 'inline-block',
        position: 'relative',
        margin: '4px',
        maxWidth: '320px'
    });
    return tagContainer;
}

function createTagElement(display, value, isSelected) {
    const tagElement = document.createElement('span');

    tagElement.style.cssText = tagChipBaseStyle();

    const translatedDisplay = $tag(display, value);
    const displayText = translatedDisplay.length > 20 ? translatedDisplay.substring(0, 20) + '...' : translatedDisplay;
    tagElement.textContent = displayText;
    tagElement.dataset.value = value;
    tagElement.dataset.originalDisplay = display;

    applyTagChipState(tagElement, isSelected ? 'selected' : 'idle');

    return tagElement;
}

function appendTooltipArrow(tooltip) {
    const arrow = document.createElement('div');
    arrow.style.cssText = `
        position: absolute;
        left: 50%;
        bottom: -5px;
        width: 8px;
        height: 8px;
        background: ${ZT.base};
        border-right: 1px solid ${ZT.line};
        border-bottom: 1px solid ${ZT.line};
        transform: translateX(-50%) rotate(45deg);
        pointer-events: none;
    `;
    tooltip.appendChild(arrow);
}

function createTooltip(text) {
    const tooltip = document.createElement('div');

    applyStyles(tooltip, {
        ...commonStyles.tooltip.base,
        padding: '7px 11px',
        fontSize: ZF.micro,
        whiteSpace: 'pre-wrap',
        zIndex: '10000',
        pointerEvents: 'none',
        opacity: '0',
        transform: 'translateY(-100%) translateY(-8px)',
        maxWidth: '320px',
        wordWrap: 'break-word',
        lineHeight: ZF.lhBase
    });
    tooltip.textContent = text;
    appendTooltipArrow(tooltip);
    return tooltip;
}

function refreshAllTagDisplays() {
    if (!tagSelectorDialog || !tagSelectorDialog.tagContent) return;
    
    if (tagSelectorDialog.titleElement) {
        tagSelectorDialog.titleElement.innerHTML = $t('tagSelectorTitle');
    }
    
    if (tagSelectorDialog.searchInput) {
        tagSelectorDialog.searchInput.placeholder = $t('searchPlaceholder');
    }
    
    if (tagSelectorDialog.quickRandomBtn) {
        tagSelectorDialog.quickRandomBtn.innerHTML = `<span style="font-size: ${ZF.label}; font-weight: 600; display: block;">${$t('quickRandom')}</span>`;
    }
    
    if (tagSelectorDialog.restoreBtn) {
        tagSelectorDialog.restoreBtn.innerHTML = `<span style="font-size: ${ZF.label}; font-weight: 600; display: block;">${$t('restoreSelection')}</span>`;
    }
    
    if (tagSelectorDialog.clearBtn) {
        tagSelectorDialog.clearBtn.innerHTML = `<span style="font-size: ${ZF.label}; font-weight: 600; display: block;">${$t('clearSelection')}</span>`;
    }
    
    if (tagSelectorDialog.characterFetchBtn) {
        tagSelectorDialog.characterFetchBtn.innerHTML = `<span style="font-size: ${ZF.label}; font-weight: 600; display: block;">${$t('characterFetchBtn')}</span>`;
    }

    if (tagSelectorDialog.overviewTitleText) {
        tagSelectorDialog.overviewTitleText.innerHTML = $t('selectedTags');
    }

    if (tagSelectorDialog.hintText) {
        tagSelectorDialog.hintText.textContent = $t('noTagsSelected');
    }

    refreshTagCountInfo();
    
    if (tagSelectorDialog.characterExtractorHint) {
        const spans = tagSelectorDialog.characterExtractorHint.querySelectorAll('span');
        if (spans.length >= 2) {
            spans[0].innerHTML = $t('selectedTags');
            spans[1].textContent = $t('characterExtractorHint');
        }
    }
    
    if (tagSelectorDialog.characterExtractorTitle) {
        tagSelectorDialog.characterExtractorTitle.textContent = $t('characterExtractor');
    }
    if (tagSelectorDialog.characterExtractorDesc) {
        tagSelectorDialog.characterExtractorDesc.textContent = $t('characterExtractorDesc');
    }
    if (tagSelectorDialog.characterExtractorSettingsTitle) {
        tagSelectorDialog.characterExtractorSettingsTitle.innerHTML = extractorSectionTitleHtml(EXTRACTOR_GEAR_ICON_SVG, $t('extractorSettings'));
    }
    if (tagSelectorDialog.characterExtractorPreviewTitle) {
        tagSelectorDialog.characterExtractorPreviewTitle.innerHTML = extractorSectionTitleHtml(EXTRACTOR_DOC_ICON_SVG, $t('characterResult'));
    }
    if (tagSelectorDialog.characterExtractorHistoryTitle) {
        tagSelectorDialog.characterExtractorHistoryTitle.textContent = $t('historyTitle');
    }
    if (tagSelectorDialog.characterExtractorClearAllBtn) {
        tagSelectorDialog.characterExtractorClearAllBtn.textContent = $t('clearAllHistory');
    }
    if (tagSelectorDialog.characterExtractorResetBtn) {
        tagSelectorDialog.characterExtractorResetBtn.textContent = $t('resetDefaults');
    }
    if (tagSelectorDialog.characterEmptyState) {
        const emptyStateDiv = tagSelectorDialog.characterEmptyState.querySelector('div:last-child');
        if (emptyStateDiv) emptyStateDiv.textContent = $t('characterEmptyState');
    }
    
    const inputRows = [
        tagSelectorDialog.characterExtractorSeedRow,
        tagSelectorDialog.characterExtractorExcludedRow,
        tagSelectorDialog.characterExtractorCustomRow
    ];
    inputRows.forEach(row => {
        if (row && row._label) row._label.textContent = $t(row._labelKey);
        if (row && row._input) row._input.placeholder = $t(row._placeholderKey);
        if (row && row._tipText && row._tipKey) row._tipText.textContent = $t(row._tipKey);
    });
    
    const tagElements = tagSelectorDialog.tagContent.querySelectorAll('span[data-original-display]');
    tagElements.forEach(tagElement => {
        const originalDisplay = tagElement.dataset.originalDisplay;
        const value = tagElement.dataset.value;
        if (originalDisplay && value) {
            const translatedDisplay = $tag(originalDisplay, value);
            const displayText = translatedDisplay.length > CONFIG.MAX_TAG_DISPLAY_LENGTH ? translatedDisplay.substring(0, CONFIG.MAX_TAG_DISPLAY_LENGTH) + '...' : translatedDisplay;
            tagElement.textContent = displayText;
        }
    });

    if (tagSelectorDialog.selectedTagsList) {
        const selectedTagElements = tagSelectorDialog.selectedTagsList.querySelectorAll('span[data-original-display]');
        selectedTagElements.forEach(tagElement => {
            const originalDisplay = tagElement.dataset.originalDisplay;
            const value = tagElement.dataset.value;
            if (originalDisplay && value) {
                const translatedDisplay = $tag(originalDisplay, value);
                const displayText = translatedDisplay.length > CONFIG.MAX_TAG_DISPLAY_LENGTH ? translatedDisplay.substring(0, CONFIG.MAX_TAG_DISPLAY_LENGTH) + '...' : translatedDisplay;
                tagElement.textContent = displayText;
            }
        });
    }
}

function createCustomTagTooltip(tagValue, tagName, tagObj) {
    const tooltip = document.createElement('div');
    
    applyStyles(tooltip, {
        ...commonStyles.tooltip.base,
        padding: '12px',
        fontSize: ZF.micro,
        zIndex: '10000',
        pointerEvents: 'none',
        opacity: '0',
        transform: 'translateY(-100%) translateY(-8px)',
        minWidth: '320px',
        maxWidth: '440px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: '10px'
    });
    
    const mainContainer = DOM.div(`width: 100%; display: flex; flex-direction: row; gap: 12px; align-items: flex-start;`);
    
    const contentDiv = DOM.div(`flex: 1; text-align: left; word-wrap: break-word; line-height: ${ZF.lhBase}; color: ${ZT.text}; background: transparent; padding: 0; border: none; font-size: ${ZF.micro}; max-height: 200px; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 10; -webkit-box-orient: vertical;`);

    contentDiv.textContent = tagValue;
    const previewContainer = DOM.div(`flex-shrink: 0; display: flex; flex-direction: column; align-items: center; gap: 8px;`);
    
    const previewDiv = DOM.div(`border-radius: 0px; overflow: hidden; flex-shrink: 0; border: none; box-shadow: none; display: flex; align-items: center; justify-content: center; min-width: 140px; min-height: 140px; background: transparent; position: relative; transition: all 0.3s ease;`);
    
    const previewImg = document.createElement('img');
    previewImg.style.cssText = `object-fit: contain; background-color: transparent; display: block; max-width: 220px; max-height: 160px; width: auto; height: auto; border-radius: 8px; transition: all 0.3s ease; opacity: 0;`;

    const timestamp = tagObj && tagObj.imageTimestamp ? `?t=${tagObj.imageTimestamp}` : '';
    const imageUrl = `/zhiai/user_tags/preview/${encodeURIComponent(tagName)}${timestamp}`;
    previewImg.src = imageUrl;
    previewImg.alt = `${$t('previewAlt')}: ${tagName}`;
    const loadingDiv = DOM.div(`position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); color: ${ZT.textFaint}; font-size: ${ZF.micro}; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; z-index: 2;`);
    loadingDiv.innerHTML = `
        <div style="width: 16px; height: 16px; border: 2px solid ${ZT.primary}; border-top: 2px solid transparent; border-radius: 50%; animation: spin 1s linear infinite;"></div>
        ${$t('loading')}
    `;
    
    if (!document.getElementById('tooltip-spin-animation')) {
        const style = document.createElement('style');
        style.id = 'tooltip-spin-animation';
        style.textContent = `
            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(style);
    }
    
    previewImg.onload = () => {
        loadingDiv.style.display = 'none';
        previewImg.style.opacity = '1';
        previewImg.style.transform = 'scale(1)';
    };
    
    previewImg.onerror = () => {
        loadingDiv.innerHTML = `
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9" r="1.5"/><path d="m5 17 4.5-4.5 3.5 3.5 2.5-2.5L19 17"/></svg>
            <div>${$t('noPreviewImage')}</div>
        `;
        
        previewImg.style.display = 'none';
    };
    
    previewDiv.addEventListener('mouseenter', () => {
        previewDiv.style.transform = 'scale(1.02)';
        previewDiv.style.boxShadow = ZS.shadow.panel;
    });
    
    previewDiv.addEventListener('mouseleave', () => {
        previewDiv.style.transform = 'scale(1)';
        previewDiv.style.boxShadow = 'none';
    });
    
    previewDiv.appendChild(loadingDiv);
    previewDiv.appendChild(previewImg);
    previewContainer.appendChild(previewDiv);
    mainContainer.appendChild(previewContainer);
    mainContainer.appendChild(contentDiv);
    tooltip.appendChild(mainContainer);
    appendTooltipArrow(tooltip);
  
    return tooltip;
}

function isLeafTagNode(node) {
    if (!node || typeof node !== 'object') return false;

    const values = Array.isArray(node) ? node : Object.values(node);
    for (let i = 0; i < values.length; i++) {
        const value = values[i];
        if (Array.isArray(value)) return false;
        if (value && typeof value === 'object') {
            const isTagObject = typeof value.display === 'string' && 'value' in value;
            if (!isTagObject) return false;
        } else if (typeof value !== 'string' && typeof value !== 'number') {
            return false;
        }
    }
    return true;
}

function countTagNode(node) {
    if (!node) return 0;
    if (Array.isArray(node)) return node.length;
    if (typeof node !== 'object') return 0;
    if (isLeafTagNode(node)) return Object.keys(node).length;

    let total = 0;
    Object.values(node).forEach(child => {
        total += countTagNode(child);
    });
    return total;
}

function formatTagCountText(template, count) {
    return template.replace('{count}', `<span style="color: ${ZT.primaryLight};">${count}</span>`);
}

const MAX_FIT_PROBE = 400;
const DEFAULT_TAGS_PER_SCREEN = 60;

let paginationViewKey = null;
let paginationPage = 1;

function hidePager() {
    const dialog = tagSelectorDialog;
    if (!dialog || !dialog.pagerBar) return;
    dialog.pagerBar.style.display = 'none';
}

function getTagContentFitBox(container) {
    const rect = container.getBoundingClientRect();
    const style = getComputedStyle(container);
    const paddingBottom = parseFloat(style.paddingBottom) || 0;
    return { width: rect.width, height: rect.height, limit: rect.bottom - paddingBottom + 1 };
}

function countVisibleItems(container, headerCount, limit) {
    const itemCount = container.children.length - headerCount;
    let low = 0;
    let high = itemCount;
    while (low < high) {
        const mid = (low + high + 1) >> 1;
        const item = container.children[headerCount + mid - 1];
        if (item.getBoundingClientRect().bottom <= limit) {
            low = mid;
        } else {
            high = mid - 1;
        }
    }
    return low;
}

function buildPagerLayout(viewKey, total, appendRange, measureRange, prepare, container, box) {
    const layout = { key: viewKey, width: box.width, height: box.height, total, starts: [0] };
    let cursor = 0;
    let guard = 0;

    if (box.height <= 0) {
        while (cursor < total && guard < 100000) {
            guard += 1;
            cursor = Math.min(total, cursor + DEFAULT_TAGS_PER_SCREEN);
            layout.starts.push(cursor);
        }
        return layout;
    }

    while (cursor < total && guard < 100000) {
        guard += 1;
        container.innerHTML = '';
        if (typeof prepare === 'function') prepare(container);
        const headerCount = container.children.length;

        let appendedEnd = cursor;
        let visible = 0;
        const rangeRenderer = typeof measureRange === 'function' ? measureRange : appendRange;
        do {
            const nextEnd = Math.min(total, appendedEnd + MAX_FIT_PROBE);
            rangeRenderer(appendedEnd, nextEnd, container);
            appendedEnd = nextEnd;
            visible = countVisibleItems(container, headerCount, box.limit);
        } while (visible > 0 && visible >= appendedEnd - cursor && appendedEnd < total);

        if (visible < 1) visible = 1;
        cursor += visible;
        layout.starts.push(cursor);
    }
    return layout;
}

function renderPaginatedTags(viewKey, total, appendRange, prepare, measureRange) {
    const dialog = tagSelectorDialog;
    if (!dialog || !dialog.tagContent) return null;

    const container = dialog.tagContent;
    const box = getTagContentFitBox(container);
    let layout = dialog._pagerLayout;
    const layoutChanged = !layout
        || layout.key !== viewKey
        || layout.total !== total
        || Math.abs(layout.width - box.width) > 2
        || Math.abs(layout.height - box.height) > 2;

    if (layoutChanged) {
        layout = buildPagerLayout(viewKey, total, appendRange, measureRange, prepare, container, box);
        dialog._pagerLayout = layout;
    }

    const pageCount = Math.max(1, layout.starts.length - 1);
    if (paginationViewKey !== viewKey) {
        paginationViewKey = viewKey;
        paginationPage = 1;
    }
    if (paginationPage > pageCount) paginationPage = pageCount;
    if (paginationPage < 1) paginationPage = 1;

    const start = layout.starts[paginationPage - 1] || 0;
    const end = layout.starts[paginationPage] ?? total;

    dialog._pagerPageCount = pageCount;

    container.innerHTML = '';
    if (typeof prepare === 'function') prepare(container);
    if (end > start) {
        appendRange(start, end, container);
    }
    return { page: paginationPage, pageCount, start, end };
}

function renderPager(viewKey, total, reload) {
    const dialog = tagSelectorDialog;
    if (!dialog || !dialog.pagerBar || !dialog.pagerNums) return;

    const pageCount = Math.max(1, dialog._pagerPageCount || 1);

    const page = Math.max(1, Math.min(pageCount, paginationPage));

    dialog.pagerBar.style.display = 'inline-flex';

    const setEnabled = (btn, enabled) => {
        btn.disabled = !enabled;
        btn.style.opacity = enabled ? '1' : '0.4';
        btn.style.cursor = enabled ? 'pointer' : 'default';
    };
    setEnabled(dialog.pagerFirstBtn, page > 1);
    setEnabled(dialog.pagerPrevBtn, page > 1);
    setEnabled(dialog.pagerNextBtn, page < pageCount);
    setEnabled(dialog.pagerLastBtn, page < pageCount);

    const applyPage = (target) => {
        const next = Math.max(1, Math.min(pageCount, target));
        if (next === paginationPage) return;
        paginationPage = next;
        reload();
        if (dialog.tagContent) dialog.tagContent.scrollTop = 0;
    };

    dialog.pagerFirstBtn.onclick = () => applyPage(1);
    dialog.pagerPrevBtn.onclick = () => applyPage(page - 1);
    dialog.pagerNextBtn.onclick = () => applyPage(page + 1);
    dialog.pagerLastBtn.onclick = () => applyPage(pageCount);

    const numsBox = dialog.pagerNums;
    numsBox.innerHTML = '';

    const descTemplate = $t('pagerPageDesc');
    const descParts = descTemplate.split('{page}');
    const descPrefix = descParts[0] || '';
    const descSuffix = (descParts[1] || '').replace('{total}', String(pageCount));

    const textStyle = `color: ${ZT.textDim}; font-family: ${ZS.font}; font-size: ${ZF.label}; font-weight: 600; line-height: 1; white-space: nowrap; user-select: none;`;

    const prefixEl = document.createElement('span');
    prefixEl.textContent = descPrefix;
    prefixEl.style.cssText = textStyle;

    const suffixEl = document.createElement('span');
    suffixEl.textContent = descSuffix;
    suffixEl.style.cssText = textStyle;

    const pageInput = document.createElement('input');
    pageInput.type = 'text';
    pageInput.inputMode = 'numeric';
    pageInput.value = String(page);
    pageInput.title = $t('pagerEditHint');
    pageInput.style.cssText = `box-sizing: border-box; width: 44px; height: 26px; padding: 0 4px; background: ${ZT.glassSunken}; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; color: ${ZT.textBright}; font-family: ${ZS.font}; font-size: ${ZF.label}; font-weight: 700; font-variant-numeric: tabular-nums; text-align: center; outline: none; transition: border-color ${ZM.fast} ${ZM.easing};`;

    const commitPage = () => {
        const value = parseInt(pageInput.value, 10);
        if (!Number.isFinite(value)) {
            pageInput.value = String(page);
            return;
        }
        const target = Math.max(1, Math.min(pageCount, value));
        pageInput.value = String(target);
        if (target !== page) {
            applyPage(target);
        }
    };

    pageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            commitPage();
            pageInput.blur();
        } else if (e.key === 'Escape') {
            e.stopPropagation();
            pageInput.value = String(page);
            pageInput.blur();
        }
    });
    pageInput.addEventListener('blur', commitPage);
    pageInput.addEventListener('focus', () => {
        pageInput.style.borderColor = ZS.action.primary;
        pageInput.select();
    });
    pageInput.addEventListener('blur', () => {
        pageInput.style.borderColor = ZT.border;
    });

    numsBox.appendChild(prefixEl);
    numsBox.appendChild(pageInput);
    numsBox.appendChild(suffixEl);
}

function renderTagCountInfo(pageCount, totalCount) {
    const dialog = tagSelectorDialog;
    if (!dialog || !dialog.tagCountBar) return;

    if (!Number.isFinite(pageCount)) {
        hideTagCountInfo();
        return;
    }

    const showTotal = Number.isFinite(totalCount) && totalCount !== pageCount;

    dialog._tagCountPage = pageCount;
    dialog._tagCountTotal = showTotal ? totalCount : null;

    dialog.tagCountPageEl.innerHTML = formatTagCountText($t('tagCountPage'), pageCount);
    dialog.tagCountSepEl.style.display = showTotal ? 'inline' : 'none';
    dialog.tagCountTotalEl.style.display = showTotal ? 'inline' : 'none';

    if (showTotal) {
        dialog.tagCountTotalEl.innerHTML = formatTagCountText($t('tagCountTotal'), totalCount);
    }

    dialog.tagCountBar.style.display = 'inline-flex';
}

function hideTagCountInfo() {
    const dialog = tagSelectorDialog;
    if (!dialog || !dialog.tagCountBar) return;

    dialog._tagCountPage = null;
    dialog._tagCountTotal = null;
    dialog.tagCountBar.style.display = 'none';
    hidePager();
}

function refreshTagCountInfo() {
    const dialog = tagSelectorDialog;
    if (!dialog || !Number.isFinite(dialog._tagCountPage)) return;
    renderTagCountInfo(dialog._tagCountPage, dialog._tagCountTotal);
}

async function showTags(category, subCategory) {
    if (category === '灵感发现' && !isInspirationSubLoaded(subCategory)) {
        showTagSelectorLoading();
        const ok = await ensureInspirationSub(subCategory);
        if (!ok) return;
        if (tagSelectorDialog.activeCategory !== category
            || tagSelectorDialog.activeSubCategory !== subCategory) return;
    }
    if (tagSelectorDialog.selectedTagsList && tagSelectorDialog.hintText && tagSelectorDialog.selectedCount) {
        tagSelectorDialog.hintText.textContent = $t('noTagsSelected');
        
        if (selectedTags.size > 0) {
            tagSelectorDialog.hintText.style.display = 'none';
            tagSelectorDialog.selectedCount.style.display = 'inline-block';
            tagSelectorDialog.selectedTagsList.style.display = 'flex';
        } else {
            tagSelectorDialog.hintText.style.display = 'inline-block';
            tagSelectorDialog.selectedCount.style.display = 'none';
            tagSelectorDialog.selectedTagsList.style.display = 'none';
        }
    }

    const subSubCategoryTabs = tagSelectorDialog.subSubCategoryTabs;
    subSubCategoryTabs.style.display = 'none';

    if (tagSelectorDialog.subSubSubCategoryTabs) {
        tagSelectorDialog.subSubSubCategoryTabs.style.display = 'none';
        tagSelectorDialog.subSubSubCategoryTabs.innerHTML = '';
    }

    if (tagSelectorDialog.subCategoryTabs) {
        tagSelectorDialog.subCategoryTabs.style.display = 'flex';
    }
    if (tagSelectorDialog.subSubCategoryTabs) {
        tagSelectorDialog.subSubCategoryTabs.style.display = 'none';
    }
    if (tagSelectorDialog.subSubSubCategoryTabs) {
        tagSelectorDialog.subSubSubCategoryTabs.style.display = 'none';
    }
    
    const categoriesToShowClearButton = ['常规标签', '艺术题材', '人物类', '场景类', '动物生物', '灵感发现', '涩影湿'];
    if (tagSelectorDialog.clearButtonContainer) {
        if (categoriesToShowClearButton.includes(category) || (category === '自定义' && subCategory === '我的标签')) {
            tagSelectorDialog.clearButtonContainer.style.display = 'flex';
        } else {
            tagSelectorDialog.clearButtonContainer.style.display = 'none';
        }
    }
    
    if (tagSelectorDialog.restoreBtn) {
        if (categoriesToShowClearButton.includes(category) || (category === '自定义' && subCategory === '我的标签')) {
            tagSelectorDialog.restoreBtn.style.display = 'inline-flex';
        } else {
            tagSelectorDialog.restoreBtn.style.display = 'none';
        }
    }
    if (tagSelectorDialog.managementButtonsContainer) {
        tagSelectorDialog.managementButtonsContainer.style.display = 'none';
    }
    if (tagSelectorDialog.formButtonsContainer) {
        tagSelectorDialog.formButtonsContainer.style.display = 'none';
    }

    const tagContent = tagSelectorDialog.tagContent;
    tagContent.innerHTML = '';
    tagContent.style.display = '';
    tagContent.style.flexDirection = '';
    tagContent.style.overflow = '';

    const tags = tagsData[category][subCategory];
    const isCustomCategory = category === '自定义';

    let actualTags = tags;
    if (isCustomCategory && tags && tags['我的标签']) {
        actualTags = tags['我的标签'];
    }

    renderTagCountInfo(countTagNode(actualTags), countTagNode(tagsData[category]));

    if (isCustomCategory && (!actualTags || actualTags.length === 0)) {
        const emptyMessage = document.createElement('div');
        emptyMessage.style.cssText = `text-align: center; color: ${ZT.textFaint}; font-size: ${ZF.body}; margin-top: 50px; padding: 20px;`;
        emptyMessage.textContent = $t('noCustomTags');
        tagContent.appendChild(emptyMessage);
        return;
    }

    let tagEntries;
    if (Array.isArray(actualTags)) {
        tagEntries = actualTags.map(tagObj => [tagObj.display, tagObj.value, tagObj]);
    } else {
        tagEntries = Object.entries(actualTags);
    }

    if (isCustomCategory && Array.isArray(actualTags) && actualTags.length > 0) {
        const grouped = {};
        const uncategorized = [];

        actualTags.forEach(tagObj => {
            if (tagObj.category) {
                if (!grouped[tagObj.category]) {
                    grouped[tagObj.category] = [];
                }
                grouped[tagObj.category].push(tagObj);
            } else {
                uncategorized.push(tagObj);
            }
        });

        const allCategories = [...customTagCategories].filter(cat => grouped[cat]);
        Object.keys(grouped).forEach(cat => {
            if (!allCategories.includes(cat)) {
                allCategories.push(cat);
            }
        });

        const hasMultipleGroups = allCategories.length > 0 || uncategorized.length > 0 || customTagCategories.length > 0;

        {
            const navBar = DOM.div(`display: flex; gap: 6px; margin-bottom: 10px; align-items: center; flex-wrap: wrap; padding-bottom: 6px; border-bottom: 1px solid ${ZT.border};`);

            let activeCat = '__all__';
            const catTabs = [];

            const createDivider = () => {
                return DOM.div(`width: 1px; height: 16px; background: ${ZT.border}; flex-shrink: 0;`);
            };

            const paintCatTab = (tab, isActive) => {
                tab.classList.toggle('active', isActive);
                tab.style.background = 'transparent';
                tab.style.color = isActive ? ZT.textBright : ZT.textDim;
                tab.style.fontWeight = isActive ? '700' : '400';
                tab.style.borderColor = 'transparent';
                tab.style.boxShadow = 'none';
            };

            const createCatTab = (value, label, isActive, isSystem) => {
                const baseStyle = `display: flex; align-items: center; box-sizing: border-box; height: 26px; padding: 0 8px; cursor: pointer; font-size: ${ZF.micro}; font-weight: 400; white-space: nowrap; background: transparent; border: none; transition: color ${ZM.fast} ${ZM.easing};`;
                const tab = DOM.div(baseStyle);
                tab.textContent = label;
                tab.dataset.isSystem = isSystem;
                paintCatTab(tab, isActive);
                tab.onmouseenter = () => {
                    if (!tab.classList.contains('active')) {
                        tab.style.color = ZT.textBright;
                    }
                };
                tab.onmouseleave = () => {
                    if (!tab.classList.contains('active')) {
                        tab.style.color = ZT.textDim;
                    }
                };
                tab.onclick = () => {
                    activeCat = value;
                    catTabs.forEach(t => paintCatTab(t, t.dataset.value === activeCat));
                    renderTagsByCat();
                };
                tab.dataset.value = value;
                return tab;
            };

            const allTab = createCatTab('__all__', $t('allCategories'), true, true);
            navBar.appendChild(allTab);
            catTabs.push(allTab);

            navBar.appendChild(createDivider());
            const uncTab = createCatTab('__uncategorized__', $t('uncategorized'), false, true);
            navBar.appendChild(uncTab);
            catTabs.push(uncTab);

            allCategories.forEach(cat => {
                navBar.appendChild(createDivider());
                const tab = createCatTab(cat, cat, false, false);
                navBar.appendChild(tab);
                catTabs.push(tab);
            });

            tagContent.appendChild(navBar);

            const tagsArea = DOM.div(`display: flex; flex-wrap: wrap; gap: 6px;`);
            tagContent.appendChild(tagsArea);

            const renderTagsByCat = () => {
                tagsArea.innerHTML = '';
                let tagsToRender = [];

                if (activeCat === '__all__') {
                    tagsToRender = actualTags;
                } else if (activeCat === '__uncategorized__') {
                    tagsToRender = uncategorized;
                } else {
                    tagsToRender = grouped[activeCat] || [];
                }

                const fragment = document.createDocumentFragment();
                tagsToRender.forEach(tagObj => {
                    const tagContainer = createTagContainer();
                    const isSelected = isTagSelected(tagObj.value);
                    const tagElement = createTagElement(tagObj.display, tagObj.value, isSelected);
                    tagElement.dataset.display = tagObj.display;
                    tagElement.dataset.value = tagObj.value;
                    tagElement.dataset.isCustom = true;
                    tagElement.dataset.tagObj = JSON.stringify(tagObj);
                    tagContainer.appendChild(tagElement);
                    fragment.appendChild(tagContainer);
                });
                tagsArea.appendChild(fragment);
            };

            renderTagsByCat();
            setupTagContentEventDelegation(tagContent, isCustomCategory);
            return;
        }

        allCategories.forEach(cat => {
            const groupHeader = document.createElement('div');
            groupHeader.style.cssText = `width: 100%; padding: 5px 10px; margin: 10px 0 4px 0; background: ${ZT.glassSoft}; border-left: 3px solid ${ZT.primary}; border-radius: 0 ${ZR.sm} ${ZR.sm} 0; color: ${ZT.primaryLight}; font-size: ${ZF.micro}; font-weight: 600; letter-spacing: 0.04em;`;
            groupHeader.textContent = cat;
            tagContent.appendChild(groupHeader);

            const groupFragment = document.createDocumentFragment();
            grouped[cat].forEach(tagObj => {
                const tagContainer = createTagContainer();
                const isSelected = isTagSelected(tagObj.value);
                const tagElement = createTagElement(tagObj.display, tagObj.value, isSelected);
                tagElement.dataset.display = tagObj.display;
                tagElement.dataset.value = tagObj.value;
                tagElement.dataset.isCustom = true;
                tagElement.dataset.tagObj = JSON.stringify(tagObj);
                tagContainer.appendChild(tagElement);
                groupFragment.appendChild(tagContainer);
            });
            tagContent.appendChild(groupFragment);
        });

        if (uncategorized.length > 0) {
            if (allCategories.length > 0) {
                const uncategorizedHeader = document.createElement('div');
                uncategorizedHeader.style.cssText = `width: 100%; padding: 5px 10px; margin: 10px 0 4px 0; background: ${ZT.glassSunken}; border-left: 3px solid ${ZT.textGhost}; border-radius: 0 ${ZR.sm} ${ZR.sm} 0; color: ${ZT.textFaint}; font-size: ${ZF.micro}; font-weight: 600; letter-spacing: 0.04em;`;
                uncategorizedHeader.textContent = $t('uncategorized');
                tagContent.appendChild(uncategorizedHeader);
            }

            const uncFragment = document.createDocumentFragment();
            uncategorized.forEach(tagObj => {
                const tagContainer = createTagContainer();
                const isSelected = isTagSelected(tagObj.value);
                const tagElement = createTagElement(tagObj.display, tagObj.value, isSelected);
                tagElement.dataset.display = tagObj.display;
                tagElement.dataset.value = tagObj.value;
                tagElement.dataset.isCustom = true;
                tagElement.dataset.tagObj = JSON.stringify(tagObj);
                tagContainer.appendChild(tagElement);
                uncFragment.appendChild(tagContainer);
            });
            tagContent.appendChild(uncFragment);
        }

        setupTagContentEventDelegation(tagContent, isCustomCategory);
        return;
    }

    const viewKey = `tags:${category}|${subCategory}`;
    const appendRange = (start, end, target) => {
        const fragment = document.createDocumentFragment();
        for (let i = start; i < end; i++) {
            const [display, value, tagObj] = tagEntries[i];
            const tagContainer = createTagContainer();
            const isSelected = isTagSelected(value);
            const tagElement = createTagElement(display, value, isSelected);

            tagElement.dataset.display = display;
            tagElement.dataset.value = value;
            tagElement.dataset.isCustom = isCustomCategory;
            if (tagObj) {
                tagElement.dataset.tagObj = JSON.stringify(tagObj);
            }

            tagContainer.appendChild(tagElement);
            fragment.appendChild(tagContainer);
        }
        target.appendChild(fragment);
    };

    const measureRange = (start, end, target) => {
        const fragment = document.createDocumentFragment();
        for (let i = start; i < end; i++) {
            const [display, value] = tagEntries[i];
            const tagContainer = createTagContainer();
            tagContainer.appendChild(createTagElement(display, value, isTagSelected(value)));
            fragment.appendChild(tagContainer);
        }
        target.appendChild(fragment);
    };

    renderPaginatedTags(viewKey, tagEntries.length, appendRange, null, measureRange);

    setupTagContentEventDelegation(tagContent, isCustomCategory);
    renderPager(viewKey, tagEntries.length, () => showTags(category, subCategory));
}

let currentTooltip = null;
let currentTooltipAnchor = null;

function clearTagTooltip() {
    if (currentTooltip && currentTooltip.parentNode) {
        currentTooltip.parentNode.removeChild(currentTooltip);
    }
    currentTooltip = null;
    currentTooltipAnchor = null;
}

// 兜底清理：切换分类/分页/搜索会重建标签列表，鼠标悬停的元素被移除时不会触发
// mouseout，提示框会残留在页面上。这里在鼠标移到别处、滚动或点击时统一清除。
document.addEventListener('mouseover', (e) => {
    if (!currentTooltip) return;
    if (currentTooltipAnchor && currentTooltipAnchor.isConnected && currentTooltipAnchor.contains(e.target)) return;
    clearTagTooltip();
}, true);

document.addEventListener('scroll', () => {
    if (currentTooltip) clearTagTooltip();
}, true);

document.addEventListener('mousedown', () => {
    if (currentTooltip) clearTagTooltip();
}, true);

function setupTagContentEventDelegation(tagContent, isCustomCategory) {
    clearTagTooltip();
    if (tagContent._delegatedEvents) {
        tagContent.removeEventListener('mouseover', tagContent._delegatedEvents.mouseover);
        tagContent.removeEventListener('mouseout', tagContent._delegatedEvents.mouseout);
        tagContent.removeEventListener('click', tagContent._delegatedEvents.click);
    }

    const handleMouseOver = PerformanceUtils.throttle((e) => {
        const tagElement = e.target.closest('span[data-value]');
        // 节流会延迟执行：如果标签已随列表重建被移除，或鼠标已经离开，
        // 不再创建提示框，避免悬停提示残留。
        if (!tagElement || !tagElement.isConnected || !tagElement.matches(':hover')) return;

        const value = tagElement.dataset.value;
        const isSelected = isTagSelected(value);

        if (!isSelected) {
            applyTagChipState(tagElement, 'hover');
        }

        if (currentTooltip && currentTooltip.parentNode) {
            currentTooltip.parentNode.removeChild(currentTooltip);
            currentTooltip = null;
        }

        const display = tagElement.dataset.display;
        const tagObjStr = tagElement.dataset.tagObj;
        const tagObj = tagObjStr ? JSON.parse(tagObjStr) : null;

        if (isCustomCategory) {
            currentTooltip = createCustomTagTooltip(value, display, tagObj);
        } else {
            currentTooltip = createTooltip(value);
        }
        currentTooltipAnchor = tagElement;

        document.body.appendChild(currentTooltip);
        const rect = tagElement.getBoundingClientRect();
        currentTooltip.style.left = rect.left + (rect.width / 2) - (currentTooltip.offsetWidth / 2) + 'px';
        currentTooltip.style.top = rect.top + 'px';
        requestAnimationFrame(() => {
            if (currentTooltip) currentTooltip.style.opacity = '1';
        });
    }, 50);

    const handleMouseOut = (e) => {
        const tagElement = e.target.closest('span[data-value]');
        if (!tagElement) return;

        const value = tagElement.dataset.value;
        const isSelected = isTagSelected(value);

        if (!isSelected) {
            applyTagChipState(tagElement, 'idle');
        } else {
            applyTagChipState(tagElement, 'selected');
        }

        if (currentTooltip) {
            const tooltipToHide = currentTooltip;
            tooltipToHide.style.opacity = '0';
            setTimeout(() => {
                if (tooltipToHide && tooltipToHide.parentNode) {
                    tooltipToHide.parentNode.removeChild(tooltipToHide);
                }
                if (currentTooltip === tooltipToHide) {
                    currentTooltip = null;
                    currentTooltipAnchor = null;
                }
            }, 200);
        }
    };

    const handleClick = (e) => {
        const tagElement = e.target.closest('span[data-value]');
        if (!tagElement) return;

        const value = tagElement.dataset.value;
        toggleTag(value, tagElement);
    };

    tagContent.addEventListener('mouseover', handleMouseOver);
    tagContent.addEventListener('mouseout', handleMouseOut);
    tagContent.addEventListener('click', handleClick);

    tagContent._delegatedEvents = {
        mouseover: handleMouseOver,
        mouseout: handleMouseOut,
        click: handleClick
    };
}

async function showCustomTagManagement() {
    await ensureTagsData();
    await refreshCustomTagsData();
    await loadCustomTagCategories();
    hideTagCountInfo();
    const tagContent = tagSelectorDialog.tagContent;
    tagContent.innerHTML = '';
    tagContent.style.display = '';
    tagContent.style.flexDirection = '';
    tagContent.style.overflow = '';

    const customTags = tagsData['自定义']?.['我的标签'] || [];

    if (tagSelectorDialog.subCategoryTabs) {
        tagSelectorDialog.subCategoryTabs.style.display = 'flex';
    }
    if (tagSelectorDialog.subSubCategoryTabs) {
        tagSelectorDialog.subSubCategoryTabs.style.display = 'none';
    }
    if (tagSelectorDialog.subSubSubCategoryTabs) {
        tagSelectorDialog.subSubSubCategoryTabs.style.display = 'none';
    }

    if (tagSelectorDialog.clearButtonContainer) {
        tagSelectorDialog.clearButtonContainer.style.display = 'none';
    }
    if (tagSelectorDialog.formButtonsContainer) {
        tagSelectorDialog.formButtonsContainer.style.display = 'none';
    }

    if (tagSelectorDialog.quickRandomBtn) {
        tagSelectorDialog.quickRandomBtn.style.display = 'none';
    }

    if (tagSelectorDialog.restoreBtn) {
        tagSelectorDialog.restoreBtn.style.display = 'none';
    }
    
    if (tagSelectorDialog.selectedTagsList) {
        tagSelectorDialog.selectedTagsList.style.display = 'none';
    }
    if (tagSelectorDialog.hintText) {
        tagSelectorDialog.hintText.textContent = $t('managementModeHint');
        tagSelectorDialog.hintText.style.display = 'inline-block';
    }
    if (tagSelectorDialog.selectedCount) {
        tagSelectorDialog.selectedCount.style.display = 'none';
    }
    
    if (!tagSelectorDialog.managementButtonsContainer) {
        const managementButtonsContainer = document.createElement('div');
        managementButtonsContainer.style.cssText = `display: flex; align-items: center; gap: 12px; position: absolute; right: 16px; bottom: 12px; z-index: 10;`;
        
        const addBtn = document.createElement('button');
        addBtn.innerHTML = `<span style="font-size: ${ZF.label}; font-weight: 600; display: block;">${$t('addTag')}</span>`;
        applyFooterButtonStyle(addBtn, ZS.action.primary, ZS.action.primaryHover);
        addBtn.onclick = () => {
            createTagManagementForm();
        };
        managementButtonsContainer.appendChild(addBtn);
        
        const deleteAllBtn = document.createElement('button');
        deleteAllBtn.innerHTML = `<span style="font-size: ${ZF.label}; font-weight: 600; display: block;">${$t('deleteAll')}</span>`;
        applyFooterButtonStyle(deleteAllBtn, ZS.action.danger, ZS.action.dangerHover);

        tagSelectorDialog.updateDeleteAllBtnState = (filterValue) => {
            if (filterValue === '__all__') {
                deleteAllBtn.innerHTML = `<span style="font-size: ${ZF.label}; font-weight: 600; display: block;">${$t('deleteAll')}</span>`;
            } else {
                deleteAllBtn.innerHTML = `<span style="font-size: ${ZF.label}; font-weight: 600; display: block;">${$t('deleteCategoryTags')}</span>`;
            }
        };
        
        deleteAllBtn.onclick = () => {
            const customTags = tagsData['自定义']?.['我的标签'] || [];
            const currentFilter = tagSelectorDialog.currentManagementFilter || '__all__';
            let filteredTags = customTags;
            if (currentFilter === '__uncategorized__') {
                filteredTags = customTags.filter(tag => !tag.category);
            } else if (currentFilter !== '__all__') {
                filteredTags = customTags.filter(tag => tag.category === currentFilter);
            }

            if (filteredTags.length === 0) {
                showToast(currentFilter === '__all__' ? $t('noTagsToDelete') : $t('noCategoryTagsToDelete'), 'info');
                return;
            }
            
            const warningDialog = document.createElement('div');
            warningDialog.style.cssText = `position: fixed; inset: 0; background: ${ZT.overlay}; display: flex; justify-content: center; align-items: center; z-index: 10000; backdrop-filter: ${ZS.blur.control};`;
            
            const warningCard = document.createElement('div');
            warningCard.style.cssText = `background: ${ZT.surfaceBand}, ${ZT.surface}; border: 1px solid ${ZT.errorBorder}; border-radius: ${ZR.lg}; padding: 20px; max-width: 500px; color: ${ZT.text}; text-align: center; box-shadow: ${ZS.shadow.panel};`;
            
            const warningTitle = document.createElement('div');
            warningTitle.style.cssText = `color: ${ZT.error}; font-size: ${ZF.display}; font-weight: 600; margin-bottom: 12px;`;
            warningTitle.textContent = $t('highRiskWarning');
            
            const warningMessage = document.createElement('div');
            warningMessage.style.cssText = `color: ${ZT.text}; font-size: ${ZF.body}; margin-bottom: 18px; line-height: ${ZF.lhBase};`;
            const warningText = currentFilter === '__all__'
                ? $t('deleteAllWarningCount').replace('{count}', filteredTags.length)
                : $t('deleteCategoryWarningCount').replace('{category}', currentFilter === '__uncategorized__' ? $t('uncategorized') : currentFilter).replace('{count}', filteredTags.length);
            warningMessage.innerHTML = `
                <p>${warningText}</p>
                <p style="color: ${ZT.warn}; font-weight: 600;">${$t('thisActionCannotBeUndone')}</p>
                <p style="color: ${ZT.textDim}; font-size: ${ZF.label}; margin-top: 10px;">${$t('pleaseEnterConfirmDelete').replace('{text}', `<strong style="color: ${ZT.error};">${$t('confirmDeleteText')}</strong>`)}</p>
            `;
            
            const confirmInput = document.createElement('input');
            confirmInput.type = 'text';
            confirmInput.placeholder = $t('enterConfirmDelete');
            confirmInput.style.cssText = `width: 80%; padding: 0 10px; height: 30px; border: 1px solid ${ZT.errorBorder}; border-radius: ${ZR.sm}; background: ${ZT.glassSunken}; color: ${ZT.textBright}; font-family: ${ZS.font}; font-size: ${ZF.label}; margin-bottom: 18px; text-align: center; outline: none; box-sizing: border-box;`;
            
            const buttonContainer = document.createElement('div');
            buttonContainer.style.cssText = `display: flex; gap: 15px; justify-content: center;`;
            
            const cancelButton = document.createElement('button');
            cancelButton.textContent = $t('cancel');
            applyFooterButtonStyle(cancelButton, ZS.action.neutral, ZS.action.neutralHover);
            cancelButton.onclick = () => {
                document.body.removeChild(warningDialog);
            };
            
            const confirmButton = document.createElement('button');
            confirmButton.textContent = $t('confirmDelete');
            applyFooterButtonStyle(confirmButton, ZS.action.danger, ZS.action.dangerHover);
            confirmButton.style.opacity = '0.5';
            confirmButton.style.cursor = 'not-allowed';
            
            const updateConfirmButtonState = () => {
                if (confirmInput.value === $t('confirmDeleteText')) {
                    confirmButton.style.opacity = '1';
                    confirmButton.style.cursor = 'pointer';
                    confirmButton.style.pointerEvents = 'auto';
                } else {
                    confirmButton.style.opacity = '0.5';
                    confirmButton.style.cursor = 'not-allowed';
                    confirmButton.style.pointerEvents = 'none';
                }
            };
            
            confirmInput.addEventListener('input', updateConfirmButtonState);
            confirmInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && confirmInput.value === $t('confirmDeleteText')) {
                    confirmDelete();
                }
            });
            
            const confirmDelete = async () => {
                try {
                    if (currentFilter === '__all__') {
                        const response = await fetch('/zhiai/user_tags/all', {
                            method: 'DELETE',
                            headers: { 'Content-Type': 'application/json' }
                        });
                        const result = await response.json();
                        if (response.ok) {
                            if (tagsData['自定义'] && tagsData['自定义']['我的标签']) {
                                const allTags = tagsData['自定义']['我的标签'];
                                allTags.forEach(tag => {
                                    if (tag && tag.value) {
                                        selectedTags.delete(tag.value);
                                    }
                                });
                                tagsData['自定义']['我的标签'] = [];
                            }
                            localStorage.setItem('tagSelector_user_tags', JSON.stringify(tagsData));
                            if (window.updateSelectedTagsOverview) window.updateSelectedTagsOverview();
                            if (window.updateCategoryRedDots) window.updateCategoryRedDots();
                            document.body.removeChild(warningDialog);
                            showCustomTagManagement();
                            showToast(result.message || $t('allTagsDeletedSuccess'), 'success');
                        } else {
                            showToast(result.error || $t('deleteFailed'), 'error');
                        }
                    } else {
                        const deletePromises = filteredTags.map(tag =>
                            fetch('/zhiai/user_tags', {
                                method: 'DELETE',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ name: tag.display })
                            })
                        );
                        const results = await Promise.all(deletePromises);
                        const allOk = results.every(r => r.ok);
                        if (allOk) {
                            filteredTags.forEach(tag => {
                                if (tag && tag.value) {
                                    selectedTags.delete(tag.value);
                                }
                                const idx = customTags.indexOf(tag);
                                if (idx !== -1) {
                                    customTags.splice(idx, 1);
                                }
                            });
                            localStorage.setItem('tagSelector_user_tags', JSON.stringify(tagsData));
                            if (window.updateSelectedTagsOverview) window.updateSelectedTagsOverview();
                            if (window.updateCategoryRedDots) window.updateCategoryRedDots();
                            document.body.removeChild(warningDialog);
                            showCustomTagManagement();
                            const catLabel = currentFilter === '__uncategorized__' ? $t('uncategorized') : currentFilter;
                            showToast($t('categoryTagsDeletedSuccess').replace('{category}', catLabel).replace('{count}', filteredTags.length), 'success');
                        } else {
                            showToast($t('deleteFailed'), 'error');
                        }
                    }
                } catch (error) {
                    console.error('Error deleting tags:', error);
                    showToast($t('deleteFailed'), 'error');
                }
            };
            
            confirmButton.onclick = confirmDelete;
            
            buttonContainer.appendChild(cancelButton);
            buttonContainer.appendChild(confirmButton);
            warningCard.appendChild(warningTitle);
            warningCard.appendChild(warningMessage);
            warningCard.appendChild(confirmInput);
            warningCard.appendChild(buttonContainer);
            warningDialog.appendChild(warningCard);
            document.body.appendChild(warningDialog);
            confirmInput.focus();
        };
        
        managementButtonsContainer.appendChild(deleteAllBtn);
        const backupBtn = document.createElement('button');
        backupBtn.innerHTML = `<span style="font-size: ${ZF.label}; font-weight: 600; display: block;">${$t('backupUserTags')}</span>`;
        applyFooterButtonStyle(backupBtn, ZS.action.primary, ZS.action.primaryHover);
        backupBtn.onclick = async () => {
            try {
                const response = await fetch('/zhiai/user_tags/backup', {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                    }
                });
                if (response.ok) {
                    const blob = await response.blob();
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `user_tags_backup_${new Date().toISOString().slice(0, 10)}.zip`;
                    document.body.appendChild(a);
                    a.click();
                    window.URL.revokeObjectURL(url);
                    document.body.removeChild(a);
                    showToast($t('backupSuccess'), 'success');
                } else {
                    const result = await response.json();
                    showToast(result.error || $t('backupFailed'), 'error');
                }
            } catch (error) {
                console.error('Error backing up user tags:', error);
                showToast($t('backupFailed'), 'error');
            }
        };
        managementButtonsContainer.appendChild(backupBtn);
        const restoreTagsBtn = document.createElement('button');
        restoreTagsBtn.innerHTML = `<span style="font-size: ${ZF.label}; font-weight: 600; display: block;">${$t('restoreUserTags')}</span>`;
        applyFooterButtonStyle(restoreTagsBtn, ZS.action.primary, ZS.action.primaryHover);
        restoreTagsBtn.onclick = () => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.zip';
            input.onchange = async (e) => {
                const file = e.target.files[0];
                if (!file) return;
                const formData = new FormData();
                formData.append('backup_file', file);
                try {
                    const response = await fetch('/zhiai/user_tags/restore', {
                        method: 'POST',
                        body: formData
                    });
                    if (response.ok) {
                        const result = await response.json();
                        showToast($t('restoreSuccess'), 'success');
                        await refreshCustomTagsData();
                        await loadCustomTagCategories();
                        showCustomTagManagement();
                    } else {
                        const result = await response.json();
                        showToast(result.error || $t('restoreFailed'), 'error');
                    }
                } catch (error) {
                    console.error('Error restoring user tags:', error);
                    showToast($t('restoreFailed'), 'error');
                }
            };
            input.click();
        };
        managementButtonsContainer.appendChild(restoreTagsBtn);
        
        const footer = tagSelectorDialog.lastElementChild;
        if (footer) {
            footer.appendChild(managementButtonsContainer);
            tagSelectorDialog.managementButtonsContainer = managementButtonsContainer;
        }
    } else {
        tagSelectorDialog.managementButtonsContainer.style.display = 'flex';
    }
    
    const filterBar = DOM.div(`display: flex; gap: 6px; margin-bottom: 12px; align-items: center; flex-wrap: wrap; padding-bottom: 8px; border-bottom: 1px solid ${ZT.border};`);
    tagContent.appendChild(filterBar);

    let currentFilterValue = '__all__';
    let categoryTabs = [];

    function updateFilterTabs() {
        filterBar.innerHTML = '';
        categoryTabs = [];

        const createDivider = () => {
            return DOM.div(`width: 1px; height: 16px; background: ${ZT.border}; flex-shrink: 0;`);
        };

        const paintFilterTab = (tab, isActive) => {
            tab.classList.toggle('active', isActive);
            tab.style.background = 'transparent';
            tab.style.color = isActive ? ZT.textBright : ZT.textDim;
            tab.style.fontWeight = isActive ? '700' : '400';
            tab.style.borderColor = 'transparent';
            tab.style.boxShadow = 'none';
        };

        const createTab = (value, label, isActive, isSystem) => {
            const baseStyle = `display: flex; align-items: center; box-sizing: border-box; height: 26px; padding: 0 8px; cursor: pointer; font-size: ${ZF.micro}; font-weight: 400; white-space: nowrap; background: transparent; border: none; transition: color ${ZM.fast} ${ZM.easing};`;
            const tab = DOM.div(baseStyle);
            tab.textContent = label;
            paintFilterTab(tab, isActive);
            tab.onmouseenter = () => {
                if (!tab.classList.contains('active')) {
                    tab.style.color = ZT.textBright;
                }
            };
            tab.onmouseleave = () => {
                if (!tab.classList.contains('active')) {
                    tab.style.color = ZT.textDim;
                }
            };
            tab.onclick = () => {
                currentFilterValue = value;
                tagSelectorDialog.currentManagementFilter = value;
                if (tagSelectorDialog.updateDeleteAllBtnState) {
                    tagSelectorDialog.updateDeleteAllBtnState(value);
                }
                updateFilterTabs();
                renderFilteredTags();
            };
            return tab;
        };

        const manageCatBtn = DOM.btn(`background: ${ZT.glassSunken}; border: 1px solid ${ZT.border}; color: ${ZT.textDim}; padding: 0 10px; border-radius: ${ZR.sm}; cursor: pointer; font-size: ${ZF.micro}; font-weight: 600; height: 24px; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing}; outline: none; -webkit-tap-highlight-color: transparent; white-space: nowrap; flex-shrink: 0;`, $t('manageCategories'));
        manageCatBtn.dataset.role = 'manage-categories';
        setCategoryDropdownAnchorState(manageCatBtn, !!document.getElementById('category-dropdown-panel'));
        manageCatBtn.addEventListener('mouseenter', () => {
            if (manageCatBtn.dataset.dropdownOpen === 'true') return;
            manageCatBtn.style.background = ZT.glassHover;
            manageCatBtn.style.borderColor = ZT.borderHi;
            manageCatBtn.style.color = ZT.textBright;
        });
        manageCatBtn.addEventListener('mouseleave', () => {
            if (manageCatBtn.dataset.dropdownOpen === 'true') return;
            manageCatBtn.style.background = ZT.glassSunken;
            manageCatBtn.style.borderColor = ZT.border;
            manageCatBtn.style.color = ZT.textDim;
        });
        manageCatBtn.onclick = (e) => {
            e.stopPropagation();
            showCategoryDropdown(manageCatBtn, null, updateFilterTabs);
        };

        filterBar.appendChild(manageCatBtn);

        const allTab = createTab('__all__', $t('allCategories'), currentFilterValue === '__all__', true);
        filterBar.appendChild(allTab);
        categoryTabs.push(allTab);

        filterBar.appendChild(createDivider());
        const uncategorizedTab = createTab('__uncategorized__', $t('uncategorized'), currentFilterValue === '__uncategorized__', true);
        filterBar.appendChild(uncategorizedTab);
        categoryTabs.push(uncategorizedTab);

        const allCategories = [...customTagCategories];
        customTags.forEach(tag => {
            if (tag.category && !allCategories.includes(tag.category)) {
                allCategories.push(tag.category);
            }
        });

        allCategories.forEach(cat => {
            filterBar.appendChild(createDivider());
            const tab = createTab(cat, cat, currentFilterValue === cat, false);
            filterBar.appendChild(tab);
            categoryTabs.push(tab);
        });
    }

    updateFilterTabs();
    tagSelectorDialog.currentManagementFilter = currentFilterValue;
    if (tagSelectorDialog.updateDeleteAllBtnState) {
        tagSelectorDialog.updateDeleteAllBtnState(currentFilterValue);
    }

    const tagList = DOM.div(`display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 15px; margin-bottom: 20px;`);
    tagContent.appendChild(tagList);

    if (!tagSelectorDialog.selectedTagForManagement) {
        tagSelectorDialog.selectedTagForManagement = null;
    }
    
    function renderFilteredTags() {
        tagList.innerHTML = '';
        const filterValue = currentFilterValue;
        
        let filteredTags = customTags;
        if (filterValue === '__uncategorized__') {
            filteredTags = customTags.filter(tag => !tag.category);
        } else if (filterValue !== '__all__') {
            filteredTags = customTags.filter(tag => tag.category === filterValue);
        }
        
        if (filteredTags.length === 0) {
            const emptyMessage = document.createElement('div');
            emptyMessage.style.cssText = `grid-column: 1 / -1; text-align: center; color: ${ZT.textFaint}; font-size: ${ZF.body}; padding: 40px;`;
            emptyMessage.textContent = $t('noCustomTagsClick');
            tagList.appendChild(emptyMessage);
            return;
        }
        
        filteredTags.forEach(tag => {
            const tagItem = document.createElement('div');
            tagItem.style.cssText = `background: ${ZT.glassSunken}; border: 1px solid ${ZT.border}; border-radius: ${ZR.lg}; padding: 10px; display: flex; gap: 10px; position: relative; min-height: 100px; cursor: pointer; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing};`;
            
            const tagImage = document.createElement('div');
            tagImage.style.cssText = `flex-shrink: 0; width: 80px; height: 80px; border-radius: ${ZR.sm}; overflow: hidden; display: flex; align-items: center; justify-content: center; background: ${ZT.glassSoft}; position: relative;`;
            
            const img = document.createElement('img');
            const timestamp = tag.imageTimestamp ? `?t=${tag.imageTimestamp}` : '';
            const imageUrl = `/zhiai/user_tags/preview/${encodeURIComponent(tag.display)}${timestamp}`;
            img.src = imageUrl;
            img.alt = `${$t('previewAlt')}: ${tag.display}`;
            img.style.cssText = `object-fit: cover; width: 100%; height: 100%; display: block;`;
            
            img.onerror = () => {
                tagImage.innerHTML = '';
                const noImageText = document.createElement('div');
                noImageText.textContent = $t('noImage');
                noImageText.style.cssText = `color: ${ZT.textFaint}; font-size: ${ZF.micro}; text-align: center; padding: 5px;`;
                tagImage.appendChild(noImageText);
            };
            
            tagImage.appendChild(img);
            tagItem.appendChild(tagImage);
            
            const textContent = document.createElement('div');
            textContent.style.cssText = `flex: 1; display: flex; flex-direction: column; gap: 6px;`;
            
            const tagName = document.createElement('div');
            tagName.style.cssText = `font-weight: 600; color: ${ZT.primaryLight}; font-size: ${ZF.label}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: calc(100% - 30px); min-width: 0;`;
            
            const displayText = tag.display.length > 13 ? tag.display.substring(0, 13) + '...' : tag.display;
            tagName.textContent = displayText;
            textContent.appendChild(tagName);
            
            if (tag.category) {
                const categoryBadge = document.createElement('span');
                categoryBadge.style.cssText = `display: inline-block; padding: 1px 8px; border-radius: ${ZR.pill}; font-size: ${ZF.micro}; font-weight: 600; background: ${ZT.accent}; color: #fff; margin-left: 6px; vertical-align: middle;`;
                categoryBadge.textContent = tag.category;
                tagName.appendChild(categoryBadge);
            }
            
            const tagContentPreview = document.createElement('div');
            tagContentPreview.style.cssText = `color: ${ZT.textDim}; font-size: ${ZF.micro}; line-height: ${ZF.lhBase}; max-height: 65px; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; flex: 1; overflow-wrap: break-word; word-break: break-all;`;
            tagContentPreview.textContent = tag.value;
            textContent.appendChild(tagContentPreview);
            tagItem.appendChild(textContent);
            
            const actionButtons = document.createElement('div');
            actionButtons.style.cssText = `position: absolute; top: 6px; right: 6px; display: none; gap: 4px;`;
            
            const editBtn = document.createElement('button');
            editBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
            editBtn.style.cssText = `background: transparent; border: none; color: ${ZT.textDim}; padding: 0; border-radius: ${ZR.sm}; cursor: pointer; transition: background ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing}; width: ${ZS.controlHeight}; height: ${ZS.controlHeight}; display: flex; align-items: center; justify-content: center;`;
            
            const editTooltip = document.createElement('div');
            editTooltip.textContent = $t('edit');
            editTooltip.style.cssText = `position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%); background: ${ZT.glassDeep}; color: ${ZT.textBright}; border: 1px solid ${ZT.borderHi}; padding: 4px 8px; border-radius: ${ZR.sm}; font-size: ${ZF.micro}; white-space: nowrap; opacity: 0; visibility: hidden; transition: opacity ${ZM.fast} ${ZM.easing}; z-index: 1000; pointer-events: none; margin-bottom: 5px;`;
            
            editBtn.addEventListener('mouseenter', () => {
                editBtn.style.background = ZT.glassHover;
                editBtn.style.color = ZT.textBright;
                editTooltip.style.opacity = '1';
                editTooltip.style.visibility = 'visible';
            });
            editBtn.addEventListener('mouseleave', () => {
                editBtn.style.background = 'transparent';
                editBtn.style.color = ZT.textDim;
                editTooltip.style.opacity = '0';
                editTooltip.style.visibility = 'hidden';
            });
            editBtn.onclick = (e) => {
                e.stopPropagation();
                editTooltip.style.opacity = '0';
                editTooltip.style.visibility = 'hidden';
                createTagManagementForm(tag);
            };
            
            const deleteBtn = document.createElement('button');
            deleteBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>';
            deleteBtn.style.cssText = `background: transparent; border: none; color: ${ZT.textDim}; padding: 0; border-radius: ${ZR.sm}; cursor: pointer; transition: background ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing}; width: ${ZS.controlHeight}; height: ${ZS.controlHeight}; display: flex; align-items: center; justify-content: center;`;
            
            const deleteTooltip = document.createElement('div');
            deleteTooltip.textContent = $t('delete');
            deleteTooltip.style.cssText = `position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%); background: ${ZT.glassDeep}; color: ${ZT.textBright}; border: 1px solid ${ZT.borderHi}; padding: 4px 8px; border-radius: ${ZR.sm}; font-size: ${ZF.micro}; white-space: nowrap; opacity: 0; visibility: hidden; transition: opacity ${ZM.fast} ${ZM.easing}; z-index: 1000; pointer-events: none; margin-bottom: 5px;`;
            
            deleteBtn.addEventListener('mouseenter', () => {
                deleteBtn.style.background = ZT.errorSoft;
                deleteBtn.style.color = ZT.error;
                deleteTooltip.style.opacity = '1';
                deleteTooltip.style.visibility = 'visible';
            });
            deleteBtn.addEventListener('mouseleave', () => {
                deleteBtn.style.background = 'transparent';
                deleteBtn.style.color = ZT.textDim;
                deleteTooltip.style.opacity = '0';
                deleteTooltip.style.visibility = 'hidden';
            });
            deleteBtn.onclick = async (e) => {
                e.stopPropagation();
                deleteTooltip.style.opacity = '0';
                deleteTooltip.style.visibility = 'hidden';
                showConfirmDialog($t('confirmDeleteTag').replace('{name}', tag.display), '', async () => {
                    try {
                        const response = await fetch('/zhiai/user_tags', {
                            method: 'DELETE',
                            headers: {
                                'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({ name: tag.display })
                        });
                        
                        const result = await response.json();
                        
                        if (response.ok) {
                            const customTagsData = tagsData['自定义']['我的标签'];
                            const tagIndex = customTagsData.findIndex(t => t.id === tag.id);
                            if (tagIndex !== -1) {
                                const deletedTag = customTagsData[tagIndex];
                                customTagsData.splice(tagIndex, 1);
                                localStorage.setItem('tagSelector_user_tags', JSON.stringify(tagsData));
                                if (deletedTag && deletedTag.value) {
                                    selectedTags.delete(deletedTag.value);
                                }
                                if (window.updateSelectedTagsOverview) {
                                    window.updateSelectedTagsOverview();
                                }
                                if (window.updateCategoryRedDots) {
                                    window.updateCategoryRedDots();
                                }
                                showCustomTagManagement();
                                showToast($t('tagDeletedSuccess'), 'success');
                            }
                        } else {
                            showToast(result.error || $t('deleteFailed'), 'error');
                        }
                    } catch (error) {
                        console.error('Error deleting tag:', error);
                        showToast($t('deleteFailed'), 'error');
                    }
                });
            };
            
            editBtn.appendChild(editTooltip);
            actionButtons.appendChild(editBtn);
            deleteBtn.appendChild(deleteTooltip);
            actionButtons.appendChild(deleteBtn);
            tagItem.appendChild(actionButtons);
            tagItem.onclick = () => {
                const isCurrentlySelected = tagItem.classList.contains('selected-tag-item');
                tagList.querySelectorAll('.selected-tag-item').forEach(item => {
                    item.classList.remove('selected-tag-item');
                    item.style.borderColor = ZT.border;
                    const buttons = item.querySelector('[style*="position: absolute"]');
                    if (buttons && buttons.style.display !== 'none') {
                        buttons.style.display = 'none';
                    }
                });
                
                if (!isCurrentlySelected) {
                    tagItem.classList.add('selected-tag-item');
                    tagItem.style.borderColor = ZT.primary;
                    actionButtons.style.display = 'flex';
                    tagSelectorDialog.selectedTagForManagement = tag;
                } else {
                    tagSelectorDialog.selectedTagForManagement = null;
                    tagItem.style.borderColor = ZT.border;
                    actionButtons.style.display = 'none';
                }
            };
            
            tagItem.addEventListener('mouseenter', () => {
                if (!tagItem.classList.contains('selected-tag-item')) {
                    tagItem.style.borderColor = ZT.borderHi;
                }
            });
            
            tagItem.addEventListener('mouseleave', () => {
                if (!tagItem.classList.contains('selected-tag-item')) {
                    tagItem.style.borderColor = ZT.border;
                }
            });
            
            tagList.appendChild(tagItem);
        });
    }

    renderFilteredTags();
}

function showCategoryDialog(existingCategory, onSave) {
    const overlay = document.createElement('div');
    overlay.style.cssText = `position: fixed; inset: 0; background: ${ZT.overlay}; display: flex; justify-content: center; align-items: center; z-index: 10000; backdrop-filter: ${ZS.blur.control};`;
    
    const dialog = document.createElement('div');
    dialog.style.cssText = `background: ${ZT.surfaceBand}, ${ZT.surface}; border: 1px solid ${ZT.line}; border-radius: ${ZR.lg}; padding: 18px; min-width: 300px; max-width: 380px; color: ${ZT.text}; box-shadow: ${ZS.shadow.panel};`;
    
    const title = document.createElement('div');
    title.style.cssText = `font-size: ${ZF.title}; font-weight: 600; color: ${ZT.textBright}; margin-bottom: 14px;`;
    title.textContent = existingCategory ? $t('editCategory') : $t('addCategory');
    dialog.appendChild(title);
    
    const inputLabel = document.createElement('label');
    inputLabel.style.cssText = `display: block; color: ${ZT.textLabel}; font-weight: 600; margin-bottom: 6px; font-size: ${ZF.label};`;
    inputLabel.textContent = $t('categoryName');
    dialog.appendChild(inputLabel);
    
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = $t('categoryNamePlaceholder');
    input.value = existingCategory || '';
    input.maxLength = 20;
    input.style.cssText = `width: 100%; padding: 0 10px; height: 26px; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; background: ${ZT.glassSunken}; color: ${ZT.text}; font-size: ${ZF.label}; margin-bottom: 16px; box-sizing: border-box; outline: none; transition: border-color ${ZM.fast} ${ZM.easing}, background ${ZM.fast} ${ZM.easing};`;
    input.addEventListener('focus', () => {
        input.style.borderColor = ZS.action.primary;
        input.style.boxShadow = 'none';
        input.style.outline = 'none';
        input.style.background = ZT.glassSoft;
    });
    input.addEventListener('blur', () => {
        input.style.borderColor = ZT.border;
        input.style.boxShadow = 'none';
        input.style.outline = 'none';
        input.style.background = ZT.glassSunken;
    });
    dialog.appendChild(input);
    
    const btnContainer = document.createElement('div');
    btnContainer.style.cssText = `display: flex; gap: 8px; justify-content: flex-end;`;
    
    const cancelBtn = document.createElement('button');
    cancelBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><line x1="6.4" y1="6.4" x2="17.6" y2="17.6"/><line x1="17.6" y1="6.4" x2="6.4" y2="17.6"/></svg>';
    cancelBtn.style.cssText = `background: transparent; border: 1px solid ${ZT.border}; color: ${ZT.textDim}; width: ${ZS.controlHeight}; height: ${ZS.controlHeight}; border-radius: ${ZR.sm}; cursor: pointer; transition: background ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}; display: flex; align-items: center; justify-content: center; flex-shrink: 0;`;
    cancelBtn.addEventListener('mouseenter', () => {
        cancelBtn.style.background = ZT.glassHover;
        cancelBtn.style.borderColor = ZT.borderHi;
        cancelBtn.style.color = ZT.textBright;
    });
    cancelBtn.addEventListener('mouseleave', () => {
        cancelBtn.style.background = 'transparent';
        cancelBtn.style.borderColor = ZT.border;
        cancelBtn.style.color = ZT.textDim;
    });
    cancelBtn.onclick = () => {
        document.body.removeChild(overlay);
    };
    btnContainer.appendChild(cancelBtn);
    
    const confirmBtn = document.createElement('button');
    confirmBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><polyline points="5 12.8 9.8 17.6 19 6.4"/></svg>';
    confirmBtn.style.cssText = `background: ${ZS.action.success}; border: 1px solid ${ZS.action.success}; color: #fff; width: ${ZS.controlHeight}; height: ${ZS.controlHeight}; border-radius: ${ZR.sm}; cursor: pointer; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}; display: flex; align-items: center; justify-content: center; flex-shrink: 0;`;
    confirmBtn.addEventListener('mouseenter', () => {
        confirmBtn.style.background = ZS.action.successHover;
        confirmBtn.style.borderColor = ZS.action.successHover;
    });
    confirmBtn.addEventListener('mouseleave', () => {
        confirmBtn.style.background = ZS.action.success;
        confirmBtn.style.borderColor = ZS.action.success;
    });
    confirmBtn.onclick = () => {
        const value = input.value.trim();
        if (!value) {
            showToast($t('categoryRequired'), 'warning');
            return;
        }
        if (value !== existingCategory && customTagCategories.includes(value)) {
            showToast($t('categoryExists'), 'warning');
            return;
        }
        if (existingCategory && value !== existingCategory) {
            const idx = customTagCategories.indexOf(existingCategory);
            if (idx !== -1) {
                customTagCategories[idx] = value;
            }
            const customTags = tagsData['自定义']?.['我的标签'] || [];
            const updatePromises = [];
            customTags.forEach(tag => {
                if (tag.category === existingCategory) {
                    tag.category = value;
                    updatePromises.push(
                        fetch('/zhiai/user_tags', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                name: tag.display,
                                content: tag.value,
                                original_name: tag.display,
                                category: value
                            })
                        })
                    );
                }
            });
            saveCustomTagCategories(customTagCategories);
            Promise.all(updatePromises).catch(err => {
                console.error('Error updating tag categories:', err);
            });
        } else if (!existingCategory) {
            customTagCategories.push(value);
            saveCustomTagCategories(customTagCategories);
        }
        document.body.removeChild(overlay);
        if (onSave) onSave(value);
    };
    btnContainer.appendChild(confirmBtn);
    dialog.appendChild(btnContainer);
    
    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            confirmBtn.click();
        }
    });
    
    overlay.appendChild(dialog);
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
            document.body.removeChild(overlay);
        }
    });
    document.body.appendChild(overlay);
    input.focus();
}

function setCategoryDropdownAnchorState(anchorEl, pressed) {
    const target = anchorEl && document.contains(anchorEl)
        ? anchorEl
        : document.querySelector('[data-role="manage-categories"]');
    if (!target) return;

    const hovered = target.matches(':hover');
    target.dataset.dropdownOpen = pressed ? 'true' : 'false';
    target.style.background = pressed ? ZT.chip : hovered ? ZT.glassHover : ZT.glassSunken;
    target.style.borderColor = pressed ? ZT.primary : hovered ? ZT.borderHi : ZT.border;
    target.style.color = pressed ? ZT.chipInk : hovered ? ZT.textBright : ZT.textDim;
    target.style.boxShadow = pressed ? 'inset 0 2px 6px rgba(2, 6, 23, 0.45)' : 'none';
}

function showCategoryDropdown(anchorEl, filterSelect, updateFilterOptions) {
    const existing = document.getElementById('category-dropdown-panel');
    if (existing) {
        setCategoryDropdownAnchorState(existing._anchorEl || anchorEl, false);
        existing.remove();
        return;
    }
    
    const panel = document.createElement('div');
    panel.id = 'category-dropdown-panel';
    panel._anchorEl = anchorEl;
    panel.style.cssText = `position: fixed; background: ${ZT.surface}; border: 1px solid ${ZT.line}; border-radius: ${ZR.lg}; padding: 12px; width: 280px; max-height: 360px; color: ${ZT.text}; box-shadow: ${ZS.shadow.panel}; backdrop-filter: ${ZS.blur.control}; z-index: 10001; display: flex; flex-direction: column; overflow: hidden;`;
    
    const rect = anchorEl.getBoundingClientRect();
    panel.style.top = (rect.bottom + 6) + 'px';
    panel.style.left = rect.left + 'px';
    
    const addRow = DOM.div(`display: flex; gap: 6px; margin-bottom: 10px; flex-shrink: 0;`);
    
    const addInput = document.createElement('input');
    addInput.type = 'text';
    addInput.placeholder = $t('categoryNamePlaceholder');
    addInput.maxLength = 20;
    addInput.style.cssText = `flex: 1; padding: 0 10px; height: 26px; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; background: ${ZT.glassSunken}; color: ${ZT.text}; font-family: ${ZS.font}; font-size: ${ZF.label}; outline: none; transition: border-color ${ZM.fast} ${ZM.easing}, background ${ZM.fast} ${ZM.easing}; min-width: 0; box-sizing: border-box;`;
    addInput.addEventListener('focus', () => {
        addInput.style.borderColor = ZS.action.primary;
        addInput.style.boxShadow = 'none';
        addInput.style.outline = 'none';
        addInput.style.background = ZT.glassSoft;
    });
    addInput.addEventListener('blur', () => {
        addInput.style.borderColor = ZT.border;
        addInput.style.boxShadow = 'none';
        addInput.style.outline = 'none';
        addInput.style.background = ZT.glassSunken;
    });
    addRow.appendChild(addInput);
    
    const addBtn = DOM.btn(`background: ${ZS.action.primary}; border: 1px solid ${ZS.action.primary}; color: #fff; width: 26px; height: 26px; border-radius: ${ZR.sm}; cursor: pointer; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}; display: flex; align-items: center; justify-content: center; flex-shrink: 0;`, '');
    addBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
    addBtn.addEventListener('mouseenter', () => {
        addBtn.style.background = ZS.action.primaryHover;
        addBtn.style.borderColor = ZS.action.primaryHover;
    });
    addBtn.addEventListener('mouseleave', () => {
        addBtn.style.background = ZS.action.primary;
        addBtn.style.borderColor = ZS.action.primary;
    });
    addBtn.onclick = () => {
        const value = addInput.value.trim();
        if (!value) {
            showToast($t('categoryRequired'), 'warning');
            return;
        }
        if (customTagCategories.includes(value)) {
            showToast($t('categoryExists'), 'warning');
            return;
        }
        customTagCategories.push(value);
        saveCustomTagCategories(customTagCategories);
        addInput.value = '';
        renderCategoryList();
        if (updateFilterOptions) updateFilterOptions();
        showToast($t('categoryAddedSuccess'), 'success');
    };
    addRow.appendChild(addBtn);

    panel.appendChild(addRow);
    
    addInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addBtn.click();
        }
    });
    
    const listContainer = DOM.div(`overflow-y: auto; flex: 1; min-height: 0;`);
    panel.appendChild(listContainer);
    
    function renderCategoryList() {
        listContainer.innerHTML = '';
        if (customTagCategories.length === 0) {
            const emptyMsg = DOM.div(`text-align: center; color: ${ZT.textFaint}; padding: 16px 10px; font-size: ${ZF.micro}; border: 1px dashed ${ZT.border}; border-radius: ${ZR.sm};`);
            emptyMsg.textContent = $t('uncategorized');
            listContainer.appendChild(emptyMsg);
            return;
        }
        customTagCategories.forEach((cat) => {
            const row = DOM.div(`display: flex; align-items: center; justify-content: space-between; padding: 4px 6px 4px 10px; background: ${ZT.glassSunken}; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; margin-bottom: 4px; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing};`);
            row.addEventListener('mouseenter', () => {
                row.style.borderColor = ZT.borderHi;
                row.style.background = ZT.glassHover;
            });
            row.addEventListener('mouseleave', () => {
                row.style.borderColor = ZT.border;
                row.style.background = ZT.glassSunken;
            });
            
            const leftPart = DOM.div(`display: flex; align-items: center; gap: 6px; flex: 1; min-width: 0;`);

            const catName = DOM.span(`color: ${ZT.text}; font-size: ${ZF.label}; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`);
            catName.textContent = cat;
            leftPart.appendChild(catName);
            row.appendChild(leftPart);
            
            const btnGroup = DOM.div(`display: flex; gap: 4px; flex-shrink: 0;`);
            
            const editBtn = document.createElement('button');
            editBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
            editBtn.style.cssText = `background: transparent; border: none; color: ${ZT.textDim}; width: ${ZS.controlHeight}; height: ${ZS.controlHeight}; border-radius: ${ZR.sm}; cursor: pointer; transition: background ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing}; display: flex; align-items: center; justify-content: center; flex-shrink: 0;`;
            editBtn.addEventListener('mouseenter', () => {
                editBtn.style.background = ZT.glassHover;
                editBtn.style.color = ZT.textBright;
            });
            editBtn.addEventListener('mouseleave', () => {
                editBtn.style.background = 'transparent';
                editBtn.style.color = ZT.textDim;
            });
            editBtn.onclick = (e) => {
                e.stopPropagation();
                showCategoryDialog(cat, (newName) => {
                    renderCategoryList();
                    if (updateFilterOptions) updateFilterOptions();
                    showToast($t('categoryUpdatedSuccess'), 'success');
                });
            };
            btnGroup.appendChild(editBtn);
            
            const delBtn = document.createElement('button');
            delBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><line x1="6.4" y1="6.4" x2="17.6" y2="17.6"/><line x1="17.6" y1="6.4" x2="6.4" y2="17.6"/></svg>';
            delBtn.style.cssText = `background: transparent; border: none; color: ${ZT.textDim}; width: ${ZS.controlHeight}; height: ${ZS.controlHeight}; border-radius: ${ZR.sm}; cursor: pointer; transition: background ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing}; display: flex; align-items: center; justify-content: center; flex-shrink: 0;`;
            delBtn.addEventListener('mouseenter', () => {
                delBtn.style.background = ZT.errorSoft;
                delBtn.style.color = ZT.error;
            });
            delBtn.addEventListener('mouseleave', () => {
                delBtn.style.background = 'transparent';
                delBtn.style.color = ZT.textDim;
            });
            delBtn.onclick = async (e) => {
                e.stopPropagation();
                showConfirmDialog($t('categoryDeleteConfirm').replace('{name}', cat), '', async () => {
                    try {
                        const response = await fetch('/zhiai/user_tag_categories', {
                            method: 'DELETE',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ name: cat })
                        });
                        if (response.ok) {
                            customTagCategories = customTagCategories.filter(c => c !== cat);
                            await refreshCustomTagsData();
                            renderCategoryList();
                            if (updateFilterOptions) updateFilterOptions();
                            showToast($t('categoryDeletedSuccess'), 'success');
                            showCategoryDropdown(anchorEl, filterSelect, updateFilterOptions);
                        } else {
                            showToast($t('categoryDeleteFailed'), 'error');
                        }
                    } catch (error) {
                        showToast($t('categoryDeleteFailed'), 'error');
                    }
                });
            };
            btnGroup.appendChild(delBtn);
            row.appendChild(btnGroup);
            listContainer.appendChild(row);
        });
    }
    renderCategoryList();
    
    document.body.appendChild(panel);
    setCategoryDropdownAnchorState(anchorEl, true);
    addInput.focus();
    
    const closeOnOutside = (e) => {
        if (!panel.contains(e.target) && e.target !== anchorEl) {
            setCategoryDropdownAnchorState(panel._anchorEl, false);
            panel.remove();
            document.removeEventListener('mousedown', closeOnOutside, true);
        }
    };
    setTimeout(() => {
        document.addEventListener('mousedown', closeOnOutside, true);
    }, 0);
}

function createTagManagementForm(tagToEdit = null) {
    const tagContent = tagSelectorDialog.tagContent;
    tagContent.innerHTML = '';
    tagContent.style.display = 'flex';
    tagContent.style.flexDirection = 'column';
    tagContent.style.overflow = 'hidden';
    
    if (tagSelectorDialog.managementButtonsContainer) {
        tagSelectorDialog.managementButtonsContainer.style.display = 'none';
    }
    
    const title = DOM.div(`color: ${ZT.textBright}; font-size: ${ZF.title}; font-weight: 600; margin-bottom: 12px; text-align: left; flex-shrink: 0;`);
    title.textContent = tagToEdit ? $t('editCustomTag') : $t('addCustomTag');
    tagContent.appendChild(title);
    
    const formContainer = DOM.div(`width: 100%; box-sizing: border-box; background: ${ZT.surface}; border: 1px solid ${ZT.line}; border-radius: ${ZR.lg}; padding: 14px; display: flex; flex-direction: column; flex: 1; min-height: 0; overflow: hidden;`);
    tagContent.appendChild(formContainer);
    
    const mainContentContainer = DOM.div(`display: grid; grid-template-columns: 320px minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr) auto; column-gap: 16px; row-gap: 12px; align-items: stretch; flex: 1; min-height: 0; overflow: hidden;`);
    formContainer.appendChild(mainContentContainer);
    
    const leftPreviewContainer = DOM.div(`grid-column: 1; grid-row: 1 / 3; min-height: 0; text-align: center; display: flex; flex-direction: column;`);
    mainContentContainer.appendChild(leftPreviewContainer);
    
    const previewContainer = DOM.div(`width: 100%; box-sizing: border-box; flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; background: ${ZT.glassSunken}; position: relative; overflow: hidden;`);
    
    const noImageHint = DOM.div(`display: flex; flex-direction: column; align-items: center; justify-content: center; color: ${ZT.textFaint}; gap: 10px;`);
    
    const imageIcon = DOM.div(`display: flex; align-items: center; justify-content: center; color: ${ZT.textGhost};`);
    imageIcon.innerHTML = '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9" r="1.5"/><path d="m5 17 4.5-4.5 3.5 3.5 2.5-2.5L19 17"/></svg>';
    
    const hintText = DOM.div(`font-size: ${ZF.label}; font-weight: 500;`);
    hintText.textContent = $t('customTagNoPreview');
    
    noImageHint.appendChild(imageIcon);
    noImageHint.appendChild(hintText);
    previewContainer.appendChild(noImageHint);
    
    const previewImg = document.createElement('img');
    previewImg.style.cssText = `position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: none;`;
    
    if (tagToEdit) {
        const timestamp = tagToEdit.imageTimestamp ? `?t=${tagToEdit.imageTimestamp}` : '';
        previewImg.src = `/zhiai/user_tags/preview/${encodeURIComponent(tagToEdit.display)}${timestamp}`;
        previewImg.onload = function() {
            this.style.display = 'block';
            noImageHint.style.display = 'none';
            previewButton.textContent = $t('changeImage');
            deleteButton.style.display = 'block';
            currentPreviewImage = this.src;
            
            console.log(`编辑模式图片尺寸调整: ${this.naturalWidth}x${this.naturalHeight}`);
        };
        previewImg.onerror = () => {
            previewImg.style.display = 'none';
            noImageHint.style.display = 'flex';
            previewButton.textContent = $t('uploadImage');
            deleteButton.style.display = 'none';
        };
    } else {
        previewImg.style.display = 'none';
        noImageHint.style.display = 'flex';
    }
    
    previewContainer.appendChild(previewImg);
    leftPreviewContainer.appendChild(previewContainer);
    
    const previewInput = document.createElement('input');
    previewInput.type = 'file';
    previewInput.accept = 'image/*';
    previewInput.style.cssText = `display: none;`;
    leftPreviewContainer.appendChild(previewInput);
    
    const buttonContainer = DOM.div(`grid-column: 1; grid-row: 3; display: flex; gap: 8px; justify-content: center; align-items: center; flex-wrap: wrap;`);
    mainContentContainer.appendChild(buttonContainer);
    
    const previewButton = DOM.btn(`background: ${ZS.action.primary}; border: 1px solid ${ZS.action.primary}; color: #fff; padding: 0 16px; border-radius: ${ZR.sm}; cursor: pointer; font-size: ${ZF.label}; font-weight: 600; line-height: 1; height: 28px; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing}; white-space: nowrap;`, $t('uploadImage'));
    previewButton.addEventListener('mouseenter', () => {
        previewButton.style.background = ZS.action.primaryHover;
        previewButton.style.borderColor = ZS.action.primaryHover;
        previewButton.style.boxShadow = ZS.shadow.control;
    });
    previewButton.addEventListener('mouseleave', () => {
        previewButton.style.background = ZS.action.primary;
        previewButton.style.borderColor = ZS.action.primary;
        previewButton.style.boxShadow = 'none';
    });
    previewButton.onclick = () => {
        previewInput.click();
    };
    buttonContainer.appendChild(previewButton);
    
    const deleteButton = DOM.btn(`background: ${ZS.action.danger}; border: 1px solid ${ZS.action.danger}; color: #fff; padding: 0 16px; border-radius: ${ZR.sm}; cursor: pointer; font-size: ${ZF.label}; font-weight: 600; line-height: 1; height: 28px; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing}; white-space: nowrap; display: none;`, $t('deleteImage'));
    deleteButton.addEventListener('mouseenter', () => {
        deleteButton.style.background = ZS.action.dangerHover;
        deleteButton.style.borderColor = ZS.action.dangerHover;
        deleteButton.style.boxShadow = ZS.shadow.control;
    });
    deleteButton.addEventListener('mouseleave', () => {
        deleteButton.style.background = ZS.action.danger;
        deleteButton.style.borderColor = ZS.action.danger;
        deleteButton.style.boxShadow = 'none';
    });
    deleteButton.onclick = () => {
        currentPreviewImage = null;
        imageDeleted = true;
        previewImg.src = '';
        previewImg.style.display = 'none';
        noImageHint.style.display = 'flex';
        previewButton.textContent = $t('uploadImage');
        deleteButton.style.display = 'none';
        previewInput.value = '';
        console.log('图片已删除');
    };
    buttonContainer.appendChild(deleteButton);
    
    const fieldsRow = DOM.div(`grid-column: 2; grid-row: 1; display: flex; gap: 32px; align-items: center; min-width: 0;`);
    mainContentContainer.appendChild(fieldsRow);

    const nameContainer = DOM.div(`display: flex; align-items: center; gap: 8px; flex: 1 1 0; min-width: 0;`);
    fieldsRow.appendChild(nameContainer);
    
    const nameLabel = document.createElement('label');
    nameLabel.style.cssText = `color: ${ZT.textLabel}; font-weight: 600; font-size: ${ZF.label}; white-space: nowrap; flex-shrink: 0;`;
    nameLabel.textContent = $t('tagNameLabel');
    nameContainer.appendChild(nameLabel);
    
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.placeholder = $t('tagNamePlaceholder');
    nameInput.value = tagToEdit?.display || '';
    nameInput.maxLength = 18;
    nameInput.style.cssText = `flex: 1 1 0; min-width: 0; padding: 0 10px; height: 26px; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; background: ${ZT.glassSunken}; color: ${ZT.text}; font-family: ${ZS.font}; font-size: ${ZF.label}; outline: none; box-sizing: border-box; transition: border-color ${ZM.fast} ${ZM.easing}, background ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing};`;
    nameInput.addEventListener('focus', () => {
        nameInput.style.borderColor = ZT.primary;
        nameInput.style.boxShadow = 'none';
        nameInput.style.outline = `2px solid ${ZT.primaryLight}`;
        nameInput.style.outlineOffset = '0px';
        nameInput.style.background = ZT.glassSoft;
    });
    nameInput.addEventListener('blur', () => {
        nameInput.style.borderColor = ZT.border;
        nameInput.style.boxShadow = 'none';
        nameInput.style.outline = 'none';
        nameInput.style.background = ZT.glassSunken;
    });
    
    function countChineseAndEnglishEdit(text) {
        let chineseCount = 0;
        let englishCount = 0;
        
        for (let char of text) {
            if (/[\u4e00-\u9fa5]/.test(char)) {
                chineseCount++;
            } else if (/[a-zA-Z]/.test(char)) {
                englishCount++;
            }
        }
        
        return { chinese: chineseCount, english: englishCount };
    }
    
    function validateCharacterLengthEdit(text) {
        const counts = countChineseAndEnglishEdit(text);
        
        if (counts.chinese > 0 && counts.english === 0) {
            return counts.chinese <= 9;
        }
        
        if (counts.english > 0 && counts.chinese === 0) {
            return counts.english <= 18;
        }
        
        const mixedCount = counts.chinese + (counts.english * 0.5);
        return mixedCount <= 9;
    }
    
    nameInput.addEventListener('input', () => {
        const value = nameInput.value;
        
        if (!validateCharacterLengthEdit(value)) {
            let truncatedValue = value;
            while (truncatedValue.length > 0 && !validateCharacterLengthEdit(truncatedValue)) {
                truncatedValue = truncatedValue.substring(0, truncatedValue.length - 1);
            }
            nameInput.value = truncatedValue;
        }
    });
    nameContainer.appendChild(nameInput);
    
    const categoryContainer = DOM.div(`display: flex; align-items: center; gap: 8px; flex: 1 1 0; min-width: 0;`);
    fieldsRow.appendChild(categoryContainer);
    
    const categoryLabel = document.createElement('label');
    categoryLabel.style.cssText = `color: ${ZT.textLabel}; font-weight: 600; font-size: ${ZF.label}; white-space: nowrap; flex-shrink: 0;`;
    categoryLabel.textContent = $t('tagCategory');
    categoryContainer.appendChild(categoryLabel);
    
    const categorySelect = createCustomDropdown(
        customTagCategories.map(cat => ({ value: cat, label: cat })),
        { placeholder: $t('uncategorized'), selectedValue: tagToEdit?.category || '' }
    );
    categorySelect.style.flex = '1 1 0';
    categorySelect.style.minWidth = '0';
    
    function updateCategoryOptions() {
        categorySelect.updateOptions(
            customTagCategories.map(cat => ({ value: cat, label: cat })),
            categorySelect.value
        );
    }
    
    categoryContainer.appendChild(categorySelect);
    
    const contentContainer = DOM.div(`grid-column: 2; grid-row: 2; min-height: 0; display: flex; flex-direction: column;`);
    mainContentContainer.appendChild(contentContainer);

    const measureEl = DOM.div(`position: absolute; top: -9999px; left: -9999px; visibility: hidden; pointer-events: none; white-space: pre-wrap; word-break: break-word; font-family: ${ZS.font}; font-size: ${ZF.label}; line-height: ${ZF.lhBase};`);
    contentContainer.appendChild(measureEl);

    const editorWrap = DOM.div(`display: flex; flex: 1; min-height: 0; min-width: 0;`);

    const gutter = DOM.div(`flex-shrink: 0; width: 40px; box-sizing: border-box; padding: 10px 6px 10px 0; border: 1px solid ${ZT.border}; border-right: none; border-radius: ${ZR.sm} 0 0 ${ZR.sm}; background: ${ZT.glassSunken}; color: ${ZT.textFaint}; font-family: ${ZS.font}; font-size: ${ZF.label}; line-height: ${ZF.lhBase}; text-align: right; overflow: hidden; user-select: none;`);
    const gutterInner = DOM.div(`white-space: pre;`);
    gutter.appendChild(gutterInner);
    editorWrap.appendChild(gutter);

    const contentTextarea = document.createElement('textarea');
    contentTextarea.placeholder = $t('enterTagContent');
    contentTextarea.value = tagToEdit?.value || '';
    contentTextarea.style.cssText = `width: 100%; padding: 10px; border: 1px solid ${ZT.border}; border-radius: 0 ${ZR.sm} ${ZR.sm} 0; background: ${ZT.glassSunken}; color: ${ZT.text}; font-size: ${ZF.label}; line-height: ${ZF.lhBase}; resize: none; flex: 1; min-height: 0; min-width: 0; font-family: ${ZS.font}; outline: none; box-sizing: border-box; transition: border-color ${ZM.fast} ${ZM.easing}, background ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing};`;
    contentTextarea.addEventListener('focus', () => {
        contentTextarea.style.borderColor = ZT.primary;
        contentTextarea.style.boxShadow = 'none';
        contentTextarea.style.outline = `2px solid ${ZT.primaryLight}`;
        contentTextarea.style.outlineOffset = '0px';
        contentTextarea.style.background = ZT.glassSoft;
    });
    contentTextarea.addEventListener('blur', () => {
        contentTextarea.style.borderColor = ZT.border;
        contentTextarea.style.boxShadow = 'none';
        contentTextarea.style.outline = 'none';
        contentTextarea.style.background = ZT.glassSunken;
    });
    editorWrap.appendChild(contentTextarea);
    contentContainer.appendChild(editorWrap);

    function syncLineNumbers() {
        if (!contentTextarea.clientWidth) return;
        const lineHeight = parseFloat(getComputedStyle(contentTextarea).lineHeight) || 18;
        measureEl.style.width = `${Math.max(0, contentTextarea.clientWidth - 20)}px`;

        const rows = [];
        contentTextarea.value.split('\n').forEach((line, index) => {
            measureEl.textContent = line === '' ? ' ' : line;
            const span = Math.max(1, Math.round(measureEl.offsetHeight / lineHeight));
            rows.push(String(index + 1));
            for (let i = 1; i < span; i++) {
                rows.push('');
            }
        });

        gutterInner.textContent = rows.join('\n');
        gutterInner.style.transform = `translateY(${-contentTextarea.scrollTop}px)`;
    }

    contentTextarea.addEventListener('input', syncLineNumbers);
    contentTextarea.addEventListener('scroll', () => {
        gutterInner.style.transform = `translateY(${-contentTextarea.scrollTop}px)`;
    });
    if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(syncLineNumbers).observe(contentTextarea);
    }
    syncLineNumbers();
    
    let history = [contentTextarea.value];
    let historyIndex = 0;
    let isUpdatingHistory = false;
    
    contentTextarea.addEventListener('input', () => {
        if (isUpdatingHistory) return;
        
        history = history.slice(0, historyIndex + 1);
        history.push(contentTextarea.value);
        
        if (history.length > 100) {
            history.shift();
        } else {
            historyIndex++;
        }
    });
    
    const charStatsContainer = DOM.div(`margin-left: auto; padding: 5px 10px; background: ${ZT.glassSunken}; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; font-size: ${ZF.micro}; color: ${ZT.textFaint}; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;`);
    
    const statsLeft = DOM.div(`display: flex; gap: 12px; flex-wrap: wrap;`);
    
    const charCountSpan = document.createElement('span');
    charCountSpan.innerHTML = `${$t('charCount')}: <span style="color: ${ZT.textBright};">0</span>`;
    charCountSpan.style.cssText = `font-weight: 600; color: ${ZT.primaryLight};`;
    
    const lineCountSpan = document.createElement('span');
    lineCountSpan.innerHTML = `${$t('lineCount')}: <span style="color: ${ZT.textBright};">1</span>`;
    lineCountSpan.style.cssText = `font-weight: 600; color: ${ZT.success};`;
    
    const punctuationCountSpan = document.createElement('span');
    punctuationCountSpan.innerHTML = `${$t('punctuationCount')}: <span style="color: ${ZT.textBright};">0</span>`;
    punctuationCountSpan.style.cssText = `font-weight: 600; color: ${ZT.accent};`;
    
    statsLeft.appendChild(charCountSpan);
    statsLeft.appendChild(lineCountSpan);
    statsLeft.appendChild(punctuationCountSpan);
    
    const statsRight = DOM.div(`font-style: italic; opacity: 0.8;`);
    statsRight.textContent = $t('realTimeStats');
    
    charStatsContainer.appendChild(statsLeft);
    charStatsContainer.appendChild(statsRight);
    
    const toolsAndStatsContainer = DOM.div(`grid-column: 2; grid-row: 3; display: flex; gap: 8px; align-items: center; justify-content: flex-start; flex-wrap: wrap; min-width: 0;`);
    
    const saveButtonsContainer = DOM.div(`display: flex; gap: 12px; align-items: center; flex-shrink: 0; margin-left: auto; height: fit-content;`);
    
    function updateCharStats() {
        const text = contentTextarea.value;
        const charCount = text.length;
        const lineCount = text.split('\n').length;
        const punctuationRegex = /[，。！？；：""''（）【】《》〈〉「」『』—…·、.,;:!?()[\]{}"'\-]/g;
        const punctuationCount = (text.match(punctuationRegex) || []).length;
        
        charCountSpan.innerHTML = `${$t('charCount')}: <span style="color: ${ZT.textBright};">${charCount}</span>`;
        lineCountSpan.innerHTML = `${$t('lineCount')}: <span style="color: ${ZT.textBright};">${lineCount}</span>`;
        punctuationCountSpan.innerHTML = `${$t('punctuationCount')}: <span style="color: ${ZT.textBright};">${punctuationCount}</span>`;
        
        if (charCount > 1000) {
            charCountSpan.style.color = ZT.warn;
        } else if (charCount > 2000) {
            charCountSpan.style.color = ZT.error;
        } else {
            charCountSpan.style.color = ZT.primaryLight;
        }

        syncLineNumbers();
    }
    
    contentTextarea.addEventListener('input', updateCharStats);
    
    updateCharStats();
    
    const saveButton = DOM.btn(`background: ${ZS.action.success}; border: 1px solid ${ZS.action.success}; color: #fff; padding: 0 18px; border-radius: ${ZR.md}; cursor: pointer; font-size: ${ZF.label}; font-weight: 600; line-height: 1; height: 30px; min-width: 80px; white-space: nowrap; align-self: center; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing};`, $t('save'));
    saveButton.addEventListener('mouseenter', () => {
        saveButton.style.background = ZS.action.successHover;
        saveButton.style.borderColor = ZS.action.successHover;
        saveButton.style.boxShadow = ZS.shadow.control;
    });
    saveButton.addEventListener('mouseleave', () => {
        saveButton.style.background = ZS.action.success;
        saveButton.style.borderColor = ZS.action.success;
        saveButton.style.boxShadow = 'none';
    });
    
    const backButton = DOM.btn(`background: ${ZS.action.neutral}; border: 1px solid ${ZS.action.neutral}; color: #fff; padding: 0 18px; border-radius: ${ZR.md}; cursor: pointer; font-size: ${ZF.label}; font-weight: 600; line-height: 1; height: 30px; min-width: 80px; white-space: nowrap; align-self: center; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing};`, $t('back'));
    backButton.addEventListener('mouseenter', () => {
        backButton.style.background = ZS.action.neutralHover;
        backButton.style.borderColor = ZS.action.neutralHover;
        backButton.style.boxShadow = ZS.shadow.control;
    });
    backButton.addEventListener('mouseleave', () => {
        backButton.style.background = ZS.action.neutral;
        backButton.style.borderColor = ZS.action.neutral;
        backButton.style.boxShadow = 'none';
    });
    
    const editToolsFrame = DOM.div(`display: flex; align-items: center; gap: 6px; margin-right: auto; flex-shrink: 0; align-self: center;`);
    
    const editToolsContainer = DOM.div(`display: flex; gap: 4px; flex-wrap: wrap;`);
    
    const clearButton = document.createElement('button');
    clearButton.textContent = $t('clearAll');
    clearButton.title = $t('clearAllTitle');
    clearButton.style.cssText = `background: linear-gradient(135deg, #ff5252 0%, #ff1744 100%); border: 1px solid rgba(255,82,82,0.7); color: #ffffff; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 11px; font-weight: 500; transition: all 0.2s ease; min-width: 40px;`;
    
    const undoButton = document.createElement('button');
    undoButton.textContent = $t('undo');
    undoButton.title = $t('undoTitle');
    undoButton.style.cssText = `background: linear-gradient(135deg, #ff9800 0%, #f57c00 100%); border: 1px solid rgba(255,152,0,0.7); color: #ffffff; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 11px; font-weight: 500; transition: all 0.2s ease; min-width: 40px;`;
    
    const redoButton = document.createElement('button');
    redoButton.textContent = $t('redo');
    redoButton.title = $t('redoTitle');
    redoButton.style.cssText = `background: linear-gradient(135deg, #ff6f00 0%, #e65100 100%); border: 1px solid rgba(255,111,0,0.7); color: #ffffff; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 11px; font-weight: 500; transition: all 0.2s ease; min-width: 40px;`;
    
    undoButton.onclick = () => {
        if (historyIndex > 0) {
            isUpdatingHistory = true;
            historyIndex--;
            contentTextarea.value = history[historyIndex];
            updateCharStats();
            isUpdatingHistory = false;
        }
    };
    
    redoButton.onclick = () => {
        if (historyIndex < history.length - 1) {
            isUpdatingHistory = true;
            historyIndex++;
            contentTextarea.value = history[historyIndex];
            updateCharStats();
            isUpdatingHistory = false;
        }
    };
    
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.target === contentTextarea) {
            if (e.key === 'z' && !e.shiftKey) {
                e.preventDefault();
                undoButton.click();
            } else if ((e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
                e.preventDefault();
                redoButton.click();
            }
        }
    });
    
    const formatButton = document.createElement('button');
    formatButton.textContent = $t('format');
    formatButton.title = $t('formatTitle');
    formatButton.style.cssText = `background: linear-gradient(135deg, #ffc107 0%, #ffb300 100%); border: 1px solid rgba(255,193,7,0.7); color: #ffffff; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 11px; font-weight: 500; transition: all 0.2s ease; min-width: 40px;`;
    
    [clearButton, undoButton, redoButton, formatButton].forEach(button => {
        button.addEventListener('mouseenter', () => {
            button.style.transform = 'translateY(-1px)';
            button.style.boxShadow = '0 4px 8px rgba(0,0,0,0.2)';
        });
        button.addEventListener('mouseleave', () => {
            button.style.transform = 'translateY(0)';
            button.style.boxShadow = 'none';
        });
    });
    
    clearButton.onclick = () => {
        contentTextarea.value = '';
        contentTextarea.dispatchEvent(new Event('input'));
        updateCharStats();
        showToast($t('contentCleared'), 'info');
    };
    
    formatButton.onclick = () => {
        const text = contentTextarea.value;
        if (!text.trim()) {
            showToast($t('noContentToFormat'), 'info');
            return;
        }
        
        const formattedText = text
            .split('\n')
            .map(line => line.trim())
            .filter(line => line.length > 0)
            .join('\n')
            .replace(/\n{3,}/g, '\n\n');
        
        contentTextarea.value = formattedText;
        updateCharStats();
    };
    
    editToolsContainer.appendChild(clearButton);
    editToolsContainer.appendChild(undoButton);
    editToolsContainer.appendChild(redoButton);
    editToolsContainer.appendChild(formatButton);
    editToolsFrame.appendChild(editToolsContainer);
    saveButtonsContainer.appendChild(saveButton);
    saveButtonsContainer.appendChild(backButton); 
    toolsAndStatsContainer.appendChild(editToolsFrame);
    toolsAndStatsContainer.appendChild(charStatsContainer);
    mainContentContainer.appendChild(toolsAndStatsContainer);

    if (tagSelectorDialog.formButtonsContainer?.parentNode) {
        tagSelectorDialog.formButtonsContainer.remove();
    }

    const dialogFooter = tagSelectorDialog.footerElement || tagSelectorDialog.lastElementChild;
    if (dialogFooter) {
        dialogFooter.appendChild(saveButtonsContainer);
    } else {
        toolsAndStatsContainer.appendChild(saveButtonsContainer);
    }
    tagSelectorDialog.formButtonsContainer = saveButtonsContainer;
    
    let currentPreviewImage = null;
    let imageDeleted = false;
    
    function compressImage(file, maxWidth = 400, maxHeight = 400, quality = 0.8) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    let width = img.width;
                    let height = img.height;
                    if (width > maxWidth || height > maxHeight) {
                        const ratio = Math.min(maxWidth / width, maxHeight / height);
                        width = Math.floor(width * ratio);
                        height = Math.floor(height * ratio);
                    }
                    
                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');              
                    ctx.drawImage(img, 0, 0, width, height);              
                    canvas.toBlob((blob) => {
                        const compressedReader = new FileReader();
                        compressedReader.onload = () => {
                            resolve(compressedReader.result);
                        };
                        compressedReader.readAsDataURL(blob);
                    }, 'image/jpeg', quality);
                };
                img.onerror = reject;
                img.src = e.target.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }
    
    previewInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
            if (file.size > 100 * 1024) {
                currentPreviewImage = await compressImage(file);
            } else {
                currentPreviewImage = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        resolve(event.target.result);
                    };
                    reader.onerror = reject;
                    reader.readAsDataURL(file);
                });
            }
        } catch (error) {
            console.error('图片加载失败:', error);
            showToast($t('operationFailed'), 'error');
            return;
        }

        previewImg.style.width = '';
        previewImg.style.height = '';
        previewImg.src = currentPreviewImage;
        previewImg.style.display = 'block';
        noImageHint.style.display = 'none';

        previewButton.textContent = $t('changeImage');
        deleteButton.style.display = 'block';
        imageDeleted = false;
    });
    
    saveButton.onclick = async () => {
        const name = nameInput.value.trim();
        const content = contentTextarea.value.trim();
        
        if (!name || !content) {
            showToast($t('pleaseFillComplete'), 'warning');
            return;
        }
        
        try {
            const requestData = { name, content };
            
            const selectedCategory = categorySelect.value;
            requestData.category = selectedCategory || "";
            
            if (currentPreviewImage) {
                requestData.preview_image = currentPreviewImage;
            } else if (tagToEdit && imageDeleted) {
                requestData.delete_image = true;
            }
            
            if (tagToEdit) {
                requestData.original_name = tagToEdit.display;
            }
            
            const response = await fetch('/zhiai/user_tags', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestData)
            });
            
            const result = await response.json();
            if (response.ok) {
                await refreshCustomTagsData();
                
                const customTags = tagsData['自定义']?.['我的标签'] || [];
                customTags.forEach(tag => {
                    if (tag.display === name) {
                        tag.imageTimestamp = Date.now();
                    }
                });
                
                showCustomTagManagement();
                showToast(tagToEdit ? $t('tagUpdatedSuccess') : $t('tagAddedSuccess'), 'success');
            } else {
                showToast(result.error || $t('operationFailed'), 'error');
            }
        } catch (error) {
            console.error('Error saving custom tag:', error);
            showToast($t('operationFailed'), 'error');
        }
    };
    
    backButton.onclick = () => {
        showCustomTagManagement();
    };
}

function showTagsFromSubSub(category, subCategory, subSubCategory) {
    const tagContent = tagSelectorDialog.tagContent;
    
    if (tagContent._delegatedEvents) {
        tagContent.removeEventListener('mouseover', tagContent._delegatedEvents.mouseover);
        tagContent.removeEventListener('mouseout', tagContent._delegatedEvents.mouseout);
        tagContent.removeEventListener('click', tagContent._delegatedEvents.click);
        tagContent._delegatedEvents = null;
    }
    
    tagContent.innerHTML = '';
    tagContent.style.display = '';
    tagContent.style.flexDirection = '';
    tagContent.style.overflow = '';
    
    if (tagSelectorDialog.subCategoryTabs) {
        tagSelectorDialog.subCategoryTabs.style.display = 'flex';
        tagSelectorDialog.subCategoryTabs.style.minHeight = '40px';
        tagSelectorDialog.subCategoryTabs.style.overflow = 'visible';
    }
    if (tagSelectorDialog.subSubCategoryTabs) {
        tagSelectorDialog.subSubCategoryTabs.style.display = 'flex';
        tagSelectorDialog.subSubCategoryTabs.style.minHeight = '36px';
        tagSelectorDialog.subSubCategoryTabs.style.overflow = 'visible';
    }
    if (tagSelectorDialog.subSubSubCategoryTabs) {
        tagSelectorDialog.subSubSubCategoryTabs.style.display = 'none';
        tagSelectorDialog.subSubSubCategoryTabs.style.minHeight = '32px';
        tagSelectorDialog.subSubSubCategoryTabs.style.overflow = 'visible';
    }
    
    const categoriesToShowClearButton = ['常规标签', '艺术题材', '人物类', '场景类', '动物生物', '灵感发现', '涩影湿'];
    if (tagSelectorDialog.clearButtonContainer) {
        if (categoriesToShowClearButton.includes(category)) {
            tagSelectorDialog.clearButtonContainer.style.display = 'flex';
        } else {
            tagSelectorDialog.clearButtonContainer.style.display = 'none';
        }
    }
    
    if (tagSelectorDialog.restoreBtn) {
        if (categoriesToShowClearButton.includes(category)) {
            tagSelectorDialog.restoreBtn.style.display = 'inline-flex';
        } else {
            tagSelectorDialog.restoreBtn.style.display = 'none';
        }
    }
    
    if (tagSelectorDialog.managementButtonsContainer) {
        tagSelectorDialog.managementButtonsContainer.style.display = 'none';
    }
    if (tagSelectorDialog.formButtonsContainer) {
        tagSelectorDialog.formButtonsContainer.style.display = 'none';
    }
    const tags = tagsData[category][subCategory][subSubCategory];
    renderTagCountInfo(countTagNode(tags), countTagNode(tagsData[category]));
    const viewKey = `subsub:${category}|${subCategory}|${subSubCategory}`;
    const appendRange = (start, end, target) => {
        for (let i = start; i < end; i++) {
            const tagObj = tags[i];
        const tagElement = createTagElement(tagObj.display, tagObj.value, isTagSelected(tagObj.value));
        tagElement.style.margin = '4px';

        let tooltip = null;

        tagElement.onmouseenter = (e) => {
            applyTagChipState(tagElement, isTagSelected(tagObj.value) ? 'selectedHover' : 'hover');
            if (tooltip && tooltip.parentNode) {
                tooltip.parentNode.removeChild(tooltip);
                tooltip = null;
            }
            tooltip = createTooltip(tagObj.value);
            document.body.appendChild(tooltip);
            const rect = tagElement.getBoundingClientRect();
            tooltip.style.left = rect.left + (rect.width / 2) - (tooltip.offsetWidth / 2) + 'px';
            tooltip.style.top = rect.top + 'px';
            setTimeout(() => { if (tooltip) tooltip.style.opacity = '1'; }, 10);
        };

        tagElement.onmouseleave = () => {
            applyTagChipState(tagElement, isTagSelected(tagObj.value) ? 'selected' : 'idle');
            if (tooltip) {
                tooltip.style.opacity = '0';
                setTimeout(() => {
                    if (tooltip && tooltip.parentNode) {
                        tooltip.parentNode.removeChild(tooltip);
                    }
                    tooltip = null;
                }, 200);
            }
        };

        tagElement.onclick = () => {
            toggleTag(tagObj.value, tagElement);
        };

            target.appendChild(tagElement);
        }
    };

    const measureRange = (start, end, target) => {
        const fragment = document.createDocumentFragment();
        for (let i = start; i < end; i++) {
            const tagObj = tags[i];
            const tagElement = createTagElement(tagObj.display, tagObj.value, isTagSelected(tagObj.value));
            tagElement.style.margin = '4px';
            fragment.appendChild(tagElement);
        }
        target.appendChild(fragment);
    };

    renderPaginatedTags(viewKey, tags.length, appendRange, null, measureRange);

    renderPager(viewKey, tags.length, () => showTagsFromSubSub(category, subCategory, subSubCategory));
}

function showTagsFromSubSubSub(category, subCategory, subSubCategory, subSubSubCategory) {
    const tagContent = tagSelectorDialog.tagContent;
    
    if (tagContent._delegatedEvents) {
        tagContent.removeEventListener('mouseover', tagContent._delegatedEvents.mouseover);
        tagContent.removeEventListener('mouseout', tagContent._delegatedEvents.mouseout);
        tagContent.removeEventListener('click', tagContent._delegatedEvents.click);
        tagContent._delegatedEvents = null;
    }
    
    tagContent.innerHTML = '';
    tagContent.style.display = '';
    tagContent.style.flexDirection = '';
    tagContent.style.overflow = '';
    
    if (tagSelectorDialog.subCategoryTabs) {
        tagSelectorDialog.subCategoryTabs.style.display = 'flex';
        tagSelectorDialog.subCategoryTabs.style.minHeight = '40px';
        tagSelectorDialog.subCategoryTabs.style.overflow = 'visible';
    }
    if (tagSelectorDialog.subSubCategoryTabs) {
        tagSelectorDialog.subSubCategoryTabs.style.display = 'flex';
        tagSelectorDialog.subSubCategoryTabs.style.minHeight = '36px';
        tagSelectorDialog.subSubCategoryTabs.style.overflow = 'visible';
    }
    if (tagSelectorDialog.subSubSubCategoryTabs) {
        tagSelectorDialog.subSubSubCategoryTabs.style.display = 'flex';
        tagSelectorDialog.subSubSubCategoryTabs.style.minHeight = '32px';
        tagSelectorDialog.subSubSubCategoryTabs.style.overflow = 'visible';
    }
    
    const categoriesToShowClearButton = ['常规标签', '艺术题材', '人物类', '场景类', '动物生物', '灵感发现', '涩影湿'];
    if (tagSelectorDialog.clearButtonContainer) {
        if (categoriesToShowClearButton.includes(category)) {
            tagSelectorDialog.clearButtonContainer.style.display = 'flex';
        } else {
            tagSelectorDialog.clearButtonContainer.style.display = 'none';
        }
    }
    
    if (tagSelectorDialog.restoreBtn) {
        if (categoriesToShowClearButton.includes(category)) {
            tagSelectorDialog.restoreBtn.style.display = 'inline-flex';
        } else {
            tagSelectorDialog.restoreBtn.style.display = 'none';
        }
    }
    
    if (tagSelectorDialog.managementButtonsContainer) {
        tagSelectorDialog.managementButtonsContainer.style.display = 'none';
    }
    if (tagSelectorDialog.formButtonsContainer) {
        tagSelectorDialog.formButtonsContainer.style.display = 'none';
    }

    const tags = tagsData[category][subCategory][subSubCategory][subSubSubCategory];
    renderTagCountInfo(countTagNode(tags), countTagNode(tagsData[category]));
    const viewKey = `subsubsub:${category}|${subCategory}|${subSubCategory}|${subSubSubCategory}`;
    const appendRange = (start, end, target) => {
        for (let i = start; i < end; i++) {
            const tagObj = tags[i];
        const tagElement = createTagElement(tagObj.display, tagObj.value, isTagSelected(tagObj.value));
        tagElement.style.margin = '4px';

        let tooltip = null;

        tagElement.onmouseenter = (e) => {
            applyTagChipState(tagElement, isTagSelected(tagObj.value) ? 'selectedHover' : 'hover');
            if (tooltip && tooltip.parentNode) {
                tooltip.parentNode.removeChild(tooltip);
                tooltip = null;
            }
            tooltip = createTooltip(tagObj.value);
            document.body.appendChild(tooltip);
            const rect = tagElement.getBoundingClientRect();
            tooltip.style.left = rect.left + (rect.width / 2) - (tooltip.offsetWidth / 2) + 'px';
            tooltip.style.top = rect.top + 'px';
            setTimeout(() => { if (tooltip) tooltip.style.opacity = '1'; }, 10);
        };

        tagElement.onmouseleave = () => {
            applyTagChipState(tagElement, isTagSelected(tagObj.value) ? 'selected' : 'idle');
            if (tooltip) {
                tooltip.style.opacity = '0';
                setTimeout(() => {
                    if (tooltip && tooltip.parentNode) {
                        tooltip.parentNode.removeChild(tooltip);
                    }
                    tooltip = null;
                }, 200);
            }
        };

        tagElement.onclick = () => {
            toggleTag(tagObj.value, tagElement);
        };

            target.appendChild(tagElement);
        }
    };

    const measureRange = (start, end, target) => {
        const fragment = document.createDocumentFragment();
        for (let i = start; i < end; i++) {
            const tagObj = tags[i];
            const tagElement = createTagElement(tagObj.display, tagObj.value, isTagSelected(tagObj.value));
            tagElement.style.margin = '4px';
            fragment.appendChild(tagElement);
        }
        target.appendChild(fragment);
    };

    renderPaginatedTags(viewKey, tags.length, appendRange, null, measureRange);

    renderPager(viewKey, tags.length, () => showTagsFromSubSubSub(category, subCategory, subSubCategory, subSubSubCategory));
}

let selectedTags = new Map();
let previousSelectedTags = new Map();
const selectedTagDisplays = new Map();

window.selectedTags = selectedTags;
window.previousSelectedTags = previousSelectedTags;
window.tagsData = null;
window.updateSelectedTags = null;
window.updateSelectedTagsOverview = null;
window.updateCategoryRedDots = null;

function resolveSelectedTagDisplays() {
    if (!tagsData) return;

    const pending = new Set();
    selectedTags.forEach((_, value) => {
        if (!selectedTagDisplays.has(value)) pending.add(value);
    });
    if (pending.size === 0) return;

    const scan = (node) => {
        if (pending.size === 0 || !node) return;
        if (Array.isArray(node)) {
            node.forEach((tag) => {
                if (tag && typeof tag === 'object' && tag.display && pending.has(tag.value)) {
                    selectedTagDisplays.set(tag.value, tag.display);
                    pending.delete(tag.value);
                }
            });
            return;
        }
        if (typeof node === 'object') {
            Object.entries(node).forEach(([display, value]) => {
                if (typeof value === 'string') {
                    if (pending.has(value)) {
                        selectedTagDisplays.set(value, display);
                        pending.delete(value);
                    }
                } else {
                    scan(value);
                }
            });
        }
    };
    scan(tagsData);
}

function categoryHasSelectedTags(category, subCategory = null, subSubCategory = null, subSubSubCategory = null) {
    if (!tagsData || !tagsData[category]) return false;

    const matchesSelected = (tagValue, tagDisplay) => {
        if (!selectedTags.has(tagValue)) return false;
        const knownDisplay = selectedTagDisplays.get(tagValue);
        if (knownDisplay && tagDisplay && knownDisplay !== tagDisplay) return false;
        return true;
    };
    
    const checkTagsInObject = (obj) => {
        if (Array.isArray(obj)) {
            return obj.some(tag => {
                const tagValue = typeof tag === 'object' ? tag.value : tag;
                const tagDisplay = typeof tag === 'object' ? tag.display : null;
                return matchesSelected(tagValue, tagDisplay);
            });
        }
        
        if (typeof obj === 'object' && obj !== null) {
            for (const [key, value] of Object.entries(obj)) {
                if (typeof value === 'string') {
                    if (matchesSelected(value, key)) {
                        return true;
                    }
                } else if (typeof value === 'object') {
                    if (checkTagsInObject(value)) {
                        return true;
                    }
                }
            }
            return false;
        }
        
        if (typeof obj === 'string') {
            return matchesSelected(obj, null);
        }
        
        return false;
    };
    
    let targetData = tagsData[category];
    
    if (subCategory && targetData[subCategory]) {
        targetData = targetData[subCategory];
        
        if (subSubCategory && targetData[subSubCategory]) {
            targetData = targetData[subSubCategory];
            
            if (subSubSubCategory && targetData[subSubSubCategory]) {
                targetData = targetData[subSubSubCategory];
            }
        }
    }
    
    return checkTagsInObject(targetData);
}

function createRedDotIndicator() {
    const redDot = document.createElement('div');
    redDot.className = 'red-dot-indicator';
    redDot.style.cssText = `position: absolute; top: 6px; right: 6px; width: 5px; height: 5px; background: ${ZT.primaryLight}; border-radius: ${ZR.pill}; box-shadow: 0 0 0 2px ${ZT.glassSoft}; z-index: 10; display: none;`;
    return redDot;
}

function clearAllRedDots() {
    if (!tagSelectorDialog) return;
    
    const allRedDots = tagSelectorDialog.querySelectorAll('.red-dot-indicator');
    allRedDots.forEach(dot => dot.remove());
}

function updateCategoryRedDots() {
    if (!tagSelectorDialog || !tagsData) return;

    resolveSelectedTagDisplays();
    clearAllRedDots();

    const categoryList = tagSelectorDialog.categoryList;
    if (categoryList) {
        const categoryItems = categoryList.querySelectorAll('div');
        categoryItems.forEach((item) => {
            const displayCategory = item.textContent;
            const category = $tcReverse(displayCategory);
            if (category && tagsData[category]) {
                if (categoryHasSelectedTags(category)) {
                    const redDot = createRedDotIndicator();
                    item.style.position = 'relative';
                    item.appendChild(redDot);
                    redDot.style.display = 'block';
                }
            }
        });
    }

    const subCategoryTabs = tagSelectorDialog.subCategoryTabs;
    if (subCategoryTabs && tagSelectorDialog.activeCategory) {
        const subCategoryItems = subCategoryTabs.querySelectorAll('div');
        subCategoryItems.forEach(item => {
            const displaySubCategory = item.textContent;
            const subCategory = $tcReverse(displaySubCategory);
            if (subCategory === '标签管理' && tagSelectorDialog.activeSubCategory !== '标签管理') {
                return;
            }

            if (categoryHasSelectedTags(tagSelectorDialog.activeCategory, subCategory)) {
                const redDot = createRedDotIndicator();
                item.style.position = 'relative';
                item.appendChild(redDot);
                redDot.style.display = 'block';
            }
        });
    }

    const subSubCategoryTabs = tagSelectorDialog.subSubCategoryTabs;
    if (subSubCategoryTabs && tagSelectorDialog.activeCategory && tagSelectorDialog.activeSubCategory) {
        const subSubCategoryItems = subSubCategoryTabs.querySelectorAll('div');
        subSubCategoryItems.forEach(item => {
            const displaySubSubCategory = item.textContent;
            const subSubCategory = $tcReverse(displaySubSubCategory);
            if (categoryHasSelectedTags(tagSelectorDialog.activeCategory, tagSelectorDialog.activeSubCategory, subSubCategory)) {
                const redDot = createRedDotIndicator();
                item.style.position = 'relative';
                item.appendChild(redDot);
                redDot.style.display = 'block';
            }
        });
    }

    const subSubSubCategoryTabs = tagSelectorDialog.subSubSubCategoryTabs;
    if (subSubSubCategoryTabs && tagSelectorDialog.activeCategory && tagSelectorDialog.activeSubCategory && tagSelectorDialog.activeSubSubCategory) {
        const subSubSubCategoryItems = subSubSubCategoryTabs.querySelectorAll('div');
        subSubSubCategoryItems.forEach(item => {
            const displaySubSubSubCategory = item.textContent;
            const subSubSubCategory = $tcReverse(displaySubSubSubCategory);
            if (categoryHasSelectedTags(tagSelectorDialog.activeCategory, tagSelectorDialog.activeSubCategory, tagSelectorDialog.activeSubSubCategory, subSubSubCategory)) {
                const redDot = createRedDotIndicator();
                item.style.position = 'relative';
                item.appendChild(redDot);
                redDot.style.display = 'block';
            }
        });
    }
}

function toggleTag(tag, element) {
    const isInspirationSuite = tagSelectorDialog && tagSelectorDialog.activeCategory === '灵感发现';
    
    if (selectedTags.has(tag)) {
        selectedTags.delete(tag);
        selectedTagDisplays.delete(tag);
        applyTagChipState(element, 'idle');
    } else {
        if (isInspirationSuite) {
            selectedTags.clear();
            selectedTagDisplays.clear();
            if (tagSelectorDialog && tagSelectorDialog.tagContent) {
                tagSelectorDialog.tagContent.querySelectorAll('span[data-value]').forEach(el => {
                    applyTagChipState(el, 'idle');
                });
            }
        }
        selectedTags.set(tag, 1.0);
        const display = element && element.dataset
            ? (element.dataset.display || element.dataset.originalDisplay)
            : null;
        if (display) {
            selectedTagDisplays.set(tag, display);
        } else {
            selectedTagDisplays.delete(tag);
        }
        applyTagChipState(element, 'selected');
    }

    updateSelectedTags();
    updateCategoryRedDots();
}

function isTagSelected(tag) {
    return selectedTags.has(tag);
}

function updateSelectedTags() {
    if (currentNode) {
        const tagEditWidget = currentNode.widgets.find(w => w.name === 'tag_edit');
        if (tagEditWidget) {
            const tagsArray = Array.from(selectedTags.entries()).map(([tag, weight]) => {
                if (weight !== 1.0) {
                    return `(${tag}:${weight.toFixed(1)})`;
                }
                return tag;
            });
            const displayValue = tagsArray.join(', ');
            const storageValue = tagsArray.join('|||');          
            tagEditWidget.value = displayValue;
            tagEditWidget._internalValue = storageValue;
            if (tagEditWidget.callback) {
                tagEditWidget.callback(tagEditWidget.value);
            }
        }
    }
    updateSelectedTagsOverview();
}

window.updateSelectedTags = updateSelectedTags;

const SELECTED_TAG_STYLES = {
    container: 'display: flex; flex-direction: column; align-items: center; margin: 0 2px; background: transparent; position: relative;',
    tagElement: `background: ${ZT.chip}; color: ${ZT.chipInk}; padding: 2px 8px; border-radius: ${ZR.md}; font-size: ${ZF.label}; font-weight: 600; line-height: 1.5; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; max-width: 200px; min-width: 96px; justify-content: space-between; margin: 0 0 2px 0; border: 1px solid ${ZT.borderHi}; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing};`,
    tagText: 'flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0;',
    weightDisplay: `font-size: ${ZF.micro}; background: rgba(255,255,255,0.18); padding: 0 5px; border-radius: ${ZR.sm}; min-width: 12px; text-align: center; cursor: pointer; user-select: none; font-weight: 600;`,
    removeBtn: `font-size: ${ZF.micro}; font-family: ${ZS.font}; font-weight: 600; cursor: pointer; opacity: 0.85; background-color: ${ZS.action.primary}; color: #fff; border-radius: ${ZR.pill}; width: 16px; height: 16px; min-width: 16px; min-height: 16px; display: flex; align-items: center; justify-content: center; transition: background-color ${ZM.fast} ${ZM.easing}; line-height: 1; text-align: center; padding: 0; margin: 0; flex-shrink: 0; box-sizing: border-box;`,
    weightControl: `display: none; position: absolute; top: 0; left: 0; right: 30px; height: 100%; align-items: center; justify-content: center; background: ${ZT.glassDeep}; border-radius: ${ZR.md}; z-index: 10; opacity: 0; transition: opacity ${ZM.fast} ${ZM.easing};`,
    weightEditor: `display: flex; align-items: center; justify-content: center; flex: 0 0 auto; min-width: 66px; background: ${ZT.glassSunken}; border: 1px solid ${ZT.borderHi}; border-radius: ${ZR.sm}; overflow: hidden; height: 18px; box-shadow: ${ZS.shadow.control};`,
    weightBtn: `font-size: ${ZF.micro}; font-weight: 600; cursor: pointer; color: ${ZT.textBright}; width: 18px; height: 18px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: background-color ${ZM.fast} ${ZM.easing};`,
    weightValueDisplay: `font-size: ${ZF.micro}; font-weight: 600; color: ${ZT.textBright}; flex: 1 1 auto; min-width: 28px; text-align: center; cursor: pointer; user-select: none; height: 100%; display: flex; align-items: center; justify-content: center;`,
    chineseName: `font-size: ${ZF.micro}; color: ${ZT.textFaint}; text-align: center; white-space: normal; word-break: break-word; overflow-wrap: anywhere; width: 100%; max-height: 64px; overflow-y: auto; box-sizing: border-box; padding: 0 4px;`
};

function findChineseNameForTag(tag, data) {
    if (!data) return tag;
    
    const findInNode = (node) => {
        if (Array.isArray(node)) {
            for (const t of node) {
                if (t.value === tag && t.display) return t.display;
            }
        } else if (node && typeof node === 'object') {
            for (const [, value] of Object.entries(node)) {
                const result = findInNode(value);
                if (result) return result;
            }
        }
        return null;
    };
    
    for (const [, subCategories] of Object.entries(data)) {
        const result = findInNode(subCategories);
        if (result) return result;
    }
    return tag;
}

function createWeightEditor(tag, updateWeightDisplay, updateWeightValueDisplay) {
    const weightEditor = DOM.div(SELECTED_TAG_STYLES.weightEditor);
    
    const decreaseBtn = DOM.span(SELECTED_TAG_STYLES.weightBtn + ` background: ${ZS.action.primary}; border-right: 1px solid ${ZT.border};`, '−');
    const weightValueDisplay = DOM.span(SELECTED_TAG_STYLES.weightValueDisplay);
    const increaseBtn = DOM.span(SELECTED_TAG_STYLES.weightBtn + ` background: ${ZS.action.primary}; border-left: 1px solid ${ZT.border};`, '+');
    
    const updateWeightValue = (w) => {
        weightValueDisplay.textContent = w.toFixed(1);
    };
    
    decreaseBtn.onmouseenter = () => {
        decreaseBtn.style.background = ZS.action.primaryHover;
    };
    decreaseBtn.onmouseleave = () => {
        decreaseBtn.style.background = ZS.action.primary;
    };
    
    increaseBtn.onmouseenter = () => {
        increaseBtn.style.background = ZS.action.primaryHover;
    };
    increaseBtn.onmouseleave = () => {
        increaseBtn.style.background = ZS.action.primary;
    };
    
    const adjustWeight = (delta) => {
        const currentWeight = selectedTags.get(tag) || 1.0;
        const newWeight = Math.max(CONFIG.MIN_WEIGHT, Math.min(CONFIG.MAX_WEIGHT, Math.round((currentWeight + delta) * 10) / 10));
        selectedTags.set(tag, newWeight);
        updateWeightDisplay(newWeight);
        updateWeightValue(newWeight);
        updateSelectedTags();
    };
    
    decreaseBtn.onclick = (e) => {
        e.stopPropagation();
        adjustWeight(-CONFIG.WEIGHT_STEP);
    };
    
    increaseBtn.onclick = (e) => {
        e.stopPropagation();
        adjustWeight(CONFIG.WEIGHT_STEP);
    };
    
    weightValueDisplay.onclick = (e) => {
        e.stopPropagation();
        const input = document.createElement('input');
        input.type = 'text';
        input.value = selectedTags.get(tag) || 1.0;
        input.style.cssText = `width: 28px; font-size: ${ZF.micro}; padding: 0; border: none; background: transparent; color: ${ZT.primaryLight}; text-align: center; outline: none; font-weight: 600;`;
        weightValueDisplay.replaceWith(input);
        input.focus();
        input.select();
        
        const applyValue = () => {
            let newWeight = parseFloat(input.value);
            if (!isNaN(newWeight)) {
                newWeight = Math.max(CONFIG.MIN_WEIGHT, Math.min(CONFIG.MAX_WEIGHT, Math.round(newWeight * 10) / 10));
                selectedTags.set(tag, newWeight);
                updateWeightDisplay(newWeight);
                updateWeightValue(newWeight);
                updateSelectedTags();
            }
            input.replaceWith(weightValueDisplay);
        };
        
        input.onblur = applyValue;
        input.onkeydown = (ev) => {
            if (ev.key === 'Enter') applyValue();
            else if (ev.key === 'Escape') input.replaceWith(weightValueDisplay);
        };
    };
    
    weightEditor.appendChild(decreaseBtn);
    weightEditor.appendChild(weightValueDisplay);
    weightEditor.appendChild(increaseBtn);
    
    return { weightEditor, weightValueDisplay, updateWeightValue };
}

function createSelectedTagElement(tag, weight) {
    const tagContainer = DOM.div(SELECTED_TAG_STYLES.container);
    const tagElement = DOM.span(SELECTED_TAG_STYLES.tagElement);
    const tagText = DOM.span(SELECTED_TAG_STYLES.tagText, tag);
    tagText.title = tag;
    
    const weightDisplay = DOM.span(SELECTED_TAG_STYLES.weightDisplay);
    const updateWeightDisplay = (w) => {
        if (w === 1.0) {
            weightDisplay.style.display = 'none';
        } else {
            weightDisplay.style.display = 'inline-flex';
            weightDisplay.textContent = w.toFixed(1);
        }
    };
    updateWeightDisplay(weight);
    
    weightDisplay.ondblclick = (e) => {
        e.stopPropagation();
        const input = document.createElement('input');
        input.type = 'text';
        input.value = selectedTags.get(tag) || 1.0;
        input.style.cssText = `width: 42px; font-size: ${ZF.micro}; padding: 1px 2px; border: 1px solid ${ZT.borderHi}; border-radius: ${ZR.sm}; background: ${ZT.glassSunken}; color: ${ZT.textBright}; text-align: center; outline: none;`;
        weightDisplay.replaceWith(input);
        input.focus();
        input.select();
        
        const applyValue = () => {
            let newWeight = parseFloat(input.value);
            if (!isNaN(newWeight)) {
                newWeight = Math.max(CONFIG.MIN_WEIGHT, Math.min(CONFIG.MAX_WEIGHT, Math.round(newWeight * 10) / 10));
                selectedTags.set(tag, newWeight);
                updateWeightDisplay(newWeight);
                updateSelectedTags();
            }
            input.replaceWith(weightDisplay);
        };
        
        input.onblur = applyValue;
        input.onkeydown = (ev) => {
            if (ev.key === 'Enter') applyValue();
            else if (ev.key === 'Escape') input.replaceWith(weightDisplay);
        };
    };
    
    const removeBtn = DOM.span(SELECTED_TAG_STYLES.removeBtn, '×');
    removeBtn.onmouseenter = () => { removeBtn.style.backgroundColor = ZS.action.dangerHover; };
    removeBtn.onmouseleave = () => { removeBtn.style.backgroundColor = ZS.action.primary; };
    removeBtn.onclick = (e) => {
        e.stopPropagation();
        removeSelectedTag(tag);
    };
    
    tagElement.appendChild(tagText);
    tagElement.appendChild(weightDisplay);
    tagElement.appendChild(removeBtn);
    
    const weightControl = DOM.div(SELECTED_TAG_STYLES.weightControl);
    const { weightEditor, weightValueDisplay, updateWeightValue } = createWeightEditor(tag, updateWeightDisplay, null);
    weightControl.appendChild(weightEditor);
    
    tagElement.style.position = 'relative';
    tagElement.appendChild(weightControl);
    
    tagElement.addEventListener('mouseenter', (e) => {
        e.stopPropagation();
        weightControl.style.display = 'flex';
        requestAnimationFrame(() => { weightControl.style.opacity = '1'; });
    });
    
    tagElement.addEventListener('mouseleave', (e) => {
        e.stopPropagation();
        weightControl.style.opacity = '0';
        setTimeout(() => { weightControl.style.display = 'none'; }, 200);
    });
    
    const chineseNameElement = DOM.span(SELECTED_TAG_STYLES.chineseName);
    chineseNameElement.textContent = selectedTagDisplays.get(tag) || findChineseNameForTag(tag, tagsData);
    
    tagContainer.appendChild(tagElement);
    tagContainer.appendChild(chineseNameElement);
    
    updateWeightValue(weight);
    
    return tagContainer;
}

function updateSelectedTagsOverview() {
    if (!tagSelectorDialog) return;

    const { selectedCount, selectedTagsList, hintText } = tagSelectorDialog;
    
    selectedCount.textContent = selectedTags.size;
    selectedTagsList.innerHTML = '';

    if (selectedTags.size > 0) {
        hintText.style.display = 'none';
        selectedCount.style.display = 'inline-block';
        selectedTagsList.style.display = 'flex';
        
        const fragment = document.createDocumentFragment();
        selectedTags.forEach((weight, tag) => {
            fragment.appendChild(createSelectedTagElement(tag, weight));
        });
        selectedTagsList.appendChild(fragment);
    } else {
        hintText.style.display = 'inline-block';
        selectedCount.style.display = 'none';
        selectedTagsList.style.display = 'none';
    }
}

function removeSelectedTag(tag) {
    selectedTags.delete(tag);
    selectedTagDisplays.delete(tag);

    const tagElements = tagSelectorDialog.tagContent.querySelectorAll('span');
    tagElements.forEach(element => {
        if (element.textContent === tag) {
            applyTagChipState(element, 'idle');
        }
    });

    updateSelectedTags();
    updateSelectedTagsOverview();
    updateCategoryRedDots();
}

function loadExistingTags() {
    selectedTags.clear();
    selectedTagDisplays.clear();
    if (currentNode) {
        const tagEditWidget = currentNode.widgets.find(w => w.name === 'tag_edit');
        if (tagEditWidget && (tagEditWidget.value || tagEditWidget._internalValue)) {
            const parseTagWithWeight = (tagStr) => {
                const weightMatch = tagStr.match(/^\((.+):([\d.]+)\)$/);
                if (weightMatch) {
                    return { tag: weightMatch[1].trim(), weight: parseFloat(weightMatch[2]) };
                }
                return { tag: tagStr.trim(), weight: 1.0 };
            };
            
            if (tagEditWidget._internalValue) {
                const currentTags = tagEditWidget._internalValue.split('|||').filter(t => t.trim());
                currentTags.forEach(tagStr => {
                    const { tag, weight } = parseTagWithWeight(tagStr);
                    selectedTags.set(tag, weight);
                });
            } else if (tagEditWidget.value) {
                try {
                    const tagsArray = JSON.parse(tagEditWidget.value);
                    if (Array.isArray(tagsArray)) {
                        tagsArray.forEach(tagStr => {
                            if (tagStr && typeof tagStr === 'string') {
                                const { tag, weight } = parseTagWithWeight(tagStr);
                                selectedTags.set(tag, weight);
                            }
                        });
                    } else {
                        throw new Error('Not an array');
                    }
                } catch (e) {
                    const currentTags = tagEditWidget.value.split(',').map(t => t.trim()).filter(t => t);
                    currentTags.forEach(tagStr => {
                        const { tag, weight } = parseTagWithWeight(tagStr);
                        selectedTags.set(tag, weight);
                    });
                }
            }
        }
    }
    resolveSelectedTagDisplays();
    updateSelectedTagsOverview();
    updateCategoryRedDots();
}

function clearSelectedTags() {
    if (selectedTags.size > 0) {
        previousSelectedTags.clear();
        selectedTags.forEach((weight, tag) => previousSelectedTags.set(tag, weight));
    }

    selectedTags.clear();
    selectedTagDisplays.clear();

    if (tagSelectorDialog && tagSelectorDialog.tagContent) {
        const tagElements = tagSelectorDialog.tagContent.querySelectorAll('span[data-value]');
        tagElements.forEach(element => {
            applyTagChipState(element, 'idle');
        });
    }

    updateSelectedTags();
    updateSelectedTagsOverview();
    updateCategoryRedDots();
}

function restoreSelectedTags() {
    if (previousSelectedTags.size === 0) {
        return;
    }

    selectedTags.clear();
    selectedTagDisplays.clear();
    previousSelectedTags.forEach((weight, tag) => selectedTags.set(tag, weight));

    if (tagSelectorDialog && tagSelectorDialog.tagContent) {
        const tagElements = tagSelectorDialog.tagContent.querySelectorAll('span[data-value]');
        tagElements.forEach(element => {
            const tagValue = element.getAttribute('data-value');
            tagValue && selectedTags.has(tagValue) ? applyTagChipState(element, 'selected') : applyTagChipState(element, 'idle');
        });
    }

    updateSelectedTags();
    updateSelectedTagsOverview();
    updateCategoryRedDots();
    
    previousSelectedTags.clear();
}

function applySelectedTags() {
    updateSelectedTags();

    if (tagSelectorDialog && tagSelectorDialog.closeDialog) {
        tagSelectorDialog.closeDialog();
    }
}

const debounce = PerformanceUtils.debounce;

function handleSearch(query) {
    if (!tagSelectorDialog) return;
    const q = (query || '').trim();
    tagSelectorDialog.activeSearchQuery = q;
    if (!q) {

        restoreActiveView();
        return;
    }
    const scopePath = tagSelectorDialog.searchScope === 'group' ? getActiveCategoryPath() : null;
    const results = searchTags(q, scopePath);
    showSearchResults(results, q, scopePath);

    if (!scopePath || scopePath[0] === '灵感发现') {
        fillInspirationForSearch(q);
    }
}

// 搜索时补齐尚未加载的灵感发现分组，加载完成后自动刷新搜索结果
let inspirationSearchFilling = false;

async function fillInspirationForSearch(query) {
    if (inspirationSearchFilling) return;
    const inspiration = tagsData?.['灵感发现'];
    if (!inspiration) return;

    const missing = Object.keys(inspiration).filter(name => (
        !isInspirationSubLoaded(name) && (adultContentEnabled || name !== '涩境')
    ));
    if (missing.length === 0) return;

    inspirationSearchFilling = true;
    try {
        let loadedAny = false;
        for (const name of missing) {
            if (!tagSelectorDialog || tagSelectorDialog.activeSearchQuery !== query) return;
            const ok = await ensureInspirationSub(name);
            loadedAny = loadedAny || ok;
        }

        if (loadedAny
            && tagSelectorDialog
            && tagSelectorDialog.style.display === 'block'
            && tagSelectorDialog.activeSearchQuery === query) {
            handleSearch(query);
        }
    } finally {
        inspirationSearchFilling = false;
    }
}

function getActiveCategoryPath() {
    if (!tagSelectorDialog) return [];
    return [
        tagSelectorDialog.activeCategory,
        tagSelectorDialog.activeSubCategory,
        tagSelectorDialog.activeSubSubCategory,
        tagSelectorDialog.activeSubSubSubCategory
    ].filter(Boolean);
}

function saveViewState() {
    if (tagSelectorDialog) tagSelectorDialog.activeSearchQuery = '';
    const state = {
        activeCategory: tagSelectorDialog.activeCategory,
        activeSubCategory: tagSelectorDialog.activeSubCategory,
        activeSubSubCategory: tagSelectorDialog.activeSubSubCategory,
        activeSubSubSubCategory: tagSelectorDialog.activeSubSubSubCategory
    };
    localStorage.setItem('zhiai_tag_selector_state', JSON.stringify(state));
}

function loadViewState() {
    try {
        const saved = localStorage.getItem('zhiai_tag_selector_state');
        if (saved) {
            return JSON.parse(saved);
        }
    } catch (e) {
        console.error('Error loading view state:', e);
    }
    return null;
}

function restoreActiveView() {
    const a = tagSelectorDialog;
    if (a.activeCategory && a.activeSubCategory && a.activeSubSubCategory && a.activeSubSubSubCategory) {
        showTagsFromSubSubSub(a.activeCategory, a.activeSubCategory, a.activeSubSubCategory, a.activeSubSubSubCategory);
    } else if (a.activeCategory && a.activeSubCategory && a.activeSubSubCategory) {
        showTagsFromSubSub(a.activeCategory, a.activeSubCategory, a.activeSubSubCategory);
    } else if (a.activeCategory && a.activeSubCategory) {
        showTags(a.activeCategory, a.activeSubCategory);
    } else if (a.activeCategory) {
        showSubCategories(a.activeCategory);
    } else {
        initializeCategoryList();
    }
}

function searchTags(query, scopePath = null) {
    const q = query.toLowerCase();
    const scopeKey = Array.isArray(scopePath) ? scopePath.join('\u0001') : '';
    const cacheKey = scopeKey ? `${scopeKey}\u0002${q}` : q;
    
    if (searchCache.has(cacheKey)) {
        return searchCache.get(cacheKey);
    }
    
    const results = [];
    const terms = q.split(/[\s,，、|]+/).filter(Boolean);
    
    const walk = (node, pathArr) => {
        if (Array.isArray(node)) {
            for (let i = 0; i < node.length; i++) {
                const t = node[i];
                const c = (t.display || '').toLowerCase();
                if (terms.length > 0 && terms.every((term) => c.includes(term))) {
                    results.push({ ...t, path: [...pathArr] });
                }
            }
        } else if (node && typeof node === 'object') {
            const entries = Object.entries(node);
            for (let i = 0; i < entries.length; i++) {
                const [k, v] = entries[i];
                walk(v, [...pathArr, k]);
            }
        }
    };
    
    let scopedNode = tagsData;
    if (scopeKey) {
        for (const key of scopePath) {
            if (!scopedNode || typeof scopedNode !== 'object' || scopedNode[key] == null) {
                scopedNode = null;
                break;
            }
            scopedNode = scopedNode[key];
        }
    }
    
    if (scopedNode) {
        walk(scopedNode, scopeKey ? [...scopePath] : []);
    } else if (!scopeKey) {
        const entries = Object.entries(tagsData || {});
        for (let i = 0; i < entries.length; i++) {
            const [k, v] = entries[i];
            walk(v, [k]);
        }
    }
    
    if (searchCache.size > MAX_CACHE_SIZE) {
        const firstKey = searchCache.keys().next().value;
        searchCache.delete(firstKey);
    }
    searchCache.set(cacheKey, results);
    
    return results;
}

function showSearchResults(results, q, scopePath = null) {
    const container = tagSelectorDialog.tagContent;

    if (container._delegatedEvents) {
        container.removeEventListener('mouseover', container._delegatedEvents.mouseover);
        container.removeEventListener('mouseout', container._delegatedEvents.mouseout);
        container.removeEventListener('click', container._delegatedEvents.click);
        container._delegatedEvents = null;
    }
    if (currentTooltip && currentTooltip.parentNode) {
        currentTooltip.parentNode.removeChild(currentTooltip);
        currentTooltip = null;
    }

    container.innerHTML = '';
    hideTagCountInfo();

    const scopeSuffix = (scopePath && scopePath.length) ? `（本组：${scopePath.join(' > ')}）` : '';
    const prepareSearchHeader = (target) => {
        const infoBar = DOM.div(`margin: 0 0 12px 0; padding: 8px 12px; border-radius: ${ZR.sm}; background: ${ZT.glassSoft}; color: ${ZT.primaryLight}; border: 1px solid ${ZT.border}; font-size: ${ZF.micro}; font-weight: 600;`);
        infoBar.textContent = `搜索 “${q}” ，共 ${results.length} 个结果${scopeSuffix}`;
        target.appendChild(infoBar);
    };

    const searchViewKey = `search:${q}|${(scopePath || []).join('|')}`;
    const appendRange = (start, end, target) => {
        for (let i = start; i < end; i++) {
            const tagObj = results[i];
        const tagElement = createTagElement(tagObj.display, tagObj.value, isTagSelected(tagObj.value));
        tagElement.style.margin = '4px';

        const translatedDisplay = $tag(tagObj.display, tagObj.value);
        const displayText = translatedDisplay.length > 13 ? translatedDisplay.substring(0, 13) + '...' : translatedDisplay;
        tagElement.textContent = displayText;

        let tooltip = null;
        const createSearchTooltip = () => {
            const pathStr = (tagObj.path || []).join(' > ');
            return createTooltip(`${tagObj.value}${pathStr ? `\n路径: ${pathStr}` : ''}`);
        };
        tagElement.onmouseenter = () => {
            applyTagChipState(tagElement, isTagSelected(tagObj.value) ? 'selectedHover' : 'hover');
            if (tooltip && tooltip.parentNode) tooltip.parentNode.removeChild(tooltip);
            tooltip = createSearchTooltip();
            document.body.appendChild(tooltip);
            const rect = tagElement.getBoundingClientRect();
            tooltip.style.left = rect.left + (rect.width / 2) - (tooltip.offsetWidth / 2) + 'px';
            tooltip.style.top = rect.top + 'px';
            setTimeout(() => { if (tooltip) tooltip.style.opacity = '1'; }, 10);
        };
        tagElement.onmouseleave = () => {
            applyTagChipState(tagElement, isTagSelected(tagObj.value) ? 'selected' : 'idle');
            if (tooltip) {
                tooltip.style.opacity = '0';
                setTimeout(() => { if (tooltip && tooltip.parentNode) tooltip.parentNode.removeChild(tooltip); tooltip = null; }, 200);
            }
        };
            tagElement.onclick = () => toggleTag(tagObj.value, tagElement);
            target.appendChild(tagElement);
        }
    };

    const measureRange = (start, end, target) => {
        const fragment = document.createDocumentFragment();
        for (let i = start; i < end; i++) {
            const tagObj = results[i];
            const tagElement = createTagElement(tagObj.display, tagObj.value, isTagSelected(tagObj.value));
            tagElement.style.margin = '4px';
            const translatedDisplay = $tag(tagObj.display, tagObj.value);
            tagElement.textContent = translatedDisplay.length > 13 ? translatedDisplay.substring(0, 13) + '...' : translatedDisplay;
            fragment.appendChild(tagElement);
        }
        target.appendChild(fragment);
    };

    renderPaginatedTags(searchViewKey, results.length, appendRange, prepareSearchHeader, measureRange);

    renderPager(searchViewKey, results.length, () => showSearchResults(results, q, scopePath));
}

function disableMainUIInteraction() {
    const existingOverlay = document.getElementById('ui-disable-overlay');
    if (existingOverlay) {
    }

    const overlay = document.createElement('div');
    overlay.id = 'ui-disable-overlay';
    overlay.style.cssText = `position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.3); z-index: 10001; pointer-events: auto;`;

    document.body.appendChild(overlay);

    if (previewPopup) {
        previewPopup.style.zIndex = '10002';
    }
    
    if (contentInput) {
        contentInput.disabled = true;
        contentInput.style.opacity = '0.5';
        contentInput.style.cursor = 'not-allowed';
    }
}

function enableMainUIInteraction() {

    const overlay = document.getElementById('ui-disable-overlay');
    if (overlay) {
        overlay.remove();
    }
    
    if (contentInput) {
        contentInput.disabled = false;
        contentInput.style.opacity = '1';
        contentInput.style.cursor = 'text';
    }
}

let currentTagSelectorDialog = null;

async function openRandomGeneratorDialog(tagSelectorDlg) {
    await loadRandomSettings();
    
    currentTagSelectorDialog = tagSelectorDlg;
    hideTagCountInfo();
    
    if (tagSelectorDlg.subCategoryTabs) {
        tagSelectorDlg.subCategoryTabs.style.display = 'none';
    }
    if (tagSelectorDlg.subSubCategoryTabs) {
        tagSelectorDlg.subSubCategoryTabs.style.display = 'none';
    }
    if (tagSelectorDlg.subSubSubCategoryTabs) {
        tagSelectorDlg.subSubSubCategoryTabs.style.display = 'none';
    }
    
    if (tagSelectorDlg.clearButtonContainer) {
        tagSelectorDlg.clearButtonContainer.style.display = 'flex';
    }
    if (tagSelectorDlg.quickRandomBtn) {
        tagSelectorDlg.quickRandomBtn.style.display = 'inline-flex';
    }
    if (tagSelectorDlg.restoreBtn) {
        tagSelectorDlg.restoreBtn.style.display = 'inline-flex';
    }
    if (tagSelectorDlg.clearBtn) {
        tagSelectorDlg.clearBtn.style.display = 'inline-flex';
    }
    
    const tagContent = tagSelectorDlg.tagContent;
    if (!tagContent) return;
    
    if (tagSelectorDlg.rightPanel) {
        tagSelectorDlg.rightPanel.style.overflow = 'hidden';
    }
    
    tagContent.innerHTML = '';
    tagContent.style.display = '';
    tagContent.style.flexDirection = '';
    tagContent.style.overflowY = 'auto';
    tagContent.style.overflowX = 'hidden';
    
    const content = createRandomGeneratorContent();
    tagContent.appendChild(content);

    requestAnimationFrame(() => fitRandomDialogWidth(tagSelectorDlg));
}

// 按“预设条目一行 7 个”计算并收紧对话框宽度
function fitRandomDialogWidth(tagSelectorDlg) {
    const dialog = tagSelectorDlg.dialogElement;
    const grid = tagSelectorDlg.tagContent?.querySelector('.presets-grid');
    if (!dialog || !grid) return;

    if (!dialog.dataset.defaultWidth) {
        dialog.dataset.defaultWidth = String(dialog.offsetWidth);
    }

    const cards = Array.from(grid.querySelectorAll('.preset-card'));
    if (cards.length === 0) return;

    const gap = PRESET_GRID_GAP;
    const targetColumns = PRESET_GRID_COLUMNS;
    const firstRowTop = cards[0].offsetTop;
    const currentColumns = cards.filter(card => card.offsetTop === firstRowTop).length;
    if (currentColumns <= targetColumns) return;

    const gridWidth = grid.clientWidth;
    const cardWidth = (gridWidth - (currentColumns - 1) * gap) / currentColumns;
    const targetGridWidth = targetColumns * cardWidth + (targetColumns - 1) * gap;
    const newWidth = Math.max(800, Math.round(dialog.offsetWidth - (gridWidth - targetGridWidth)));

    dialog.style.width = `${newWidth}px`;
    dialog.style.left = `${Math.round((window.innerWidth - newWidth) / 2)}px`;
    // 记录调整后的宽度，返回标签浏览视图时保持一致
    dialog.dataset.defaultWidth = String(newWidth);
}

function restoreDialogWidth(tagSelectorDlg) {
    const dialog = tagSelectorDlg?.dialogElement;
    if (!dialog || !dialog.dataset.defaultWidth) return;
    const width = parseInt(dialog.dataset.defaultWidth, 10);
    if (!width) return;
    dialog.style.width = `${width}px`;
    dialog.style.left = `${Math.round((window.innerWidth - width) / 2)}px`;
}

function createRandomGeneratorContent() {
    const content = document.createElement('div');
    content.className = 'random-generator-content';
    content.style.cssText = `padding: 12px; display: flex; flex-direction: column; gap: 12px;`;

    const rulesSection = createRulesSection();
    rulesSection.classList.add('rules-section');

    const globalSection = createGlobalSection();
    globalSection.classList.add('global-section');

    const presetsSection = createPresetsSection();
    presetsSection.classList.add('presets-section');

    const sourcesSection = createRandomSourcesSection();

    const categoriesSection = createCategoriesSection();
    categoriesSection.classList.add('categories-section');

    const topRow = DOM.div(`display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 3fr); gap: 12px; width: 100%;`);
    globalSection.style.minWidth = '0';
    sourcesSection.style.minWidth = '0';
    topRow.appendChild(sourcesSection);
    topRow.appendChild(globalSection);

    content.appendChild(rulesSection);
    content.appendChild(topRow);
    content.appendChild(presetsSection);
    content.appendChild(categoriesSection);

    return content;
}

function createTitleIconSvg(svgMarkup) {
    const icon = document.createElement('span');
    icon.style.cssText = 'display: inline-flex; align-items: center; justify-content: center; flex: none; color: inherit;';
    icon.innerHTML = svgMarkup;
    return icon;
}

let rulesSectionExpanded = false;

function createRulesSection() {
    const section = createSection('sectionBlue', 'rules-section');

    const header = DOM.div(`display: flex; align-items: center; gap: 8px; cursor: pointer; user-select: none;`);
    header.classList.add('rules-header');

    const title = createTitle($t('rulesTitle'));
    title.style.margin = '0';
    title.style.flex = '1';
    title.style.display = 'flex';
    title.style.alignItems = 'center';
    title.style.gap = '6px';
    title.prepend(createTitleIconSvg('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M8 11h8"/><path d="M8 15h6"/></svg>'));

    const toggle = DOM.div(`display: inline-flex; align-items: center; gap: 5px; flex: none; color: ${ZT.textDim}; font-size: ${ZF.micro}; font-weight: 500; transition: color ${ZM.fast} ${ZM.easing};`);
    const toggleText = DOM.span('');
    const triangle = DOM.span(`font-size: 10px; line-height: 1;`);
    toggle.append(toggleText, triangle);

    header.append(title, toggle);

    header.addEventListener('mouseenter', () => {
        toggle.style.color = ZT.primaryLight;
    });
    header.addEventListener('mouseleave', () => {
        toggle.style.color = ZT.textDim;
    });

    const description = document.createElement('div');
    description.classList.add('rules-content');
    description.innerHTML = $t('rulesDescription');

    const sync = () => {
        description.style.display = rulesSectionExpanded ? '' : 'none';
        toggleText.textContent = rulesSectionExpanded ? $t('rulesCollapseHint') : $t('rulesExpandHint');
        triangle.textContent = rulesSectionExpanded ? '▲' : '▼';
        header.style.marginBottom = rulesSectionExpanded ? '8px' : '0';
    };

    header.addEventListener('click', () => {
        rulesSectionExpanded = !rulesSectionExpanded;
        sync();
    });

    section.appendChild(header);
    section.appendChild(description);
    sync();
    return section;
}

let currentSelectedPreset = '自定义';

function createAdultContentControl() {
    const control = DOM.div(`display: inline-flex; align-items: center; gap: 8px; user-select: none;`);
    const label = DOM.div(`display: inline-flex; align-items: center; gap: 6px; color: ${ZT.primaryLight}; font-size: ${ZF.label}; font-weight: 600; cursor: pointer;`);
    const labelIcon = DOM.span(`display: inline-flex; align-items: center; justify-content: center; width: 14px; height: 14px; flex: none; color: ${ZT.error};`);
    labelIcon.innerHTML = ADULT_CONTENT_ICON_SVG;
    const labelText = document.createElement('span');
    labelText.textContent = $t('adultContentFilter');
    label.append(labelIcon, labelText);
    const switchLabel = document.createElement('label');
    switchLabel.style.cssText = `position: relative; display: inline-block; width: 22px; height: 12px; cursor: pointer; flex: none;`;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = randomSettings.includeNSFW === true && adultContentEnabled;
    input.classList.add('zhiai-nsfw-toggle');
    input.style.cssText = `opacity: 0; width: 0; height: 0;`;
    const slider = DOM.div(`position: absolute; inset: 0; border-radius: 999px; background: ${input.checked ? ZT.primary : ZS.action.neutral}; transition: background ${ZM.fast} ${ZM.easing};`);
    const dot = DOM.div(`position: absolute; top: 2px; left: ${input.checked ? '12px' : '2px'}; width: 8px; height: 8px; border-radius: 50%; background: #fff; transition: left ${ZM.fast} ${ZM.easing};`);
    slider.appendChild(dot);
    switchLabel.append(input, slider);

    const applyState = () => {
        randomSettings.includeNSFW = input.checked === true;
        if (!input.checked && randomSettings.randomSource === INSPIRATION_ADULT_SOURCE) {
            randomSettings.randomSource = RANDOM_SOURCE_INSPIRATION;
        }
        slider.style.background = input.checked ? ZT.primary : ZS.action.neutral;
        dot.style.left = input.checked ? '12px' : '2px';
        updateAdultSettingsState();
        saveRandomSettings();
        if (randomSourceDropdownRefresh) randomSourceDropdownRefresh();
    };

    input.addEventListener('change', () => {
        if (input.checked && !adultContentEnabled) {
            input.checked = false;
            showAdultUnlockDialog(() => {
                if (!input.isConnected) return;
                input.checked = true;
                applyState();
            });
            return;
        }
        applyState();
    });
    label.addEventListener('click', () => input.click());
    control.append(label, switchLabel);
    return control;
}

function randomSourceDisplayLabel(source) {
    if (source === RANDOM_SOURCE_EXTRACTOR) return $t('randomSourceExtractor');
    if (source === RANDOM_SOURCE_INSPIRATION) return $t('randomSourceAllSubgroups');
    if (isInspirationSubgroupSource(source)) {
        return `${$t('randomSourceInspiration')} · ${$tc(source.slice(INSPIRATION_SOURCE_PREFIX.length))}`;
    }
    return $t('randomSourceRegular');
}

function createRandomSourceDropdown() {
    const wrapper = DOM.div(`position: relative; width: 100%;`);

    const trigger = DOM.div(`display: flex; align-items: center; justify-content: space-between; gap: 8px; height: 30px; padding: 0 10px; box-sizing: border-box; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; background: ${ZT.glassSunken}; color: ${ZT.text}; font-size: ${ZF.label}; font-weight: 500; cursor: pointer; user-select: none; transition: border-color ${ZM.fast} ${ZM.easing}, background ${ZM.fast} ${ZM.easing};`);
    trigger.classList.add('random-source-dropdown-trigger');

    const triggerText = DOM.span(`flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;`);
    const arrow = DOM.span(`display: inline-flex; align-items: center; justify-content: center; flex: none; color: ${ZT.textDim}; transition: transform ${ZM.fast} ${ZM.easing};`);
    arrow.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
    trigger.append(triggerText, arrow);

    const panel = DOM.div(`position: absolute; top: calc(100% + 4px); left: 0; right: 0; background: ${ZT.glassDeep}; border: 1px solid ${ZT.borderHi}; border-radius: ${ZR.md}; box-shadow: ${ZS.shadow.panel}; backdrop-filter: ${ZS.blur.control}; z-index: 10000; max-height: 264px; overflow-y: auto; display: none; padding: 4px;`);
    panel.style.scrollbarWidth = 'thin';
    panel.style.scrollbarColor = `${ZT.scrollThumb} transparent`;

    let isOpen = false;

    const isAdultSourceBlocked = () => randomSettings.includeNSFW !== true;

    const buildEntries = () => {
        const entries = [
            { value: RANDOM_SOURCE_REGULAR, label: $t('randomSourceRegular') },
            { value: RANDOM_SOURCE_INSPIRATION, label: $t('randomSourceAllSubgroups') }
        ];
        getRandomSourceGroups().forEach((group) => {
            const blocked = group === '涩境' && isAdultSourceBlocked();
            entries.push({
                value: `${INSPIRATION_SOURCE_PREFIX}${group}`,
                label: blocked
                    ? `${$tc(group)} · ${$t('randomSourceAdultLocked')}`
                    : $tc(group),
                child: true,
                disabled: blocked
            });
        });
        entries.push({ value: RANDOM_SOURCE_EXTRACTOR, label: $t('randomSourceExtractor') });
        return entries;
    };

    const renderTrigger = () => {
        triggerText.textContent = randomSourceDisplayLabel(normalizeRandomSource(randomSettings));
    };

    const renderOptions = () => {
        panel.innerHTML = '';
        const current = normalizeRandomSource(randomSettings);
        buildEntries().forEach((entry) => {
            const active = entry.value === current;
            const item = DOM.div(`display: flex; align-items: center; gap: 6px; min-height: 28px; padding: 0 9px; box-sizing: border-box; border-radius: ${ZR.sm}; border-left: 2px solid ${active ? ZT.primary : 'transparent'}; background: ${active ? ZT.glassSoft : 'transparent'}; color: ${entry.disabled ? ZT.textFaint : (active ? ZT.primaryLight : ZT.textLabel)}; font-size: ${ZF.micro}; font-weight: ${active ? '600' : '500'}; cursor: ${entry.disabled ? 'not-allowed' : 'pointer'}; opacity: ${entry.disabled ? '0.55' : '1'};${entry.child ? ' padding-left: 26px;' : ''}`);
            if (entry.child) {
                item.appendChild(DOM.span(`width: 4px; height: 4px; border-radius: 50%; flex: none; background: ${entry.disabled ? ZT.textFaint : (active ? ZT.primaryLight : ZT.textDim)};`));
            }
            const label = DOM.span(`flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;`);
            label.textContent = entry.label;
            item.appendChild(label);

            if (!entry.disabled) {
                item.addEventListener('mouseenter', () => {
                    if (!active) item.style.background = ZT.glassHover;
                });
                item.addEventListener('mouseleave', () => {
                    if (!active) item.style.background = 'transparent';
                });
                item.addEventListener('click', (event) => {
                    event.stopPropagation();
                    randomSettings.randomSource = entry.value;
                    saveRandomSettings();
                    renderTrigger();
                    closePanel();
                });
            }
            panel.appendChild(item);
        });
    };

    const openPanel = () => {
        if (isOpen) return;
        isOpen = true;
        renderOptions();
        panel.style.display = 'block';
        arrow.style.transform = 'rotate(180deg)';
        trigger.style.borderColor = ZT.primary;
        trigger.style.background = ZT.glassSoft;
    };

    const closePanel = () => {
        if (!isOpen) return;
        isOpen = false;
        panel.style.display = 'none';
        arrow.style.transform = '';
        trigger.style.borderColor = ZT.border;
        trigger.style.background = ZT.glassSunken;
    };

    trigger.addEventListener('click', (event) => {
        event.stopPropagation();
        if (isOpen) closePanel();
        else openPanel();
    });
    trigger.addEventListener('mouseenter', () => {
        if (!isOpen) trigger.style.borderColor = ZT.borderHi;
    });
    trigger.addEventListener('mouseleave', () => {
        if (!isOpen) trigger.style.borderColor = ZT.border;
    });
    document.addEventListener('click', (event) => {
        if (!wrapper.contains(event.target)) closePanel();
    });

    wrapper.appendChild(trigger);
    wrapper.appendChild(panel);

    randomSourceDropdownRefresh = () => {
        if (!wrapper.isConnected) return;
        renderTrigger();
        if (isOpen) renderOptions();
    };

    renderTrigger();
    return wrapper;
}

function createRandomSourcesSection() {
    const section = createSection();
    section.classList.add('random-sources-section');

    const title = createTitle($t('randomSourcesTitle'));
    title.style.display = 'flex';
    title.style.alignItems = 'center';
    title.style.gap = '6px';
    title.prepend(createTitleIconSvg('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h4"/><path d="M16 12h4"/><circle cx="12" cy="12" r="3"/><path d="M12 4v4"/><path d="M12 16v4"/></svg>'));
    section.appendChild(title);

    normalizeRandomSource(randomSettings);
    section.appendChild(createRandomSourceDropdown());

    const hint = DOM.div(`color: ${ZT.textFaint}; font-size: ${ZF.micro}; line-height: 1.6; margin: 8px 0 0; white-space: pre-line;`);
    hint.textContent = $t('randomSourcesHint');
    section.appendChild(hint);

    return section;
}

const TARGET_ICON_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>';
const PRESET_ICON_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>';
const ADULT_CONTENT_ICON_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';

function createPresetsSection() {
    const section = createSection();
    const title = createTitle($t('randomPresetsTitle'));
    title.style.margin = '0';
    title.style.display = 'flex';
    title.style.alignItems = 'center';
    title.style.gap = '6px';
    title.prepend(createTitleIconSvg(PRESET_ICON_SVG));
    const header = DOM.div(`display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 10px;`);
    header.append(title);
    section.appendChild(header);

    const presetsContainer = DOM.div(`display: grid; grid-template-columns: repeat(auto-fill, minmax(${PRESET_CARD_MIN_WIDTH}px, 1fr)); gap: ${PRESET_GRID_GAP}px; align-items: start;`);
    presetsContainer.classList.add('presets-grid');

    Object.entries(randomPresets).forEach(([presetName, preset]) => {
        const presetCard = document.createElement('div');
        presetCard.className = 'preset-card preset-btn';
        presetCard.dataset.presetName = presetName;
        const isSelected = currentSelectedPreset === presetName;
        
        presetCard.style.cssText = `background: linear-gradient(135deg, rgba(30,41,59,0.9) 0%, rgba(15,23,42,0.95) 100%); border: 2px solid ${isSelected ? PRESET_FRAME_COLOR : PRESET_FRAME_SOFT}; border-radius: 8px; padding: 8px 10px; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); position: relative; overflow: hidden; min-width: 0; display: flex; flex-direction: column; cursor: pointer; ${isSelected ? `box-shadow: 0 0 16px ${PRESET_FRAME_GLOW}, inset 0 0 20px ${PRESET_FRAME_INSET};` : ''}
        `;

        const header = document.createElement('div');
        header.style.cssText = `display: flex; align-items: center; gap: 6px; margin-bottom: 4px;`;

        const icon = document.createElement('span');
        icon.style.cssText = `font-size: 14px; line-height: 1;`;
        icon.textContent = preset.icon;

        const name = document.createElement('span');
        name.style.cssText = `color: #f1f5f9; font-size: 14px; font-weight: 600;`;
        name.textContent = $t(PRESET_KEY_MAP[presetName] || presetName);

        header.appendChild(icon);
        header.appendChild(name);

        const description = document.createElement('div');
        description.style.cssText = `color: #94a3b8; font-size: 11px; line-height: 1.3; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3; overflow: hidden; word-break: break-word;`;
        description.textContent = $t(preset.descriptionKey);

        presetCard.appendChild(header);
        presetCard.appendChild(description);

        presetCard.addEventListener('mouseenter', () => {
            if (currentSelectedPreset !== presetName) {
                presetCard.style.borderColor = PRESET_FRAME_COLOR;
                presetCard.style.boxShadow = `0 4px 12px ${PRESET_FRAME_GLOW}`;
            }
        });

        presetCard.addEventListener('mouseleave', () => {
            if (currentSelectedPreset !== presetName) {
                presetCard.style.borderColor = PRESET_FRAME_SOFT;
                presetCard.style.boxShadow = 'none';
            }
        });

        presetCard.onclick = () => {
            currentSelectedPreset = presetName;
            
            const allCards = presetsContainer.querySelectorAll('.preset-card');
            allCards.forEach(card => {
                const isCardSelected = currentSelectedPreset === card.dataset.presetName;

                card.style.border = `2px solid ${isCardSelected ? PRESET_FRAME_COLOR : PRESET_FRAME_SOFT}`;
                card.style.boxShadow = isCardSelected ? `0 0 16px ${PRESET_FRAME_GLOW}, inset 0 0 20px ${PRESET_FRAME_INSET}` : 'none';
            });
            
            applyPreset(presetName);
            if (window.showToast) {
                window.showToast(`${$t('presetApplied')}: ${$t(PRESET_KEY_MAP[presetName] || presetName)}`, 'success');
            }
        };

        presetsContainer.appendChild(presetCard);
    });

    section.appendChild(presetsContainer);
    return section;
}

function applyPreset(presetName) {
    const preset = randomPresets[presetName];
    if (!preset) return;
    
    const keepIncludeNSFW = randomSettings.includeNSFW === true;
    const keepAdultCategories = JSON.parse(JSON.stringify(randomSettings.adultCategories || {}));
    const keepRandomSource = randomSettings.randomSource;
    randomSettings = JSON.parse(JSON.stringify(preset.settings));
    randomSettings.includeNSFW = keepIncludeNSFW;
    normalizeAdultCategories(randomSettings, keepAdultCategories);
    randomSettings.randomSource = keepRandomSource;
    normalizeRandomSource(randomSettings);
    randomSettings.limitMode = 'fill';
    normalizeLimitMode(randomSettings);

    saveRandomSettings();
    
    if (!currentTagSelectorDialog) return;
    
    const tagContent = currentTagSelectorDialog.tagContent;
    if (!tagContent) return;
    
    const existingContent = tagContent.querySelector('.random-generator-content');
    if (existingContent) {
        const categoriesSection = existingContent.querySelector('.categories-section');
        if (categoriesSection) {
            const newCategoriesSection = createCategoriesSection();
            newCategoriesSection.classList.add('categories-section');
            categoriesSection.parentNode.replaceChild(newCategoriesSection, categoriesSection);
        }
        
        const globalSection = existingContent.querySelector('.global-section');
        if (globalSection) {
            const newGlobalSection = createGlobalSection();
            newGlobalSection.classList.add('global-section');
            globalSection.parentNode.replaceChild(newGlobalSection, globalSection);
        }
    }
}

function createCategoriesSection() {
    const section = createSection();
    const title = createTitle($t('categoriesTitle'));
    title.style.display = 'flex';
    title.style.alignItems = 'center';
    title.style.gap = '6px';
    title.prepend(createTitleIconSvg('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>'));
    section.appendChild(title);

    const formulaGroups = {
        '常规标签': {
            title: $t('generalTags'),
            color: '#f59e0b',
            categories: []
        },
        '艺术题材': {
            title: $t('artThemes'),
            color: '#ef4444',
            categories: []
        },
        '人物类': {
            title: $t('character'),
            color: '#8b5cf6',
            categories: []
        },
        '动作/表情': {
            title: $t('actions'),
            color: '#06b6d4',
            categories: []
        },
        '道具': {
            title: $t('props'),
            color: '#10b981',
            categories: []
        },
        '场景类': {
            title: $t('scenes'),
            color: '#f97316',
            categories: []
        },
        '动物生物': {
            title: $t('animals'),
            color: '#84cc16',
            categories: []
        }
    };

    Object.keys(randomSettings.categories).forEach(categoryPath => {
        if (!adultContentEnabled && isInspirationAdultPath(categoryPath)) return;
        const formulaElement = categoryPath.split('.')[0];
        if (formulaGroups[formulaElement]) {
            formulaGroups[formulaElement].categories.push(categoryPath);
        }
    });

    Object.keys(formulaGroups).forEach(groupKey => {
        const group = formulaGroups[groupKey];
        if (group.categories.length > 0) {
            const groupSection = createFormulaGroupSection(group, groupKey);
            section.appendChild(groupSection);
        }
    });

    const adultGroup = {
        title: $t('nsfw'),
        color: '#f87171',
        categories: Object.keys(randomSettings.adultCategories || {})
    };
    if (adultGroup.categories.length > 0) {
        section.appendChild(createFormulaGroupSection(adultGroup, '涩影湿', 'adultCategories'));
    }

    updateAdultSettingsState(section);

    return section;
}

function createFormulaGroupSection(group, groupKey, settingsKey = 'categories') {
    const groupSection = DOM.div(`background: rgba(30,41,59,0.3); border: 1px solid ${group.color}40; border-radius: 8px; padding: 10px; margin-bottom: 10px;`);
    if (settingsKey === 'adultCategories') {
        groupSection.classList.add('adult-categories-section');
    }

    const groupTitle = document.createElement('h4');
    groupTitle.classList.add('formula-group-title');
    groupTitle.dataset.groupKey = groupKey;
    groupTitle.textContent = group.title;
    groupTitle.style.cssText = `color: ${group.color}; font-size: 14px; font-weight: 600; margin: 0 0 8px 0; padding-bottom: 6px; border-bottom: 1px solid ${group.color}30;`;

    const grid = DOM.div(`display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 8px;`);

    group.categories.forEach(categoryPath => {
        const setting = randomSettings[settingsKey][categoryPath];
        const item = createCategorySettingItem(categoryPath, setting, group.color, settingsKey);
        if (settingsKey === 'categories' && isInspirationAdultPath(categoryPath)) {
            item.classList.add('adult-category-item');
        }
        grid.appendChild(item);
    });

    groupSection.appendChild(groupTitle);
    groupSection.appendChild(grid);
    return groupSection;
}

const THEMED_NUMBER_STYLES_ID = 'zhiai-themed-number-styles';

function ensureThemedNumberStyles() {
    if (document.getElementById(THEMED_NUMBER_STYLES_ID)) return;
    const style = document.createElement('style');
    style.id = THEMED_NUMBER_STYLES_ID;
    style.textContent = `
.zh-num { position: relative; display: inline-flex; align-items: center; flex: none; }
.zh-num__input { -moz-appearance: textfield; appearance: textfield; }
.zh-num__input::-webkit-outer-spin-button,
.zh-num__input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
.zh-num__stepper { position: absolute; right: 3px; top: 50%; transform: translateY(-50%); display: flex; flex-direction: column; gap: 1px; }
.zh-num__btn { display: inline-flex; align-items: center; justify-content: center; width: 14px; height: 10px; padding: 0; border: none; border-radius: 3px; background: transparent; color: ${ZT.textDim}; cursor: pointer; transition: color ${ZM.fast} ${ZM.easing}, background ${ZM.fast} ${ZM.easing}; }
.zh-num__btn:hover { color: ${ZT.textBright}; background: ${ZT.glassHover}; }
.zh-num__btn:active { color: ${ZT.primaryLight}; background: ${ZT.chip}; }
.zh-num__input:disabled + .zh-num__stepper .zh-num__btn { pointer-events: none; opacity: 0.4; }
`;
    document.head.appendChild(style);
}

function createThemedNumberField({ value, min, max, step = 1, width = 'calc(27px + 2ch)' }) {
    ensureThemedNumberStyles();

    const wrap = DOM.div('');
    wrap.classList.add('zh-num');

    const input = document.createElement('input');
    input.type = 'number';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = value;
    input.classList.add('zh-num__input');
    input.style.cssText = `width: ${width}; height: 26px; padding: 0 20px 0 6px; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; background: ${ZT.glassSunken}; color: ${ZT.text}; font-family: ${ZS.font}; font-size: ${ZF.label}; box-sizing: border-box; outline: none;`;

    const stepper = DOM.div('');
    stepper.classList.add('zh-num__stepper');
    [true, false].forEach(isUp => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.tabIndex = -1;
        btn.setAttribute('aria-hidden', 'true');
        btn.classList.add('zh-num__btn');
        btn.innerHTML = '<svg viewBox="0 0 10 6" width="10" height="6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'
            + '<polyline points="' + (isUp ? '1 5 5 1 9 5' : '1 1 5 5 9 1') + '"/></svg>';
        btn.onmousedown = (e) => e.preventDefault();
        btn.onclick = () => {
            if (isUp) input.stepUp(); else input.stepDown();
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
        };
        stepper.appendChild(btn);
    });

    wrap.append(input, stepper);
    return { wrap, input };
}

function createCategorySettingItem(categoryPath, setting, themeColor = '#60a5fa', settingsKey = 'categories') {
    const item = DOM.div(`background: rgba(30,41,59,0.5); border: 1px solid rgba(71,85,105,0.5); border-radius: 6px; padding: 10px; display: flex; align-items: center; gap: 10px;`);

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = setting.enabled;
    checkbox.style.cssText = `width: 16px; height: 16px; cursor: pointer;`;
    checkbox.onchange = () => {
        randomSettings[settingsKey][categoryPath].enabled = checkbox.checked;
        saveRandomSettings();
    };

    const name = document.createElement('div');
    name.classList.add('category-label');
    name.dataset.categoryPath = categoryPath;
    const displayName = categoryPath.split('.').pop();
    name.textContent = $tc(displayName);
    name.style.cssText = `color: ${themeColor}; font-size: 13px; font-weight: 500; flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;`;

    let nameTipTimer = null;
    let nameTip = null;
    const hideNameTip = () => {
        clearTimeout(nameTipTimer);
        if (!nameTip) return;
        const tip = nameTip;
        nameTip = null;
        tip.style.opacity = '0';
        setTimeout(() => {
            if (tip.parentNode) tip.parentNode.removeChild(tip);
        }, 200);
    };
    name.addEventListener('mouseenter', () => {
        clearTimeout(nameTipTimer);
        nameTipTimer = setTimeout(() => {
            if (name.scrollWidth <= name.clientWidth) return;
            hideNameTip();
            nameTip = createTooltip(name.textContent);
            document.body.appendChild(nameTip);
            const rect = name.getBoundingClientRect();
            const left = rect.left + (rect.width / 2) - (nameTip.offsetWidth / 2);
            nameTip.style.left = Math.max(8, Math.min(window.innerWidth - nameTip.offsetWidth - 8, left)) + 'px';
            nameTip.style.top = rect.top + 'px';
            requestAnimationFrame(() => {
                if (nameTip) nameTip.style.opacity = '1';
            });
        }, 280);
    });
    name.addEventListener('mouseleave', hideNameTip);

    const weightLabel = document.createElement('span');
    weightLabel.classList.add('weight-label');
    weightLabel.textContent = $t('weight') + ':';
    weightLabel.style.cssText = STYLES.label;

    const weightField = createThemedNumberField({ value: setting.weight, min: 0, max: 10, step: 0.1, width: 'calc(27px + 3ch)' });
    const weightInput = weightField.input;
    weightInput.onchange = () => {
        randomSettings[settingsKey][categoryPath].weight = parseFloat(weightInput.value) || 0;
        saveRandomSettings();
    };

    const countLabel = document.createElement('span');
    countLabel.classList.add('count-label');
    countLabel.textContent = $t('count') + ':';
    countLabel.style.cssText = STYLES.label;

    const countField = createThemedNumberField({ value: setting.count, min: 0, max: 10, step: 1, width: 'calc(27px + 3ch)' });
    const countInput = countField.input;
    countInput.onchange = () => {
        randomSettings[settingsKey][categoryPath].count = parseInt(countInput.value) || 0;
        saveRandomSettings();
    };

    item.appendChild(checkbox);
    item.appendChild(name);
    item.appendChild(weightLabel);
    item.appendChild(weightField.wrap);
    item.appendChild(countLabel);
    item.appendChild(countField.wrap);

    return item;
}

function ensureTargetSliderStyles() {
    if (document.getElementById('zh-target-slider-styles')) return;
    const style = document.createElement('style');
    style.id = 'zh-target-slider-styles';
    style.textContent = `
.zh-target-range { position: relative; height: 24px; }
.zh-target-track, .zh-target-fill { position: absolute; top: 50%; transform: translateY(-50%); height: 6px; border-radius: 999px; pointer-events: none; }
.zh-target-track { left: 0; right: 0; background: rgba(59, 130, 246, 0.18); }
.zh-target-fill { background: #3b82f6; }
.zh-target-range input[type="range"] { position: absolute; left: 0; top: 0; width: 100%; height: 24px; margin: 0; padding: 0; background: transparent; -webkit-appearance: none; appearance: none; pointer-events: none; }
.zh-target-range input[type="range"]:focus { outline: none; }
.zh-target-range input[type="range"]::-webkit-slider-runnable-track { height: 24px; background: transparent; }
.zh-target-range input[type="range"]::-webkit-slider-thumb { -webkit-appearance: none; width: 16px; height: 16px; margin-top: 4px; border-radius: 50%; background: #f8fafc; border: 2px solid #3b82f6; box-shadow: 0 1px 4px rgba(2, 6, 23, 0.5); cursor: pointer; pointer-events: auto; }
.zh-target-range input[type="range"]::-moz-range-track { height: 24px; background: transparent; border: none; }
.zh-target-range input[type="range"]::-moz-range-thumb { width: 14px; height: 14px; border-radius: 50%; background: #f8fafc; border: 2px solid #3b82f6; box-shadow: 0 1px 4px rgba(2, 6, 23, 0.5); cursor: pointer; pointer-events: auto; }
`;
    document.head.appendChild(style);
}

function ensureLimitSegStyles() {
    if (document.getElementById('zh-limit-seg-styles')) return;
    const style = document.createElement('style');
    style.id = 'zh-limit-seg-styles';
    style.textContent = `
.zh-limit-seg { display: inline-flex; align-items: center; align-self: flex-start; gap: 2px; padding: 3px; border: 1px solid rgba(96, 165, 250, 0.22); border-radius: 999px; background: rgba(2, 6, 23, 0.55); box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.42); }
.zh-limit-seg button { padding: 4px 14px; border: 0; border-radius: 999px; background: transparent; color: ${ZT.textDim}; font-family: ${ZS.font}; font-size: ${ZF.label}; font-weight: 600; line-height: 16px; cursor: pointer; transition: background ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing}; }
.zh-limit-seg button:hover { color: ${ZT.textBright}; background: rgba(255, 255, 255, 0.05); }
.zh-limit-seg button.is-active { color: #FFFFFF; background: ${ZT.primary}; box-shadow: 0 1px 2px rgba(2, 6, 23, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.16); }
.zh-limit-seg button.is-active:hover { color: #FFFFFF; background: ${ZT.primary}; }
`;
    document.head.appendChild(style);
}

function createTargetSlider() {
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = String(TARGET_RANGE_MIN);
    slider.max = String(TARGET_RANGE_MAX);
    slider.step = '1';
    return slider;
}

function createTargetNumberInput() {
    return createThemedNumberField({ value: TARGET_RANGE_MIN, min: TARGET_RANGE_MIN, max: TARGET_RANGE_MAX, step: 1, width: 'calc(27px + 3ch)' });
}

function createGlobalSection() {
    ensureTargetSliderStyles();
    ensureLimitSegStyles();

    const section = createSection('section', 'global-section');
    const header = DOM.div(`display: flex; align-items: center; gap: 12px; margin-bottom: 10px;`);
    const targetTitle = createTitle($t('targetSectionTitle'));
    targetTitle.style.margin = '0';
    targetTitle.style.display = 'flex';
    targetTitle.style.alignItems = 'center';
    targetTitle.style.gap = '6px';
    targetTitle.prepend(createTitleIconSvg(TARGET_ICON_SVG));
    header.append(targetTitle);
    section.appendChild(header);

    normalizeLimitMode(randomSettings);

    // 三态模式切换
    const segTrack = DOM.div('');
    segTrack.classList.add('zh-limit-seg');
    const chipSpecs = [
        { mode: 'none', labelKey: 'modeNone' },
        { mode: 'fill', labelKey: 'modeFill' },
        { mode: 'exact', labelKey: 'modeExact' }
    ];
    const chips = new Map();
    chipSpecs.forEach(spec => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.textContent = $t(spec.labelKey);
        chip.addEventListener('click', () => {
            randomSettings.limitMode = spec.mode;
            renderMode();
            updateUI();
            saveRandomSettings();
        });
        chips.set(spec.mode, chip);
        segTrack.appendChild(chip);
    });

    const preview = document.createElement('div');
    preview.style.cssText = `color: ${ZT.primaryLight}; font-size: ${ZF.label}; font-weight: 600; white-space: nowrap;`;
    const rangeEffect = DOM.div(`color: ${ZT.textFaint}; font-size: ${ZF.micro}; line-height: ${ZF.lhTight}; white-space: nowrap; min-width: 0; overflow: hidden; text-overflow: ellipsis;`);
    rangeEffect.textContent = $t('targetRangeEffect');
    const rangeFoot = DOM.div(`display: flex; align-items: baseline; justify-content: space-between; gap: 8px; min-width: 0; margin-top: auto;`);
    rangeFoot.append(rangeEffect, preview);

    const controlRow = DOM.div(`display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: stretch; gap: 12px; min-width: 0;`);

    const sliderWrap = DOM.div(`position: relative; flex: 1 1 80px; min-width: 60px; height: 24px;`);
    sliderWrap.classList.add('zh-target-range');
    const track = DOM.div(`position: absolute; left: 0; right: 0; top: 50%; transform: translateY(-50%); height: 6px; border-radius: 999px; background: ${ZT.glassHover}; pointer-events: none;`);
    const fill = DOM.div(`position: absolute; top: 50%; transform: translateY(-50%); height: 6px; border-radius: 999px; background: ${ZT.primary}; pointer-events: none;`);
    const minSlider = createTargetSlider();
    const maxSlider = createTargetSlider();
    sliderWrap.append(track, fill, minSlider, maxSlider);

    const minLabel = DOM.div(`color: ${ZT.textDim}; font-size: ${ZF.label};`);
    minLabel.textContent = $t('targetMin');
    const maxLabel = DOM.div(`color: ${ZT.textDim}; font-size: ${ZF.label};`);
    maxLabel.textContent = $t('targetMax');
    const minField = createTargetNumberInput();
    const maxField = createTargetNumberInput();
    const minInput = minField.input;
    const maxInput = maxField.input;

    const minGroup = DOM.div(`display: flex; align-items: center; gap: 6px; flex: none;`);
    minGroup.append(minLabel, minField.wrap);
    const maxGroup = DOM.div(`display: flex; align-items: center; gap: 6px; flex: none;`);
    maxGroup.append(maxField.wrap, maxLabel);

    const rangeRow = DOM.div(`display: flex; align-items: center; justify-content: flex-start; gap: 8px; min-width: 0;`);
    rangeRow.append(minGroup, sliderWrap, maxGroup);

    const hint = DOM.div(`color: ${ZT.textFaint}; font-size: ${ZF.micro}; line-height: ${ZF.lhTight}; max-width: 260px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: auto;`);

    const updateUI = () => {
        const { min, max } = randomSettings.totalTagsRange;
        minSlider.value = String(min);
        maxSlider.value = String(max);
        minInput.value = String(min);
        maxInput.value = String(max);
        const span = TARGET_RANGE_MAX - TARGET_RANGE_MIN;
        fill.style.left = `${((min - TARGET_RANGE_MIN) / span) * 100}%`;
        fill.style.width = `${((max - min) / span) * 100}%`;
        preview.textContent = $t('targetPreview').replace('{min}', min).replace('{max}', max);
    };

    const renderMode = () => {
        chips.forEach((chip, mode) => {
            chip.classList.toggle('is-active', mode === randomSettings.limitMode);
        });
        const disabled = randomSettings.limitMode === 'none';
        rangeRow.style.opacity = disabled ? '0.4' : '1';
        rangeFoot.style.opacity = disabled ? '0.4' : '1';
        rangeRow.style.pointerEvents = disabled ? 'none' : 'auto';
        minSlider.disabled = disabled;
        maxSlider.disabled = disabled;
        minInput.disabled = disabled;
        maxInput.disabled = disabled;
        hint.textContent = $t({ none: 'targetHintNone', fill: 'targetHintFill', exact: 'targetHintExact' }[randomSettings.limitMode]);
    };

    const setRange = (min, max, persist) => {
        const safeMin = Number.isFinite(min) ? Math.round(min) : randomSettings.totalTagsRange.min;
        const safeMax = Number.isFinite(max) ? Math.round(max) : randomSettings.totalTagsRange.max;
        const nextMin = Math.max(TARGET_RANGE_MIN, Math.min(safeMax, safeMin));
        const nextMax = Math.min(TARGET_RANGE_MAX, Math.max(nextMin, safeMax));
        randomSettings.totalTagsRange = { min: nextMin, max: nextMax };
        updateUI();
        if (persist) saveRandomSettings();
    };

    minSlider.addEventListener('input', () => {
        setRange(Number(minSlider.value), randomSettings.totalTagsRange.max, false);
    });
    maxSlider.addEventListener('input', () => {
        setRange(randomSettings.totalTagsRange.min, Number(maxSlider.value), false);
    });
    minSlider.addEventListener('change', () => saveRandomSettings());
    maxSlider.addEventListener('change', () => saveRandomSettings());
    minInput.addEventListener('change', () => {
        setRange(Number(minInput.value), randomSettings.totalTagsRange.max, true);
    });
    maxInput.addEventListener('change', () => {
        setRange(randomSettings.totalTagsRange.min, Number(maxInput.value), true);
    });

    const modeCol = DOM.div(`display: flex; flex-direction: column; gap: 6px; min-width: 0; flex: 1;`);
    modeCol.append(segTrack, hint);
    const rangeCol = DOM.div(`display: flex; flex-direction: column; gap: 6px; min-width: 0; flex: 1;`);
    rangeCol.append(rangeRow, rangeFoot);
    const adultCol = DOM.div(`display: flex; flex-direction: column; gap: 6px; min-width: 0; flex: 1;`);
    const adultHint = DOM.div(`color: ${ZT.textFaint}; font-size: ${ZF.micro}; line-height: ${ZF.lhTight}; max-width: 300px; white-space: pre-line; margin-top: auto;`);
    adultHint.textContent = $t('adultContentHint');
    adultCol.append(createAdultContentControl(), adultHint);

    const wrapParam = (el) => {
        const box = DOM.div(`display: flex; flex-direction: column; border: 1px solid ${ZT.border}; border-radius: ${ZR.md}; background: ${ZT.glassSunken}; padding: 12px; min-width: 0; box-sizing: border-box;`);
        box.appendChild(el);
        return box;
    };
    controlRow.append(wrapParam(modeCol), wrapParam(rangeCol), wrapParam(adultCol));

    section.appendChild(controlRow);

    updateUI();
    renderMode();
    return section;
}

window.openRandomGeneratorDialog = openRandomGeneratorDialog;
window.generateRandomCombination = generateRandomCombination;

function showSaveToCustomDialog(prompt) {
    const overlay = DOM.div(`position: fixed; inset: 0; background: ${ZT.overlay}; z-index: 10000; display: flex; align-items: center; justify-content: center; backdrop-filter: ${ZS.blur.control};`);
    const dialog = DOM.div(`background: ${ZT.surfaceBand}, ${ZT.surface}; border: 1px solid ${ZT.line}; border-radius: ${ZR.lg}; padding: 20px; width: 400px; max-width: 90%; box-shadow: ${ZS.shadow.panel};`);

    const title = DOM.div(`color: ${ZT.textBright}; font-size: ${ZF.title}; font-weight: 600; margin-bottom: 14px;`);
    title.textContent = $t('saveToCustomTitle');

    const nameLabel = DOM.div(`color: ${ZT.textLabel}; font-size: ${ZF.label}; font-weight: 600; margin-bottom: 6px;`);
    nameLabel.textContent = $t('tagNameLabel');

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.placeholder = $t('tagNameInputPlaceholder');
    nameInput.style.cssText = `width: 100%; padding: 0 10px; height: 26px; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; background: ${ZT.glassSunken}; color: ${ZT.text}; font-family: ${ZS.font}; font-size: ${ZF.label}; box-sizing: border-box; margin-bottom: 14px; outline: none; transition: border-color ${ZM.fast} ${ZM.easing}, background ${ZM.fast} ${ZM.easing};`;
    nameInput.onfocus = () => {
        nameInput.style.borderColor = ZT.primary;
        nameInput.style.boxShadow = 'none';
        nameInput.style.outline = `2px solid ${ZT.primaryLight}`;
        nameInput.style.outlineOffset = '0px';
        nameInput.style.background = ZT.glassSoft;
    };
    nameInput.onblur = () => {
        nameInput.style.borderColor = ZT.border;
        nameInput.style.boxShadow = 'none';
        nameInput.style.outline = 'none';
        nameInput.style.background = ZT.glassSunken;
    };

    const contentLabel = DOM.div(`color: ${ZT.textLabel}; font-size: ${ZF.label}; font-weight: 600; margin-bottom: 6px;`);
    contentLabel.textContent = $t('tagContentLabel');

    const contentTextarea = document.createElement('textarea');
    contentTextarea.value = prompt;
    contentTextarea.style.cssText = `width: 100%; height: 120px; padding: 9px 10px; border: 1px solid ${ZT.border}; border-radius: ${ZR.sm}; background: ${ZT.glassSunken}; color: ${ZT.text}; font-size: ${ZF.label}; line-height: ${ZF.lhBase}; font-family: ${ZS.font}; box-sizing: border-box; resize: vertical; outline: none; transition: border-color ${ZM.fast} ${ZM.easing}, background ${ZM.fast} ${ZM.easing};`;
    contentTextarea.onfocus = () => {
        contentTextarea.style.borderColor = ZT.primary;
        contentTextarea.style.boxShadow = 'none';
        contentTextarea.style.outline = `2px solid ${ZT.primaryLight}`;
        contentTextarea.style.outlineOffset = '0px';
        contentTextarea.style.background = ZT.glassSoft;
    };
    contentTextarea.onblur = () => {
        contentTextarea.style.borderColor = ZT.border;
        contentTextarea.style.boxShadow = 'none';
        contentTextarea.style.outline = 'none';
        contentTextarea.style.background = ZT.glassSunken;
    };

    const buttonContainer = DOM.div(`display: flex; gap: 12px; justify-content: center; margin-top: 20px;`);

    const cancelBtn = DOM.btn(`padding: 0 20px; height: 30px; border: 1px solid ${ZT.borderHi}; border-radius: ${ZR.md}; background: transparent; color: ${ZT.textDim}; font-size: ${ZF.label}; font-weight: 600; font-family: ${ZS.font}; cursor: pointer; transition: background ${ZM.fast} ${ZM.easing}, color ${ZM.fast} ${ZM.easing};`, $t('cancel'));
    cancelBtn.onmouseenter = () => {
        cancelBtn.style.background = ZT.glassHover;
        cancelBtn.style.color = ZT.textBright;
    };
    cancelBtn.onmouseleave = () => {
        cancelBtn.style.background = 'transparent';
        cancelBtn.style.color = ZT.textDim;
    };
    cancelBtn.onclick = () => {
        overlay.remove();
    };

    const saveBtn = DOM.btn(`padding: 0 20px; height: 30px; border: 1px solid ${ZS.action.success}; border-radius: ${ZR.md}; background: ${ZS.action.success}; color: #fff; font-size: ${ZF.label}; font-weight: 600; font-family: ${ZS.font}; cursor: pointer; transition: background ${ZM.fast} ${ZM.easing}, border-color ${ZM.fast} ${ZM.easing}, box-shadow ${ZM.fast} ${ZM.easing};`, $t('save'));
    saveBtn.onmouseenter = () => {
        saveBtn.style.background = ZS.action.successHover;
        saveBtn.style.borderColor = ZS.action.successHover;
        saveBtn.style.boxShadow = ZS.shadow.control;
    };
    saveBtn.onmouseleave = () => {
        saveBtn.style.background = ZS.action.success;
        saveBtn.style.borderColor = ZS.action.success;
        saveBtn.style.boxShadow = 'none';
    };
    saveBtn.onclick = async () => {
        const name = nameInput.value.trim();
        const content = contentTextarea.value.trim();

        if (!name) {
            showToast('请输入标签名称', 'warning');
            return;
        }
        if (!content) {
            showToast('标签内容不能为空', 'warning');
            return;
        }

        try {
            const response = await fetch('/zhiai/user_tags', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name, content, category: categorySelect2.value || undefined })
            });

            const result = await response.json();
            if (response.ok) {
                await refreshCustomTagsData();
                showToast($t('saveSuccess'), 'success');
                overlay.remove();
            } else {
                showToast(result.error || $t('saveFailed'), 'error');
            }
        } catch (error) {
            console.error('Error saving to custom:', error);
            showToast($t('saveFailed'), 'error');
        }
    };

    buttonContainer.appendChild(cancelBtn);
    buttonContainer.appendChild(saveBtn);

    dialog.appendChild(title);
    dialog.appendChild(nameLabel);
    dialog.appendChild(nameInput);
    
    const categoryLabel2 = DOM.div(`color: ${ZT.textLabel}; font-size: ${ZF.label}; font-weight: 600; margin-bottom: 6px;`);
    categoryLabel2.textContent = $t('tagCategory');
    
    const categorySelect2 = createCustomDropdown(
        customTagCategories.map(cat => ({ value: cat, label: cat })),
        { placeholder: $t('uncategorized'), marginBottom: '16px' }
    );
    
    dialog.appendChild(categoryLabel2);
    dialog.appendChild(categorySelect2);
    dialog.appendChild(contentLabel);
    dialog.appendChild(contentTextarea);
    dialog.appendChild(buttonContainer);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);

    nameInput.focus();
}
