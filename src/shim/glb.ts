export interface GlbPbrMaterialInput {
    name?: string;
    /** Pre-encoded PNG bytes for baseColorTexture (sRGB). */
    baseColorPng?: Uint8Array;
    /** Pre-encoded PNG bytes for normalTexture (linear tangent-space, +Y up). */
    normalPng?: Uint8Array;
    /** Pre-encoded PNG bytes for metallicRoughnessTexture (linear: G=roughness, B=metallic). */
    metallicRoughnessPng?: Uint8Array;
    /** Pre-encoded PNG bytes for height map (linear), stored in material.extras.heightTexture for parallax occlusion. */
    heightPng?: Uint8Array;
    baseColorFactor?: [number, number, number, number];
    metallicFactor?: number;
    roughnessFactor?: number;
    emissiveFactor?: [number, number, number];
    alphaMode?: "OPAQUE" | "MASK" | "BLEND";
    doubleSided?: boolean;
    materialId?: string;
}

export interface GlbMeshInput {
    name: string;
    positions: number[] | Float32Array;
    normals: number[] | Float32Array;
    uvs: number[] | Float32Array;
    indices: number[] | Uint32Array;
    textureRgba?: Uint8Array;
    textureWidth?: number;
    textureHeight?: number;
    pbr?: GlbPbrMaterialInput;
}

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

function adler32(bytes: Uint8Array): number {
    let a = 1, b = 0;
    for (let i = 0; i < bytes.length; i++) {
        a = (a + bytes[i]) % 65521;
        b = (b + a) % 65521;
    }
    return ((b << 16) | a) >>> 0;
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

function encodePngRgba(rgba: Uint8Array, width: number, height: number): Uint8Array {
    const raw = new Uint8Array(height * (1 + width * 4));
    for (let y = 0; y < height; y++) {
        const rowStart = y * (1 + width * 4);
        raw[rowStart] = 0;
        raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), rowStart + 1);
    }
    // Single stored zlib block (valid for raw.length <= 65535, textures here are 4x4 = 68 bytes).
    const zlib = new Uint8Array(2 + 5 + raw.length + 4);
    zlib[0] = 0x78;
    zlib[1] = 0x01;
    zlib[2] = 0x01;
    zlib[3] = raw.length & 0xff;
    zlib[4] = (raw.length >> 8) & 0xff;
    zlib[5] = (~raw.length) & 0xff;
    zlib[6] = ((~raw.length) >> 8) & 0xff;
    zlib.set(raw, 7);
    const ad = adler32(raw);
    const zdv = new DataView(zlib.buffer);
    zdv.setUint32(7 + raw.length, ad, false);

    const ihdr = new Uint8Array(13);
    const idv = new DataView(ihdr.buffer);
    idv.setUint32(0, width, false);
    idv.setUint32(4, height, false);
    ihdr[8] = 8; // bit depth
    ihdr[9] = 6; // RGBA
    const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const c1 = pngChunk("IHDR", ihdr);
    const c2 = pngChunk("IDAT", zlib);
    const c3 = pngChunk("IEND", new Uint8Array(0));
    const png = new Uint8Array(sig.length + c1.length + c2.length + c3.length);
    let o = 0;
    for (const part of [sig, c1, c2, c3]) { png.set(part, o); o += part.length; }
    return png;
}

export function buildGlb(meshes: GlbMeshInput[]): Uint8Array {
    const chunks: Uint8Array[] = [];
    let byteOffset = 0;
    const bufferViews: Record<string, unknown>[] = [];
    const accessors: Record<string, unknown>[] = [];
    const gltfMeshes: Record<string, unknown>[] = [];
    const nodes: Record<string, unknown>[] = [];
    const materials: Record<string, unknown>[] = [];
    const textures: Record<string, unknown>[] = [];
    const images: Record<string, unknown>[] = [];
    const samplers: Record<string, unknown>[] = [];

    const imageCache = new Map<Uint8Array, number>();
    const textureCache = new Map<string, number>();
    const pbrMatCache = new Map<GlbPbrMaterialInput, number>();

    const getTilingSampler = (): number => {
        if (samplers.length === 0) {
            samplers.push({
                magFilter: 9729, // LINEAR
                minFilter: 9987, // LINEAR_MIPMAP_LINEAR
                wrapS: 10497, // REPEAT
                wrapT: 10497, // REPEAT
            });
        }
        return 0;
    };

    const addPngTexture = (png: Uint8Array, withSampler = true): number => {
        let imgIdx = imageCache.get(png);
        if (imgIdx === undefined) {
            const imgView = appendBytes(png);
            imgIdx = images.length;
            images.push({ bufferView: imgView, mimeType: "image/png" });
            imageCache.set(png, imgIdx);
        }
        const samplerIdx = withSampler ? getTilingSampler() : -1;
        const texKey = `${imgIdx}:${samplerIdx}`;
        let texIdx = textureCache.get(texKey);
        if (texIdx === undefined) {
            texIdx = textures.length;
            textures.push(samplerIdx >= 0 ? { sampler: samplerIdx, source: imgIdx } : { source: imgIdx });
            textureCache.set(texKey, texIdx);
        }
        return texIdx;
    };

    const appendBytes = (bytes: Uint8Array, target?: number): number => {
        const pad = (4 - (byteOffset % 4)) % 4;
        if (pad) {
            chunks.push(new Uint8Array(pad));
            byteOffset += pad;
        }
        const viewIndex = bufferViews.length;
        const view: Record<string, unknown> = { buffer: 0, byteOffset, byteLength: bytes.byteLength };
        if (target !== undefined) view.target = target;
        bufferViews.push(view);
        chunks.push(bytes);
        byteOffset += bytes.byteLength;
        return viewIndex;
    };

    for (const m of meshes) {
        const pos = m.positions instanceof Float32Array ? m.positions : new Float32Array(m.positions);
        const norm = m.normals instanceof Float32Array ? m.normals : new Float32Array(m.normals);
        const uv = m.uvs instanceof Float32Array ? m.uvs : new Float32Array(m.uvs);
        const idx = m.indices instanceof Uint32Array ? m.indices : new Uint32Array(m.indices);
        const count = pos.length / 3;

        let minX = Infinity, minY = Infinity, minZ = Infinity;
        let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
        for (let i = 0; i < pos.length; i += 3) {
            const x = pos[i], y = pos[i + 1], z = pos[i + 2];
            if (x < minX) minX = x; if (y < minY) minY = y; if (z < minZ) minZ = z;
            if (x > maxX) maxX = x; if (y > maxY) maxY = y; if (z > maxZ) maxZ = z;
        }
        if (!count) { minX = minY = minZ = 0; maxX = maxY = maxZ = 0; }

        const posView = appendBytes(new Uint8Array(pos.buffer, pos.byteOffset, pos.byteLength), 34962);
        const normView = appendBytes(new Uint8Array(norm.buffer, norm.byteOffset, norm.byteLength), 34962);
        const uvView = appendBytes(new Uint8Array(uv.buffer, uv.byteOffset, uv.byteLength), 34962);
        const idxView = appendBytes(new Uint8Array(idx.buffer, idx.byteOffset, idx.byteLength), 34963);

        const posAcc = accessors.length;
        accessors.push({ bufferView: posView, componentType: 5126, count, type: "VEC3", min: [minX, minY, minZ], max: [maxX, maxY, maxZ] });
        const normAcc = accessors.length;
        accessors.push({ bufferView: normView, componentType: 5126, count, type: "VEC3" });
        const uvAcc = accessors.length;
        accessors.push({ bufferView: uvView, componentType: 5126, count, type: "VEC2" });
        const idxAcc = accessors.length;
        accessors.push({ bufferView: idxView, componentType: 5125, count: idx.length, type: "SCALAR" });

        let materialIndex: number | undefined;
        if (m.pbr) {
            const cachedMat = pbrMatCache.get(m.pbr);
            if (cachedMat !== undefined) {
                materialIndex = cachedMat;
            } else {
                const pbr = m.pbr;
                const pbrMetallicRoughness: Record<string, unknown> = {};
                if (pbr.baseColorPng) {
                    pbrMetallicRoughness.baseColorTexture = { index: addPngTexture(pbr.baseColorPng, true) };
                } else if (m.textureRgba && m.textureWidth && m.textureHeight) {
                    const png = encodePngRgba(m.textureRgba, m.textureWidth, m.textureHeight);
                    pbrMetallicRoughness.baseColorTexture = { index: addPngTexture(png, false) };
                }
                if (pbr.baseColorFactor) {
                    pbrMetallicRoughness.baseColorFactor = pbr.baseColorFactor;
                }
                if (pbr.metallicRoughnessPng) {
                    pbrMetallicRoughness.metallicRoughnessTexture = { index: addPngTexture(pbr.metallicRoughnessPng, true) };
                }
                pbrMetallicRoughness.metallicFactor = pbr.metallicFactor ?? (pbr.metallicRoughnessPng ? 1.0 : 0.0);
                pbrMetallicRoughness.roughnessFactor = pbr.roughnessFactor ?? (pbr.metallicRoughnessPng ? 1.0 : 0.6);

                const matDef: Record<string, unknown> = {
                    name: pbr.name ?? `${m.name}_mat`,
                    pbrMetallicRoughness,
                };
                if (pbr.normalPng) {
                    matDef.normalTexture = { index: addPngTexture(pbr.normalPng, true) };
                }
                if (pbr.emissiveFactor) {
                    matDef.emissiveFactor = pbr.emissiveFactor;
                }
                if (pbr.alphaMode && pbr.alphaMode !== "OPAQUE") {
                    matDef.alphaMode = pbr.alphaMode;
                }
                if (pbr.doubleSided) {
                    matDef.doubleSided = true;
                }
                let heightTexIdx: number | undefined;
                if (pbr.heightPng) {
                    heightTexIdx = addPngTexture(pbr.heightPng, true);
                }
                if (pbr.materialId || heightTexIdx !== undefined) {
                    const extras: Record<string, unknown> = {};
                    if (pbr.materialId) extras.pbrMaterial = pbr.materialId;
                    if (heightTexIdx !== undefined) extras.heightTexture = { index: heightTexIdx };
                    matDef.extras = extras;
                }
                materialIndex = materials.length;
                materials.push(matDef);
                pbrMatCache.set(m.pbr, materialIndex);
            }
        } else if (m.textureRgba && m.textureWidth && m.textureHeight) {
            const png = encodePngRgba(m.textureRgba, m.textureWidth, m.textureHeight);
            const imgView = appendBytes(png);
            const imgIdx = images.length;
            images.push({ bufferView: imgView, mimeType: "image/png" });
            const texIdx = textures.length;
            textures.push({ source: imgIdx });
            materialIndex = materials.length;
            materials.push({
                name: `${m.name}_mat`,
                pbrMetallicRoughness: { baseColorTexture: { index: texIdx }, metallicFactor: 0.0, roughnessFactor: 0.6 },
            });
        }

        const meshIdx = gltfMeshes.length;
        gltfMeshes.push({
            name: m.name,
            primitives: [{
                attributes: { POSITION: posAcc, NORMAL: normAcc, TEXCOORD_0: uvAcc },
                indices: idxAcc,
                ...(materialIndex !== undefined ? { material: materialIndex } : {}),
            }],
        });
        nodes.push({ name: m.name, mesh: meshIdx });
    }

    const binPad = (4 - (byteOffset % 4)) % 4;
    if (binPad) { chunks.push(new Uint8Array(binPad)); byteOffset += binPad; }

    const gltf: Record<string, unknown> = {
        asset: { version: "2.0", generator: "Mesha Web" },
        scene: 0,
        scenes: [{ nodes: nodes.map((_, i) => i) }],
        nodes,
        meshes: gltfMeshes,
        accessors,
        bufferViews,
        buffers: [{ byteLength: byteOffset }],
    };
    if (materials.length) gltf.materials = materials;
    if (textures.length) gltf.textures = textures;
    if (images.length) gltf.images = images;
    if (samplers.length) gltf.samplers = samplers;

    const jsonBytes = new TextEncoder().encode(JSON.stringify(gltf));
    const jsonPad = (4 - (jsonBytes.length % 4)) % 4;
    const jsonChunkLen = jsonBytes.length + jsonPad;
    const totalLen = 12 + 8 + jsonChunkLen + 8 + byteOffset;

    const out = new Uint8Array(totalLen);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, 0x46546c67, true); // "glTF"
    dv.setUint32(4, 2, true);
    dv.setUint32(8, totalLen, true);
    dv.setUint32(12, jsonChunkLen, true);
    dv.setUint32(16, 0x4e4f534a, true); // "JSON"
    out.set(jsonBytes, 20);
    for (let i = 0; i < jsonPad; i++) out[20 + jsonBytes.length + i] = 0x20;

    const binHeaderOff = 20 + jsonChunkLen;
    dv.setUint32(binHeaderOff, byteOffset, true);
    dv.setUint32(binHeaderOff + 4, 0x004e4942, true); // "BIN\0"
    let o = binHeaderOff + 8;
    for (const c of chunks) { out.set(c, o); o += c.length; }
    return out;
}

export function downloadBytes(bytes: Uint8Array, filename: string): void {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy], { type: "model/gltf-binary" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
