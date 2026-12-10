import {
    AbstractMesh,
    PBRMaterial,
    Scene,
    Texture,
    VertexBuffer,
} from "@babylonjs/core";
import { paintingUrl } from "./config";

const textureCache = new Map<string, Texture>();

function getPaintingTexture(filename: string, scene: Scene): Texture {
    const cached = textureCache.get(filename);
    if (cached) return cached;

    const tex = new Texture(paintingUrl(filename), scene, {
        noMipmap: false,
        invertY: true,
        samplingMode: Texture.TRILINEAR_SAMPLINGMODE,
    });
    tex.wrapU = Texture.CLAMP_ADDRESSMODE;
    tex.wrapV = Texture.CLAMP_ADDRESSMODE;
    textureCache.set(filename, tex);
    return tex;
}

/**
 * Normalizes the local XY UVs of the `household.painting_canvas` mesh to [0, 1]
 * so any historical artwork texture fills the recessed canvas cleanly without tiling.
 */
function normalizeCanvasUvs(mesh: AbstractMesh): void {
    const positions = mesh.getVerticesData(VertexBuffer.PositionKind);
    if (!positions || positions.length < 3) return;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (let i = 0; i < positions.length; i += 3) {
        const x = positions[i];
        const y = positions[i + 1];
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
    }

    const spanX = Math.max(1e-4, maxX - minX);
    const spanY = Math.max(1e-4, maxY - minY);
    const uvs = new Float32Array((positions.length / 3) * 2);

    for (let i = 0, j = 0; i < positions.length; i += 3, j += 2) {
        uvs[j] = (positions[i] - minX) / spanX;
        uvs[j + 1] = (positions[i + 1] - minY) / spanY;
    }

    mesh.setVerticesData(VertexBuffer.UVKind, uvs, false);
}

/**
 * Finds the `canvas` region mesh inside an instantiated `household.painting` hierarchy
 * and applies the public domain historical painting texture.
 */
export function applyPaintingArtwork(
    meshes: AbstractMesh[],
    textureFilename: string,
    paintingId: string,
    scene: Scene,
): void {
    const canvasMesh = meshes.find(
        (m) => m.name.includes("canvas") && m.getTotalVertices() > 0,
    );
    if (!canvasMesh) return;

    normalizeCanvasUvs(canvasMesh);

    const mat = new PBRMaterial(`painting_${paintingId}_mat`, scene);
    const tex = getPaintingTexture(textureFilename, scene);
    mat.albedoTexture = tex;
    mat.roughness = 0.62;
    mat.metallic = 0.02;
    mat.backFaceCulling = false;
    canvasMesh.material = mat;
}
