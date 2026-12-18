import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { compileWir, toWeightsJson } from "../src/npc/wir";
import {
    createWirModel,
    type WirWeightsSpec,
} from "../example-scenes/the-next-frontier/src/modules/wir-runtime";
import {
    createFlowField,
    createFlowFieldCache,
} from "../example-scenes/the-next-frontier/src/modules/flow-field";
import {
    createFrontierBrainsFromSpecs,
    NATION_POSTURES,
    SWARM_MODES,
} from "../example-scenes/the-next-frontier/src/game/ai";
import { createFrontierSimulation } from "../example-scenes/the-next-frontier/src/game/simulation";

const FRONTIER_AI_DIR = join(
    import.meta.dirname,
    "..",
    "example-scenes",
    "the-next-frontier",
    "public",
    "ai",
);

async function loadFrontierSpecs() {
    const [swarmMode, swarmSteer, nationBrain] = await Promise.all([
        readFile(join(FRONTIER_AI_DIR, "swarm_mode.json"), "utf8").then(s => JSON.parse(s) as WirWeightsSpec),
        readFile(join(FRONTIER_AI_DIR, "swarm_steer.json"), "utf8").then(s => JSON.parse(s) as WirWeightsSpec),
        readFile(join(FRONTIER_AI_DIR, "nation_brain.json"), "utf8").then(s => JSON.parse(s) as WirWeightsSpec),
    ]);
    return { swarmMode, swarmSteer, nationBrain };
}

describe("wir-runtime scaffold module", () => {
    it("evaluates sparse and dense compiled WIR JSON identically with named pack/read/argmax/one-hot helpers", () => {
        const compiled = compileWir(`
wir 0.2
input c0, c1, c2: R1 in [0, 1]
input x: R1 in [0, 10]
let d0 = relu(5 - x) + 2*c0
let d1 = relu(x - 3) + 2*c1
let d2 = 4*c2
let k0 = 3*d0 + 2
let k1 = 3*d1 + 1
let k2 = 3*d2
let w01 = gt(k0, k1)
let w02 = gt(k0, k2)
let w12 = gt(k1, k2)
output m0 = and(w01, w02)
output m1 = and(not(w01), w12)
output m2 = and(not(w02), not(w12))
output score = x * 2 + 1
assert m0(0,0,0, 1) == 1
assert m1(0,0,0, 9) == 1
`);
        const sparse = createWirModel(toWeightsJson(compiled, "sparse") as WirWeightsSpec);
        const dense = createWirModel(toWeightsJson(compiled, "dense") as WirWeightsSpec);

        const inputs: Record<string, number> = { x: 8 };
        sparse.setOneHot(inputs, "c", 3, 1);

        const spOut = Array.from(sparse.evalMap(inputs));
        const dnOut = Array.from(dense.evalMap(inputs));

        expect(spOut.length).toBe(dnOut.length);
        for (let i = 0; i < spOut.length; i++) {
            expect(spOut[i]).toBeCloseTo(dnOut[i], 10);
        }
        expect(sparse.argmax("m", 3, spOut)).toBe(1);
        expect(dense.argmax("m", 3, dnOut)).toBe(1);
        expect(sparse.read("score", spOut)).toBeCloseTo(17, 10);
        expect(dense.read("score", dnOut)).toBeCloseTo(17, 10);
        expect(inputs).toEqual({ x: 8, c0: 0, c1: 1, c2: 0 });
    });
});

describe("flow-field scaffold module", () => {
    it("blocks water barriers and routes gradients cleanly around an ocean gap", () => {
        // World: x,z in [0, 40], cellSize 4 (10x10).
        // Ocean barrier along x in [16, 20), open only at the north gap (z < 8).
        const field = createFlowField({
            minX: 0,
            maxX: 40,
            minZ: 0,
            maxZ: 40,
            cellSize: 4,
            goalX: 30,
            goalZ: 22,
            costAt: (x, z) => (x >= 16 && x < 20 && z >= 8 ? Infinity : 1),
        });

        // Just west of the ocean barrier at (14, 22):
        // Heading 0 (E) is blocked; headings going N (2) or NW/NE must guide around the gap!
        const sense = field.senseAt(14, 22);
        expect(sense.b[0]).toBe(1); // East blocked by ocean
        expect(sense.gp[0]).toBe(0);
        expect(sense.gp[2]).toBe(1); // North gets closer by going around the top gap
        expect(Number.isFinite(sense.distance)).toBe(true);
        // Must be strictly longer than straight-line distance (16) because it detours north
        expect(sense.distance).toBeGreaterThan(24);

        const [dx, dz] = field.sampleDir(14, 22);
        expect(dz).toBeLessThan(0); // Heading north toward the gap
        expect(Math.hypot(dx, dz)).toBeCloseTo(1, 6);
    });

    it("reports Infinity for unreachable islands and caches fields by domain & key", () => {
        let calls = 0;
        const cache = createFlowFieldCache({
            minX: 0,
            maxX: 40,
            minZ: 0,
            maxZ: 40,
            cellSize: 4,
            maxEntries: 2,
            costAt: (x, _z, domain) => {
                calls++;
                if (domain === "air") return 1;
                return x >= 16 && x < 24 ? Infinity : 1;
            },
        });

        const ground = cache.get("city_a", 34, 20, "ground");
        const callsAfterFirst = calls;
        const groundAgain = cache.get("city_a", 34, 20, "ground");
        expect(groundAgain).toBe(ground);
        expect(calls).toBe(callsAfterFirst);
        expect(Number.isFinite(ground.distanceAt(6, 20))).toBe(false);

        const air = cache.get("city_a", 34, 20, "air");
        expect(Number.isFinite(air.distanceAt(6, 20))).toBe(true);

        // Eviction respects maxEntries
        cache.get("city_b", 10, 10, "ground");
        expect(cache.size).toBe(2);
    });
});

describe("The Next Frontier compiled WIR brains", () => {
    it("evaluates swarm_mode, swarm_steer, and nation_brain with realistic tactical/strategic choices", async () => {
        const specs = await loadFrontierSpecs();
        const brains = createFrontierBrainsFromSpecs(specs);

        // 1. swarm_mode: outnumbered -> fall_back, healthy in contact -> intercept_swarm, player order -> advance
        const outFallback = brains.swarmMode.evalMap({
            c0: 1, alive: 6, hp: 2, contact: 1, enemyStr: 13, allyStr: 4, dobj: 5, ow0: 1, ow1: 0, ow2: 0, cont: 0, spread: 0, order: 0,
        });
        expect(SWARM_MODES[brains.swarmMode.argmax("mode", 7, outFallback)]).toBe("fall_back");

        const outIntercept = brains.swarmMode.evalMap({
            c0: 1, alive: 10, hp: 4, contact: 1, enemyStr: 5, allyStr: 10, dobj: 6, ow0: 1, ow1: 0, ow2: 0, cont: 0, spread: 0, order: 0,
        });
        expect(SWARM_MODES[brains.swarmMode.argmax("mode", 7, outIntercept)]).toBe("intercept_swarm");

        const outOrder = brains.swarmMode.evalMap({
            c6: 1, alive: 6, hp: 1, contact: 1, enemyStr: 14, allyStr: 3, dobj: 8, ow0: 1, ow1: 0, ow2: 0, cont: 0, spread: 0, order: 1,
        });
        expect(SWARM_MODES[brains.swarmMode.argmax("mode", 7, outOrder)]).toBe("advance");

        // 2. swarm_steer: east ocean blocked -> steers north; intercept in range -> holds & fights (8)
        const outDetour = brains.swarmSteer.evalMap({
            dAdv: 1, gp0: 1, gp2: 1, b0: 1, contactDist: 12,
        });
        expect(brains.swarmSteer.argmax("o2_", 9, outDetour)).toBe(2);

        const outHold = brains.swarmSteer.evalMap({
            dInt: 1, ge0: 1, contactDist: 1,
        });
        expect(brains.swarmSteer.argmax("o2_", 9, outHold)).toBe(8);

        // 3. nation_brain: war cooldown gates aggression; exhaustion triggers peace/trade
        const outWait = brains.nationBrain.evalMap({
            econHealth: 3, cityRatio: 3, milBalance: 4, threat: 0, exhaust: 0, hostility: 4, warReady: 0, atWar: 0, biasEco: 0, biasSci: 0, biasAgg: 3, biasDef: 0,
        });
        expect(NATION_POSTURES[brains.nationBrain.argmax("post", 6, outWait)]).not.toBe("launch_offensive");

        const outAttack = brains.nationBrain.evalMap({
            econHealth: 3, cityRatio: 3, milBalance: 4, threat: 0, exhaust: 0, hostility: 4, warReady: 1, atWar: 0, biasEco: 0, biasSci: 0, biasAgg: 3, biasDef: 0,
        });
        expect(NATION_POSTURES[brains.nationBrain.argmax("post", 6, outAttack)]).toBe("launch_offensive");

        const outPeace = brains.nationBrain.evalMap({
            econHealth: 2, cityRatio: 2, milBalance: 1, threat: 2, exhaust: 4, hostility: 4, warReady: 1, atWar: 1, biasEco: 1, biasSci: 0, biasAgg: 0, biasDef: 1,
        });
        expect(NATION_POSTURES[brains.nationBrain.argmax("post", 6, outPeace)]).toBe("seek_peace_or_trade");
    });

    it("drives The Next Frontier simulation with staggered pacing and respects player orders", async () => {
        const specs = await loadFrontierSpecs();
        const brains = createFrontierBrainsFromSpecs(specs);
        const sim = createFrontierSimulation(
            { seed: 3000, nationCount: 8, playerNationId: "fire", difficulty: 3, durationHours: 8 },
            brains,
        );

        // Verify initial staggered think timers differ across AI nations
        sim.step(0.1);
        const aliveAi = sim.getActiveNations().filter(id => id !== "fire");
        const timers = aliveAi.map(id => sim.ai.getNationState(id)?.thinkTimer ?? -1);
        expect(new Set(timers.map(t => t.toFixed(2))).size).toBeGreaterThan(2);

        // Run ~12 seconds of simulated play in small frames: no immediate Year 3001 map-wide war!
        for (let i = 0; i < 120; i++) {
            sim.step(0.1);
        }
        let warPairs = 0;
        const all = sim.getActiveNations();
        for (let i = 0; i < all.length; i++) {
            for (let j = i + 1; j < all.length; j++) {
                if (sim.relations.isAtWar(all[i], all[j])) warPairs++;
            }
        }
        expect(warPairs).toBe(0);

        // Every ground swarm stays on valid land (terrainSpeedMod > 0)
        for (const s of sim.swarms.getSwarms()) {
            if (s.domain !== "ground") continue;
            for (const m of s.members) {
                expect(sim.world.terrainSpeedMod(m.x, m.z, "ground")).toBeGreaterThan(0);
            }
        }

        // Player override keeps player swarm in `advance` mode and isn't overwritten by AI
        const playerSwarm = sim.swarms.getSwarms().find(s => s.ownerId === "fire");
        expect(playerSwarm).toBeDefined();
        sim.ai.markPlayerOrder(playerSwarm!.id, 10);
        const beforeTgt = [playerSwarm!.targetX, playerSwarm!.targetZ];
        for (let i = 0; i < 15; i++) sim.step(0.1);
        expect(sim.ai.getSwarmMode(playerSwarm!.id)).toBe("advance");
        expect(playerSwarm!.targetX).toBe(beforeTgt[0]);
        expect(playerSwarm!.targetZ).toBe(beforeTgt[1]);
    });
});
