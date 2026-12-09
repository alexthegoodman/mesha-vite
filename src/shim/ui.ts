type RGBA = [number, number, number, number];

const ICON_MARK_RE = /\uE000([a-z0-9-]+)\uE001/g;

function iconEl(name: string): HTMLElement {
    const ico = document.createElement("i");
    ico.className = `ph ph-${name} mesha-ico`;
    ico.setAttribute("aria-hidden", "true");
    return ico;
}

function setContentWithIcons(el: HTMLElement, text: string): void {
    if ((el as HTMLElement & { _rawText?: string })._rawText === text) return;
    (el as HTMLElement & { _rawText?: string })._rawText = text;
    el.textContent = "";
    let last = 0;
    ICON_MARK_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = ICON_MARK_RE.exec(text)) !== null) {
        if (m.index > last) el.appendChild(document.createTextNode(text.slice(last, m.index)));
        el.appendChild(iconEl(m[1]));
        last = m.index + m[0].length;
    }
    if (last < text.length) el.appendChild(document.createTextNode(text.slice(last)));
}

export const Icons = {
    get: (name: string) => `\uE000${name}\uE001`,
    label: (name: string, text: string) => `\uE000${name}\uE001 ${text}`,
};

function rgbaCss(c?: RGBA): string {
    if (!c) return "";
    return `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${c[3]})`;
}

export interface WindowConfig {
    title: string;
    width: number;
    height: number;
    x: number;
    y: number;
    decorations?: boolean;
    anchor?: "bottom" | "right-dock";
    resizable?: boolean;
    minWidth?: number;
    maxWidth?: number;
    onResizeWidth?: (w: number) => void;
    glass?: boolean;
    ownerTabId?: string;
    onRender: () => void;
}

interface WinEntry {
    id: string;
    cfg: WindowConfig;
    root: HTMLDivElement;
    body: HTMLDivElement;
}

interface FrameCtx {
    stack: HTMLElement[];
    idxStack: number[];
    autoCounts: Map<string, number>;
}

export class UIShim {
    private rootEl: HTMLDivElement;
    private windows = new Map<string, WinEntry>();
    private nextWinId = 1;
    private ctx: FrameCtx | null = null;
    private collapsedState = new Map<string, boolean>();
    private pointerOverUI = false;

    constructor(container: HTMLElement) {
        this.rootEl = document.createElement("div");
        this.rootEl.className = "mesha-ui-root";
        container.appendChild(this.rootEl);

        window.addEventListener("pointermove", e => {
            const target = e.target as HTMLElement | null;
            this.pointerOverUI = Boolean(target && target.closest(".mesha-win"));
        });
        window.addEventListener("pointerdown", e => {
            const target = e.target as HTMLElement | null;
            this.pointerOverUI = Boolean(target && target.closest(".mesha-win"));
        });
    }

    isPointerOverUI(): boolean {
        return this.pointerOverUI;
    }

    isTyping(): boolean {
        const a = document.activeElement;
        return Boolean(a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.tagName === "SELECT"));
    }

    setTheme(theme: Record<string, unknown>): void {
        const r = document.documentElement.style;
        if (Array.isArray(theme.accent)) r.setProperty("--m-accent", rgbaCss(theme.accent as RGBA));
        if (Array.isArray(theme.background)) r.setProperty("--m-bg", rgbaCss(theme.background as RGBA));
        if (Array.isArray(theme.surface)) r.setProperty("--m-surface", rgbaCss(theme.surface as RGBA));
        if (Array.isArray(theme.surfaceHover)) r.setProperty("--m-surface-hover", rgbaCss(theme.surfaceHover as RGBA));
        if (Array.isArray(theme.text)) r.setProperty("--m-text", rgbaCss(theme.text as RGBA));
    }

    createWindow(cfg: WindowConfig): string {
        const id = `win_${this.nextWinId++}`;
        const root = document.createElement("div");
        const isBottomPrompt = cfg.anchor === "bottom";
        const isRightDock = cfg.anchor === "right-dock";
        root.className = `mesha-win${isRightDock ? " mesha-win-dock" : cfg.decorations === false ? (isBottomPrompt ? " mesha-win-prompt" : " mesha-win-toolbar") : ""}`;
        if (isRightDock) {
            root.style.top = "14px";
            root.style.bottom = "14px";
            root.style.right = "14px";
            root.style.width = `${cfg.width}px`;
        } else if (isBottomPrompt) {
            root.style.left = `${cfg.x}px`;
            root.style.bottom = "18px";
            this.layoutBottomPrompt(root, cfg.width, window.innerWidth);
        } else {
            root.style.left = `${cfg.x}px`;
            root.style.top = `${cfg.y}px`;
            root.style.width = `${cfg.width}px`;
        }
        if (isRightDock && cfg.resizable) {
            const handle = document.createElement("div");
            handle.className = "mesha-resize-handle";
            handle.title = "Drag to resize sidebar";
            let dragging = false;
            let startX = 0;
            let startW = cfg.width;
            handle.addEventListener("pointerdown", e => {
                dragging = true;
                startX = e.clientX;
                startW = root.getBoundingClientRect().width;
                handle.setPointerCapture(e.pointerId);
                e.stopPropagation();
            });
            handle.addEventListener("pointermove", e => {
                if (!dragging) return;
                const minW = cfg.minWidth ?? 340;
                const maxW = Math.min(cfg.maxWidth ?? 740, window.innerWidth - 360);
                const nextW = Math.max(minW, Math.min(maxW, Math.round(startW + (startX - e.clientX))));
                cfg.width = nextW;
                root.style.width = `${nextW}px`;
                cfg.onResizeWidth?.(nextW);
                this.layoutOnResize(window.innerWidth, window.innerHeight);
            });
            handle.addEventListener("pointerup", () => { dragging = false; });
            root.appendChild(handle);
        }
        if (cfg.decorations !== false && !isRightDock) {
            root.style.height = `${cfg.height}px`;
            const title = document.createElement("div");
            title.className = "mesha-win-title";
            title.textContent = cfg.title;
            root.appendChild(title);
        }
        const body = document.createElement("div");
        body.className = isRightDock
            ? "mesha-win-body mesha-win-body-dock"
            : cfg.decorations === false
            ? (isBottomPrompt ? "mesha-win-body mesha-win-body-prompt" : "mesha-win-body mesha-win-body-toolbar")
            : "mesha-win-body";
        root.appendChild(body);
        this.rootEl.appendChild(root);
        this.windows.set(id, { id, cfg, root, body });
        return id;
    }

    layoutOnResize(sw: number, sh: number): void {
        const availLeft = Math.max(360, sh - 96);
        const gap = 12;
        const sceneH = Math.max(180, Math.min(300, Math.round((availLeft - gap) * 0.34)));
        const libraryY = 80 + sceneH + gap;
        const libraryH = Math.max(180, availLeft - sceneH - gap);

        let dockW = 0;
        for (const w of this.windows.values()) {
            if (w.cfg.anchor === "right-dock") {
                dockW = w.cfg.width + 24;
            }
        }

        for (const w of this.windows.values()) {
            if (w.cfg.title === "Scene") {
                w.root.style.top = "80px";
                w.root.style.height = `${sceneH}px`;
            } else if (w.cfg.title === "Library") {
                w.root.style.top = `${libraryY}px`;
                w.root.style.height = `${libraryH}px`;
            } else if (w.cfg.title === "Properties") {
                w.root.style.left = `${Math.max(16, sw - w.cfg.width - 16)}px`;
                w.root.style.height = `${Math.max(240, sh - 96)}px`;
            } else if (w.cfg.title === "Mesha") {
                const avail = Math.max(280, sw - dockW - 32);
                const width = Math.min(w.cfg.width, avail);
                const centerArea = sw - dockW;
                w.root.style.left = `${Math.max(16, Math.round((centerArea - width) / 2))}px`;
                w.root.style.width = `${width}px`;
            } else if (w.cfg.anchor === "bottom") {
                this.layoutBottomPrompt(w.root, w.cfg.width, sw);
            }
        }
    }

    private layoutBottomPrompt(root: HTMLElement, maxWidth: number, sw: number): void {
        const leftBound = 332;
        const rightBound = sw - 412;
        const avail = rightBound - leftBound;
        if (avail >= 280) {
            const width = Math.min(maxWidth, avail);
            const idealX = Math.round((sw - width) / 2);
            const x = Math.max(leftBound, Math.min(idealX, rightBound - width));
            root.style.left = `${x}px`;
            root.style.width = `${width}px`;
        } else {
            const width = Math.min(maxWidth, sw - 32);
            root.style.left = `${Math.max(16, Math.round((sw - width) / 2))}px`;
            root.style.width = `${width}px`;
        }
    }

    renderAll(): void {
        for (const w of this.windows.values()) {
            this.ctx = { stack: [w.body], idxStack: [0], autoCounts: new Map() };
            try {
                w.cfg.onRender();
                this.trimTrailing();
            } finally {
                this.ctx = null;
            }
        }
    }

    private currentParent(): HTMLElement {
        return this.ctx!.stack[this.ctx!.stack.length - 1];
    }

    private nextAutoKey(kind: string): string {
        const depth = this.ctx!.stack.length;
        const n = (this.ctx!.autoCounts.get(`${depth}:${kind}`) ?? 0) + 1;
        this.ctx!.autoCounts.set(`${depth}:${kind}`, n);
        return `__auto_${depth}_${kind}_${n}`;
    }

    private acquire<T extends HTMLElement>(key: string, tag: string, className: string, init?: (el: T) => void): T {
        const parent = this.currentParent();
        const idx = this.ctx!.idxStack[this.ctx!.idxStack.length - 1];
        const existing = parent.children[idx] as T | undefined;
        if (existing && existing.dataset.k === key) {
            this.ctx!.idxStack[this.ctx!.idxStack.length - 1] = idx + 1;
            return existing;
        }
        // Check if a sibling later in parent has this key (reordered)
        for (let i = idx + 1; i < parent.children.length; i++) {
            const sib = parent.children[i] as T;
            if (sib.dataset.k === key) {
                parent.insertBefore(sib, existing ?? null);
                this.ctx!.idxStack[this.ctx!.idxStack.length - 1] = idx + 1;
                return sib;
            }
        }
        const el = document.createElement(tag) as T;
        el.dataset.k = key;
        el.className = className;
        init?.(el);
        parent.insertBefore(el, existing ?? null);
        this.ctx!.idxStack[this.ctx!.idxStack.length - 1] = idx + 1;
        return el;
    }

    private trimTrailing(): void {
        const parent = this.currentParent();
        const keep = this.ctx!.idxStack[this.ctx!.idxStack.length - 1];
        while (parent.children.length > keep) {
            parent.lastElementChild?.remove();
        }
    }

    private pushContainer(el: HTMLElement, fn: () => void): void {
        this.ctx!.stack.push(el);
        this.ctx!.idxStack.push(0);
        try {
            fn();
            this.trimTrailing();
        } finally {
            this.ctx!.stack.pop();
            this.ctx!.idxStack.pop();
        }
    }

    // --- Widget Implementations ---

    readonly Widget = {
        horizontal: (_winId: string, fn: () => void) => {
            const el = this.acquire<HTMLDivElement>(this.nextAutoKey("h"), "div", "m-row");
            this.pushContainer(el, fn);
        },

        vertical: (_winId: string, fn: () => void) => {
            const el = this.acquire<HTMLDivElement>(this.nextAutoKey("v"), "div", "m-col");
            this.pushContainer(el, fn);
        },

        card: (_winId: string, opts: { id?: string; padding?: number; radius?: number }, fn: () => void) => {
            const key = opts.id ?? this.nextAutoKey("card");
            const el = this.acquire<HTMLDivElement>(key, "div", "m-card");
            if (opts.padding !== undefined) el.style.padding = `${opts.padding}px`;
            if (opts.radius !== undefined) el.style.borderRadius = `${opts.radius}px`;
            this.pushContainer(el, fn);
        },

        collapsingHeader: (_winId: string, label: string, fn: () => void, keyId?: string, defaultOpen = false) => {
            const key = keyId ?? this.nextAutoKey(`hdr_${label}`);
            if (!this.collapsedState.has(key)) this.collapsedState.set(key, defaultOpen);
            const open = this.collapsedState.get(key)!;
            const wrap = this.acquire<HTMLDivElement>(key, "div", "m-collapse", el => {
                const hdr = document.createElement("button");
                hdr.type = "button";
                hdr.className = "m-collapse-btn";
                const chev = document.createElement("span");
                chev.className = "m-chev";
                const txt = document.createElement("span");
                hdr.append(chev, txt);
                const body = document.createElement("div");
                body.className = "m-collapse-body";
                el.append(hdr, body);
            });
            const hdr = wrap.firstElementChild as HTMLButtonElement;
            const body = wrap.lastElementChild as HTMLDivElement;
            hdr.onclick = () => { this.collapsedState.set(key, !this.collapsedState.get(key)); };
            (hdr.firstElementChild as HTMLSpanElement).textContent = open ? "▾" : "▸";
            (hdr.lastElementChild as HTMLSpanElement).textContent = label;
            body.style.display = open ? "flex" : "none";
            if (open) {
                this.pushContainer(body, fn);
            }
        },

        label: (_winId: string, opts: { text: string; bold?: boolean; fontSize?: number; color?: RGBA; wrap?: boolean; monospace?: boolean }) => {
            const el = this.acquire<HTMLDivElement>(this.nextAutoKey("lbl"), "div", "m-label");
            setContentWithIcons(el, opts.text ?? "");
            el.style.fontWeight = opts.bold ? "600" : "";
            el.style.fontSize = opts.fontSize ? `${opts.fontSize}px` : "";
            el.style.color = opts.color ? rgbaCss(opts.color) : "";
            el.style.whiteSpace = opts.wrap ? "pre-wrap" : "";
            el.style.fontFamily = opts.monospace ? "ui-monospace, SFMono-Regular, Menlo, monospace" : "";
        },

        spacer: (_winId: string, size = 6) => {
            const el = this.acquire<HTMLDivElement>(this.nextAutoKey("sp"), "div", "m-spacer");
            el.style.flex = `0 0 ${size}px`;
            el.style.height = `${size}px`;
            el.style.width = `${size}px`;
        },

        separator: (_winId: string) => {
            this.acquire<HTMLHRElement>(this.nextAutoKey("sep"), "hr", "m-sep");
        },

        button: (_winId: string, opts: {
            id?: string; text: string; tooltip?: string; shortcut?: string;
            disabled?: boolean; frame?: boolean; accent?: RGBA; selected?: boolean; color?: RGBA;
            onClick?: () => void;
        }) => {
            const key = opts.id ?? this.nextAutoKey("btn");
            const el = this.acquire<HTMLButtonElement>(key, "button", "m-btn", b => { b.type = "button"; });
            setContentWithIcons(el, opts.text ?? "");
            el.disabled = Boolean(opts.disabled);
            el.title = opts.shortcut ? `${opts.tooltip ?? ""} (${opts.shortcut})`.trim() : (opts.tooltip ?? "");
            el.classList.toggle("m-btn-flat", opts.frame === false);
            el.classList.toggle("m-btn-accent", Boolean(opts.accent));
            el.classList.toggle("m-btn-selected", Boolean(opts.selected));
            el.style.color = opts.color ? rgbaCss(opts.color) : "";
            el.onclick = () => { if (!opts.disabled) opts.onClick?.(); };
        },

        checkbox: (_winId: string, opts: { id?: string; label?: string; value: boolean; onChange?: (v: boolean) => void }) => {
            const key = opts.id ?? this.nextAutoKey("chk");
            const wrap = this.acquire<HTMLLabelElement>(key, "label", "m-check", l => {
                const inp = document.createElement("input");
                inp.type = "checkbox";
                const sp = document.createElement("span");
                l.append(inp, sp);
            });
            const inp = wrap.firstElementChild as HTMLInputElement;
            const sp = wrap.lastElementChild as HTMLSpanElement;
            inp.checked = Boolean(opts.value);
            inp.onchange = () => opts.onChange?.(inp.checked);
            sp.textContent = opts.label ?? "";
        },

        textInput: (_winId: string, opts: { id?: string; label?: string; value: string; placeholder?: string; onChange?: (v: string) => void; onSubmit?: () => void }) => {
            const key = opts.id ?? this.nextAutoKey("txt");
            const wrap = this.acquire<HTMLDivElement>(key, "div", "m-input-wrap", w => {
                const lbl = document.createElement("span");
                lbl.className = "m-input-ico";
                const inp = document.createElement("input");
                inp.type = "text";
                inp.className = "m-input";
                inp.placeholder = opts.placeholder ?? "Search library…";
                w.append(lbl, inp);
            });
            const lbl = wrap.firstElementChild as HTMLSpanElement;
            const inp = wrap.lastElementChild as HTMLInputElement;
            if (opts.placeholder !== undefined && inp.placeholder !== opts.placeholder) inp.placeholder = opts.placeholder;
            setContentWithIcons(lbl, opts.label ?? "");
            if (document.activeElement !== inp && inp.value !== (opts.value ?? "")) {
                inp.value = opts.value ?? "";
            }
            inp.oninput = () => opts.onChange?.(inp.value);
            inp.onkeydown = (e) => {
                if (e.key === "Enter" && opts.onSubmit) {
                    e.preventDefault();
                    opts.onSubmit();
                }
            };
        },

        dropdown: (_winId: string, opts: { id?: string; label?: string; options: string[]; selectedIndex: number; onChange?: (idx: number) => void }) => {
            const key = opts.id ?? this.nextAutoKey("dd");
            const wrap = this.acquire<HTMLDivElement>(key, "div", "m-field", w => {
                const lbl = document.createElement("span");
                lbl.className = "m-field-lbl";
                const sel = document.createElement("select");
                sel.className = "m-select";
                w.append(lbl, sel);
            });
            const lbl = wrap.firstElementChild as HTMLSpanElement;
            const sel = wrap.lastElementChild as HTMLSelectElement;
            lbl.textContent = opts.label ?? "";
            lbl.style.display = opts.label ? "" : "none";
            const optKey = opts.options.join("\0");
            if (sel.dataset.opts !== optKey) {
                sel.dataset.opts = optKey;
                sel.textContent = "";
                opts.options.forEach((o, i) => {
                    const opt = document.createElement("option");
                    opt.value = String(i);
                    opt.textContent = o;
                    sel.appendChild(opt);
                });
            }
            const idxStr = String(Math.max(0, opts.selectedIndex));
            if (document.activeElement !== sel && sel.value !== idxStr) sel.value = idxStr;
            sel.onchange = () => opts.onChange?.(Number(sel.value));
        },

        segmented: (_winId: string, opts: { id?: string; options: string[]; selectedIndex: number; onChange?: (idx: number) => void }) => {
            const key = opts.id ?? this.nextAutoKey("seg");
            const wrap = this.acquire<HTMLDivElement>(key, "div", "m-seg");
            const optKey = opts.options.join("\0");
            if (wrap.dataset.opts !== optKey) {
                wrap.dataset.opts = optKey;
                wrap.textContent = "";
                opts.options.forEach((o, i) => {
                    const b = document.createElement("button");
                    b.type = "button";
                    b.className = "m-seg-btn";
                    setContentWithIcons(b, o);
                    b.onclick = () => opts.onChange?.(i);
                    wrap.appendChild(b);
                });
            }
            for (let i = 0; i < wrap.children.length; i++) {
                wrap.children[i].classList.toggle("active", i === opts.selectedIndex);
            }
        },

        slider: (_winId: string, opts: {
            id?: string; label?: string; value: number; min: number; max: number;
            step?: number; unit?: string; decimals?: number; defaultValue?: number; tooltip?: string;
            onChange?: (v: number) => void;
        }) => {
            const key = opts.id ?? this.nextAutoKey("sld");
            const wrap = this.acquire<HTMLDivElement>(key, "div", "m-slider", w => {
                const top = document.createElement("div");
                top.className = "m-slider-top";
                const lbl = document.createElement("span");
                lbl.className = "m-slider-lbl";
                const val = document.createElement("span");
                val.className = "m-slider-val";
                top.append(lbl, val);
                const rng = document.createElement("input");
                rng.type = "range";
                rng.className = "m-range";
                w.append(top, rng);
            });
            wrap.title = opts.tooltip ?? "";
            const top = wrap.firstElementChild as HTMLDivElement;
            const lbl = top.firstElementChild as HTMLSpanElement;
            const val = top.lastElementChild as HTMLSpanElement;
            const rng = wrap.lastElementChild as HTMLInputElement;
            lbl.textContent = opts.label ?? "";
            const dec = opts.decimals ?? 2;
            val.textContent = `${Number(opts.value).toFixed(dec)}${opts.unit ? ` ${opts.unit}` : ""}`;
            rng.min = String(opts.min);
            rng.max = String(opts.max);
            const step = opts.step ?? (opts.max - opts.min) / 200;
            rng.step = String(step > 0 ? step : 0.01);
            if (document.activeElement !== rng) rng.value = String(opts.value);
            rng.oninput = () => opts.onChange?.(Number(rng.value));
            if (opts.defaultValue !== undefined) {
                rng.ondblclick = () => opts.onChange?.(opts.defaultValue!);
            }
        },

        knob: (_winId: string, opts: {
            id?: string; label?: string; value: number; min: number; max: number;
            step?: number; unit?: string; decimals?: number;
            onChange?: (v: number) => void;
        }) => {
            const key = opts.id ?? this.nextAutoKey("knob");
            const wrap = this.acquire<HTMLDivElement>(key, "div", "m-knob", w => {
                const lbl = document.createElement("span");
                lbl.className = "m-knob-lbl";
                const rng = document.createElement("input");
                rng.type = "range";
                rng.className = "m-range m-knob-range";
                const val = document.createElement("span");
                val.className = "m-knob-val";
                w.append(lbl, rng, val);
            });
            const lbl = wrap.children[0] as HTMLSpanElement;
            const rng = wrap.children[1] as HTMLInputElement;
            const val = wrap.children[2] as HTMLSpanElement;
            lbl.textContent = opts.label ?? "";
            rng.min = String(opts.min);
            rng.max = String(opts.max);
            rng.step = String(opts.step ?? 0.1);
            if (document.activeElement !== rng) rng.value = String(opts.value);
            val.textContent = `${Number(opts.value).toFixed(opts.decimals ?? 1)}${opts.unit ?? ""}`;
            rng.oninput = () => opts.onChange?.(Number(rng.value));
        },

        treeView: (_winId: string, opts: {
            id?: string;
            nodes: { id: string; label: string; depth?: number; selected?: boolean; icon?: string; detail?: string }[];
            onSelect?: (id: string) => void;
        }) => {
            const key = opts.id ?? this.nextAutoKey("tree");
            const wrap = this.acquire<HTMLDivElement>(key, "div", "m-tree");
            this.pushContainer(wrap, () => {
                for (const n of opts.nodes) {
                    const row = this.acquire<HTMLButtonElement>(`node_${n.id}`, "button", "m-tree-row", b => {
                        b.type = "button";
                        const left = document.createElement("span");
                        left.className = "m-tree-left";
                        const right = document.createElement("span");
                        right.className = "m-tree-detail";
                        b.append(left, right);
                    });
                    row.classList.toggle("selected", Boolean(n.selected));
                    const left = row.firstElementChild as HTMLSpanElement;
                    const right = row.lastElementChild as HTMLSpanElement;
                    setContentWithIcons(left, `${n.icon ?? ""} ${n.label}`.trim());
                    right.textContent = n.detail ?? "";
                    row.onclick = () => opts.onSelect?.(n.id);
                }
            });
        },

        customCanvas: (_winId: string, opts: {
            id: string;
            width: number;
            height: number;
            className?: string;
            draw: (canvas: HTMLCanvasElement) => void;
        }) => {
            const el = this.acquire<HTMLCanvasElement>(opts.id, "canvas", opts.className ?? "m-custom-canvas", c => {
                c.width = opts.width;
                c.height = opts.height;
            });
            if (el.width !== opts.width) el.width = opts.width;
            if (el.height !== opts.height) el.height = opts.height;
            opts.draw(el);
        },

        customDiv: (_winId: string, opts: {
            id: string;
            className?: string;
            render: (el: HTMLDivElement) => void;
        }) => {
            const el = this.acquire<HTMLDivElement>(opts.id, "div", opts.className ?? "m-custom-div");
            opts.render(el);
        },
    };
}
