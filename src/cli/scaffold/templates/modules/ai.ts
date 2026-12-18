import type { ScaffoldModuleDef } from "../../types";

export const AI_MODULES: ScaffoldModuleDef[] = [
    {
        id: "wir-runtime",
        category: "AI & Navigation",
        description: "Zero-dependency evaluator for compiled WIR 0.2 JSON networks (sparse & dense) with named input packing, output lookup, and argmax/inertia helpers.",
        dependencies: [],
        publicApi: [
            "createWirModel(spec)",
            "loadWirModel(url)",
            "WirModel.eval(values)",
            "WirModel.evalMap(map)",
            "WirModel.pack(map, out?)",
            "WirModel.read(name, out?)",
            "WirModel.argmax(prefix, count, out?)",
            "WirModel.setOneHot(map, prefix, count, activeIndex)",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/wir-runtime.ts",
                content: `export interface WirSparseLayer {
    rows: number[][];
    b: number[];
}

export interface WirDenseLayer {
    W: number[][];
    b: number[];
}

export interface WirWeightsSpec {
    format?: string;
    inputs: readonly string[];
    outputs: readonly string[];
    layers: ReadonlyArray<WirSparseLayer | WirDenseLayer>;
}

interface CompiledRow {
    idx: Int32Array;
    w: Float64Array;
}

interface CompiledLayer {
    rows: CompiledRow[];
    b: Float64Array;
}

export interface WirModel {
    readonly inputs: readonly string[];
    readonly outputs: readonly string[];
    readonly inputCount: number;
    readonly outputCount: number;
    /** Evaluate raw ordered input vector. Reuses an internal output buffer; copy if retaining. */
    eval(values: ArrayLike<number>): Float64Array;
    /** Pack named inputs into a reusable (or caller-provided) Float64Array. Missing names default to 0. */
    pack(values: Record<string, number>, target?: Float64Array): Float64Array;
    /** Pack named inputs and evaluate in one call. */
    evalMap(values: Record<string, number>): Float64Array;
    /** Read a named output from the last eval (or a supplied output buffer). */
    read(name: string, out?: ArrayLike<number>): number;
    /** Find the winning index among one-hot outputs named \`\${prefix}0\`..\`\${prefix}\${count - 1}\`. */
    argmax(prefix: string, count: number, out?: ArrayLike<number>): number;
    /** Populate one-hot inertia inputs named \`\${prefix}0\`..\`\${prefix}\${count - 1}\` on a map. */
    setOneHot(target: Record<string, number>, prefix: string, count: number, activeIndex: number): void;
}

function isSparseLayer(layer: WirSparseLayer | WirDenseLayer): layer is WirSparseLayer {
    return "rows" in layer;
}

function compileLayer(layer: WirSparseLayer | WirDenseLayer): CompiledLayer {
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

export function createWirModel(spec: WirWeightsSpec): WirModel {
    const layers = spec.layers.map(compileLayer);
    const inputCount = spec.inputs.length;
    const outputCount = spec.outputs.length;

    const inputIndex = new Map<string, number>();
    for (let i = 0; i < inputCount; i++) inputIndex.set(spec.inputs[i], i);

    const outputIndex = new Map<string, number>();
    for (let i = 0; i < outputCount; i++) outputIndex.set(spec.outputs[i], i);

    let maxWidth = Math.max(inputCount, outputCount);
    for (const l of layers) {
        if (l.rows.length > maxWidth) maxWidth = l.rows.length;
    }

    let a = new Float64Array(maxWidth);
    let b = new Float64Array(maxWidth);
    const packBuf = new Float64Array(inputCount);
    let lastOut: Float64Array = new Float64Array(outputCount);

    const evalVec = (values: ArrayLike<number>): Float64Array => {
        if (values.length !== inputCount) {
            throw new Error(\`WIR expected \${inputCount} inputs, got \${values.length}\`);
        }
        for (let i = 0; i < inputCount; i++) a[i] = values[i];
        for (let k = 0; k < layers.length; k++) {
            const layer = layers[k];
            const last = k === layers.length - 1;
            const { rows, b: bias } = layer;
            for (let r = 0; r < rows.length; r++) {
                const { idx, w } = rows[r];
                let z = bias[r];
                for (let i = 0; i < idx.length; i++) z += w[i] * a[idx[i]];
                b[r] = last || z > 0 ? z : 0;
            }
            const tmp = a;
            a = b;
            b = tmp;
        }
        lastOut = a.subarray(0, outputCount);
        return lastOut;
    };

    const pack = (values: Record<string, number>, target = packBuf): Float64Array => {
        target.fill(0);
        for (const [k, v] of Object.entries(values)) {
            const idx = inputIndex.get(k);
            if (idx !== undefined) target[idx] = v;
        }
        return target;
    };

    return {
        inputs: spec.inputs,
        outputs: spec.outputs,
        inputCount,
        outputCount,
        eval: evalVec,
        pack,
        evalMap(values) {
            return evalVec(pack(values, packBuf));
        },
        read(name, out = lastOut) {
            const idx = outputIndex.get(name);
            return idx === undefined ? 0 : out[idx];
        },
        argmax(prefix, count, out = lastOut) {
            let bestIdx = 0;
            let bestVal = -Infinity;
            for (let i = 0; i < count; i++) {
                const idx = outputIndex.get(\`\${prefix}\${i}\`);
                const val = idx === undefined ? -Infinity : out[idx];
                if (val > bestVal) {
                    bestVal = val;
                    bestIdx = i;
                }
            }
            return bestIdx;
        },
        setOneHot(target, prefix, count, activeIndex) {
            for (let i = 0; i < count; i++) {
                target[\`\${prefix}\${i}\`] = i === activeIndex ? 1 : 0;
            }
        },
    };
}

export async function loadWirModel(url: string): Promise<WirModel> {
    const res = await fetch(url);
    if (!res.ok) {
        throw new Error(\`Failed to load WIR model from \${url}: \${res.status} \${res.statusText}\`);
    }
    const spec = (await res.json()) as WirWeightsSpec;
    return createWirModel(spec);
}
`,
            },
        ],
        seams: [
            {
                file: "src/game.ts",
                seam: "imports",
                code: `import { createWirModel, loadWirModel } from "./modules/wir-runtime";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `void createWirModel; void loadWirModel;`,
            },
        ],
    },
    {
        id: "flow-field",
        category: "AI & Navigation",
        description: "2D weighted Dijkstra flow field with 8-direction WIR-ready gradients (gp0..gp7), blocked flags (b0..b7), and objective caching.",
        dependencies: [],
        publicApi: [
            "createFlowField(options)",
            "createFlowFieldCache(options)",
            "FlowField.distanceAt(x, z)",
            "FlowField.senseAt(x, z)",
            "FlowField.sampleDir(x, z)",
            "FlowFieldCache.get(key, goalX, goalZ, domain?)",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/flow-field.ts",
                content: `/**
 * 8 compass directions matching WIR heading conventions:
 * 0: E (+1,0), 1: NE (+1,-1), 2: N (0,-1), 3: NW (-1,-1),
 * 4: W (-1,0), 5: SW (-1,+1), 6: S (0,+1), 7: SE (+1,+1).
 */
export const HEADING_DIRS: ReadonlyArray<readonly [dx: number, dz: number]> = [
    [1, 0],
    [1, -1],
    [0, -1],
    [-1, -1],
    [-1, 0],
    [-1, 1],
    [0, 1],
    [1, 1],
];

export const HEADING_UNIT_DIRS: ReadonlyArray<readonly [ux: number, uz: number]> = HEADING_DIRS.map(([dx, dz]) => {
    const len = Math.hypot(dx, dz);
    return [dx / len, dz / len];
});

export interface FlowFieldOptions {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    cellSize: number;
    /** Return movement cost (> 0) at world (x, z), or <= 0 / Infinity for impassable terrain. */
    costAt: (x: number, z: number) => number;
    goalX: number;
    goalZ: number;
}

export interface WirNavSense {
    /** Distance in world units (Infinity if unreachable). */
    distance: number;
    /** Goal gradients for headings 0..7 (-1 = worse, 0 = flat/blocked, +1 = closer to goal). */
    gp: [number, number, number, number, number, number, number, number];
    /** Blocked flags for headings 0..7 (0 = passable, 1 = blocked). */
    b: [number, number, number, number, number, number, number, number];
}

export interface FlowField {
    readonly cols: number;
    readonly rows: number;
    readonly cellSize: number;
    readonly minX: number;
    readonly minZ: number;
    readonly goalX: number;
    readonly goalZ: number;
    isPassable(x: number, z: number): boolean;
    distanceAt(x: number, z: number): number;
    senseAt(x: number, z: number): WirNavSense;
    sampleDir(x: number, z: number): [number, number];
}

class MinHeap {
    private idx: number[] = [];
    private pri: number[] = [];

    get size(): number {
        return this.idx.length;
    }

    push(cell: number, dist: number): void {
        const i = this.idx.length;
        this.idx.push(cell);
        this.pri.push(dist);
        this.siftUp(i);
    }

    pop(): [number, number] {
        const topIdx = this.idx[0];
        const topPri = this.pri[0];
        const lastIdx = this.idx.pop()!;
        const lastPri = this.pri.pop()!;
        if (this.idx.length > 0) {
            this.idx[0] = lastIdx;
            this.pri[0] = lastPri;
            this.siftDown(0);
        }
        return [topIdx, topPri];
    }

    private siftUp(i: number): void {
        while (i > 0) {
            const p = (i - 1) >> 1;
            if (this.pri[p] <= this.pri[i]) break;
            this.swap(i, p);
            i = p;
        }
    }

    private siftDown(i: number): void {
        const n = this.idx.length;
        while (true) {
            let smallest = i;
            const l = i * 2 + 1;
            const r = l + 1;
            if (l < n && this.pri[l] < this.pri[smallest]) smallest = l;
            if (r < n && this.pri[r] < this.pri[smallest]) smallest = r;
            if (smallest === i) break;
            this.swap(i, smallest);
            i = smallest;
        }
    }

    private swap(a: number, b: number): void {
        const ti = this.idx[a];
        const tp = this.pri[a];
        this.idx[a] = this.idx[b];
        this.pri[a] = this.pri[b];
        this.idx[b] = ti;
        this.pri[b] = tp;
    }
}

export function createFlowField(opts: FlowFieldOptions): FlowField {
    const cellSize = Math.max(0.5, opts.cellSize);
    const cols = Math.max(2, Math.ceil((opts.maxX - opts.minX) / cellSize));
    const rows = Math.max(2, Math.ceil((opts.maxZ - opts.minZ) / cellSize));
    const count = cols * rows;

    const costs = new Float32Array(count);
    const dist = new Float32Array(count);
    dist.fill(Infinity);

    for (let r = 0; r < rows; r++) {
        const wz = opts.minZ + (r + 0.5) * cellSize;
        for (let c = 0; c < cols; c++) {
            const wx = opts.minX + (c + 0.5) * cellSize;
            const raw = opts.costAt(wx, wz);
            costs[r * cols + c] = raw > 0 && Number.isFinite(raw) ? raw : Infinity;
        }
    }

    const toCell = (x: number, z: number): [number, number] => [
        Math.max(0, Math.min(cols - 1, Math.floor((x - opts.minX) / cellSize))),
        Math.max(0, Math.min(rows - 1, Math.floor((z - opts.minZ) / cellSize))),
    ];

    let [gc, gr] = toCell(opts.goalX, opts.goalZ);
    // If the requested goal sits on an impassable cell, snap to nearest passable neighbor within 6 cells.
    if (!Number.isFinite(costs[gr * cols + gc])) {
        let bestD = Infinity;
        let bc = gc;
        let br = gr;
        const rad = 6;
        for (let dr = -rad; dr <= rad; dr++) {
            for (let dc = -rad; dc <= rad; dc++) {
                const nr = gr + dr;
                const nc = gc + dc;
                if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
                if (!Number.isFinite(costs[nr * cols + nc])) continue;
                const d = dr * dr + dc * dc;
                if (d < bestD) {
                    bestD = d;
                    bc = nc;
                    br = nr;
                }
            }
        }
        gc = bc;
        gr = br;
    }

    const heap = new MinHeap();
    const goalIdx = gr * cols + gc;
    if (Number.isFinite(costs[goalIdx])) {
        dist[goalIdx] = 0;
        heap.push(goalIdx, 0);
    }

    while (heap.size > 0) {
        const [curIdx, curD] = heap.pop();
        if (curD > dist[curIdx]) continue;
        const cr = Math.floor(curIdx / cols);
        const cc = curIdx - cr * cols;

        for (let h = 0; h < 8; h++) {
            const [dc, dr] = HEADING_DIRS[h];
            const nc = cc + dc;
            const nr = cr + dr;
            if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
            const nIdx = nr * cols + nc;
            const cCost = costs[nIdx];
            if (!Number.isFinite(cCost)) continue;
            // Prevent diagonal corner cutting through two blocked cardinal neighbors.
            if (dc !== 0 && dr !== 0) {
                if (!Number.isFinite(costs[cr * cols + nc]) || !Number.isFinite(costs[nr * cols + cc])) {
                    continue;
                }
            }
            const stepLen = dc !== 0 && dr !== 0 ? Math.SQRT2 : 1;
            const nd = curD + stepLen * cellSize * (0.5 * (costs[curIdx] + cCost));
            if (nd < dist[nIdx]) {
                dist[nIdx] = nd;
                heap.push(nIdx, nd);
            }
        }
    }

    const isCellPassable = (c: number, r: number): boolean => {
        if (c < 0 || r < 0 || c >= cols || r >= rows) return false;
        return Number.isFinite(costs[r * cols + c]);
    };

    const distanceAt = (x: number, z: number): number => {
        const [c, r] = toCell(x, z);
        return dist[r * cols + c];
    };

    const senseAt = (x: number, z: number): WirNavSense => {
        const [c, r] = toCell(x, z);
        const here = dist[r * cols + c];
        const gp: [number, number, number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0, 0, 0];
        const b: [number, number, number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0, 0, 0];

        let minNbr = here;
        for (let h = 0; h < 8; h++) {
            const [dc, dr] = HEADING_DIRS[h];
            const nc = c + dc;
            const nr = r + dr;
            const diagBlocked = dc !== 0 && dr !== 0 && (!isCellPassable(nc, r) || !isCellPassable(c, nr));
            if (!isCellPassable(nc, nr) || diagBlocked) {
                b[h] = 1;
                gp[h] = 0;
                continue;
            }
            const nd = dist[nr * cols + nc];
            if (!Number.isFinite(nd)) {
                b[h] = 0;
                gp[h] = 0;
                continue;
            }
            if (nd < minNbr) minNbr = nd;
            if (!Number.isFinite(here)) {
                gp[h] = 1;
            } else if (nd < here - 0.05) {
                gp[h] = 1;
            } else if (nd > here + 0.05) {
                gp[h] = -1;
            } else {
                gp[h] = 0;
            }
        }

        // If standing on an impassable cell, prefer any neighbor with finite distance.
        if (!Number.isFinite(here) && minNbr === here) {
            for (let h = 0; h < 8; h++) {
                if (b[h] === 0) gp[h] = 1;
            }
        }

        return { distance: here, gp, b };
    };

    const sampleDir = (x: number, z: number): [number, number] => {
        const [c, r] = toCell(x, z);
        let bestH = -1;
        let bestD = dist[r * cols + c];
        for (let h = 0; h < 8; h++) {
            const [dc, dr] = HEADING_DIRS[h];
            const nc = c + dc;
            const nr = r + dr;
            const diagBlocked = dc !== 0 && dr !== 0 && (!isCellPassable(nc, r) || !isCellPassable(c, nr));
            if (!isCellPassable(nc, nr) || diagBlocked) continue;
            const nd = dist[nr * cols + nc];
            if (nd < bestD) {
                bestD = nd;
                bestH = h;
            }
        }
        if (bestH === -1) return [0, 0];
        return [HEADING_UNIT_DIRS[bestH][0], HEADING_UNIT_DIRS[bestH][1]];
    };

    return {
        cols,
        rows,
        cellSize,
        minX: opts.minX,
        minZ: opts.minZ,
        goalX: opts.goalX,
        goalZ: opts.goalZ,
        isPassable: (x, z) => {
            const [c, r] = toCell(x, z);
            return isCellPassable(c, r);
        },
        distanceAt,
        senseAt,
        sampleDir,
    };
}

export interface FlowFieldCacheOptions {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    cellSize: number;
    costAt: (x: number, z: number, domain: string) => number;
    maxEntries?: number;
}

export interface FlowFieldCache {
    get(key: string, goalX: number, goalZ: number, domain?: string): FlowField;
    invalidate(keyPrefix?: string): void;
    readonly size: number;
}

export function createFlowFieldCache(opts: FlowFieldCacheOptions): FlowFieldCache {
    const maxEntries = opts.maxEntries ?? 48;
    const map = new Map<string, FlowField>();

    return {
        get size() {
            return map.size;
        },
        get(key, goalX, goalZ, domain = "ground") {
            const fullKey = \`\${domain}:\${key}\`;
            const cached = map.get(fullKey);
            if (
                cached &&
                Math.hypot(cached.goalX - goalX, cached.goalZ - goalZ) <= opts.cellSize * 0.75
            ) {
                // LRU refresh
                map.delete(fullKey);
                map.set(fullKey, cached);
                return cached;
            }
            const field = createFlowField({
                minX: opts.minX,
                maxX: opts.maxX,
                minZ: opts.minZ,
                maxZ: opts.maxZ,
                cellSize: opts.cellSize,
                goalX,
                goalZ,
                costAt: (x, z) => opts.costAt(x, z, domain),
            });
            map.set(fullKey, field);
            if (map.size > maxEntries) {
                const oldest = map.keys().next().value;
                if (oldest !== undefined) map.delete(oldest);
            }
            return field;
        },
        invalidate(keyPrefix) {
            if (!keyPrefix) {
                map.clear();
                return;
            }
            for (const k of [...map.keys()]) {
                if (k.includes(keyPrefix)) map.delete(k);
            }
        },
    };
}
`,
            },
        ],
        seams: [
            {
                file: "src/game.ts",
                seam: "imports",
                code: `import { createFlowFieldCache } from "./modules/flow-field";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `void createFlowFieldCache;`,
            },
        ],
    },
];
