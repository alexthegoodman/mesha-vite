import type { ScaffoldModuleDef } from "../../types";

export const UI_MODULES: ScaffoldModuleDef[] = [
    {
        id: "perf-stats",
        category: "UI & Polish",
        description: "Minimal DOM overlay showing FPS and frame time in ms.",
        dependencies: [],
        publicApi: ["createPerfStats()", "PerfStats.tick(frameDt)", "PerfStats.dispose()"],
        uniforms: [],
        files: [
            {
                path: "src/modules/perf-stats.ts",
                content: `export interface PerfStats {
    tick(frameDt: number): void;
    dispose(): void;
}

export function createPerfStats(): PerfStats {
    const el = document.createElement("div");
    el.style.cssText =
        "position:fixed;top:8px;left:8px;padding:4px 8px;background:rgba(0,0,0,0.65);" +
        "color:#8ef5a7;font:12px/1.4 monospace;border-radius:4px;pointer-events:none;z-index:9999;";
    el.textContent = "FPS: --";
    document.body.appendChild(el);

    let frames = 0;
    let elapsed = 0;

    return {
        tick(frameDt) {
            frames++;
            elapsed += frameDt;
            if (elapsed >= 0.5) {
                const fps = Math.round(frames / elapsed);
                const ms = ((elapsed / frames) * 1000).toFixed(1);
                el.textContent = \`FPS: \${fps} (\${ms} ms)\`;
                frames = 0;
                elapsed = 0;
            }
        },
        dispose() {
            el.remove();
        },
    };
}
`,
            },
        ],
        seams: [
            {
                file: "src/game.ts",
                seam: "imports",
                code: `import { createPerfStats } from "./modules/perf-stats";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const perfStats = createPerfStats();`,
            },
            {
                file: "src/game.ts",
                seam: "render",
                code: `perfStats.tick(frameDt);`,
            },
            {
                file: "src/game.ts",
                seam: "dispose",
                code: `perfStats.dispose();`,
            },
        ],
    },
    {
        id: "ui-hud",
        category: "UI & Polish",
        description: "Minimal DOM/CSS HUD overlay with crosshair, health, prompt, and hotbar readout.",
        dependencies: [],
        publicApi: [
            "createHud()",
            "UiHud.setHealth(value, max?)",
            "UiHud.setPrompt(text)",
            "UiHud.setHotbar(items, activeIndex)",
            "UiHud.dispose()",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/ui-hud.ts",
                content: `export interface UiHud {
    setHealth(value: number, max?: number): void;
    setPrompt(text: string | null): void;
    setHotbar(items: Array<{ label: string; count: number }>, activeIndex: number): void;
    dispose(): void;
}

export function createHud(): UiHud {
    const root = document.createElement("div");
    root.style.cssText =
        "position:fixed;inset:0;pointer-events:none;font:13px/1.4 system-ui,sans-serif;color:#eef3f8;z-index:9000;";

    const crosshair = document.createElement("div");
    crosshair.style.cssText =
        "position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;" +
        "border-radius:50%;background:rgba(255,255,255,0.85);box-shadow:0 0 4px rgba(0,0,0,0.8);";

    const healthWrap = document.createElement("div");
    healthWrap.style.cssText =
        "position:absolute;left:16px;bottom:16px;width:180px;background:rgba(12,16,22,0.75);" +
        "border:1px solid rgba(255,255,255,0.14);border-radius:6px;padding:8px 10px;";
    const healthLabel = document.createElement("div");
    healthLabel.textContent = "HP 100 / 100";
    healthLabel.style.cssText = "font-size:11px;letter-spacing:0.04em;margin-bottom:4px;color:#b8d0e8;";
    const healthBarBg = document.createElement("div");
    healthBarBg.style.cssText = "height:6px;background:rgba(255,255,255,0.12);border-radius:3px;overflow:hidden;";
    const healthBarFill = document.createElement("div");
    healthBarFill.style.cssText = "height:100%;width:100%;background:#4ade80;transition:width 120ms ease;";
    healthBarBg.appendChild(healthBarFill);
    healthWrap.append(healthLabel, healthBarBg);

    const prompt = document.createElement("div");
    prompt.style.cssText =
        "position:absolute;left:50%;bottom:86px;transform:translateX(-50%);padding:6px 12px;" +
        "background:rgba(12,16,22,0.82);border:1px solid rgba(255,255,255,0.18);border-radius:6px;display:none;";

    const hotbar = document.createElement("div");
    hotbar.style.cssText =
        "position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;gap:6px;";

    root.append(crosshair, healthWrap, prompt, hotbar);
    document.body.appendChild(root);

    return {
        setHealth(value, max = 100) {
            const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
            healthLabel.textContent = \`HP \${Math.round(value)} / \${max}\`;
            healthBarFill.style.width = \`\${pct}%\`;
        },
        setPrompt(text) {
            if (!text) {
                prompt.style.display = "none";
            } else {
                prompt.textContent = text;
                prompt.style.display = "block";
            }
        },
        setHotbar(items, activeIndex) {
            hotbar.replaceChildren();
            items.forEach((item, idx) => {
                const slot = document.createElement("div");
                const active = idx === activeIndex;
                slot.style.cssText =
                    \`min-width:68px;padding:6px 8px;border-radius:6px;text-align:center;\` +
                    \`background:\${active ? "rgba(56,189,248,0.28)" : "rgba(12,16,22,0.75)"};\` +
                    \`border:1px solid \${active ? "#38bdf8" : "rgba(255,255,255,0.14)"};\`;
                slot.textContent = item.count > 0 ? \`\${idx + 1}. \${item.label} (\${item.count})\` : \`\${idx + 1}. —\`;
                hotbar.appendChild(slot);
            });
        },
        dispose() {
            root.remove();
        },
    };
}
`,
            },
        ],
        seams: [
            {
                file: "src/game.ts",
                seam: "imports",
                code: `import { createHud } from "./modules/ui-hud";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const hud = createHud();`,
            },
            {
                file: "src/game.ts",
                seam: "dispose",
                code: `hud.dispose();`,
            },
        ],
    },
    {
        id: "ui-minimap",
        category: "UI & Polish",
        description: "Interactive 2D canvas minimap with click-to-pan, custom background rendering, and marker dots.",
        dependencies: [],
        publicApi: ["createMinimap(options)", "Minimap.render(markers, cameraCenter?)", "Minimap.dispose()"],
        uniforms: [],
        files: [
            {
                path: "src/modules/ui-minimap.ts",
                content: `export interface MinimapMarker {
    x: number;
    z: number;
    color: string;
    size?: number;
    ring?: boolean;
}

export interface MinimapOptions {
    size?: number;
    bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
    title?: string;
    style?: string;
    parent?: HTMLElement;
    onSelectWorldPos?: (x: number, z: number) => void;
}

export interface Minimap {
    readonly element: HTMLDivElement;
    paintBackground(painter: (ctx: CanvasRenderingContext2D, w: number, h: number, toWorld: (px: number, py: number) => [number, number]) => void): void;
    render(markers: ReadonlyArray<MinimapMarker>, cameraTarget?: [number, number], cameraRadius?: number): void;
    dispose(): void;
}

export function createMinimap(options: MinimapOptions): Minimap {
    const size = options.size ?? 180;
    const { minX, maxX, minZ, maxZ } = options.bounds;
    const spanX = Math.max(1e-6, maxX - minX);
    const spanZ = Math.max(1e-6, maxZ - minZ);

    const wrap = document.createElement("div");
    wrap.style.cssText =
        options.style ??
        "position:fixed;right:14px;bottom:14px;padding:6px;background:rgba(10,14,20,0.88);" +
        "border:1px solid rgba(255,255,255,0.16);border-radius:8px;z-index:9200;user-select:none;";

    if (options.title) {
        const title = document.createElement("div");
        title.textContent = options.title;
        title.style.cssText =
            "font:600 10px/1.2 system-ui,sans-serif;letter-spacing:0.06em;text-transform:uppercase;" +
            "color:#9fb6cc;margin-bottom:4px;";
        wrap.appendChild(title);
    }

    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    canvas.style.cssText = \`display:block;width:\${size}px;height:\${size}px;border-radius:4px;cursor:crosshair;\`;
    wrap.appendChild(canvas);

    const bgCanvas = document.createElement("canvas");
    bgCanvas.width = size;
    bgCanvas.height = size;
    const bgCtx = bgCanvas.getContext("2d")!;
    bgCtx.fillStyle = "#101926";
    bgCtx.fillRect(0, 0, size, size);

    const ctx = canvas.getContext("2d")!;

    const toPx = (x: number, z: number): [number, number] => [
        ((x - minX) / spanX) * size,
        ((z - minZ) / spanZ) * size,
    ];
    const toWorld = (px: number, py: number): [number, number] => [
        minX + (px / size) * spanX,
        minZ + (py / size) * spanZ,
    ];

    const onClick = (e: MouseEvent) => {
        if (!options.onSelectWorldPos) return;
        const rect = canvas.getBoundingClientRect();
        const px = ((e.clientX - rect.left) / rect.width) * size;
        const py = ((e.clientY - rect.top) / rect.height) * size;
        const [wx, wz] = toWorld(px, py);
        options.onSelectWorldPos(wx, wz);
    };
    canvas.addEventListener("click", onClick);
    (options.parent ?? document.body).appendChild(wrap);

    return {
        element: wrap,
        paintBackground(painter) {
            painter(bgCtx, size, size, toWorld);
        },
        render(markers, cameraTarget, cameraRadius = 24) {
            ctx.drawImage(bgCanvas, 0, 0);
            for (const m of markers) {
                const [px, py] = toPx(m.x, m.z);
                const r = m.size ?? 2.5;
                ctx.beginPath();
                ctx.arc(px, py, r, 0, Math.PI * 2);
                ctx.fillStyle = m.color;
                ctx.fill();
                if (m.ring) {
                    ctx.strokeStyle = "#ffffff";
                    ctx.lineWidth = 1.2;
                    ctx.stroke();
                }
            }
            if (cameraTarget) {
                const [cx, cy] = toPx(cameraTarget[0], cameraTarget[1]);
                const rw = (cameraRadius / spanX) * size * 2;
                const rh = (cameraRadius / spanZ) * size * 2;
                ctx.strokeStyle = "rgba(255,255,255,0.75)";
                ctx.lineWidth = 1;
                ctx.strokeRect(cx - rw / 2, cy - rh / 2, rw, rh);
            }
        },
        dispose() {
            canvas.removeEventListener("click", onClick);
            wrap.remove();
        },
    };
}
`,
            },
        ],
        seams: [
            {
                file: "src/game.ts",
                seam: "imports",
                code: `import { createMinimap } from "./modules/ui-minimap";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `void createMinimap;`,
            },
        ],
    },
    {
        id: "ui-notifications",
        category: "UI & Polish",
        description: "Lightweight toast queue and recent event history log.",
        dependencies: [],
        publicApi: ["createNotifications(options?)", "Notifications.push(text, tone?)", "Notifications.getHistory()", "Notifications.dispose()"],
        uniforms: [],
        files: [
            {
                path: "src/modules/ui-notifications.ts",
                content: `export type NotificationTone = "info" | "success" | "warn" | "danger";

export interface NotificationEntry {
    text: string;
    tone: NotificationTone;
    timestamp: number;
}

export interface Notifications {
    push(text: string, tone?: NotificationTone, durationMs?: number): void;
    getHistory(): ReadonlyArray<NotificationEntry>;
    dispose(): void;
}

const TONE_COLOR: Record<NotificationTone, string> = {
    info: "#60a5fa",
    success: "#4ade80",
    warn: "#facc15",
    danger: "#f87171",
};

export function createNotifications(maxHistory = 100): Notifications {
    const container = document.createElement("div");
    container.style.cssText =
        "position:fixed;right:14px;top:56px;width:290px;display:flex;flex-direction:column;gap:6px;" +
        "pointer-events:none;z-index:9600;font:12px/1.35 system-ui,sans-serif;";
    document.body.appendChild(container);

    const history: NotificationEntry[] = [];
    const timers = new Set<number>();

    return {
        push(text, tone = "info", durationMs = 4500) {
            history.push({ text, tone, timestamp: Date.now() });
            if (history.length > maxHistory) history.shift();

            const toast = document.createElement("div");
            toast.style.cssText =
                \`padding:7px 10px;border-radius:6px;background:rgba(12,16,22,0.88);color:#eef3f8;\` +
                \`border-left:3px solid \${TONE_COLOR[tone]};box-shadow:0 2px 10px rgba(0,0,0,0.35);\`;
            toast.textContent = text;
            container.prepend(toast);
            while (container.children.length > 5) {
                container.lastElementChild?.remove();
            }

            const id = window.setTimeout(() => {
                timers.delete(id);
                toast.remove();
            }, durationMs);
            timers.add(id);
        },
        getHistory: () => history,
        dispose() {
            for (const id of timers) window.clearTimeout(id);
            timers.clear();
            container.remove();
        },
    };
}
`,
            },
        ],
        seams: [
            {
                file: "src/game.ts",
                seam: "imports",
                code: `import { createNotifications } from "./modules/ui-notifications";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const notifications = createNotifications();`,
            },
            {
                file: "src/game.ts",
                seam: "dispose",
                code: `notifications.dispose();`,
            },
        ],
    },
];
