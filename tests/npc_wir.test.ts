import { afterAll, describe, expect, it } from "vitest";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
    WirError,
    compileWir,
    createNet,
    createStencil,
    evalDeepWeights,
    hiddenWidths,
    paramCount,
    splitStatements,
    toWeightsJson,
    type CompiledWeightsJson,
    type Tap,
} from "../src/npc/wir";
import { runNpcCompile } from "../src/cli/npc";

const FIXTURES_DIR = join(import.meta.dirname, "fixtures", "npc");

const ALL_FIXTURES = [
    "tactics_sense.npc",
    "grunt_brain.npc",
    "rusher_brain.npc",
    "sniper_brain.npc",
    "ant_sense.npc",
    "ant_brain.npc",
    "path.npc",
];

const tempDirs: string[] = [];
async function makeTempDir(): Promise<string> {
    const dir = await mkdtemp(join(tmpdir(), "mesha-npc-test-"));
    tempDirs.push(dir);
    return dir;
}

afterAll(async () => {
    for (const dir of tempDirs) {
        await rm(dir, { recursive: true, force: true });
    }
});

function mulberry32(seed: number): () => number {
    let s = seed >>> 0;
    return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

describe("WIR 0.2 lexer", () => {
    it("strips comments, joins continuations, and folds rational literals", () => {
        const src = [
            "wir 0.2 # header",
            "input x: R1 in [0, 10]",
            "output y = relu(x - 1) # first term",
            "  + relu(x - 2)",
            "  - 1/4 * x",
            "assert y(4) == 4",
        ].join("\n");
        const stmts = splitStatements(src);
        expect(stmts).toHaveLength(4);
        expect(stmts[2].line).toBe(3);
        expect(stmts[2].text).toBe("output y = relu(x - 1) + relu(x - 2) - 1/4 * x");
        const numTok = stmts[2].tokens.find(t => t.tok.kind === "num" && t.tok.value === 0.25);
        expect(numTok).toBeDefined();
    });

    it("rejects division by zero in rational literals", () => {
        expect(() => splitStatements("wir 0.2\noutput y = 1/0\n")).toThrow(WirError);
    });
});

describe("WIR 0.2 compiler combinators", () => {
    it("compiles all core combinators and passes asserts", () => {
        const src = `
wir 0.2
input a, b: R1 in [-4, 4]
input c: R1 in [0, 1]
output r = relu(a)
output ab = abs(a)
output mx = max(a, b)
output mn = min(a, b)
output cl = clip(a, -1, 2)
output st = step(a)
output g = gt(a, b)
output geq = ge(a, b)
output l = lt(a, b)
output leq = le(a, b)
output e = eq(a, b)
output an = and(c, ge(a, 0))
output o = or(c, lt(b, 0))
output nt = not(c)
output sel = select(c, a, b)
output un = unit(a + b)

assert r(-2, 0, 0) == 0, r(3, 0, 0) == 3
assert ab(-3, 0, 0) == 3, ab(2, 0, 0) == 2
assert mx(-1, 3, 0) == 3, mn(-1, 3, 0) == -1
assert cl(-4, 0, 0) == -1, cl(1, 0, 0) == 1, cl(4, 0, 0) == 2
assert st(-1, 0, 0) == 0, st(0, 0, 0) == 0, st(1, 0, 0) == 1
assert g(2, 1, 0) == 1, g(1, 1, 0) == 0
assert geq(1, 1, 0) == 1, geq(0, 1, 0) == 0
assert l(0, 1, 0) == 1, l(1, 1, 0) == 0
assert leq(1, 1, 0) == 1, leq(2, 1, 0) == 0
assert e(2, 2, 0) == 1, e(2, 3, 0) == 0
assert an(1, 0, 1) == 1, an(1, 0, 0) == 0, an(-1, 0, 1) == 0
assert o(0, -1, 0) == 1, o(0, 0, 0) == 0, o(0, 1, 1) == 1
assert nt(0, 0, 0) == 1, nt(0, 0, 1) == 0
assert sel(3, -2, 1) == 3, sel(3, -2, 0) == -2
assert un(-3, 2, 0) == -1
`;
        const compiled = compileWir(src);
        expect(compiled.program.asserts.length).toBeGreaterThan(20);
        expect(compiled.weights.outputs).toHaveLength(16);
    });

    it("supports small-integer products and rejects wide products", () => {
        const ok = compileWir(`
wir 0.2
input drive: R1 in [-4, 4]
input grade: R1 in [-1, 1]
output s = drive * grade
assert s(3, 1) == 3, s(3, 0) == 0, s(3, -1) == -3, s(-4, -1) == 4
`);
        expect(ok.weights.layers.length).toBe(2);

        expect(() =>
            compileWir(`
wir 0.2
input x, y: R1 in [0, 10]
output p = x * y
`),
        ).toThrow(/at most three integer values/);
    });

    it("requires bounded domains for select", () => {
        expect(() =>
            compileWir(`
wir 0.2
input c: R1 in [0, 1]
input a, b: R1
output s = select(c, a, b)
`),
        ).toThrow(/bounded values/);
    });

    it("supports shifted lets in grid programs", () => {
        const compiled = compileWir(`
wir 0.2
input h: grid in [0, 4] pad 0
let diff = max(h - h[0, 1], 0)
output net = h + diff[-1, 0] - diff
`);
        expect(compiled.stencil).not.toBeNull();
        const json = toWeightsJson(compiled, "sparse") as Extract<CompiledWeightsJson, { taps: Tap[] }>;
        const stencil = createStencil(json);
        const h = 3;
        const w = 3;
        const field = [
            4, 1, 0,
            0, 0, 0,
            0, 0, 0,
        ];
        const [out] = stencil.apply([field], h, w);
        // Cell (0,0): h=4, diff=3, diff[-1,0]=0 => 1
        expect(out[0]).toBeCloseTo(1, 12);
        // Cell (1,0): h=0, diff=0, diff[-1,0]=3 => 3
        expect(out[3]).toBeCloseTo(3, 12);
    });

    it("fails loudly on failing asserts and unsupported statements", () => {
        expect(() =>
            compileWir(`
wir 0.2
input x: R1 in [0, 5]
output y = x + 1
assert y(2) == 4
`),
        ).toThrow(/assert failed/);

        expect(() =>
            compileWir(`
wir 0.2
input m: grid in [0, 2] pad 0
output m2 = m
conserve m2 = m
`),
        ).toThrow(/conserve/);

        expect(() => compileWir("wir 0.1\ninput x: R1\noutput y: R1\ny = x\n")).toThrow(/0\.2/);
    });

    it("supports deduplicating identical relu nodes across term orders and -0", () => {
        const c = compileWir(`
wir 0.2
input a, b: R1 in [-5, 5]
let x = relu(a - b)
let y = relu(-b + a)
let z = relu(a - b - 0)
output s = x + y + z
`);
        expect(hiddenWidths(c.weights)).toEqual([1]);
    });
});

describe("Real .npc fixtures parity (graph vs dense vs sparse vs stencil)", () => {
    for (const file of ALL_FIXTURES) {
        it(`compiles and evaluates ${file} identically across all paths`, async () => {
            const src = await readFile(join(FIXTURES_DIR, file), "utf8");
            const compiled = compileWir(src);
            const sparseJson = toWeightsJson(compiled, "sparse");
            const denseJson = toWeightsJson(compiled, "dense");

            expect(compiled.weights.outputs.length).toBeGreaterThan(0);
            expect(paramCount(compiled.weights)).toBeGreaterThan(0);

            const sparseNet = createNet(sparseJson);
            const denseNet = createNet(denseJson);
            const rng = mulberry32(42 + file.length);

            // Compare graph eval, layer eval, sparse runtime, and dense runtime on 64 random integer states.
            for (let s = 0; s < 64; s++) {
                const x = compiled.program.inputs.map(([, [lo, hi]]) => {
                    const ilo = Math.ceil(lo);
                    const ihi = Math.floor(hi);
                    return ilo + Math.floor(rng() * (ihi - ilo + 1));
                });
                const gOut = compiled.program.eval(x);
                const wOut = evalDeepWeights(compiled.weights, x);
                const spOut = Array.from(sparseNet.eval(x));
                const dnOut = Array.from(denseNet.eval(x));

                for (let o = 0; o < gOut.length; o++) {
                    expect(wOut[o]).toBeCloseTo(gOut[o], 10);
                    expect(spOut[o]).toBeCloseTo(gOut[o], 10);
                    expect(dnOut[o]).toBeCloseTo(gOut[o], 10);
                }
            }

            if (compiled.stencil) {
                const stencil = createStencil(sparseJson as Extract<CompiledWeightsJson, { taps: Tap[] }>);
                const h = 5;
                const w = 5;
                const fields = compiled.program.grid!.channels.map(ch => {
                    const ilo = Math.ceil(ch.range[0]);
                    const ihi = Math.floor(ch.range[1]);
                    const arr = new Float64Array(h * w);
                    for (let i = 0; i < arr.length; i++) {
                        arr[i] = ilo + Math.floor(rng() * (ihi - ilo + 1));
                    }
                    return arr;
                });
                const gridOut = stencil.apply(fields, h, w);
                expect(gridOut).toHaveLength(compiled.weights.outputs.length);
                const center = Array.from(stencil.evalAt(fields, h, w, 2, 2));
                for (let o = 0; o < center.length; o++) {
                    expect(gridOut[o][2 * w + 2]).toBeCloseTo(center[o], 12);
                }
            }
        });
    }

    it("compiles path.npc to exact shortest-path value iteration", async () => {
        const src = await readFile(join(FIXTURES_DIR, "path.npc"), "utf8");
        const compiled = compileWir(src);
        const stencil = createStencil(
            toWeightsJson(compiled, "sparse") as Extract<CompiledWeightsJson, { taps: Tap[] }>,
        );

        const h = 4;
        const w = 4;
        // Simple maze with goal at (0,0), wall across row 1 except col 3.
        const wall = [
            0, 0, 0, 0,
            1, 1, 1, 0,
            0, 0, 0, 0,
            0, 0, 0, 0,
        ];
        const goal = [
            1, 0, 0, 0,
            0, 0, 0, 0,
            0, 0, 0, 0,
            0, 0, 0, 0,
        ];
        let d = new Float64Array(h * w).fill(64);
        for (let iter = 0; iter < 12; iter++) {
            d = stencil.apply([d, wall, goal], h, w)[0];
        }
        // Goal is 0; (0,3) is 3; (1,3) is 4; (2,0) goes around via col 3 => 8.
        expect(d[0]).toBe(0);
        expect(d[3]).toBe(3);
        expect(d[7]).toBe(4);
        expect(d[8]).toBe(8);
        // Walls remain clamped at 64.
        expect(d[4]).toBe(64);
        expect(d[5]).toBe(64);
        expect(d[6]).toBe(64);
    });
});

describe("CLI npc compile", () => {
    it("writes sparse and dense JSON files and supports dry-run", async () => {
        const dir = await makeTempDir();
        const input = join(FIXTURES_DIR, "grunt_brain.npc");
        const sparseOut = join(dir, "grunt_sparse.json");
        const denseOut = join(dir, "grunt_dense.json");

        const dry = await runNpcCompile({ input, out: join(dir, "nope.json"), dryRun: true });
        expect(dry.dryRun).toBe(true);
        expect(dry.kind).toBe("mlp");
        expect(dry.format).toBe("sparse");
        await expect(readFile(join(dir, "nope.json"), "utf8")).rejects.toThrow();

        const sparseRes = await runNpcCompile({ input, out: sparseOut, format: "sparse" });
        const denseRes = await runNpcCompile({ input, out: denseOut, format: "dense" });
        expect(sparseRes.bytes).toBeLessThan(denseRes.bytes);

        const sparseJson = JSON.parse(await readFile(sparseOut, "utf8"));
        const denseJson = JSON.parse(await readFile(denseOut, "utf8"));
        expect(sparseJson.format).toBe("wir-sparse-weights");
        expect(denseJson.format).toBe("wir-deep-weights");
        expect(sparseJson.hidden).toEqual(sparseRes.hidden);
        expect(sparseJson.params).toBe(sparseRes.params);
    });
});
