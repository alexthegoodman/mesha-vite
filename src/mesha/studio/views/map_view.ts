import type { MapPlanData, MapPoi, MapRegion } from "../compilers";
import { terrainHeightAt, terrainWaterLevel } from "../project";

const BIOME_PALETTES: Record<string, { low: [number, number, number]; high: [number, number, number]; water: string }> = {
    "temperate forest": { low: [38, 72, 46], high: [102, 134, 86], water: "rgba(42, 118, 168, 0.72)" },
    "arid badlands": { low: [112, 74, 48], high: [178, 126, 82], water: "rgba(56, 116, 132, 0.65)" },
    "alpine tundra": { low: [76, 92, 108], high: [204, 218, 228], water: "rgba(52, 104, 152, 0.72)" },
    "volcanic ash": { low: [40, 36, 40], high: [104, 72, 64], water: "rgba(214, 78, 28, 0.78)" },
    "coastal marsh": { low: [44, 68, 56], high: [94, 120, 88], water: "rgba(48, 114, 126, 0.75)" },
    "overgrown ruins": { low: [52, 66, 54], high: [118, 126, 104], water: "rgba(46, 108, 132, 0.72)" },
    "neon metro": { low: [26, 30, 48], high: [74, 84, 128], water: "rgba(38, 164, 198, 0.68)" },
    "crystalline cavern": { low: [36, 32, 64], high: [118, 96, 178], water: "rgba(72, 148, 212, 0.72)" },
};

export interface MapCanvasState {
    selectedPoiId: string | null;
    selectedRegionId: string | null;
    draggingPoiId: string | null;
}

export function renderMapCanvas(
    canvas: HTMLCanvasElement,
    map: MapPlanData,
    state: MapCanvasState,
    onMutate: () => void,
): void {
    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const pal = BIOME_PALETTES[map.biome.toLowerCase()] ?? BIOME_PALETTES["temperate forest"];
    const waterY = terrainWaterLevel(map);

    // 1. Elevation heatmap
    const cell = 6;
    for (let py = 0; py < h; py += cell) {
        for (let px = 0; px < w; px += cell) {
            const wx = ((px / w) * 2 - 1) * 42;
            const wz = ((py / h) * 2 - 1) * 42;
            const elev = terrainHeightAt(wx, wz, map);
            if (elev < waterY) {
                ctx.fillStyle = pal.water;
            } else {
                const t = Math.max(0, Math.min(1, (elev + 2.5) / 7.5));
                const r = Math.round(pal.low[0] + (pal.high[0] - pal.low[0]) * t);
                const g = Math.round(pal.low[1] + (pal.high[1] - pal.low[1]) * t);
                const b = Math.round(pal.low[2] + (pal.high[2] - pal.low[2]) * t);
                ctx.fillStyle = `rgb(${r},${g},${b})`;
            }
            ctx.fillRect(px, py, cell, cell);
        }
    }

    // Subtle grid
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo((w * i) / 4, 0);
        ctx.lineTo((w * i) / 4, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, (h * i) / 4);
        ctx.lineTo(w, (h * i) / 4);
        ctx.stroke();
    }

    const toPx = (nx: number, nz: number): [number, number] => [
        ((nx + 1) * 0.5) * w,
        ((nz + 1) * 0.5) * h,
    ];

    // 2. Regions
    for (const reg of map.regions) {
        const [rx, ry] = toPx(reg.x, reg.z);
        const rad = reg.radius * w * 0.45;
        const selected = state.selectedRegionId === reg.id;
        ctx.beginPath();
        ctx.arc(rx, ry, rad, 0, Math.PI * 2);
        ctx.fillStyle = selected ? "rgba(255, 200, 90, 0.16)" : "rgba(255, 255, 255, 0.07)";
        ctx.fill();
        ctx.strokeStyle = selected ? "#ffca58" : "rgba(255,255,255,0.32)";
        ctx.lineWidth = selected ? 2 : 1;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = "rgba(255,255,255,0.88)";
        ctx.font = "600 10px Inter, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(reg.name, rx, ry - rad + 12);
    }

    // 3. Routes between regions
    for (const route of map.routes) {
        const a = map.regions.find(r => r.name.toLowerCase() === route.from.toLowerCase());
        const b = map.regions.find(r => r.name.toLowerCase() === route.to.toLowerCase());
        if (!a || !b) continue;
        const [ax, ay] = toPx(a.x, a.z);
        const [bx, by] = toPx(b.x, b.z);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.strokeStyle = route.gate === "open access" ? "rgba(255, 230, 170, 0.65)" : "rgba(255, 110, 95, 0.75)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
    }

    // 4. POIs
    for (const poi of map.pois) {
        const [px, py] = toPx(poi.x, poi.z);
        const selected = state.selectedPoiId === poi.id;
        ctx.beginPath();
        ctx.arc(px, py, selected ? 7 : 5.5, 0, Math.PI * 2);
        ctx.fillStyle = selected ? "#5be9b9" : "#f5a623";
        ctx.fill();
        ctx.strokeStyle = "#0e1014";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "500 10px Inter, system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(poi.name, px + 8, py + 3);
    }

    // Bind pointer handlers once
    if (!(canvas as any)._mapBound) {
        (canvas as any)._mapBound = true;
        const normFromEvent = (e: PointerEvent): [number, number] => {
            const rect = canvas.getBoundingClientRect();
            const nx = Math.max(-0.92, Math.min(0.92, ((e.clientX - rect.left) / rect.width) * 2 - 1));
            const nz = Math.max(-0.92, Math.min(0.92, ((e.clientY - rect.top) / rect.height) * 2 - 1));
            return [nx, nz];
        };

        canvas.addEventListener("pointerdown", e => {
            const [nx, nz] = normFromEvent(e);
            let hitPoi: MapPoi | null = null;
            let bestDist = 0.1;
            for (const p of (canvas as any)._currentMap.pois as MapPoi[]) {
                const d = Math.hypot(p.x - nx, p.z - nz);
                if (d < bestDist) { bestDist = d; hitPoi = p; }
            }
            if (hitPoi) {
                state.selectedPoiId = hitPoi.id;
                state.selectedRegionId = null;
                state.draggingPoiId = hitPoi.id;
                canvas.setPointerCapture(e.pointerId);
                onMutate();
                return;
            }
            let hitReg: MapRegion | null = null;
            for (const r of (canvas as any)._currentMap.regions as MapRegion[]) {
                if (Math.hypot(r.x - nx, r.z - nz) < r.radius) { hitReg = r; break; }
            }
            state.selectedRegionId = hitReg?.id ?? null;
            state.selectedPoiId = null;
            onMutate();
        });

        canvas.addEventListener("pointermove", e => {
            if (!state.draggingPoiId) return;
            const [nx, nz] = normFromEvent(e);
            const poi = ((canvas as any)._currentMap.pois as MapPoi[]).find(p => p.id === state.draggingPoiId);
            if (poi) {
                poi.x = nx;
                poi.z = nz;
                onMutate();
            }
        });

        canvas.addEventListener("pointerup", () => {
            state.draggingPoiId = null;
        });
    }
    (canvas as any)._currentMap = map;
}
