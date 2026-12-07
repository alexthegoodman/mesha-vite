import Konva from "konva";
import type { HudMenuData } from "../compilers";

const COLOR_HEX: Record<string, string> = {
    "warm ivory": "#f4efe6",
    "pale cyan": "#a5f3fc",
    "amber gold": "#fbbf24",
    "slate gray": "#94a3b8",
    emerald: "#34d399",
    crimson: "#f87171",
    coral: "#fb7185",
    "electric blue": "#38bdf8",
    "burnished brass": "#d97706",
    mint: "#5be9b9",
    violet: "#a78bfa",
    "bright white": "#ffffff",
    "frosted dark": "rgba(18, 22, 30, 0.86)",
    "matte charcoal": "rgba(28, 30, 34, 0.92)",
    "translucent obsidian": "rgba(10, 12, 18, 0.88)",
    "aged vellum": "rgba(58, 48, 36, 0.9)",
    "deep navy": "rgba(15, 23, 42, 0.9)",
};

function anchorCoords(anchor: string, w: number, h: number, boxW: number, boxH: number): [number, number] {
    const a = anchor.toLowerCase();
    const pad = 12;
    let x = pad;
    let y = pad;
    if (a.includes("right")) x = w - boxW - pad;
    else if (a.includes("center") || !a.includes("left")) x = Math.round((w - boxW) / 2);
    if (a.includes("bottom")) y = h - boxH - pad;
    else if (a === "center") y = Math.round((h - boxH) / 2);
    return [x, y];
}

export class HudKonvaPreview {
    private stage: Konva.Stage | null = null;
    private layer: Konva.Layer | null = null;
    private lastSig = "";

    render(container: HTMLDivElement, hud: HudMenuData, showMenu: boolean, onSelectWidget?: (id: string) => void): void {
        const W = 356;
        const H = 200;
        if (!this.stage) {
            this.stage = new Konva.Stage({ container, width: W, height: H });
            this.layer = new Konva.Layer();
            this.stage.add(this.layer);
        }

        const sig = JSON.stringify({ w: hud.widgets, m: hud.menus, p: hud.primary, a: hud.accent, s: hud.surface, showMenu });
        if (sig === this.lastSig) return;
        this.lastSig = sig;

        const layer = this.layer!;
        layer.destroyChildren();

        const primary = COLOR_HEX[hud.primary.toLowerCase()] ?? "#e2e8f0";
        const accent = COLOR_HEX[hud.accent.toLowerCase()] ?? "#38bdf8";
        const surface = COLOR_HEX[hud.surface.toLowerCase()] ?? "rgba(18,22,30,0.86)";

        // Backdrop viewport frame
        layer.add(new Konva.Rect({
            x: 0,
            y: 0,
            width: W,
            height: H,
            fillLinearGradientStartPoint: { x: 0, y: 0 },
            fillLinearGradientEndPoint: { x: 0, y: H },
            fillLinearGradientColorStops: [0, "#151b26", 1, "#0b0e14"],
            cornerRadius: 8,
            stroke: "rgba(255,255,255,0.12)",
            strokeWidth: 1,
        }));

        // Crosshair center
        layer.add(new Konva.Circle({ x: W / 2, y: H / 2, radius: 2, fill: primary, opacity: 0.45 }));

        // Render HUD widgets (draggable)
        for (const w of hud.widgets) {
            const boxW = w.widgetType.includes("minimap") ? 54 : w.widgetType.includes("objective") ? 112 : 96;
            const boxH = w.widgetType.includes("minimap") ? 54 : w.widgetType.includes("objective") ? 44 : 26;
            const [x, y] = anchorCoords(w.anchor, W, H, boxW, boxH);
            const grp = new Konva.Group({ x, y, draggable: true });
            grp.add(new Konva.Rect({
                width: boxW,
                height: boxH,
                fill: surface,
                stroke: accent,
                strokeWidth: 1,
                cornerRadius: 5,
            }));
            grp.add(new Konva.Text({
                x: 6,
                y: 5,
                width: boxW - 12,
                text: w.name.toUpperCase(),
                fontSize: 8,
                fontStyle: "bold",
                fill: primary,
            }));
            if (w.widgetType.includes("health") || w.widgetType.includes("bar") || w.widgetType.includes("stamina")) {
                grp.add(new Konva.Rect({ x: 6, y: 16, width: boxW - 12, height: 5, fill: "rgba(255,255,255,0.12)", cornerRadius: 2 }));
                grp.add(new Konva.Rect({ x: 6, y: 16, width: Math.round((boxW - 12) * 0.72), height: 5, fill: accent, cornerRadius: 2 }));
            } else if (w.widgetType.includes("minimap")) {
                grp.add(new Konva.Circle({ x: boxW / 2, y: boxH / 2 + 5, radius: 14, stroke: accent, strokeWidth: 1, opacity: 0.6 }));
                grp.add(new Konva.Circle({ x: boxW / 2, y: boxH / 2 + 5, radius: 2.5, fill: primary }));
            } else {
                grp.add(new Konva.Text({ x: 6, y: 17, text: w.widgetType, fontSize: 8, fill: accent }));
            }
            grp.on("click tap", () => onSelectWidget?.(w.id));
            layer.add(grp);
        }

        // Optional Menu Overlay preview
        if (showMenu && hud.menus[0]) {
            const m = hud.menus[0];
            const mw = 156;
            const mh = 122;
            const mx = Math.round((W - mw) / 2);
            const my = Math.round((H - mh) / 2);
            const mGrp = new Konva.Group({ x: mx, y: my, draggable: true });
            mGrp.add(new Konva.Rect({
                width: mw,
                height: mh,
                fill: "rgba(12, 15, 22, 0.94)",
                stroke: accent,
                strokeWidth: 1.5,
                cornerRadius: 8,
            }));
            mGrp.add(new Konva.Text({
                x: 10,
                y: 8,
                width: mw - 20,
                text: m.section.toUpperCase(),
                fontSize: 9,
                fontStyle: "bold",
                fill: accent,
            }));
            m.actions.slice(0, 4).forEach((act, idx) => {
                const ay = 26 + idx * 22;
                mGrp.add(new Konva.Rect({
                    x: 10,
                    y: ay,
                    width: mw - 20,
                    height: 17,
                    fill: idx === 0 ? accent : "rgba(255,255,255,0.08)",
                    cornerRadius: 4,
                }));
                mGrp.add(new Konva.Text({
                    x: 16,
                    y: ay + 4,
                    text: act,
                    fontSize: 9,
                    fill: idx === 0 ? "#0b0e14" : primary,
                }));
            });
            layer.add(mGrp);
        }

        layer.draw();
    }

    destroy(): void {
        this.stage?.destroy();
        this.stage = null;
        this.layer = null;
    }
}
