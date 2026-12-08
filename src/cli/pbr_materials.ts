import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { deflateSync, inflateSync } from "node:zlib";
import type { MaterialPreset } from "../mesha/mesha_materials";
import type { GlbPbrMaterialInput } from "../shim/glb";

export interface PbrMaterialMapping {
    folder: string;
    tint?: boolean;
}

/**
 * Maps Mesha's built-in MaterialPreset IDs to PBR material folder names in `materials/`.
 * Exact material matches keep `tint: false` (pure basecolor.png); tinted variants multiply
 * `basecolor.png` by the preset's sRGB color via `baseColorFactor`.
 */
export const PRESET_TO_PBR_MATERIAL: Record<string, PbrMaterialMapping> = {
    "asphalt.cracked": { folder: "asphalt" },
    "asphalt.faded": { folder: "asphalt", tint: true },
    "masonry.buff": { folder: "brick-buff" },
    "masonry.brick": { folder: "brick-red" },
    "masonry.whitewash": { folder: "brick-whitewashed" },
    "masonry.concrete": { folder: "concrete" },
    "masonry.darkConcrete": { folder: "concrete", tint: true },
    "masonry.grimy": { folder: "concrete", tint: true },
    "masonry.fieldstone": { folder: "fieldstone" },
    "stone.moss": { folder: "fieldstone", tint: true },
    "stone.granite": { folder: "granite" },
    "stone.cobble": { folder: "granite" },
    "stone.ballast": { folder: "granite", tint: true },
    "stone.slate": { folder: "granite", tint: true },
    "grass.lawn": { folder: "grass-ground" },
    "stone.marble": { folder: "marble" },
    "grass.meadow": { folder: "meadow-ground" },
    "metal.corrugated": { folder: "metal-corrugated" },
    "metal.corrugatedRust": { folder: "metal-corrugated", tint: true },
    "metal.corrugatedRed": { folder: "metal-corrugated", tint: true },
    "metal.corrugatedGreen": { folder: "metal-corrugated", tint: true },
    "roofing.cedar": { folder: "roof-cedar" },
    "roofing.clay": { folder: "roof-clay" },
    "roofing.seam": { folder: "roof-standing-seam" },
    "stone.sandstone": { folder: "sandstone-blocks" },
    "stone.carved": { folder: "sandstone-blocks" },
    "stone.pale": { folder: "sandstone-blocks", tint: true },
    "soil": { folder: "soil" },
    "ground.ash": { folder: "soil", tint: true },
    "ground.mud": { folder: "soil", tint: true },
    "masonry.stucco": { folder: "stucco" },
    "masonry.plaster": { folder: "stucco" },
    "wood.cherry": { folder: "wood-cherry" },
    "wood.teak": { folder: "wood-cherry", tint: true },
    "wood.oak": { folder: "wood-oak" },
    "wood.ash": { folder: "wood-oak", tint: true },
    "wood.weathered": { folder: "wood-oak", tint: true },
    "wood.walnut": { folder: "wood-walnut" },
    "wood.ebony": { folder: "wood-walnut", tint: true },
    "wood.charred": { folder: "wood-walnut", tint: true },
    "wood.sleeper": { folder: "wood-walnut", tint: true },
    "metal.steel": { folder: "brushed-metal" },
    "metal.aluminum": { folder: "brushed-metal" },
    "metal.black": { folder: "brushed-metal", tint: true },
    "metal.brass": { folder: "brushed-metal", tint: true },
    "metal.copper": { folder: "brushed-metal", tint: true },
    "metal.gunmetal": { folder: "brushed-metal", tint: true },
    "metal.titanium": { folder: "brushed-metal", tint: true },
    "metal.zinc": { folder: "galvanized-metal" },
    "metal.rust": { folder: "rusted-metal" },
    "metal.rustDark": { folder: "rusted-metal", tint: true },
    "metal.rustRed": { folder: "rusted-metal", tint: true },
    "metal.rustYellow": { folder: "rusted-metal", tint: true },
    "composite.grey": { folder: "scifi-cladding" },
    "composite.slate": { folder: "scifi-cladding", tint: true },
    "composite.black": { folder: "scifi-cladding", tint: true },
    "composite.white": { folder: "scifi-cladding", tint: true },
    "composite.olive": { folder: "scifi-cladding", tint: true },
    "fabric.oatmeal": { folder: "woven-fabric" },
    "fabric.charcoal": { folder: "woven-fabric", tint: true },
    "fabric.navy": { folder: "woven-fabric", tint: true },
    "fabric.olive": { folder: "woven-fabric", tint: true },
    "fabric.rust": { folder: "woven-fabric", tint: true },
    "fabric.black": { folder: "woven-fabric", tint: true },
    "fabric.sky": { folder: "woven-fabric", tint: true },
    "fabric.white": { folder: "woven-fabric", tint: true },
    "cloth.ash": { folder: "woven-fabric", tint: true },
    "cloth.indigo": { folder: "woven-fabric", tint: true },
    "cloth.saffron": { folder: "woven-fabric", tint: true },
    "cloth.wine": { folder: "woven-fabric", tint: true },
    "rubber.floor": { folder: "ribbed-rubber" },
    "rubber.black": { folder: "ribbed-rubber", tint: true },
    "rubber.white": { folder: "ribbed-rubber", tint: true },
    "leather.brown": { folder: "grained-leather" },
    "leather.tan": { folder: "grained-leather", tint: true },
    "leather.black": { folder: "grained-leather", tint: true },
    "leather.white": { folder: "grained-leather", tint: true },
    "solar.cell": { folder: "solar-panel-cells" },
};

const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        t[n] = c >>> 0;
    }
    return t;
})();

function crc32(bytes: Uint8Array): number {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
    const out = new Uint8Array(12 + data.length);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, data.length, false);
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(data, 8);
    dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)), false);
    return out;
}

function paethPredictor(a: number, b: number, c: number): number {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    if (pa <= pb && pa <= pc) return a;
    if (pb <= pc) return b;
    return c;
}

interface DecodedPngChannel {
    width: number;
    height: number;
    red: Uint8Array;
}

/** Decodes an 8-bit PNG (grayscale, GA, RGB, or RGBA) and returns its red/gray channel. */
function decodePngRedChannel(bytes: Uint8Array): DecodedPngChannel {
    if (bytes.length < 33 || bytes[0] !== 137 || bytes[1] !== 80 || bytes[2] !== 78 || bytes[3] !== 71) {
        throw new Error("Invalid PNG signature");
    }
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let offset = 8;
    let width = 0;
    let height = 0;
    let bitDepth = 0;
    let colorType = 0;
    const idatChunks: Uint8Array[] = [];

    while (offset + 8 <= bytes.length) {
        const len = dv.getUint32(offset, false);
        const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]);
        const dataStart = offset + 8;
        const dataEnd = dataStart + len;
        if (type === "IHDR") {
            width = dv.getUint32(dataStart, false);
            height = dv.getUint32(dataStart + 4, false);
            bitDepth = bytes[dataStart + 8];
            colorType = bytes[dataStart + 9];
            if (bitDepth !== 8) {
                throw new Error(`Unsupported PNG bit depth ${bitDepth} (expected 8)`);
            }
        } else if (type === "IDAT") {
            idatChunks.push(bytes.subarray(dataStart, dataEnd));
        } else if (type === "IEND") {
            break;
        }
        offset = dataEnd + 4;
    }

    const bpp = colorType === 0 ? 1 : colorType === 2 ? 3 : colorType === 4 ? 2 : colorType === 6 ? 4 : 0;
    if (!bpp) throw new Error(`Unsupported PNG color type ${colorType}`);

    const totalIdat = idatChunks.reduce((s, c) => s + c.length, 0);
    const compressed = new Uint8Array(totalIdat);
    let pos = 0;
    for (const c of idatChunks) {
        compressed.set(c, pos);
        pos += c.length;
    }

    const raw = inflateSync(compressed);
    const stride = width * bpp;
    const prevRow = new Uint8Array(stride);
    const curRow = new Uint8Array(stride);
    const red = new Uint8Array(width * height);

    for (let y = 0; y < height; y++) {
        const rowOff = y * (1 + stride);
        const filter = raw[rowOff];
        for (let i = 0; i < stride; i++) {
            const x = raw[rowOff + 1 + i];
            const a = i >= bpp ? curRow[i - bpp] : 0;
            const b = prevRow[i];
            const c = i >= bpp ? prevRow[i - bpp] : 0;
            let val: number;
            switch (filter) {
                case 0: val = x; break;
                case 1: val = (x + a) & 0xff; break;
                case 2: val = (x + b) & 0xff; break;
                case 3: val = (x + ((a + b) >> 1)) & 0xff; break;
                case 4: val = (x + paethPredictor(a, b, c)) & 0xff; break;
                default: throw new Error(`Unsupported PNG filter ${filter}`);
            }
            curRow[i] = val;
        }
        for (let x = 0; x < width; x++) {
            red[y * width + x] = curRow[x * bpp];
        }
        prevRow.set(curRow);
    }

    return { width, height, red };
}

/** Encodes an 8-bit RGB PNG from packed RGB bytes. */
function encodePngRgb(rgb: Uint8Array, width: number, height: number): Uint8Array {
    const stride = width * 3;
    const raw = new Uint8Array(height * (1 + stride));
    for (let y = 0; y < height; y++) {
        const rowStart = y * (1 + stride);
        raw[rowStart] = 0; // filter None
        raw.set(rgb.subarray(y * stride, (y + 1) * stride), rowStart + 1);
    }
    const compressed = deflateSync(raw, { level: 6 });

    const ihdr = new Uint8Array(13);
    const idv = new DataView(ihdr.buffer);
    idv.setUint32(0, width, false);
    idv.setUint32(4, height, false);
    ihdr[8] = 8; // bit depth
    ihdr[9] = 2; // RGB

    const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const c1 = pngChunk("IHDR", ihdr);
    const c2 = pngChunk("IDAT", compressed);
    const c3 = pngChunk("IEND", new Uint8Array(0));
    const png = new Uint8Array(sig.length + c1.length + c2.length + c3.length);
    let o = 0;
    for (const part of [sig, c1, c2, c3]) {
        png.set(part, o);
        o += part.length;
    }
    return png;
}

/** Packs roughness (G channel) and metallic (B channel) into a glTF 2.0 metallicRoughnessTexture PNG. */
function packMetallicRoughnessPng(roughnessBytes: Uint8Array | null, metallicBytes: Uint8Array | null): Uint8Array | undefined {
    if (!roughnessBytes && !metallicBytes) return undefined;
    const rDecoded = roughnessBytes ? decodePngRedChannel(roughnessBytes) : null;
    const mDecoded = metallicBytes ? decodePngRedChannel(metallicBytes) : null;
    const width = rDecoded?.width ?? mDecoded!.width;
    const height = rDecoded?.height ?? mDecoded!.height;
    const count = width * height;
    const rgb = new Uint8Array(count * 3);

    const rSameSize = rDecoded && rDecoded.width === width && rDecoded.height === height;
    const mSameSize = mDecoded && mDecoded.width === width && mDecoded.height === height;

    for (let i = 0; i < count; i++) {
        const o = i * 3;
        rgb[o] = 0;
        rgb[o + 1] = rSameSize ? rDecoded!.red[i] : 255;
        rgb[o + 2] = mSameSize ? mDecoded!.red[i] : 0;
    }
    return encodePngRgb(rgb, width, height);
}

export function defaultMaterialsDir(): string {
    return resolve(process.cwd(), "materials");
}

export function listPbrMaterials(materialsDir = defaultMaterialsDir()): string[] {
    if (!existsSync(materialsDir)) return [];
    return readdirSync(materialsDir)
        .filter(name => {
            const full = join(materialsDir, name);
            return statSync(full).isDirectory() && existsSync(join(full, "basecolor.png"));
        })
        .sort();
}

export interface LoadedPbrSet {
    folder: string;
    baseColorPng?: Uint8Array;
    normalPng?: Uint8Array;
    metallicRoughnessPng?: Uint8Array;
    heightPng?: Uint8Array;
}

export class PbrMaterialCache {
    readonly dir: string;
    readonly available: Set<string>;
    private sets = new Map<string, LoadedPbrSet>();

    constructor(materialsDir = defaultMaterialsDir()) {
        this.dir = resolve(materialsDir);
        this.available = new Set(listPbrMaterials(this.dir));
    }

    resolveFolder(spec: string): string | undefined {
        const clean = spec.trim();
        if (!clean || clean === "none" || clean === "flat") return undefined;
        if (this.available.has(clean)) return clean;
        const mapped = PRESET_TO_PBR_MATERIAL[clean]?.folder;
        if (mapped && this.available.has(mapped)) return mapped;
        return undefined;
    }

    loadSet(folder: string, includeHeight = true): LoadedPbrSet {
        const cacheKey = `${folder}:${includeHeight ? 1 : 0}`;
        const existing = this.sets.get(cacheKey);
        if (existing) return existing;

        const dir = join(this.dir, folder);
        if (!existsSync(dir)) {
            throw new Error(`PBR material folder "${folder}" not found in "${this.dir}".`);
        }

        const readOpt = (file: string): Uint8Array | undefined => {
            const p = join(dir, file);
            return existsSync(p) ? new Uint8Array(readFileSync(p)) : undefined;
        };

        const baseColorPng = readOpt("basecolor.png");
        const normalPng = readOpt("normal.png");
        const roughnessPng = readOpt("roughness.png") ?? null;
        const metallicPng = readOpt("metallic.png") ?? null;
        const metallicRoughnessPng = packMetallicRoughnessPng(roughnessPng, metallicPng);
        const heightPng = includeHeight ? readOpt("height.png") : undefined;

        const loaded: LoadedPbrSet = { folder, baseColorPng, normalPng, metallicRoughnessPng, heightPng };
        this.sets.set(cacheKey, loaded);
        return loaded;
    }
}

export interface ResolvePbrOptions {
    autoPbr?: boolean;
    explicitMaterials?: Record<string, string>;
    includeHeight?: boolean;
    cache?: PbrMaterialCache;
}

export function resolvePartPbrMaterial(
    region: string,
    preset: MaterialPreset,
    opts: ResolvePbrOptions,
): GlbPbrMaterialInput | undefined {
    const cache = opts.cache;
    const explicit = opts.explicitMaterials?.[region] ?? opts.explicitMaterials?.["*"];

    if (explicit === "none" || explicit === "flat") {
        return flatPbrFromPreset(preset);
    }

    let folder: string | undefined;
    let applyTint = false;

    if (explicit && cache) {
        folder = cache.resolveFolder(explicit);
        if (!folder) {
            const avail = [...cache.available].join(", ") || "none";
            throw new Error(`Unknown PBR material "${explicit}" for region "${region}". Available in ${cache.dir}: ${avail}`);
        }
    } else if (opts.autoPbr && cache) {
        const mapped = PRESET_TO_PBR_MATERIAL[preset.id];
        if (mapped && cache.available.has(mapped.folder)) {
            folder = mapped.folder;
            applyTint = Boolean(mapped.tint);
        }
    }

    if (folder && cache) {
        const set = cache.loadSet(folder, opts.includeHeight ?? true);
        return {
            name: `${region}_${folder}`,
            materialId: folder,
            baseColorPng: set.baseColorPng,
            normalPng: set.normalPng,
            metallicRoughnessPng: set.metallicRoughnessPng,
            heightPng: set.heightPng,
            baseColorFactor: applyTint ? [preset.color[0], preset.color[1], preset.color[2], 1] : [1, 1, 1, 1],
            metallicFactor: set.metallicRoughnessPng ? 1.0 : preset.metallic,
            roughnessFactor: set.metallicRoughnessPng ? 1.0 : preset.roughness,
            ...(preset.transmission ? { alphaMode: "BLEND" as const } : {}),
            ...(preset.pattern === "glow" ? { emissiveFactor: preset.color } : {}),
        };
    }

    if (opts.autoPbr || opts.explicitMaterials) {
        return flatPbrFromPreset(preset);
    }

    return undefined;
}

function flatPbrFromPreset(preset: MaterialPreset): GlbPbrMaterialInput {
    const isGlass = Boolean(preset.transmission || preset.clear);
    const alpha = preset.clear ? 1 - preset.clear * 0.75 : preset.transmission ? 1 - preset.transmission * 0.65 : 1;
    return {
        name: preset.id,
        baseColorFactor: [1, 1, 1, alpha],
        metallicFactor: preset.metallic,
        roughnessFactor: preset.roughness,
        ...(isGlass ? { alphaMode: "BLEND" as const } : {}),
        ...(preset.pattern === "glow" ? { emissiveFactor: preset.color } : {}),
    };
}
