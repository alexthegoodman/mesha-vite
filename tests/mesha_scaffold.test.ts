import { afterAll, describe, expect, it } from "vitest";
import { access, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
    explainModule,
    runScaffoldAdd,
    runScaffoldCheck,
    runScaffoldInspect,
    runScaffoldNew,
} from "../src/cli/scaffold/commands";
import { listScaffoldModules } from "../src/cli/scaffold/registry";
import { parseWgslStructs } from "../src/cli/scaffold/wgsl_check";

const tempDirs: string[] = [];
async function makeTempDir() {
    const dir = await mkdtemp(join(tmpdir(), "mesha-scaffold-test-"));
    tempDirs.push(dir);
    return dir;
}

async function exists(p: string): Promise<boolean> {
    try {
        await access(p);
        return true;
    } catch {
        return false;
    }
}

afterAll(async () => {
    for (const dir of tempDirs) {
        await rm(dir, { recursive: true, force: true });
    }
});

describe("Mesha Scaffold CLI", () => {
    it("lists starter modules and explains module metadata", () => {
        const all = listScaffoldModules();
        expect(all.length).toBeGreaterThanOrEqual(9);

        const cam = listScaffoldModules("Input");
        expect(cam.some(m => m.id === "camera-fps")).toBe(true);

        const info = explainModule("camera-fps");
        expect(info.dependencies).toEqual(["input-keyboard", "pointer-lock"]);
        expect(info.publicApi.length).toBeGreaterThan(0);

        expect(() => explainModule("non-existent-mod")).toThrow(/Unknown scaffold module/);
    });

    it("supports dry-run for scaffold new without touching disk", async () => {
        const dir = await makeTempDir();
        const target = join(dir, "dry-game");
        const res = await runScaffoldNew({
            name: "dry-game",
            outDir: target,
            preset: "fps",
            dryRun: true,
        });

        expect(res.dryRun).toBe(true);
        expect(res.filesCreated.length).toBeGreaterThan(5);
        expect(res.modulesAdded).toContain("camera-fps");
        expect(await exists(target)).toBe(false);
    });

    it("scaffolds a blank project, resolves dependencies on add, and is idempotent", async () => {
        const dir = await makeTempDir();
        const target = join(dir, "my-game");

        const newRes = await runScaffoldNew({
            name: "my-game",
            outDir: target,
            preset: "blank",
            loop: "fixed",
        });
        expect(newRes.modulesAdded).toEqual([]);
        expect(await exists(join(target, "mesha.scaffold.json"))).toBe(true);
        expect(await exists(join(target, "src/shaders/camera.wgsl"))).toBe(true);

        const addRes = await runScaffoldAdd({
            root: target,
            modules: ["camera-fps", "pbr-basic"],
        });
        expect(addRes.modulesAdded).toEqual(["input-keyboard", "pointer-lock", "camera-fps", "pbr-basic"]);
        expect(addRes.seamsModified.length).toBeGreaterThan(0);

        // Re-adding should be idempotent and not duplicate seam blocks
        const secondAdd = await runScaffoldAdd({
            root: target,
            modules: ["camera-fps"],
        });
        expect(secondAdd.modulesAdded).toEqual([]);
        expect(secondAdd.seamsModified).toEqual([]);

        const gameTs = await readFile(join(target, "src/game.ts"), "utf8");
        const matches = gameTs.match(/\/\/ @mesha:begin:camera-fps/g) ?? [];
        expect(matches.length).toBe(3); // imports + init + update
    });

    it("inspects active modules, seams, shaders, and uniforms", async () => {
        const dir = await makeTempDir();
        const target = join(dir, "inspect-game");

        await runScaffoldNew({ name: "inspect-game", outDir: target, preset: "fps" });
        const report = await runScaffoldInspect(target);

        expect(report.name).toBe("inspect-game");
        expect(report.preset).toBe("fps");
        expect(report.modules).toContain("camera-fps");
        expect(report.modules).toContain("pbr-basic");
        expect(report.shaders).toContain("src/shaders/camera.wgsl");
        expect(report.shaders).toContain("src/shaders/pbr-basic.wgsl");
        expect(report.uniforms.some(u => u.structName === "CameraUniforms" && u.byteLength === 80)).toBe(true);
        expect(report.uniforms.some(u => u.structName === "PbrModelUniforms" && u.byteLength === 96)).toBe(true);
    });

    it("passes scaffold check on valid projects and catches broken seams or WGSL mismatches", async () => {
        const dir = await makeTempDir();
        const target = join(dir, "check-game");

        await runScaffoldNew({ name: "check-game", outDir: target, preset: "fps" });
        const okReport = await runScaffoldCheck(target);
        expect(okReport.ok).toBe(true);
        expect(okReport.errors).toEqual([]);
        expect(okReport.checkedUniforms).toBe(2);

        // Break WGSL struct size
        const pbrWgslPath = join(target, "src/shaders/pbr-basic.wgsl");
        const origWgsl = await readFile(pbrWgslPath, "utf8");
        await writeFile(
            pbrWgslPath,
            origWgsl.replace("materialParams: vec4<f32>,", "materialParams: vec4<f32>,\n    extra: vec4<f32>,"),
            "utf8",
        );

        const badWgslReport = await runScaffoldCheck(target);
        expect(badWgslReport.ok).toBe(false);
        expect(badWgslReport.errors.some(e => e.includes("PbrModelUniforms"))).toBe(true);

        // Restore WGSL and break a seam marker
        await writeFile(pbrWgslPath, origWgsl, "utf8");
        const gamePath = join(target, "src/game.ts");
        const origGame = await readFile(gamePath, "utf8");
        await writeFile(gamePath, origGame.replace("// @mesha:endseam:render", ""), "utf8");

        const badSeamReport = await runScaffoldCheck(target);
        expect(badSeamReport.ok).toBe(false);
        expect(badSeamReport.errors.some(e => e.includes("render"))).toBe(true);
    });

    it("computes WGSL std/uniform struct offsets accurately", () => {
        const structs = parseWgslStructs(`
            struct TestUniforms {
                a: f32,
                b: vec3<f32>,
                c: mat4x4<f32>,
            };
        `);
        expect(structs.length).toBe(1);
        expect(structs[0].fields[0]).toMatchObject({ name: "a", offset: 0, size: 4 });
        expect(structs[0].fields[1]).toMatchObject({ name: "b", offset: 16, size: 12 });
        expect(structs[0].fields[2]).toMatchObject({ name: "c", offset: 32, size: 64 });
        expect(structs[0].size).toBe(96);
    });
});
