import type { MaterialPreset } from "../../mesha_materials";

export interface MaterialsViewState {
    selectedId: string;
    category: string;
    search: string;
}

export const MATERIAL_CATEGORIES = [
    "All",
    "Wood",
    "Metal",
    "Paint",
    "Fabric",
    "Stone",
    "Glass",
    "Glow",
    "Nature",
    "Custom",
] as const;

export function categoryOfMaterial(id: string): string {
    const prefix = id.split(".")[0];
    switch (prefix) {
        case "wood":
            return "Wood";
        case "metal":
        case "composite":
            return "Metal";
        case "paint":
        case "plastic":
        case "polymer":
        case "rubber":
        case "ceramic":
            return "Paint";
        case "fabric":
        case "cloth":
        case "leather":
        case "paper":
        case "canvas":
            return "Fabric";
        case "stone":
        case "masonry":
        case "roofing":
        case "asphalt":
        case "ground":
        case "soil":
        case "cork":
            return "Stone";
        case "glass":
        case "water":
            return "Glass";
        case "glow":
            return "Glow";
        case "leaf":
        case "grass":
        case "flower":
        case "bark":
        case "stem":
        case "fruit":
        case "scale":
        case "skin":
        case "lips":
        case "nails":
        case "hair":
        case "eye":
        case "iris":
            return "Nature";
        case "custom":
            return "Custom";
        default:
            return "Custom";
    }
}

export function rgbToHex(rgb: [number, number, number]): string {
    const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, "0");
    return `#${c(rgb[0])}${c(rgb[1])}${c(rgb[2])}`;
}

export function hexToRgb(hex: string): [number, number, number] {
    const clean = hex.replace("#", "");
    const n = parseInt(clean.length === 3 ? clean.split("").map(x => x + x).join("") : clean, 16);
    if (!Number.isFinite(n)) return [0.8, 0.8, 0.8];
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function hash2(x: number, y: number): number {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
}

/**
 * Renders a live 3D-lit procedural material sphere preview on a 2D canvas.
 * Mirrors the Mesha viewport shader's roughness, metallic, pattern, tint, and glass parameters.
 */
export function renderMaterialPreviewCanvas(canvas: HTMLCanvasElement, mat: MaterialPreset): void {
    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const sig = JSON.stringify([w, h, mat]);
    if ((canvas as HTMLCanvasElement & { _matSig?: string })._matSig === sig) return;
    (canvas as HTMLCanvasElement & { _matSig?: string })._matSig = sig;

    const img = ctx.createImageData(w, h);
    const data = img.data;

    const cx = w * 0.5;
    const cy = h * 0.5;
    const rad = Math.min(w, h) * 0.4;

    // Studio key & fill lights (matching mesha_shader.ts Studio preset)
    const klLen = Math.hypot(0.55, 0.8, 0.55);
    const kx = 0.55 / klLen, ky = 0.8 / klLen, kz = 0.55 / klLen;
    const flLen = Math.hypot(-0.6, 0.35, 0.25);
    const fx = -0.6 / flLen, fy = 0.35 / flLen, fz = 0.25 / flLen;

    const [br, bg, bb] = mat.color;
    const [tr, tg, tb] = mat.tint ?? mat.color;
    const rough = Math.max(0.03, Math.min(1, mat.roughness));
    const metal = Math.max(0, Math.min(1, mat.metallic));
    const trans = Math.max(0, Math.min(1, mat.transmission ?? 0));
    const clear = Math.max(0, Math.min(1, mat.clear ?? 0));
    const pat = mat.pattern;

    for (let py = 0; py < h; py++) {
        for (let px = 0; px < w; px++) {
            const idx = (py * w + px) * 4;

            // Subtle dark studio backdrop with optional checkerboard for transparent glass
            const checker = ((Math.floor(px / 10) + Math.floor(py / 10)) & 1) === 0;
            const bgLum = (trans > 0.05 || clear > 0.05) ? (checker ? 0.17 : 0.11) : 0.085;
            let outR = bgLum;
            let outG = bgLum + 0.008;
            let outB = bgLum + 0.02;

            const dx = (px - cx) / rad;
            const dy = -(py - cy) / rad;
            const r2 = dx * dx + dy * dy;

            if (r2 <= 1.0) {
                const nz = Math.sqrt(Math.max(0, 1 - r2));
                const nx = dx;
                const ny = dy;

                // Spherical UV for procedural patterns
                const u = Math.atan2(nx, nz) / (Math.PI * 2) + 0.5;
                const v = Math.asin(Math.max(-1, Math.min(1, ny))) / Math.PI + 0.5;

                let ar = br, ag = bg, ab = bb;
                let rMod = rough;

                if (pat === "wood") {
                    const ring = Math.sin((u * 14 + Math.sin(v * 9) * 0.6) * Math.PI);
                    const shade = 0.86 + ring * 0.14;
                    ar *= shade; ag *= shade; ab *= shade;
                } else if (pat === "brushed") {
                    const streak = hash2(0, Math.floor(py * 0.9)) * 0.14 - 0.07;
                    ar = Math.max(0, Math.min(1, ar + streak));
                    ag = Math.max(0, Math.min(1, ag + streak));
                    ab = Math.max(0, Math.min(1, ab + streak));
                } else if (pat === "fabric" || pat === "denim" || pat === "knit") {
                    const freq = pat === "knit" ? 24 : 36;
                    const wx = Math.sin(u * freq * Math.PI * 2);
                    const wy = Math.sin((pat === "denim" ? u + v : v) * freq * Math.PI * 2);
                    const weave = 0.9 + 0.1 * wx * wy;
                    ar *= weave; ag *= weave; ab *= weave;
                } else if (pat === "speckle") {
                    const n = hash2(Math.floor(px * 0.7), Math.floor(py * 0.7));
                    const d = n > 0.78 ? 0.84 : n < 0.18 ? 1.12 : 1.0;
                    ar *= d; ag *= d; ab *= d;
                } else if (pat === "bark" || pat === "birch") {
                    const ridge = Math.sin(u * 26 + hash2(Math.floor(u * 12), Math.floor(v * 8)) * 2.5);
                    const darkStripe = pat === "birch" && Math.sin(v * 22 + u * 3) > 0.86 ? 0.32 : 1.0;
                    const shade = (0.86 + ridge * 0.12) * darkStripe;
                    ar *= shade; ag *= shade; ab *= shade;
                } else if (pat === "corrugated" || pat === "rustyCorrugated") {
                    const rib = Math.sin(u * 24 * Math.PI);
                    const shade = 0.85 + rib * 0.15;
                    ar *= shade; ag *= shade; ab *= shade;
                    if (pat === "rustyCorrugated") {
                        const rn = hash2(Math.floor(px * 0.35), Math.floor(py * 0.35));
                        if (rn > 0.62) {
                            ar = ar * 0.55 + 0.45 * 0.55;
                            ag = ag * 0.55 + 0.45 * 0.25;
                            ab = ab * 0.55 + 0.45 * 0.14;
                            rMod = Math.max(rMod, 0.78);
                        }
                    }
                } else if (pat === "rust") {
                    const rn = hash2(Math.floor(px * 0.3), Math.floor(py * 0.3));
                    if (rn > 0.58) {
                        ar = ar * 0.5 + 0.5 * 0.54;
                        ag = ag * 0.5 + 0.5 * 0.24;
                        ab = ab * 0.5 + 0.5 * 0.13;
                        rMod = Math.max(rMod, 0.8);
                    }
                } else if (pat === "panels") {
                    const seam = Math.abs((u * 6) % 1 - 0.5) > 0.47 || Math.abs((v * 4) % 1 - 0.5) > 0.47;
                    if (seam) { ar *= 0.55; ag *= 0.55; ab *= 0.55; }
                } else if (pat === "scales") {
                    const sx = (u * 14) % 1 - 0.5;
                    const sy = (v * 10 + (Math.floor(u * 14) % 2) * 0.5) % 1 - 0.5;
                    const d = Math.hypot(sx, sy);
                    const shade = d > 0.45 ? 0.68 : 1.06;
                    ar *= shade; ag *= shade; ab *= shade;
                } else if (pat === "foliage" || pat === "skin" || pat === "hair") {
                    const mixT = Math.max(0, Math.min(1, v));
                    ar = ar * (1 - mixT) + tr * mixT;
                    ag = ag * (1 - mixT) + tg * mixT;
                    ab = ab * (1 - mixT) + tb * mixT;
                }

                if (pat === "glow") {
                    const rim = 1 - nz;
                    outR = Math.min(1, ar * (0.95 + 0.35 * (1 - rim)));
                    outG = Math.min(1, ag * (0.95 + 0.35 * (1 - rim)));
                    outB = Math.min(1, ab * (0.95 + 0.35 * (1 - rim)));
                } else {
                    const ndotl = Math.max(0, nx * kx + ny * ky + nz * kz);
                    const nfill = Math.max(0, nx * fx + ny * fy + nz * fz);
                    const sky = 0.22 + 0.18 * (ny * 0.5 + 0.5);

                    // Blinn-Phong half vector for key light (view dir = 0,0,1)
                    const hx = kx, hy = ky, hz = kz + 1;
                    const hLen = Math.hypot(hx, hy, hz) || 1;
                    const ndoth = Math.max(0, (nx * hx + ny * hy + nz * hz) / hLen);
                    const shininess = Math.max(4, Math.pow(1 - rMod, 2.6) * 180);
                    const spec = Math.pow(ndoth, shininess) * (0.25 + (1 - rMod) * 0.9);
                    const fresnel = Math.pow(1 - nz, 4) * (0.15 + 0.5 * (1 - rMod));

                    const diff = (1 - metal * 0.82) * (ndotl * 0.88 + nfill * 0.28 + sky);
                    const specR = metal * ar + (1 - metal) * 1.0;
                    const specG = metal * ag + (1 - metal) * 1.0;
                    const specB = metal * ab + (1 - metal) * 1.0;

                    let litR = ar * diff + specR * (spec + fresnel * 0.45);
                    let litG = ag * diff + specG * (spec + fresnel * 0.48);
                    let litB = ab * diff + specB * (spec + fresnel * 0.55);

                    // Glass / clear transparency blend over backdrop
                    const alpha = Math.max(0.18, 1 - clear * 0.72 - trans * 0.25 + fresnel * 0.6);
                    const aClamped = Math.max(0, Math.min(1, alpha));
                    outR = outR * (1 - aClamped) + litR * aClamped;
                    outG = outG * (1 - aClamped) + litG * aClamped;
                    outB = outB * (1 - aClamped) + litB * aClamped;
                }

                // Soft anti-aliased sphere edge
                const edge = Math.min(1, (1 - r2) * rad * 0.45);
                if (edge < 1) {
                    outR = bgLum * (1 - edge) + outR * edge;
                    outG = (bgLum + 0.008) * (1 - edge) + outG * edge;
                    outB = (bgLum + 0.02) * (1 - edge) + outB * edge;
                }
            }

            data[idx] = Math.max(0, Math.min(255, Math.round(outR * 255)));
            data[idx + 1] = Math.max(0, Math.min(255, Math.round(outG * 255)));
            data[idx + 2] = Math.max(0, Math.min(255, Math.round(outB * 255)));
            data[idx + 3] = 255;
        }
    }

    ctx.putImageData(img, 0, 0);
}
