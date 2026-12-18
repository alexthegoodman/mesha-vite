import type { ScaffoldModuleDef } from "../../types";

export const ASSET_MODULES: ScaffoldModuleDef[] = [
    {
        id: "glb-loader",
        category: "Assets & Loaders",
        description: "Zero-dependency binary .glb parser for Mesha-exported models.",
        dependencies: [],
        publicApi: ["parseGlb(buffer: ArrayBuffer)", "loadGlb(url: string)"],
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
