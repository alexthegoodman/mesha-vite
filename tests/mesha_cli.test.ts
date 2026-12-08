import { describe, expect, it, afterAll } from "vitest";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inspectDefinition, listDefinitions, parseRangeString, runExportJob } from "../src/cli/export";
import { listPbrMaterials } from "../src/cli/pbr_materials";
import { SCENES } from "../src/mesha/scenes";

function parseGlbJson(bytes: Buffer): Record<string, unknown> {
    const jsonLen = bytes.readUInt32LE(12);
    const jsonStr = bytes.subarray(20, 20 + jsonLen).toString("utf8").trim();
    return JSON.parse(jsonStr);
}

const tempDirs: string[] = [];
async function makeTempDir() {
    const dir = await mkdtemp(join(tmpdir(), "mesha-cli-test-"));
    tempDirs.push(dir);
    return dir;
}

afterAll(async () => {
    for (const dir of tempDirs) {
        await rm(dir, { recursive: true, force: true });
    }
});

describe("Mesha CLI", () => {
    it("lists objects and scenes with filters", () => {
        const furniture = listDefinitions({ category: "Furniture" });
        expect(furniture.length).toBeGreaterThan(0);
        expect(furniture.every(d => d.category === "Furniture")).toBe(true);

        const scenes = listDefinitions({ scenes: true });
        expect(scenes.length).toBe(SCENES.length);
    });

    it("inspects object metadata and suggests close IDs on typo", () => {
        const info = inspectDefinition("furniture.table");
        expect(info.id).toBe("furniture.table");
        expect(Array.isArray(info.params)).toBe(true);
        expect(Array.isArray(info.presets)).toBe(true);
        expect(Array.isArray(info.rules)).toBe(true);

        expect(() => inspectDefinition("table")).toThrow(/Did you mean:.*furniture\.table/);
    });

    it("parses range strings for numeric sweeps and discrete lists", () => {
        expect(parseRangeString("0.8..1.6:0.4")).toEqual({ min: 0.8, max: 1.6, step: 0.4 });
        expect(parseRangeString("0.8..1.6#3")).toEqual({ min: 0.8, max: 1.6, count: 3 });
        expect(parseRangeString("tapered,turned")).toEqual(["tapered", "turned"]);
    });

    it("exports a single valid GLB file", async () => {
        const dir = await makeTempDir();
        const outFile = join(dir, "single.glb");
        const res = await runExportJob({ id: "furniture.table", out: outFile });
        expect(res.exported).toBe(1);
        expect(res.items[0].file).toBe(outFile);
        expect(res.items[0].stats.triangles).toBeGreaterThan(0);

        const bytes = await readFile(outFile);
        expect(bytes.subarray(0, 4).toString("ascii")).toBe("glTF");
    });

    it("exports a batch from parameter ranges and locks swept params during vary", async () => {
        const dir = await makeTempDir();
        const res = await runExportJob({
            id: "furniture.table",
            ranges: { width: { min: 0.8, max: 1.2, step: 0.4 } },
            vary: 2,
            seed: 5,
            out: dir,
        });
        expect(res.exported).toBe(4);
        expect(res.items[0].params.width).toBeCloseTo(0.8, 5);
        expect(res.items[1].params.width).toBeCloseTo(0.8, 5);
        expect(res.items[2].params.width).toBeCloseTo(1.2, 5);
        expect(res.items[3].params.width).toBeCloseTo(1.2, 5);
        for (const item of res.items) {
            const bytes = await readFile(item.file!);
            expect(bytes.subarray(0, 4).toString("ascii")).toBe("glTF");
        }
    });

    it("exports a procedural scene to GLB", async () => {
        const dir = await makeTempDir();
        const outFile = join(dir, "scene.glb");
        const res = await runExportJob({
            id: SCENES[0].id,
            scene: true,
            out: outFile,
        });
        expect(res.exported).toBe(1);
        expect(res.items[0].stats.meshes).toBeGreaterThan(0);
        const bytes = await readFile(outFile);
        expect(bytes.subarray(0, 4).toString("ascii")).toBe("glTF");
    });

    it("lists available PBR material sets and bakes PBR maps into GLB parts", async () => {
        const mats = listPbrMaterials();
        expect(mats).toContain("fieldstone");
        expect(mats).toContain("wood-oak");
        expect(mats).toContain("roof-standing-seam");

        const dir = await makeTempDir();
        const outFile = join(dir, "table_pbr.glb");
        const res = await runExportJob({
            id: "furniture.table",
            preset: "Farmhouse dining",
            pbr: true,
            materials: { legs: "wood-walnut" },
            out: outFile,
        });
        expect(res.exported).toBe(1);

        const bytes = await readFile(outFile);
        const gltf = parseGlbJson(bytes) as {
            materials: Array<{
                name: string;
                pbrMetallicRoughness: {
                    baseColorTexture?: { index: number };
                    metallicRoughnessTexture?: { index: number };
                };
                normalTexture?: { index: number };
                extras?: { pbrMaterial?: string; heightTexture?: { index: number } };
            }>;
            samplers?: Array<{ wrapS: number; wrapT: number }>;
            textures?: unknown[];
            images?: unknown[];
        };

        expect(gltf.samplers?.[0]).toMatchObject({ wrapS: 10497, wrapT: 10497 });
        const topMat = gltf.materials.find(m => m.extras?.pbrMaterial === "wood-oak");
        const legMat = gltf.materials.find(m => m.extras?.pbrMaterial === "wood-walnut");
        expect(topMat).toBeDefined();
        expect(legMat).toBeDefined();
        expect(topMat?.pbrMetallicRoughness.baseColorTexture).toBeDefined();
        expect(topMat?.pbrMetallicRoughness.metallicRoughnessTexture).toBeDefined();
        expect(topMat?.normalTexture).toBeDefined();
        expect(topMat?.extras?.heightTexture).toBeDefined();
    });

    it("deduplicates shared PBR images and respects includeHeight=false", async () => {
        const dir = await makeTempDir();
        const outFile = join(dir, "table_shared.glb");
        await runExportJob({
            id: "furniture.table",
            materials: { "*": "fieldstone" },
            includeHeight: false,
            out: outFile,
        });
        const gltf = parseGlbJson(await readFile(outFile)) as {
            materials: Array<{ extras?: { pbrMaterial?: string; heightTexture?: { index: number } } }>;
            images?: unknown[];
        };
        // Both top and legs use fieldstone: 3 images (basecolor, normal, metallicRoughness) shared, no height
        expect(gltf.images?.length).toBe(3);
        expect(gltf.materials.every(m => m.extras?.pbrMaterial === "fieldstone")).toBe(true);
        expect(gltf.materials.every(m => m.extras?.heightTexture === undefined)).toBe(true);
    });

    it("throws a helpful error for unknown PBR material names", async () => {
        const dir = await makeTempDir();
        await expect(runExportJob({
            id: "furniture.table",
            materials: { top: "nonexistent-material" },
            out: join(dir, "bad.glb"),
        })).rejects.toThrow(/Unknown PBR material "nonexistent-material"/);
    });
});
