/**
 * WIR 0.2 parser, lowering, topological layering, assert checker,
 * and weight/stencil JSON serialization.
 */

import { WirError } from "./error";
import { Affine, Graph, evalAffine, type Range } from "./graph";
import { describeTok, splitStatements, type Statement, type Tok, type Token } from "./lexer";

export const WIR_VERSION = 0.2;

export const WIR_FUNCTIONS: readonly string[] = [
    "relu",
    "abs",
    "unit",
    "max",
    "min",
    "clip",
    "step",
    "gt",
    "ge",
    "lt",
    "le",
    "eq",
    "and",
    "or",
    "not",
    "select",
];

const RESERVED = new Set(["wir", "input", "let", "output", "assert", "conserve", "in"]);
const FUNCTION_SET = new Set(WIR_FUNCTIONS);

export interface LayerWeights {
    /** Row-major `[rows, cols]` matrix stored as a flat `Float64Array`. */
    w: Float64Array;
    rows: number;
    cols: number;
    b: Float64Array;
}

export interface DeepWeights {
    layers: LayerWeights[];
    inputs: string[];
    outputs: string[];
}

export interface GridChannel {
    name: string;
    range: Range;
    pad: number;
}

/** `[channelIndex, dy, dx]` */
export type Tap = readonly [channel: number, dy: number, dx: number];

export interface GridSpec {
    channels: GridChannel[];
    taps: Tap[];
}

export interface StencilWeights {
    net: DeepWeights;
    channels: string[];
    pads: number[];
    taps: Tap[];
}

export interface DeepAssert {
    output: number;
    point: number[];
    value: number;
    line: number;
    text: string;
}

export interface DeepCost {
    layer: number;
    /** 1-based source line, or `null` for carry units. */
    line: number | null;
    units: number;
}

export interface DeepProgram {
    inputs: Array<[name: string, range: Range]>;
    outputs: Array<[name: string, affine: Affine]>;
    graph: Graph;
    asserts: DeepAssert[];
    grid: GridSpec | null;
    names: Array<[name: string, affine: Affine]>;
    eval(x: readonly number[]): number[];
}

export interface CompileOptions {
    tolerance?: number;
}

export interface DeepCompiled {
    program: DeepProgram;
    weights: DeepWeights;
    stencil: StencilWeights | null;
    costs: DeepCost[];
}

export interface SparseLayerJson {
    /** Per-row interleaved `[colIdx, weight, colIdx, weight, ...]` omitting zeros. */
    rows: number[][];
    b: number[];
}

export interface DenseLayerJson {
    W: number[][];
    b: number[];
}

export interface SparseNetJson {
    format: "wir-sparse-weights";
    inputs: string[];
    outputs: string[];
    hidden: number[];
    params: number;
    layers: SparseLayerJson[];
}

export interface SparseStencilJson {
    format: "wir-sparse-stencil";
    channels: string[];
    pads: number[];
    taps: Tap[];
    outputs: string[];
    hidden: number[];
    params: number;
    layers: SparseLayerJson[];
}

export interface DenseNetJson {
    format: "wir-deep-weights";
    inputs: string[];
    outputs: string[];
    layers: DenseLayerJson[];
}

export interface DenseStencilJson {
    format: "wir-stencil-weights";
    channels: string[];
    pads: number[];
    taps: Tap[];
    outputs: string[];
    layers: DenseLayerJson[];
}

export type CompiledWeightsJson =
    | SparseNetJson
    | SparseStencilJson
    | DenseNetJson
    | DenseStencilJson;

export function tapName(channel: string, dy: number, dx: number): string {
    return dy === 0 && dx === 0 ? channel : `${channel}[${dy},${dx}]`;
}

export function hiddenWidths(w: DeepWeights): number[] {
    return w.layers.slice(0, -1).map(l => l.rows);
}

export function paramCount(w: DeepWeights): number {
    let total = 0;
    for (const l of w.layers) {
        total += l.w.length + l.b.length;
    }
    return total;
}

export function evalDeepWeights(w: DeepWeights, x: readonly number[]): number[] {
    let v = Array.from(x);
    for (let k = 0; k < w.layers.length; k++) {
        const l = w.layers[k];
        const last = k + 1 === w.layers.length;
        const next = new Array<number>(l.rows);
        for (let r = 0; r < l.rows; r++) {
            const base = r * l.cols;
            let z = l.b[r];
            for (let c = 0; c < l.cols; c++) {
                z += l.w[base + c] * v[c];
            }
            next[r] = last || z > 0 ? z : 0;
        }
        v = next;
    }
    return v;
}

export function toSparseLayers(w: DeepWeights): SparseLayerJson[] {
    return w.layers.map(l => {
        const rows: number[][] = new Array(l.rows);
        for (let r = 0; r < l.rows; r++) {
            const base = r * l.cols;
            const sparse: number[] = [];
            for (let c = 0; c < l.cols; c++) {
                const val = l.w[base + c];
                if (val !== 0) sparse.push(c, val);
            }
            rows[r] = sparse;
        }
        return { rows, b: Array.from(l.b) };
    });
}

export function toDenseLayers(w: DeepWeights): DenseLayerJson[] {
    return w.layers.map(l => {
        const W: number[][] = new Array(l.rows);
        for (let r = 0; r < l.rows; r++) {
            const base = r * l.cols;
            W[r] = Array.from(l.w.subarray(base, base + l.cols));
        }
        return { W, b: Array.from(l.b) };
    });
}

export function toWeightsJson(
    compiled: DeepCompiled,
    format: "sparse" | "dense" = "sparse",
): CompiledWeightsJson {
    const { weights, stencil } = compiled;
    if (stencil) {
        if (format === "dense") {
            return {
                format: "wir-stencil-weights",
                channels: stencil.channels,
                pads: stencil.pads,
                taps: stencil.taps,
                outputs: weights.outputs,
                layers: toDenseLayers(weights),
            };
        }
        return {
            format: "wir-sparse-stencil",
            channels: stencil.channels,
            pads: stencil.pads,
            taps: stencil.taps,
            outputs: weights.outputs,
            hidden: hiddenWidths(weights),
            params: paramCount(weights),
            layers: toSparseLayers(weights),
        };
    }

    if (format === "dense") {
        return {
            format: "wir-deep-weights",
            inputs: weights.inputs,
            outputs: weights.outputs,
            layers: toDenseLayers(weights),
        };
    }
    return {
        format: "wir-sparse-weights",
        inputs: weights.inputs,
        outputs: weights.outputs,
        hidden: hiddenWidths(weights),
        params: paramCount(weights),
        layers: toSparseLayers(weights),
    };
}

interface Scope {
    g: Graph;
    env: Map<string, Affine>;
    grid: GridSpec | null;
    inputs: Array<[name: string, range: Range]>;
    taps: Map<string, Affine>;
    stmts: Statement[];
    lets: Map<string, readonly [stmtIdx: number, tokenIdx: number]>;
    shifted: Map<string, Affine>;
    shift: readonly [dy: number, dx: number];
}

function tapKey(c: number, dy: number, dx: number): string {
    return `${c},${dy},${dx}`;
}

function shiftedKey(name: string, dy: number, dx: number): string {
    return `${name}\0${dy},${dx}`;
}

function getTap(sc: Scope, c: number, dy: number, dx: number, line: number): Affine {
    const key = tapKey(c, dy, dx);
    const existing = sc.taps.get(key);
    if (existing) return existing;

    const spec = sc.grid!;
    const ch = spec.channels[c];
    const a = sc.g.input(sc.inputs.length, ch.range, line);
    sc.inputs.push([tapName(ch.name, dy, dx), ch.range]);
    spec.taps.push([c, dy, dx]);
    sc.taps.set(key, a);
    return a;
}

function getShiftedLet(sc: Scope, name: string, dy: number, dx: number): Affine {
    if (dy === 0 && dx === 0) {
        return sc.env.get(name)!;
    }
    const key = shiftedKey(name, dy, dx);
    const existing = sc.shifted.get(key);
    if (existing) return existing;

    const [si, start] = sc.lets.get(name)!;
    const st = sc.stmts[si];
    const cur = new Cursor(st.tokens, start, st);
    const sub: Scope = {
        g: sc.g,
        env: sc.env,
        grid: sc.grid,
        inputs: sc.inputs,
        taps: sc.taps,
        stmts: sc.stmts,
        lets: sc.lets,
        shifted: sc.shifted,
        shift: [dy, dx],
    };
    const v = cur.expr(sub);
    cur.end();
    sc.shifted.set(key, v);
    return v;
}

class Cursor {
    public i: number;
    private readonly t: Token[];
    private readonly s: Statement;

    constructor(tokens: Token[], start: number, stmt: Statement) {
        this.t = tokens;
        this.i = start;
        this.s = stmt;
    }

    err(msg: string): WirError {
        return WirError.at(this.s.line, this.s.text, msg);
    }

    peek(): Tok | undefined {
        return this.t[this.i]?.tok;
    }

    next(): Tok {
        const tok = this.peek();
        if (!tok) throw this.err("statement ends too early");
        this.i++;
        return tok;
    }

    eat(kind: Tok["kind"]): boolean {
        if (this.peek()?.kind === kind) {
            this.i++;
            return true;
        }
        return false;
    }

    eatIdent(word: string): boolean {
        const tok = this.peek();
        if (tok && tok.kind === "ident" && tok.value === word) {
            this.i++;
            return true;
        }
        return false;
    }

    expect(kind: Tok["kind"]): void {
        const tok = this.peek();
        if (!tok) {
            throw this.err(`expected \`${kindToLabel(kind)}\` at the end`);
        }
        if (tok.kind !== kind) {
            throw this.err(`expected \`${kindToLabel(kind)}\`, found ${describeTok(tok)}`);
        }
        this.i++;
    }

    ident(): string {
        const tok = this.next();
        if (tok.kind !== "ident") {
            throw this.err(`expected a name, found ${describeTok(tok)}`);
        }
        return tok.value;
    }

    signed(): number {
        let sign = 1;
        if (this.eat("minus")) sign = -1;
        else this.eat("plus");
        const tok = this.next();
        if (tok.kind !== "num") {
            throw this.err(`expected a number, found ${describeTok(tok)}`);
        }
        return sign * tok.value;
    }

    end(): void {
        const tok = this.peek();
        if (tok) {
            throw this.err(`unexpected ${describeTok(tok)}`);
        }
    }

    fresh(name: string, env: Map<string, Affine>): void {
        if (FUNCTION_SET.has(name) || RESERVED.has(name)) {
            throw this.err(`\`${name}\` is reserved`);
        }
        if (env.has(name)) {
            throw this.err(`\`${name}\` is already defined`);
        }
    }

    expr(sc: Scope): Affine {
        let acc: Affine;
        if (this.eat("minus")) {
            acc = this.term(sc).scale(-1);
        } else {
            this.eat("plus");
            acc = this.term(sc);
        }
        while (true) {
            if (this.eat("plus")) {
                acc = acc.add(this.term(sc));
            } else if (this.eat("minus")) {
                acc = acc.sub(this.term(sc));
            } else {
                return acc;
            }
        }
    }

    private term(sc: Scope): Affine {
        let acc = this.unary(sc);
        while (true) {
            if (this.eat("star")) {
                const rhs = this.unary(sc);
                const ak = acc.asConst();
                const rk = rhs.asConst();
                if (ak !== undefined) {
                    acc = rhs.scale(ak);
                } else if (rk !== undefined) {
                    acc = acc.scale(rk);
                } else {
                    try {
                        acc = sc.g.mulSmall(acc, rhs, this.s.line);
                    } catch (e) {
                        throw this.err(e instanceof Error ? e.message : String(e));
                    }
                }
            } else if (this.eat("slash")) {
                const rhs = this.unary(sc);
                const rk = rhs.asConst();
                if (rk === undefined || rk === 0) {
                    throw this.err("`/` needs a nonzero constant divisor");
                }
                acc = acc.scale(1 / rk);
            } else {
                return acc;
            }
        }
    }

    private unary(sc: Scope): Affine {
        if (this.eat("minus")) {
            return this.unary(sc).scale(-1);
        }
        const tok = this.next();
        if (tok.kind === "num") {
            return Affine.constant(tok.value);
        }
        if (tok.kind === "lparen") {
            const v = this.expr(sc);
            this.expect("rparen");
            return v;
        }
        if (tok.kind === "ident") {
            if (this.peek()?.kind === "lparen") {
                return this.call(tok.value, sc);
            }
            const name = tok.value;
            const channel = sc.grid
                ? sc.grid.channels.findIndex(c => c.name === name)
                : -1;
            const hasLet = sc.lets.has(name);
            if (channel === -1 && !hasLet) {
                if (this.peek()?.kind === "lbracket") {
                    throw this.err(
                        `only grid inputs and the lets of grid programs take offsets; \`${name}\` is neither`,
                    );
                }
                const existing = sc.env.get(name);
                if (!existing) {
                    throw this.err(`unknown name \`${name}\``);
                }
                return existing;
            }

            let dy = 0;
            let dx = 0;
            if (this.eat("lbracket")) {
                const readInt = (): number => {
                    const v = this.signed();
                    if (!Number.isInteger(v) || Math.abs(v) > 16) {
                        throw this.err("grid offsets are integers in -16..16");
                    }
                    return v;
                };
                dy = readInt();
                this.expect("comma");
                dx = readInt();
                this.expect("rbracket");
            }
            dy += sc.shift[0];
            dx += sc.shift[1];
            return channel !== -1
                ? getTap(sc, channel, dy, dx, this.s.line)
                : getShiftedLet(sc, name, dy, dx);
        }
        throw this.err(`expected an expression, found ${describeTok(tok)}`);
    }

    private call(fn: string, sc: Scope): Affine {
        this.expect("lparen");
        const args: Affine[] = [this.expr(sc)];
        while (this.eat("comma")) {
            args.push(this.expr(sc));
        }
        this.expect("rparen");

        const g = sc.g;
        const line = this.s.line;
        const arity = (n: number) => {
            if (args.length !== n) {
                throw this.err(`${fn} takes ${n} argument(s), got ${args.length}`);
            }
        };
        const atLeast = (n: number) => {
            if (args.length < n) {
                throw this.err(`${fn} takes at least ${n} arguments`);
            }
        };

        switch (fn) {
            case "relu":
                arity(1);
                return g.relu(args[0], line);
            case "abs":
                arity(1);
                return g.abs(args[0], line);
            case "unit": {
                arity(1);
                const u = g.unit(args[0], line);
                if (!u) throw this.err("unit needs a value with a lower bound");
                return u;
            }
            case "step":
                arity(1);
                return g.step(args[0], line);
            case "not":
                arity(1);
                return args[0].scale(-1).plus(1);
            case "max":
            case "min": {
                atLeast(2);
                let acc = args[0];
                for (let k = 1; k < args.length; k++) {
                    acc = fn === "max"
                        ? g.max2(acc, args[k], line)
                        : g.min2(acc, args[k], line);
                }
                return acc;
            }
            case "clip": {
                arity(3);
                const lo = args[1].asConst();
                const hi = args[2].asConst();
                if (lo === undefined || hi === undefined) {
                    throw this.err("clip bounds must be constants");
                }
                if (!(lo <= hi)) {
                    throw this.err("clip needs lo <= hi");
                }
                return g.clip(args[0], lo, hi, line);
            }
            case "gt":
            case "ge":
            case "lt":
            case "le":
            case "eq": {
                arity(2);
                const d = args[0].sub(args[1]);
                if (fn === "gt") return g.step(d, line);
                if (fn === "ge") return g.step(d.plus(1), line);
                if (fn === "lt") return g.step(d.scale(-1), line);
                if (fn === "le") return g.step(d.scale(-1).plus(1), line);
                const ge = g.step(d.plus(1), line);
                const le = g.step(d.scale(-1).plus(1), line);
                return g.and([ge, le], line);
            }
            case "and":
                atLeast(2);
                return g.and(args, line);
            case "or":
                atLeast(2);
                return g.or(args, line);
            case "select": {
                arity(3);
                const d = args[1].sub(args[2]);
                try {
                    const prod = g.mulBit(args[0], d, line);
                    return args[2].add(prod);
                } catch (e) {
                    throw this.err(e instanceof Error ? e.message : String(e));
                }
            }
            default:
                throw this.err(`unknown function \`${fn}\` (have ${WIR_FUNCTIONS.join(", ")})`);
        }
    }
}

function kindToLabel(kind: Tok["kind"]): string {
    switch (kind) {
        case "lparen":
            return "(";
        case "rparen":
            return ")";
        case "lbracket":
            return "[";
        case "rbracket":
            return "]";
        case "comma":
            return ",";
        case "colon":
            return ":";
        case "eq":
            return "=";
        case "eqeq":
            return "==";
        default:
            return kind;
    }
}

/** Parse and lower a `wir 0.2` source string into a ReLU graph. */
export function lower(src: string): DeepProgram {
    const stmts = splitStatements(src);
    if (stmts.length === 0) {
        throw new WirError("empty program");
    }

    const inputs: Array<[string, Range]> = [];
    const outputs: Array<[string, Affine]> = [];
    const graph = new Graph();
    const asserts: DeepAssert[] = [];
    const names: Array<[string, Affine]> = [];
    let grid: GridSpec | null = null;

    const env = new Map<string, Affine>();
    const taps = new Map<string, Affine>();
    const lets = new Map<string, readonly [number, number]>();
    const shifted = new Map<string, Affine>();

    for (let i = 0; i < stmts.length; i++) {
        const s = stmts[i];
        const p = new Cursor(s.tokens, 0, s);
        const head = p.ident();

        if (i === 0) {
            if (head !== "wir") {
                throw p.err("a 0.2 program starts with `wir 0.2`");
            }
            const ver = p.next();
            if (ver.kind !== "num" || ver.value !== WIR_VERSION) {
                throw p.err("only version 0.2 is supported here");
            }
            p.end();
            continue;
        }

        switch (head) {
            case "input": {
                const inputNames = [p.ident()];
                while (p.eat("comma")) {
                    inputNames.push(p.ident());
                }
                p.expect("colon");
                const typeTok = p.ident();
                let isGrid: boolean;
                if (typeTok === "R1") isGrid = false;
                else if (typeTok === "grid") isGrid = true;
                else {
                    throw p.err(
                        "0.2 inputs are scalars or grids: `input a, b: R1 [in [lo, hi]]` or `input d: grid [in [lo, hi]] [pad v]`",
                    );
                }
                if ((isGrid && inputs.length > 0) || (!isGrid && grid !== null)) {
                    throw p.err("a program's inputs are either all R1 or all grid");
                }

                let range: Range = [-Infinity, Infinity];
                if (p.eatIdent("in")) {
                    p.expect("lbracket");
                    const lo = p.signed();
                    p.expect("comma");
                    const hi = p.signed();
                    p.expect("rbracket");
                    if (!(lo <= hi)) {
                        throw p.err("domain needs lo <= hi");
                    }
                    range = [lo, hi];
                }

                let pad = 0;
                if (isGrid && p.eatIdent("pad")) {
                    pad = p.signed();
                    if (!(range[0] <= pad && pad <= range[1])) {
                        throw p.err("the pad value must lie in the input's interval");
                    }
                } else if (isGrid && (range[0] > 0 || range[1] < 0)) {
                    throw p.err("the default pad 0 is outside the interval: add `pad v`");
                }
                p.end();

                const declared = grid ? grid.channels.length : inputs.length;
                if (outputs.length > 0 || env.size > declared) {
                    throw p.err("declare inputs before `let` and `output`");
                }

                if (isGrid) {
                    if (!grid) grid = { channels: [], taps: [] };
                    for (const n of inputNames) {
                        p.fresh(n, env);
                        env.set(n, Affine.constant(0));
                        grid.channels.push({ name: n, range, pad });
                    }
                } else {
                    for (const n of inputNames) {
                        p.fresh(n, env);
                        const a = graph.input(inputs.length, range, s.line);
                        env.set(n, a);
                        inputs.push([n, range]);
                    }
                }
                break;
            }

            case "let":
            case "output": {
                const name = p.ident();
                p.fresh(name, env);
                p.expect("eq");
                const start = p.i;
                const sc: Scope = {
                    g: graph,
                    env,
                    grid,
                    inputs,
                    taps,
                    stmts,
                    lets,
                    shifted,
                    shift: [0, 0],
                };
                const v = p.expr(sc);
                p.end();
                names.push([name, v]);
                if (head === "output") {
                    outputs.push([name, v]);
                }
                if (grid !== null) {
                    lets.set(name, [i, start]);
                }
                env.set(name, v);
                break;
            }

            case "conserve":
                throw p.err("`conserve` proofs are not supported in the TypeScript WIR 0.2 compiler");

            case "assert": {
                if (grid !== null) {
                    throw p.err("grid programs do not take asserts yet (check them against a simulator)");
                }
                while (true) {
                    const name = p.ident();
                    const outputIdx = outputs.findIndex(([n]) => n === name);
                    if (outputIdx === -1) {
                        throw p.err(`\`${name}\` is not an output`);
                    }
                    p.expect("lparen");
                    const point: number[] = [];
                    if (!p.eat("rparen")) {
                        while (true) {
                            point.push(p.signed());
                            if (p.eat("rparen")) break;
                            p.expect("comma");
                        }
                    }
                    if (point.length !== inputs.length) {
                        throw p.err(
                            `\`${name}(..)\` needs ${inputs.length} values, one per input in declaration order`,
                        );
                    }
                    p.expect("eqeq");
                    const value = p.signed();
                    asserts.push({ output: outputIdx, point, value, line: s.line, text: s.text });
                    if (!p.eat("comma")) {
                        p.end();
                        break;
                    }
                }
                break;
            }

            default:
                throw p.err(
                    `unknown statement \`${head}\` (0.2 has input, let, output, assert)`,
                );
        }
    }

    if ((inputs.length === 0 && grid === null) || outputs.length === 0) {
        throw new WirError("a 0.2 program needs at least one input and one output");
    }

    if (grid && grid.taps.length === 0) {
        // A grid rule that reads nothing still needs one input to be a network.
        const c = grid.channels[0];
        graph.input(0, c.range, 0);
        inputs.push([c.name, c.range]);
        grid.taps.push([0, 0, 0]);
    }

    return {
        inputs,
        outputs,
        graph,
        asserts,
        grid,
        names,
        eval(x: readonly number[]): number[] {
            const v = graph.eval(x);
            return outputs.map(([, a]) => evalAffine(a, v));
        },
    };
}

type Rep = readonly [units: ReadonlyArray<readonly [unit: number, coef: number]>, c: number];

/**
 * Lay a lowered graph out as an MLP: one hidden layer per ReLU depth, with
 * carry units for values that skip layers.
 */
export function layer(p: DeepProgram): { weights: DeepWeights; costs: DeepCost[] } {
    const g = p.graph;
    const n = g.nodes.length;

    // Mark nodes reachable from outputs.
    const live = new Uint8Array(n);
    const stack: number[] = [];
    for (const [, a] of p.outputs) {
        for (const id of a.terms.keys()) stack.push(id);
    }
    while (stack.length > 0) {
        const id = stack.pop()!;
        if (live[id]) continue;
        live[id] = 1;
        const node = g.nodes[id];
        if (node.kind === "relu") {
            for (const dep of node.affine.terms.keys()) stack.push(dep);
        }
    }

    let depthMax = 0;
    for (let i = 0; i < n; i++) {
        if (live[i] && g.depth[i] > depthMax) depthMax = g.depth[i];
    }

    // Last hidden layer at which node i must be present.
    const need = new Int32Array(n);
    for (let i = 0; i < n; i++) {
        if (!live[i]) continue;
        const node = g.nodes[i];
        if (node.kind === "relu") {
            const req = g.depth[i] - 1;
            for (const j of node.affine.terms.keys()) {
                if (req > need[j]) need[j] = req;
            }
        }
    }
    for (const [, a] of p.outputs) {
        for (const j of a.terms.keys()) {
            if (depthMax > need[j]) need[j] = depthMax;
        }
    }

    let rep: Array<Rep | null> = new Array(n).fill(null);
    for (let i = 0; i < n; i++) {
        const node = g.nodes[i];
        if (node.kind === "input") {
            rep[i] = [[[node.index, 1]], 0];
        }
    }

    const rowOf = (a: Affine, width: number): [Float64Array, number] => {
        const row = new Float64Array(width);
        let b = a.c;
        for (const [j, k] of a.terms) {
            const r = rep[j];
            if (!r) throw new Error(`internal error: node ${j} read before it exists`);
            for (const [u, v] of r[0]) {
                row[u] += k * v;
            }
            b += k * r[1];
        }
        return [row, b];
    };

    const toLayer = (rows: Array<[Float64Array, number]>, cols: number): LayerWeights => {
        const w = new Float64Array(rows.length * cols);
        const b = new Float64Array(rows.length);
        for (let r = 0; r < rows.length; r++) {
            w.set(rows[r][0], r * cols);
            b[r] = rows[r][1];
        }
        return { w, rows: rows.length, cols, b };
    };

    const layers: LayerWeights[] = [];
    const costs: DeepCost[] = [];
    let width = p.inputs.length;

    for (let d = 1; d <= depthMax; d++) {
        const rows: Array<[Float64Array, number]> = [];
        const next: Array<Rep | null> = new Array(n).fill(null);
        const perLine = new Map<number | null, number>();

        for (let i = 0; i < n; i++) {
            if (!live[i]) continue;
            if (g.depth[i] === d) {
                const node = g.nodes[i];
                if (node.kind !== "relu") throw new Error("internal error: expected relu node");
                rows.push(rowOf(node.affine, width));
                next[i] = [[[rows.length - 1, 1]], 0];
                const ln = g.line[i];
                perLine.set(ln, (perLine.get(ln) ?? 0) + 1);
            } else if (g.depth[i] < d && need[i] >= d) {
                const v = Affine.node(i);
                const [lo, hi] = g.range[i];
                const first = rows.length;
                if (Number.isFinite(lo)) {
                    rows.push(rowOf(v.plus(-lo), width));
                    next[i] = [[[first, 1]], lo];
                } else if (Number.isFinite(hi)) {
                    rows.push(rowOf(v.scale(-1).plus(hi), width));
                    next[i] = [[[first, -1]], hi];
                } else {
                    rows.push(rowOf(v, width));
                    rows.push(rowOf(v.scale(-1), width));
                    next[i] = [
                        [
                            [first, 1],
                            [first + 1, -1],
                        ],
                        0,
                    ];
                }
                const added = rows.length - first;
                perLine.set(null, (perLine.get(null) ?? 0) + added);
            }
        }

        const keys = Array.from(perLine.keys()).sort((a, b) => {
            if (a === null) return b === null ? 0 : -1;
            if (b === null) return 1;
            return a - b;
        });
        for (const ln of keys) {
            costs.push({ layer: d, line: ln, units: perLine.get(ln)! });
        }

        const lw = toLayer(rows, width);
        layers.push(lw);
        width = lw.rows;
        rep = next;
    }

    const outRows: Array<[Float64Array, number]> = p.outputs.map(([, a]) => rowOf(a, width));
    layers.push(toLayer(outRows, width));

    return {
        weights: {
            layers,
            inputs: p.inputs.map(([name]) => name),
            outputs: p.outputs.map(([name]) => name),
        },
        costs,
    };
}

/** Compile a `wir 0.2` source string and verify all `assert` statements. */
export function compileWir(src: string, options: CompileOptions = {}): DeepCompiled {
    const tolerance = options.tolerance ?? 1e-6;
    const program = lower(src);
    const { weights, costs } = layer(program);

    for (const a of program.asserts) {
        const got = evalDeepWeights(weights, a.point)[a.output];
        if (!(Math.abs(got - a.value) <= tolerance)) {
            throw WirError.at(
                a.line,
                a.text,
                `assert failed: ${program.outputs[a.output][0]}(${a.point.join(", ")}) = ${got} (expected ${a.value})`,
            );
        }
    }

    const stencil: StencilWeights | null = program.grid
        ? {
              net: weights,
              channels: program.grid.channels.map(c => c.name),
              pads: program.grid.channels.map(c => c.pad),
              taps: program.grid.taps,
          }
        : null;

    return { program, weights, stencil, costs };
}
