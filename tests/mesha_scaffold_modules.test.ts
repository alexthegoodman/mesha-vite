import { afterAll, describe, expect, it } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
    runScaffoldAdd,
    runScaffoldCheck,
    runScaffoldNew,
} from "../src/cli/scaffold/commands";
import { listScaffoldModules } from "../src/cli/scaffold/registry";

const tempDirs: string[] = [];
async function makeTempDir() {
    const dir = await mkdtemp(join(tmpdir(), "mesha-scaffold-mods-"));
    tempDirs.push(dir);
    return dir;
}

afterAll(async () => {
    for (const dir of tempDirs) {
        await rm(dir, { recursive: true, force: true });
    }
});

describe("Scaffold CLI strategy & rendering modules", () => {
    it("scaffolds top-down preset and all new modules cleanly with valid seams and WGSL uniforms", async () => {
        const dir = await makeTempDir();
        const target = join(dir, "frontier-check");

        const newRes = await runScaffoldNew({
            name: "frontier-check",
            outDir: target,
            preset: "top-down",
            loop: "fixed",
        });
        expect(newRes.modulesAdded).toEqual(
            expect.arrayContaining(["input-keyboard", "raycast", "camera-topdown", "instancing", "ecs", "perf-stats"]),
        );

        const extraMods = [
            "terrain-plane",
            "event-bus",
            "random-seeded",
            "sim-clock",
            "spatial-hash",
            "progression-tracks",
            "economy",
            "production-queue",
            "territory",
            "steering-swarm",
            "relations",
            "delegate-policy",
            "ui-minimap",
            "ui-notifications",
            "glb-loader",
        ];
        await runScaffoldAdd({ root: target, modules: extraMods });

        const check = await runScaffoldCheck(target);
        expect(check.errors).toEqual([]);
        expect(check.ok).toBe(true);
        // CameraUniforms + InstancingLightUniforms + TerrainUniforms
        expect(check.checkedUniforms).toBe(3);

        // Ensure every registered module id is unique
        const all = listScaffoldModules();
        expect(new Set(all.map(m => m.id)).size).toBe(all.length);
        expect(all.length).toBeGreaterThanOrEqual(25);
    });

    it("emits working pure-TS simulation modules", async () => {
        const dir = await makeTempDir();
        const target = join(dir, "sim-check");
        await runScaffoldNew({ name: "sim-check", outDir: target, preset: "blank" });
        await runScaffoldAdd({
            root: target,
            modules: [
                "random-seeded",
                "event-bus",
                "sim-clock",
                "spatial-hash",
                "progression-tracks",
                "economy",
                "production-queue",
                "territory",
                "steering-swarm",
                "relations",
                "delegate-policy",
            ],
        });

        const load = (mod: string) => import(pathToFileURL(join(target, `src/modules/${mod}.ts`)).href);

        // sim-clock: pause, speed, acceleration, unit ticks
        const { createSimClock } = await load("sim-clock");
        const clock = createSimClock({ maxTime: 100, targetDurationSeconds: 100, acceleration: 3 });
        const ticks: number[] = [];
        clock.onUnitTick(u => ticks.push(u));
        const rStart = clock.ratePerRealSecond();
        clock.setPaused(true);
        expect(clock.step(10)).toBe(0);
        clock.setPaused(false);
        clock.setSpeed(50);
        clock.step(1);
        expect(ticks.length).toBeGreaterThan(0);
        expect(clock.ratePerRealSecond() / 50).toBeGreaterThan(rStart);

        // progression-tracks: linear auto discovery + manual prerequisite unlock
        const { createProgressionTracks } = await load("progression-tracks");
        const prog = createProgressionTracks([
            {
                id: "bio",
                label: "Biology",
                nodes: [
                    { id: "b1", label: "Genetics", cost: 10 },
                    { id: "b2", label: "Cloning", cost: 20 },
                ],
            },
        ]);
        const unlockedEvents: string[] = [];
        prog.onUnlock((ev: { node: { id: string } }) => unlockedEvents.push(ev.node.id));
        const newly = prog.advance("fire", "bio", 15, 2);
        expect(newly.map((n: { id: string }) => n.id)).toEqual(["b1", "b2"]);
        expect(unlockedEvents).toEqual(["b1", "b2"]);
        expect(prog.hasUnlocked("water", "b1")).toBe(false);

        // economy: continuous tick + austerity event
        const { createEconomy } = await load("economy");
        const econ = createEconomy(["credits", "alloy"]);
        econ.ensureOwner("fire", { credits: 5, alloy: 0 });
        let austerityHit = false;
        econ.onAusterity(() => {
            austerityHit = true;
        });
        econ.tick("fire", 1, { income: { credits: 2, alloy: 4 }, upkeep: { credits: 10 } });
        expect(econ.get("fire", "credits")).toBe(0);
        expect(econ.get("fire", "alloy")).toBe(4);
        expect(austerityHit).toBe(true);

        // production-queue: single-active FIFO
        const { createProductionQueue } = await load("production-queue");
        const pq = createProductionQueue();
        pq.enqueue("city1", { id: "lab", label: "Lab", workRequired: 10, payload: "building" });
        pq.enqueue("city1", { id: "gun", label: "Gunship", workRequired: 10, payload: "unit" });
        const done1 = pq.tick("city1", 12, 1);
        expect(done1.map((i: { id: string }) => i.id)).toEqual(["lab"]);
        expect(pq.current("city1")?.id).toBe("gun");
        expect(pq.current("city1")?.progress).toBeCloseTo(2, 5);

        // territory: continuous nearest-anchor ownership & capture transfer
        const { createTerritorySystem } = await load("territory");
        const terr = createTerritorySystem();
        terr.addAnchor({ id: "c1", ownerId: "fire", x: 0, z: 0 });
        terr.addAnchor({ id: "c2", ownerId: "water", x: 20, z: 0 });
        expect(terr.ownerAt(2, 0)?.ownerId).toBe("fire");
        expect(terr.ownerAt(18, 0)?.ownerId).toBe("water");
        terr.captureAnchor("c1", "water");
        expect(terr.ownerAt(2, 0)?.ownerId).toBe("water");

        // steering-swarm: distance/cooldown movement & real-time component combat
        const { createSwarmSystem } = await load("steering-swarm");
        const swarms = createSwarmSystem();
        swarms.spawnSwarm({ id: "s1", ownerId: "fire", kind: "inf", x: 0, z: 0, count: 6, hp: 10, damage: 6, moveRange: 10, moveCooldown: 2 });
        expect(swarms.orderMove("s1", 30, 0)).toBe(true);
        expect(swarms.orderMove("s1", 30, 0)).toBe(false); // cooling down
        expect(swarms.getSwarmStatus("s1")?.status).toBe("cooling");
        swarms.spawnSwarm({ id: "s2", ownerId: "water", kind: "inf", x: 1.5, z: 0, count: 1, hp: 5, damage: 1 });
        swarms.step(0.1);
        expect(swarms.getSwarm("s2")).toBeUndefined(); // defeated

        // relations: war blocks trade, tech > resource, memory decays
        const { createRelationsSystem } = await load("relations");
        const rel = createRelationsSystem({ jitterFn: () => 0 });
        expect(rel.recordTrade("fire", "water", "resource", 1)).toBe(true);
        const afterRes = rel.getScore("fire", "water");
        expect(rel.recordTrade("fire", "water", "tech", 1)).toBe(true);
        expect(rel.getScore("fire", "water") - afterRes).toBeGreaterThan(10);
        rel.setWar("fire", "water", true, 30);
        expect(rel.recordTrade("fire", "water", "resource", 1)).toBe(false);
        rel.setWar("fire", "water", false);
        rel.tickYears(31);
        expect(rel.getMemories("fire", "water").length).toBe(0);

        // delegate-policy: cooldown, warmup, precedent tracking
        const { createDelegatePolicy } = await load("delegate-policy");
        const pm = createDelegatePolicy({ toggleCooldown: 10, warmupDuration: 4, decisionInterval: 2 });
        pm.recordPrecedent("science", 3);
        pm.recordPrecedent("economy", 1);
        expect(pm.toggle(true)).toBe(true);
        expect(pm.toggle(false)).toBe(false); // cooldown
        let decided: string | null = null;
        pm.tick(5, p => {
            decided = p;
        });
        expect(decided).toBe("science");

        // spatial-hash: radius & nearest queries
        const { createSpatialHash } = await load("spatial-hash");
        const hash = createSpatialHash(4);
        hash.upsert("a", 0, 0);
        hash.upsert("b", 3, 4);
        hash.upsert("c", 20, 20);
        expect(hash.queryRadius(0, 0, 6).sort()).toEqual(["a", "b"]);
        expect(hash.queryNearest(2, 3, 10)).toBe("b");

        // random-seeded: deterministic replay
        const { createSeededRng } = await load("random-seeded");
        const r1 = createSeededRng(42);
        const r2 = createSeededRng(42);
        expect([r1.next(), r1.next()]).toEqual([r2.next(), r2.next()]);

        // event-bus: on / once / emit
        const { createEventBus } = await load("event-bus");
        const bus = createEventBus();
        let count = 0;
        bus.on("ping", () => count++);
        bus.once("ping", () => count++);
        bus.emit("ping", undefined);
        bus.emit("ping", undefined);
        expect(count).toBe(3);
    });
});
