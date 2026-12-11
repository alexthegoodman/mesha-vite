import type { CountryProfile } from "./countries";
import { WORLD_HEADLINES, type WorldHeadline } from "./headlines";

const MIN_ZOOM = 1.0;
const MAX_ZOOM = 24.0;

// Simplified geographic [lon, lat] polygons for all major continents & islands
const CONTINENT_POLYGONS: Array<Array<[number, number]>> = [
    // North America + Central America
    [
        [-168, 66], [-162, 70], [-140, 70], [-125, 71], [-110, 74], [-95, 74],
        [-80, 72], [-66, 66], [-56, 52], [-64, 44], [-70, 42], [-76, 35],
        [-81, 25], [-83, 30], [-90, 29], [-97, 26], [-96, 19], [-88, 21],
        [-84, 15], [-79, 9], [-83, 8], [-88, 13], [-94, 15], [-105, 20],
        [-112, 24], [-117, 32], [-122, 37], [-124, 48], [-135, 58], [-152, 60],
        [-162, 55], [-166, 60],
    ],
    // Greenland
    [
        [-52, 60], [-42, 60], [-32, 68], [-20, 76], [-28, 82], [-50, 82],
        [-68, 77], [-56, 68],
    ],
    // South America
    [
        [-78, 9], [-72, 11], [-62, 10], [-50, 1], [-35, -6], [-38, -14],
        [-41, -22], [-48, -26], [-53, -34], [-62, -41], [-66, -50], [-69, -55],
        [-74, -52], [-74, -42], [-71, -30], [-71, -18], [-77, -12], [-81, -5],
    ],
    // Europe (Mainland + Scandinavia)
    [
        [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [8, 54], [10, 58],
        [5, 61], [12, 66], [20, 70], [30, 70], [42, 67], [58, 68], [60, 56],
        [48, 46], [38, 45], [30, 46], [28, 41], [23, 38], [19, 40], [16, 38],
        [12, 42], [9, 44], [4, 43], [0, 39], [-5, 36],
    ],
    // UK & Ireland
    [
        [-6, 50], [1, 51], [0, 54], [-3, 58], [-6, 57], [-5, 53],
    ],
    // Africa
    [
        [-17, 15], [-13, 28], [-6, 36], [10, 37], [12, 33], [24, 32], [32, 31],
        [40, 20], [43, 12], [51, 12], [45, 2], [40, -10], [35, -24], [28, -33],
        [18, -35], [14, -22], [12, -12], [9, 4], [2, 6], [-8, 5], [-15, 11],
    ],
    // Madagascar
    [
        [49, -12], [50, -18], [47, -25], [44, -24], [45, -16],
    ],
    // Asia + Middle East + India + SE Asia
    [
        [28, 41], [36, 37], [34, 31], [43, 13], [56, 22], [59, 25], [67, 25],
        [72, 20], [77, 8], [81, 16], [89, 22], [96, 16], [100, 13], [104, 2],
        [105, 10], [109, 14], [108, 21], [116, 23], [122, 31], [120, 38],
        [126, 37], [129, 35], [129, 41], [136, 44], [141, 52], [156, 52],
        [162, 60], [176, 65], [170, 69], [140, 72], [105, 76], [80, 72],
        [60, 69], [58, 55], [48, 46], [38, 45],
    ],
    // Japan
    [
        [130, 32], [135, 34], [140, 36], [141, 41], [145, 44], [140, 44],
        [137, 37], [131, 34],
    ],
    // Indonesia (Sumatra + Java + Borneo)
    [
        [96, 5], [104, 0], [106, -6], [114, -8], [105, -7], [98, 1],
    ],
    [
        [109, 2], [117, 5], [118, -3], [112, -3],
    ],
    // Australia
    [
        [114, -22], [122, -17], [131, -12], [136, -15], [142, -11], [148, -19],
        [153, -27], [150, -36], [142, -38], [132, -32], [122, -34], [115, -34],
        [113, -26],
    ],
    // New Zealand
    [
        [173, -35], [178, -38], [174, -43], [167, -46], [170, -41],
    ],
];

const THERMAL_HUBS: Array<{ name: string; lat: number; lon: number; heat: number }> = [
    { name: "Washington D.C.", lat: 38.9072, lon: -77.0369, heat: 0.9 },
    { name: "New York", lat: 40.7128, lon: -74.006, heat: 0.85 },
    { name: "London", lat: 51.5072, lon: -0.1276, heat: 0.82 },
    { name: "Paris", lat: 48.8566, lon: 2.3522, heat: 0.78 },
    { name: "Berlin", lat: 52.52, lon: 13.405, heat: 0.74 },
    { name: "Kyiv", lat: 50.4501, lon: 30.5234, heat: 0.88 },
    { name: "Moscow", lat: 55.7558, lon: 37.6173, heat: 0.8 },
    { name: "Riyadh", lat: 24.7136, lon: 46.6753, heat: 0.76 },
    { name: "New Delhi", lat: 28.6139, lon: 77.209, heat: 0.86 },
    { name: "Beijing", lat: 39.9042, lon: 116.4074, heat: 0.92 },
    { name: "Seoul", lat: 37.5665, lon: 126.978, heat: 0.8 },
    { name: "Singapore", lat: 1.3521, lon: 103.8198, heat: 0.78 },
    { name: "Brasília", lat: -15.7975, lon: -47.8919, heat: 0.7 },
    { name: "Sydney", lat: -33.8688, lon: 151.2093, heat: 0.72 },
];

export interface WorldMapController {
    resize: () => void;
    focusOn: (lat: number, lon: number, zoom?: number) => void;
    setHeadlines: (headlines: WorldHeadline[]) => void;
    setCountries: (countries: CountryProfile[], onSelect?: (country: CountryProfile) => void) => void;
}

export function initWorldMap(
    canvas: HTMLCanvasElement,
    coordsLabel: HTMLElement,
    headlineListEl: HTMLElement,
    selectedHeadlineEl: HTMLElement,
    zoomInBtn: HTMLButtonElement,
    zoomOutBtn: HTMLButtonElement,
    resetBtn: HTMLButtonElement,
): WorldMapController {
    let zoom = 1.35;
    let centerLat = 18;
    let centerLon = 5;
    let activeHeadlines: WorldHeadline[] = [...WORLD_HEADLINES];
    let selectedHeadline: WorldHeadline | null = activeHeadlines[0] ?? null;
    let countries: CountryProfile[] = [];
    let selectedCountryId: string | null = null;
    let onCountrySelect: ((country: CountryProfile) => void) | undefined;

    const resize = () => {
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            canvas.width = Math.floor(rect.width * window.devicePixelRatio);
            canvas.height = Math.floor(rect.height * window.devicePixelRatio);
            render();
        }
    };

    const project = (
        lon: number,
        lat: number,
        w: number,
        h: number,
        pxPerDeg: number,
        lonOffset = 0,
    ): [number, number] => {
        const x = w / 2 + (lon + lonOffset - centerLon) * pxPerDeg;
        const y = h / 2 - (lat - centerLat) * pxPerDeg * 1.15;
        return [x, y];
    };

    const unproject = (
        screenX: number,
        screenY: number,
        w: number,
        h: number,
        pxPerDeg: number,
    ): [number, number] => {
        const lon = centerLon + (screenX - w / 2) / pxPerDeg;
        const lat = centerLat - (screenY - h / 2) / (pxPerDeg * 1.15);
        return [
            ((((lon + 180) % 360) + 360) % 360) - 180,
            Math.max(-85, Math.min(85, lat)),
        ];
    };

    const drawThermalGlow = (
        ctx: CanvasRenderingContext2D,
        x: number,
        y: number,
        radius: number,
        heat: number,
    ) => {
        const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
        grad.addColorStop(0, `rgba(254, 249, 195, ${0.9 * heat})`);
        grad.addColorStop(0.22, `rgba(251, 146, 60, ${0.78 * heat})`);
        grad.addColorStop(0.5, `rgba(220, 38, 38, ${0.46 * heat})`);
        grad.addColorStop(0.78, `rgba(147, 51, 234, ${0.24 * heat})`);
        grad.addColorStop(1, "rgba(15, 23, 42, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
    };

    const render = () => {
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const w = canvas.width;
        const h = canvas.height;
        const dpr = window.devicePixelRatio || 1;
        const pxPerDeg = (Math.min(w, h * 1.45) / 360) * zoom;

        // Deep thermal ocean void
        ctx.fillStyle = "#030712";
        ctx.fillRect(0, 0, w, h);

        // Graticule grid
        const step = zoom >= 6 ? 5 : zoom >= 2.5 ? 15 : 30;
        ctx.strokeStyle = "rgba(34, 211, 238, 0.11)";
        ctx.lineWidth = 1;
        for (let lon = -360; lon <= 360; lon += step) {
            const [gx] = project(lon, 0, w, h, pxPerDeg);
            if (gx < -2 || gx > w + 2) continue;
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, h);
            ctx.stroke();
        }
        for (let lat = -75; lat <= 75; lat += step) {
            const [, gy] = project(0, lat, w, h, pxPerDeg);
            if (gy < -2 || gy > h + 2) continue;
            ctx.strokeStyle = lat === 0 ? "rgba(56, 189, 248, 0.28)" : "rgba(34, 211, 238, 0.11)";
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(w, gy);
            ctx.stroke();
        }

        // Draw continents across wrapped longitudes (-360, 0, +360)
        for (const lonWrap of [-360, 0, 360]) {
            ctx.fillStyle = "#0a192f";
            ctx.strokeStyle = "rgba(56, 189, 248, 0.72)";
            ctx.lineWidth = Math.max(1, 1.3 * dpr);

            for (const poly of CONTINENT_POLYGONS) {
                ctx.beginPath();
                poly.forEach(([lon, lat], idx) => {
                    const [x, y] = project(lon, lat, w, h, pxPerDeg, lonWrap);
                    if (idx === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                });
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }

            // Thermal signatures for strategic hubs
            for (const hub of THERMAL_HUBS) {
                const [hx, hy] = project(hub.lon, hub.lat, w, h, pxPerDeg, lonWrap);
                if (hx < -80 || hx > w + 80 || hy < -80 || hy > h + 80) continue;
                drawThermalGlow(ctx, hx, hy, (18 + zoom * 2.2) * dpr, hub.heat * 0.65);

                if (zoom >= 2.2) {
                    ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
                    ctx.font = `${Math.round(10.5 * dpr)}px monospace`;
                    ctx.fillText(hub.name.toUpperCase(), hx + 7 * dpr, hy + 3 * dpr);
                }
            }

            // Thermal signatures + tactical pins for World Headlines
            for (const hl of activeHeadlines) {
                const [px, py] = project(hl.lon, hl.lat, w, h, pxPerDeg, lonWrap);
                if (px < -80 || px > w + 80 || py < -80 || py > h + 80) continue;

                const isSelected = selectedHeadline?.id === hl.id;
                const intensity = hl.severity === "FLASH" ? 1.0 : hl.severity === "URGENT" ? 0.9 : 0.75;
                drawThermalGlow(ctx, px, py, (28 + zoom * 3.0) * dpr, intensity);

                // Tactical crosshair ring
                ctx.strokeStyle = isSelected ? "#fde047" : "#fb923c";
                ctx.lineWidth = (isSelected ? 2 : 1.2) * dpr;
                ctx.beginPath();
                ctx.arc(px, py, (isSelected ? 12 : 8) * dpr, 0, Math.PI * 2);
                ctx.stroke();

                ctx.fillStyle = hl.severity === "FLASH" ? "#fef08a" : "#ffffff";
                ctx.beginPath();
                ctx.arc(px, py, 3.2 * dpr, 0, Math.PI * 2);
                ctx.fill();

                if (zoom >= 1.5 || isSelected) {
                    ctx.fillStyle = isSelected ? "#fde047" : "#93c5fd";
                    ctx.font = `bold ${Math.round(11 * dpr)}px sans-serif`;
                    ctx.fillText(hl.region, px + 14 * dpr, py + 4 * dpr);
                }
            }

            // Interactive Country Markers
            for (const c of countries) {
                const [cx, cy] = project(c.lon, c.lat, w, h, pxPerDeg, lonWrap);
                if (cx < -60 || cx > w + 60 || cy < -60 || cy > h + 60) continue;

                const isSel = selectedCountryId === c.id;
                const color =
                    c.status === "occupied"
                        ? "#c084fc"
                        : c.status === "contested"
                          ? "#ef4444"
                          : c.status === "allied"
                            ? "#22c55e"
                            : c.status === "sanctioned"
                              ? "#f59e0b"
                              : "#38bdf8";

                ctx.fillStyle = color;
                ctx.beginPath();
                ctx.arc(cx, cy, (isSel ? 7 : 5) * dpr, 0, Math.PI * 2);
                ctx.fill();

                ctx.strokeStyle = isSel ? "#ffffff" : "rgba(15, 23, 42, 0.9)";
                ctx.lineWidth = (isSel ? 2.2 : 1.2) * dpr;
                ctx.stroke();

                ctx.fillStyle = isSel ? "#ffffff" : "#e2e8f0";
                ctx.font = `bold ${Math.round(10 * dpr)}px sans-serif`;
                ctx.fillText(c.name.toUpperCase(), cx + 9 * dpr, cy + 3 * dpr);
            }
        }
    };

    const focusOn = (lat: number, lon: number, targetZoom?: number) => {
        centerLat = Math.max(-82, Math.min(82, lat));
        centerLon = ((((lon + 180) % 360) + 360) % 360) - 180;
        if (targetZoom !== undefined) {
            zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, targetZoom));
        }
        coordsLabel.textContent = `Lat ${centerLat.toFixed(2)}°, Lon ${centerLon.toFixed(2)}° · ${zoom.toFixed(1)}x`;
        render();
    };

    const renderSelectedCard = () => {
        if (!selectedHeadline) {
            selectedHeadlineEl.innerHTML = "";
            return;
        }
        selectedHeadlineEl.innerHTML = `
            <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;color:#facc15;">
                ${selectedHeadline.severity} · ${selectedHeadline.region}
            </div>
            <div style="font-size:13px;font-weight:700;margin:4px 0;">${selectedHeadline.title}</div>
            <div style="font-size:12px;color:#cbd5e1;line-height:1.4;">${selectedHeadline.summary}</div>
        `;
    };

    const renderHeadlineList = () => {
        headlineListEl.innerHTML = "";
        for (const hl of activeHeadlines) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "map-headline-btn";
            btn.innerHTML = `
                <div class="map-hl-meta">${hl.severity} · ${hl.region}</div>
                <div class="map-hl-title">${hl.title}</div>
            `;
            btn.addEventListener("click", () => {
                selectedHeadline = hl;
                renderSelectedCard();
                focusOn(hl.lat, hl.lon, 4.5);
            });
            headlineListEl.appendChild(btn);
        }
        renderSelectedCard();
    };

    const setHeadlines = (next: WorldHeadline[]) => {
        activeHeadlines = next.length > 0 ? [...next] : [...WORLD_HEADLINES];
        selectedHeadline = activeHeadlines[0] ?? null;
        renderHeadlineList();
        render();
    };

    const setCountries = (next: CountryProfile[], onSelect?: (country: CountryProfile) => void) => {
        countries = next;
        if (onSelect) onCountrySelect = onSelect;
        render();
    };

    renderHeadlineList();

    // Pan, click-pin, & cursor lat/lon tracking
    let dragging = false;
    let movedDist = 0;
    let lastClientX = 0;
    let lastClientY = 0;

    canvas.addEventListener("pointerdown", (e) => {
        dragging = true;
        movedDist = 0;
        lastClientX = e.clientX;
        lastClientY = e.clientY;
        canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener("pointermove", (e) => {
        const dpr = window.devicePixelRatio || 1;
        const w = canvas.width;
        const h = canvas.height;
        const pxPerDeg = (Math.min(w, h * 1.45) / 360) * zoom;

        if (dragging) {
            const dx = (e.clientX - lastClientX) * dpr;
            const dy = (e.clientY - lastClientY) * dpr;
            movedDist += Math.hypot(dx, dy);
            lastClientX = e.clientX;
            lastClientY = e.clientY;

            centerLon = ((((centerLon - dx / pxPerDeg + 180) % 360) + 360) % 360) - 180;
            centerLat = Math.max(-82, Math.min(82, centerLat + dy / (pxPerDeg * 1.15)));
            render();
        }

        const rect = canvas.getBoundingClientRect();
        const sx = (e.clientX - rect.left) * dpr;
        const sy = (e.clientY - rect.top) * dpr;
        const [cLon, cLat] = unproject(sx, sy, w, h, pxPerDeg);
        coordsLabel.textContent = `Lat ${cLat.toFixed(2)}°, Lon ${cLon.toFixed(2)}° · ${zoom.toFixed(1)}x`;
    });

    canvas.addEventListener("pointerup", (e) => {
        dragging = false;
        canvas.releasePointerCapture(e.pointerId);

        // Select nearest headline pin if it was a click (not a drag)
        if (movedDist < 6) {
            const dpr = window.devicePixelRatio || 1;
            const rect = canvas.getBoundingClientRect();
            const sx = (e.clientX - rect.left) * dpr;
            const sy = (e.clientY - rect.top) * dpr;
            const w = canvas.width;
            const h = canvas.height;
            const pxPerDeg = (Math.min(w, h * 1.45) / 360) * zoom;

            for (const c of countries) {
                for (const lonWrap of [-360, 0, 360]) {
                    const [cx, cy] = project(c.lon, c.lat, w, h, pxPerDeg, lonWrap);
                    if (Math.hypot(sx - cx, sy - cy) < 18 * dpr) {
                        selectedCountryId = c.id;
                        render();
                        onCountrySelect?.(c);
                        return;
                    }
                }
            }

            for (const hl of activeHeadlines) {
                for (const lonWrap of [-360, 0, 360]) {
                    const [px, py] = project(hl.lon, hl.lat, w, h, pxPerDeg, lonWrap);
                    if (Math.hypot(sx - px, sy - py) < 20 * dpr) {
                        selectedHeadline = hl;
                        renderSelectedCard();
                        render();
                        return;
                    }
                }
            }
        }
    });

    canvas.addEventListener(
        "wheel",
        (e) => {
            e.preventDefault();
            const dpr = window.devicePixelRatio || 1;
            const rect = canvas.getBoundingClientRect();
            const sx = (e.clientX - rect.left) * dpr;
            const sy = (e.clientY - rect.top) * dpr;
            const w = canvas.width;
            const h = canvas.height;
            const oldPxPerDeg = (Math.min(w, h * 1.45) / 360) * zoom;
            const [cursorLon, cursorLat] = unproject(sx, sy, w, h, oldPxPerDeg);

            const factor = e.deltaY < 0 ? 1.22 : 1 / 1.22;
            zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom * factor));
            const newPxPerDeg = (Math.min(w, h * 1.45) / 360) * zoom;

            centerLon = ((((cursorLon - (sx - w / 2) / newPxPerDeg + 180) % 360) + 360) % 360) - 180;
            centerLat = Math.max(-82, Math.min(82, cursorLat + (sy - h / 2) / (newPxPerDeg * 1.15)));
            coordsLabel.textContent = `Lat ${cursorLat.toFixed(2)}°, Lon ${cursorLon.toFixed(2)}° · ${zoom.toFixed(1)}x`;
            render();
        },
        { passive: false },
    );

    zoomInBtn.addEventListener("click", () => focusOn(centerLat, centerLon, zoom * 1.5));
    zoomOutBtn.addEventListener("click", () => focusOn(centerLat, centerLon, zoom / 1.5));
    resetBtn.addEventListener("click", () => focusOn(18, 5, 1.35));

    return { resize, focusOn, setHeadlines, setCountries };
}
