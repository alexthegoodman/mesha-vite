/**
 * Zero-dependency runtime evaluators for compiled WIR 0.2 networks and stencils.
 * Accepts both sparse (`rows: [[col, w, ...]]`) and dense (`W: [[...]]`) JSON.
 */

import type { CompiledWeightsJson, DenseLayerJson, SparseLayerJson, Tap } from "./compiler";

interface CompiledRow {
    idx: Int32Array;
    w: Float64Array;
}

interface CompiledLayer {
    rows: CompiledRow[];
    b: Float64Array;
}

export interface WirNet {
    readonly inputCount: number;
    readonly outputCount: number;
    /**
     * Evaluate the network on `x`.
     * Returns an internal `Float64Array` slice (reused across calls; copy if you need to keep it).
     */
    eval(x: ArrayLike<number>): Float64Array;
}

function isSparseLayer(layer: SparseLayerJson | DenseLayerJson): layer is SparseLayerJson {
    return "rows" in layer;
}

function compileLayer(layer: SparseLayerJson | DenseLayerJson): CompiledLayer {
    if (isSparseLayer(layer)) {
        const rows: CompiledRow[] = layer.rows.map(r => {
            const n = r.length / 2;
            const idx = new Int32Array(n);
            const w = new Float64Array(n);
            for (let i = 0; i < n; i++) {
                idx[i] = r[2 * i];
                w[i] = r[2 * i + 1];
            }
            return { idx, w };
        });
        return { rows, b: Float64Array.from(layer.b) };
    }

    const rows: CompiledRow[] = layer.W.map(row => {
        const idxs: number[] = [];
        const ws: number[] = [];
        for (let c = 0; c < row.length; c++) {
            const v = row[c];
            if (v !== 0) {
                idxs.push(c);
                ws.push(v);
            }
        }
        return { idx: Int32Array.from(idxs), w: Float64Array.from(ws) };
    });
    return { rows, b: Float64Array.from(layer.b) };
}

/**
 * Create a fast, zero-skipping evaluator from compiled sparse or dense WIR JSON.
 */
export function createNet(spec: {
    inputs?: readonly string[];
    taps?: readonly Tap[];
    outputs: readonly string[];
    layers: ReadonlyArray<SparseLayerJson | DenseLayerJson>;
}): WirNet {
    const layers = spec.layers.map(compileLayer);
    const inputCount = spec.taps ? spec.taps.length : (spec.inputs?.length ?? 0);
    const outputCount = spec.outputs.length;

    let maxWidth = inputCount;
    for (const l of layers) {
        if (l.rows.length > maxWidth) maxWidth = l.rows.length;
    }

    let a = new Float64Array(maxWidth);
    let b = new Float64Array(maxWidth);

    return {
        inputCount,
        outputCount,
        eval(x: ArrayLike<number>): Float64Array {
            if (x.length !== inputCount) {
                throw new Error(`Expected ${inputCount} inputs, got ${x.length}`);
            }
            for (let i = 0; i < inputCount; i++) {
                a[i] = x[i];
            }
            for (let k = 0; k < layers.length; k++) {
                const layer = layers[k];
                const last = k === layers.length - 1;
                const { rows, b: bias } = layer;
                for (let r = 0; r < rows.length; r++) {
                    const { idx, w } = rows[r];
                    let z = bias[r];
                    for (let i = 0; i < idx.length; i++) {
                        z += w[i] * a[idx[i]];
                    }
                    b[r] = last || z > 0 ? z : 0;
                }
                const tmp = a;
                a = b;
                b = tmp;
            }
            return a.subarray(0, outputCount);
        },
    };
}

export interface WirStencil {
    readonly channels: readonly string[];
    readonly pads: readonly number[];
    readonly taps: readonly Tap[];
    readonly outputs: readonly string[];
    readonly net: WirNet;
    /** Evaluate the cell network at a single `(row, col)` cell on `fields`. */
    evalAt(fields: ReadonlyArray<ArrayLike<number>>, h: number, w: number, row: number, col: number): Float64Array;
    /** Apply the stencil to every cell of an `h x w` grid. Returns one `Float64Array` per output. */
    apply(fields: ReadonlyArray<ArrayLike<number>>, h: number, w: number): Float64Array[];
}

export function createStencil(spec: Extract<CompiledWeightsJson, { taps: Tap[] }>): WirStencil {
    const net = createNet(spec);
    const { channels, pads, taps, outputs } = spec;
    const x = new Float64Array(taps.length);

    const evalAt = (
        fields: ReadonlyArray<ArrayLike<number>>,
        h: number,
        w: number,
        row: number,
        col: number,
    ): Float64Array => {
        for (let i = 0; i < taps.length; i++) {
            const [ch, dy, dx] = taps[i];
            const y = row + dy;
            const z = col + dx;
            x[i] = y < 0 || z < 0 || y >= h || z >= w ? pads[ch] : fields[ch][y * w + z];
        }
        return net.eval(x);
    };

    const apply = (fields: ReadonlyArray<ArrayLike<number>>, h: number, w: number): Float64Array[] => {
        const size = h * w;
        const out = outputs.map(() => new Float64Array(size));
        for (let r = 0; r < h; r++) {
            for (let c = 0; c < w; c++) {
                const res = evalAt(fields, h, w, r, c);
                const idx = r * w + c;
                for (let o = 0; o < out.length; o++) {
                    out[o][idx] = res[o];
                }
            }
        }
        return out;
    };

    return { channels, pads, taps, outputs, net, evalAt, apply };
}
