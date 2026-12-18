import type { ScaffoldModuleDef } from "../../types";

export const ASSET_MODULES: ScaffoldModuleDef[] = [
    {
        id: "glb-loader",
        category: "Assets & Loaders",
        description: "Zero-dependency binary .glb parser for Mesha-exported models.",
        dependencies: [],
        publicApi: ["parseGlb(buffer: ArrayBuffer)", "loadGlb(url: string)", "normalizeGlb(glb, options?)"],
        uniforms: [],
        files: [
            {
                path: "src/modules/glb-loader.ts",
                content: `export interface ParsedGlbPrimitive {
    positions: Float32Array;
    normals: Float32Array | null;
    uvs: Float32Array | null;
    indices: Uint16Array | Uint32Array | null;
}

export interface ParsedGlb {
    json: Record<string, unknown>;
    primitives: ParsedGlbPrimitive[];
}

export function parseGlb(buffer: ArrayBuffer): ParsedGlb {
    const dv = new DataView(buffer);
    if (dv.getUint32(0, true) !== 0x46546c67) {
        throw new Error("Invalid GLB magic header");
    }

    let offset = 12;
    let json: Record<string, unknown> | null = null;
    let bin: Uint8Array | null = null;

    while (offset < buffer.byteLength) {
        const chunkLen = dv.getUint32(offset, true);
        const chunkType = dv.getUint32(offset + 4, true);
        const chunkStart = offset + 8;
        if (chunkType === 0x4e4f534a) {
            const text = new TextDecoder().decode(new Uint8Array(buffer, chunkStart, chunkLen));
            json = JSON.parse(text) as Record<string, unknown>;
        } else if (chunkType === 0x004e4942) {
            bin = new Uint8Array(buffer, chunkStart, chunkLen);
        }
        offset = chunkStart + chunkLen;
    }

    if (!json || !bin) {
        throw new Error("GLB missing JSON or BIN chunk");
    }

    const accessors = (json.accessors ?? []) as Array<{
        bufferView?: number;
        byteOffset?: number;
        componentType: number;
        count: number;
        type: string;
    }>;
    const bufferViews = (json.bufferViews ?? []) as Array<{
        byteOffset?: number;
        byteLength: number;
    }>;
    const meshes = (json.meshes ?? []) as Array<{
        primitives: Array<{ attributes: Record<string, number>; indices?: number }>;
    }>;

    const readAccessor = (idx: number) => {
        const acc = accessors[idx];
        const bv = bufferViews[acc.bufferView ?? 0];
        const byteOffset = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0) + bin!.byteOffset;
        const comps = acc.type === "VEC3" ? 3 : acc.type === "VEC2" ? 2 : acc.type === "VEC4" ? 4 : 1;
        const len = acc.count * comps;
        if (acc.componentType === 5126) return new Float32Array(bin!.buffer, byteOffset, len);
        if (acc.componentType === 5123) return new Uint16Array(bin!.buffer, byteOffset, len);
        if (acc.componentType === 5125) return new Uint32Array(bin!.buffer, byteOffset, len);
        throw new Error(\`Unsupported GLB componentType: \${acc.componentType}\`);
    };

    const primitives: ParsedGlbPrimitive[] = [];
    for (const mesh of meshes) {
        for (const prim of mesh.primitives) {
            const pos = readAccessor(prim.attributes.POSITION) as Float32Array;
            const norm = prim.attributes.NORMAL !== undefined ? (readAccessor(prim.attributes.NORMAL) as Float32Array) : null;
            const uv = prim.attributes.TEXCOORD_0 !== undefined ? (readAccessor(prim.attributes.TEXCOORD_0) as Float32Array) : null;
            const indices = prim.indices !== undefined ? (readAccessor(prim.indices) as Uint16Array | Uint32Array) : null;
            primitives.push({ positions: pos, normals: norm, uvs: uv, indices });
        }
    }

    return { json, primitives };
}

export async function loadGlb(url: string): Promise<ParsedGlb> {
    const res = await fetch(url);
    if (!res.ok) throw new Error(\`Failed to fetch GLB '\${url}': \${res.status}\`);
    return parseGlb(await res.arrayBuffer());
}

export interface NormalizeGlbOptions {
    /** Target size for the reference axis (default 1.0). */
    targetSize?: number;
    /** "xz" normalizes by max(width, depth); "max" normalizes by max(width, height, depth); "y" by height. */
    fit?: "xz" | "max" | "y";
    /** Shift bottom of model to y = 0 (default true). */
    groundY?: boolean;
}

/** Centers a GLB on X/Z, optionally grounds minY to 0, and uniformly scales it to a predictable size. */
export function normalizeGlb(glb: ParsedGlb, options: NormalizeGlbOptions = {}): ParsedGlb {
    const targetSize = options.targetSize ?? 1.0;
    const fit = options.fit ?? "max";
    const groundY = options.groundY ?? true;

    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (const prim of glb.primitives) {
        const p = prim.positions;
        for (let i = 0; i + 2 < p.length; i += 3) {
            const x = p[i], y = p[i + 1], z = p[i + 2];
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            if (z < minZ) minZ = z;
            if (z > maxZ) maxZ = z;
        }
    }
    if (!Number.isFinite(minX)) return glb;

    const sx = maxX - minX;
    const sy = maxY - minY;
    const sz = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const ref = fit === "xz" ? Math.max(sx, sz) : fit === "y" ? sy : Math.max(sx, sy, sz);
    const scale = ref > 1e-6 ? targetSize / ref : 1;
    const oy = groundY ? minY : (minY + maxY) * 0.5;

    const primitives: ParsedGlbPrimitive[] = glb.primitives.map(prim => {
        const src = prim.positions;
        const pos = new Float32Array(src.length);
        for (let i = 0; i + 2 < src.length; i += 3) {
            pos[i] = (src[i] - cx) * scale;
            pos[i + 1] = (src[i + 1] - oy) * scale;
            pos[i + 2] = (src[i + 2] - cz) * scale;
        }
        return {
            positions: pos,
            normals: prim.normals ? new Float32Array(prim.normals) : null,
            uvs: prim.uvs ? new Float32Array(prim.uvs) : null,
            indices: prim.indices,
        };
    });

    return { json: glb.json, primitives };
}
`,
            },
        ],
        seams: [
            {
                file: "src/game.ts",
                seam: "imports",
                code: `import { loadGlb } from "./modules/glb-loader";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `void loadGlb;`,
            },
        ],
    },
];
