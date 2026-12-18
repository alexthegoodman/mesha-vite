/**
 * Affine forms, ReLU DAG, interval propagation, exact ReLU deduplication,
 * and combinators for WIR 0.2.
 */

export type Range = readonly [lo: number, hi: number];

const f64Buf = new ArrayBuffer(8);
const f64View = new Float64Array(f64Buf);
const u64View = new BigUint64Array(f64Buf);

function normalizeZero(x: number): number {
    return x === 0 ? 0 : x;
}

function f64Bits(x: number): string {
    f64View[0] = normalizeZero(x);
    return u64View[0].toString(16);
}

/**
 * `sum(coef * node) + c` over graph nodes, with zero coefficients removed.
 */
export class Affine {
    public readonly terms: Map<number, number>;
    public readonly c: number;

    constructor(terms: Map<number, number> = new Map(), c = 0) {
        this.terms = terms;
        this.c = normalizeZero(c);
    }

    static constant(c: number): Affine {
        return new Affine(new Map(), c);
    }

    static node(id: number): Affine {
        return new Affine(new Map([[id, 1]]), 0);
    }

    asConst(): number | undefined {
        return this.terms.size === 0 ? this.c : undefined;
    }

    /** `ka * a + kb * b` */
    static lin(a: Affine, ka: number, b: Affine, kb: number): Affine {
        const terms = new Map<number, number>();
        if (ka !== 0) {
            for (const [n, v] of a.terms) {
                terms.set(n, (terms.get(n) ?? 0) + ka * v);
            }
        }
        if (kb !== 0) {
            for (const [n, v] of b.terms) {
                terms.set(n, (terms.get(n) ?? 0) + kb * v);
            }
        }
        for (const [n, v] of terms) {
            if (v === 0) terms.delete(n);
        }
        return new Affine(terms, ka * a.c + kb * b.c);
    }

    add(b: Affine): Affine {
        return Affine.lin(this, 1, b, 1);
    }

    sub(b: Affine): Affine {
        return Affine.lin(this, 1, b, -1);
    }

    scale(k: number): Affine {
        if (k === 0) return Affine.constant(0);
        const terms = new Map<number, number>();
        for (const [n, v] of this.terms) {
            const nv = k * v;
            if (nv !== 0) terms.set(n, nv);
        }
        return new Affine(terms, k * this.c);
    }

    plus(c: number): Affine {
        return new Affine(new Map(this.terms), this.c + c);
    }

    eval(values: readonly number[]): number {
        return evalAffine(this, values);
    }
}

export function evalAffine(a: Affine, values: readonly number[]): number {
    let sum = a.c;
    for (const [n, k] of a.terms) {
        sum += k * values[n];
    }
    return sum;
}

export type GraphNode =
    | { kind: "input"; index: number }
    | { kind: "relu"; affine: Affine };

/**
 * ReLU nodes over inputs in creation (topological) order, with interval ranges
 * and layer depths.
 */
export class Graph {
    public readonly nodes: GraphNode[] = [];
    public readonly range: Range[] = [];
    public readonly depth: number[] = [];
    public readonly line: number[] = [];
    private readonly dedupe = new Map<string, number>();

    input(index: number, range: Range, line: number): Affine {
        const id = this.push({ kind: "input", index }, range, 0, line);
        return Affine.node(id);
    }

    private push(node: GraphNode, range: Range, depth: number, line: number): number {
        const id = this.nodes.length;
        this.nodes.push(node);
        this.range.push(range);
        this.depth.push(depth);
        this.line.push(line);
        return id;
    }

    /** Sound (not tight) interval estimate of an affine form. */
    rangeOf(a: Affine): Range {
        let lo = a.c;
        let hi = a.c;
        for (const [n, k] of a.terms) {
            const [l, h] = this.range[n];
            if (k > 0) {
                lo += k * l;
                hi += k * h;
            } else {
                lo += k * h;
                hi += k * l;
            }
        }
        return [lo, hi];
    }

    /**
     * `relu(a)`, folded away when its sign is fixed on the declared domain,
     * scaled so its smallest coefficient magnitude is 1 (keeps integer programs
     * exact), and deduplicated against identical nodes.
     */
    relu(a: Affine, line: number): Affine {
        const [lo, hi] = this.rangeOf(a);
        if (lo >= 0) return a;
        if (hi <= 0) return Affine.constant(0);
        return this.reluNode(a, line);
    }

    /** Always one hidden unit holding `a`: `relu(a - lo) + lo`. */
    unit(a: Affine, line: number): Affine | null {
        if (a.terms.size === 0) return a;
        const [lo] = this.rangeOf(a);
        if (!Number.isFinite(lo)) return null;
        return this.reluNode(a.plus(-lo), line).plus(lo);
    }

    private reluNode(a: Affine, line: number): Affine {
        let s = Infinity;
        for (const v of a.terms.values()) {
            const av = Math.abs(v);
            if (av < s) s = av;
        }
        const unit = a.scale(1 / s);

        const entries = Array.from(unit.terms.entries()).sort((x, y) => x[0] - y[0]);
        let key = "";
        for (const [n, v] of entries) {
            key += `${n}:${f64Bits(v)};`;
        }
        key += `c:${f64Bits(unit.c)}`;

        let id = this.dedupe.get(key);
        if (id === undefined) {
            let maxDepth = 0;
            for (const n of unit.terms.keys()) {
                if (this.depth[n] > maxDepth) maxDepth = this.depth[n];
            }
            const [l, h] = this.rangeOf(unit);
            id = this.push(
                { kind: "relu", affine: unit },
                [Math.max(0, l), Math.max(0, h)],
                1 + maxDepth,
                line,
            );
            this.dedupe.set(key, id);
        }

        return Affine.node(id).scale(s);
    }

    /** Evaluate every node at an input point. */
    eval(x: readonly number[]): number[] {
        const v: number[] = new Array(this.nodes.length);
        for (let i = 0; i < this.nodes.length; i++) {
            const node = this.nodes[i];
            if (node.kind === "input") {
                v[i] = x[node.index];
            } else {
                const z = evalAffine(node.affine, v);
                v[i] = z > 0 ? z : 0;
            }
        }
        return v;
    }

    // ---- Combinators (all exact compositions of ReLU + affine maps)

    abs(a: Affine, line: number): Affine {
        const p = this.relu(a, line);
        const m = this.relu(a.scale(-1), line);
        return p.add(m);
    }

    /** `max(a, b) = b + relu(a - b)` */
    max2(a: Affine, b: Affine, line: number): Affine {
        return b.add(this.relu(a.sub(b), line));
    }

    /** `min(a, b) = a - relu(a - b)` */
    min2(a: Affine, b: Affine, line: number): Affine {
        return a.sub(this.relu(a.sub(b), line));
    }

    /** `clip(a, lo, hi) = lo + relu(a - lo) - relu(a - hi)` */
    clip(a: Affine, lo: number, hi: number, line: number): Affine {
        const up = this.relu(a.plus(-lo), line);
        const down = this.relu(a.plus(-hi), line);
        return up.sub(down).plus(lo);
    }

    step(a: Affine, line: number): Affine {
        return this.clip(a, 0, 1, line);
    }

    /** `and` of bits: `relu(sum - (n - 1))` */
    and(xs: readonly Affine[], line: number): Affine {
        let sum = Affine.constant(0);
        for (const x of xs) sum = sum.add(x);
        return this.relu(sum.plus(-(xs.length - 1)), line);
    }

    /** `or` of bits: `min(sum, 1) = sum - relu(sum - 1)` */
    or(xs: readonly Affine[], line: number): Affine {
        let sum = Affine.constant(0);
        for (const x of xs) sum = sum.add(x);
        return sum.sub(this.relu(sum.plus(-1), line));
    }

    /** `c * d` for a bit `c` and bounded `d` (big-M). */
    mulBit(c: Affine, d: Affine, line: number): Affine {
        const [lo, hi] = this.rangeOf(d);
        if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
            throw new Error(
                "select needs bounded values: declare `in [lo, hi]` on the inputs they depend on",
            );
        }
        const mp = Math.max(hi, 0);
        const mn = Math.max(-lo, 0);
        const p = this.relu(Affine.lin(d, 1, c, mp).plus(-mp), line);
        const m = this.relu(Affine.lin(d, -1, c, mn).plus(-mn), line);
        return p.sub(m);
    }

    /**
     * `a * b` where one factor takes at most three integer values (integer ends,
     * width <= 2) and the other is bounded.
     */
    mulSmall(a: Affine, b: Affine, line: number): Affine {
        const isSmall = (r: Range): boolean =>
            Number.isFinite(r[0]) &&
            Number.isFinite(r[1]) &&
            Number.isInteger(r[0]) &&
            Number.isInteger(r[1]) &&
            r[1] - r[0] <= 2;

        const ra = this.rangeOf(a);
        const rb = this.rangeOf(b);
        const sa = isSmall(ra);
        const sb = isSmall(rb);

        let x: Affine;
        let t: Affine;
        let rt: Range;

        if (sb && !sa) {
            x = a;
            t = b;
            rt = rb;
        } else if (sa && !sb) {
            x = b;
            t = a;
            rt = ra;
        } else if (sa && sb) {
            if (rb[1] - rb[0] <= ra[1] - ra[0]) {
                x = a;
                t = b;
                rt = rb;
            } else {
                x = b;
                t = a;
                rt = ra;
            }
        } else {
            throw new Error(
                `\`*\` needs a constant on one side or a factor with at most three integer values (got [${ra[0]}, ${ra[1]}] and [${rb[0]}, ${rb[1]}]); for bit * value use select(c, v, 0)`,
            );
        }

        if (rt[0] === rt[1]) {
            return x.scale(rt[0]);
        }
        if (rt[1] - rt[0] === 1) {
            const c = t.plus(-rt[0]);
            return x.scale(rt[0]).add(this.mulBit(c, x, line));
        }
        const m = rt[0] + 1;
        const u = t.plus(-m);
        const up = this.mulBit(u, x, line);
        const down = this.mulBit(u.scale(-1), x, line);
        return x.scale(m).add(up).sub(down);
    }
}
