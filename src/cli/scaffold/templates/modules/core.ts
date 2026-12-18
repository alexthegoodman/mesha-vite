import type { ScaffoldModuleDef } from "../../types";

export const CORE_MODULES: ScaffoldModuleDef[] = [
    {
        id: "ecs",
        category: "Game Systems",
        description: "Lightweight typed Entity-Component-System store.",
        dependencies: [],
        publicApi: ["createWorld()", "World.spawn()", "World.set(entity, store, value)", "World.query(...stores)"],
        uniforms: [],
        files: [
            {
                path: "src/modules/ecs.ts",
                content: `export type Entity = number;
export type ComponentStore<T> = Map<Entity, T>;

export interface World {
    spawn(): Entity;
    destroy(entity: Entity): void;
    createStore<T>(): ComponentStore<T>;
    query(...stores: ComponentStore<unknown>[]): Entity[];
}

export function createWorld(): World {
    let nextId = 1;
    const stores: ComponentStore<unknown>[] = [];

    return {
        spawn: () => nextId++,
        destroy(entity) {
            for (const s of stores) s.delete(entity);
        },
        createStore<T>() {
            const store = new Map<Entity, T>();
            stores.push(store as ComponentStore<unknown>);
            return store;
        },
        query(...qStores) {
            if (qStores.length === 0) return [];
            const [first, ...rest] = qStores;
            const out: Entity[] = [];
            for (const e of first.keys()) {
                if (rest.every(s => s.has(e))) out.push(e);
            }
            return out;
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
                code: `import { createWorld } from "./modules/ecs";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const world = createWorld();\nvoid world;`,
            },
        ],
    },
    {
        id: "event-bus",
        category: "Utilities",
        description: "Typed pub/sub event bus for decoupled game and UI communication.",
        dependencies: [],
        publicApi: ["createEventBus<Events>()", "EventBus.on(event, fn)", "EventBus.once(event, fn)", "EventBus.emit(event, payload)"],
        uniforms: [],
        files: [
            {
                path: "src/modules/event-bus.ts",
                content: `export type EventHandler<T> = (payload: T) => void;

export interface EventBus<E extends Record<string, unknown>> {
    on<K extends keyof E>(event: K, handler: EventHandler<E[K]>): () => void;
    once<K extends keyof E>(event: K, handler: EventHandler<E[K]>): () => void;
    off<K extends keyof E>(event: K, handler: EventHandler<E[K]>): void;
    emit<K extends keyof E>(event: K, payload: E[K]): void;
    clear(): void;
}

export function createEventBus<E extends Record<string, unknown>>(): EventBus<E> {
    const map = new Map<keyof E, Set<EventHandler<unknown>>>();

    const off = <K extends keyof E>(event: K, handler: EventHandler<E[K]>) => {
        map.get(event)?.delete(handler as EventHandler<unknown>);
    };

    const on = <K extends keyof E>(event: K, handler: EventHandler<E[K]>): (() => void) => {
        let set = map.get(event);
        if (!set) {
            set = new Set();
            map.set(event, set);
        }
        set.add(handler as EventHandler<unknown>);
        return () => off(event, handler);
    };

    return {
        on,
        once(event, handler) {
            const unsub = on(event, payload => {
                unsub();
                handler(payload);
            });
            return unsub;
        },
        off,
        emit(event, payload) {
            const set = map.get(event);
            if (!set) return;
            for (const fn of [...set]) {
                fn(payload);
            }
        },
        clear() {
            map.clear();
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
                code: `import { createEventBus } from "./modules/event-bus";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `void createEventBus;`,
            },
        ],
    },
    {
        id: "random-seeded",
        category: "Utilities",
        description: "Deterministic seeded PRNG (Mulberry32) for reproducible maps and AI rolls.",
        dependencies: [],
        publicApi: ["createSeededRng(seed)", "SeededRng.next()", "SeededRng.range(min, max)", "SeededRng.pick(arr)", "SeededRng.shuffle(arr)"],
        uniforms: [],
        files: [
            {
                path: "src/modules/random-seeded.ts",
                content: `export interface SeededRng {
    readonly seed: number;
    next(): number;
    range(min: number, max: number): number;
    int(minInclusive: number, maxInclusive: number): number;
    chance(probability: number): boolean;
    pick<T>(items: ReadonlyArray<T>): T;
    shuffle<T>(items: T[]): T[];
    fork(salt: number): SeededRng;
}

export function createSeededRng(seed = 1): SeededRng {
    let state = seed >>> 0;

    const next = () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    return {
        seed: seed >>> 0,
        next,
        range: (min, max) => min + (max - min) * next(),
        int: (minInclusive, maxInclusive) =>
            minInclusive + Math.floor(next() * (maxInclusive - minInclusive + 1)),
        chance: p => next() < p,
        pick<T>(items: ReadonlyArray<T>): T {
            return items[Math.floor(next() * items.length)];
        },
        shuffle<T>(items: T[]): T[] {
            for (let i = items.length - 1; i > 0; i--) {
                const j = Math.floor(next() * (i + 1));
                [items[i], items[j]] = [items[j], items[i]];
            }
            return items;
        },
        fork: salt => createSeededRng(((seed ^ Math.imul(salt | 0, 0x9e3779b1)) >>> 0) || 1),
    };
}
`,
            },
        ],
        seams: [
            {
                file: "src/game.ts",
                seam: "imports",
                code: `import { createSeededRng } from "./modules/random-seeded";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `void createSeededRng;`,
            },
        ],
    },
    {
        id: "sim-clock",
        category: "Game Systems",
        description: "Real-time simulation clock with pause, speed multiplier, accelerating time curve, and unit ticks.",
        dependencies: [],
        publicApi: [
            "createSimClock(options?)",
            "SimClock.step(realDt)",
            "SimClock.setPaused(paused)",
            "SimClock.setSpeed(multiplier)",
            "SimClock.setTargetDurationSeconds(totalSeconds)",
            "SimClock.onUnitTick(cb)",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/sim-clock.ts",
                content: `export interface SimClockOptions {
    maxTime?: number;
    startTime?: number;
    targetDurationSeconds?: number;
    /** Acceleration factor >= 1.0: 1.0 is constant rate; higher values accelerate smoothly toward maxTime. */
    acceleration?: number;
    speed?: number;
    paused?: boolean;
}

export interface SimClock {
    readonly time: number;
    readonly maxTime: number;
    readonly paused: boolean;
    readonly speed: number;
    readonly progress: number;
    readonly complete: boolean;
    readonly targetDurationSeconds: number;
    step(realDt: number): number;
    setPaused(paused: boolean): void;
    togglePaused(): boolean;
    setSpeed(multiplier: number): void;
    setTargetDurationSeconds(totalSeconds: number): void;
    ratePerRealSecond(): number;
    onUnitTick(cb: (unit: number) => void): () => void;
    reset(startTime?: number): void;
}

export function createSimClock(options: SimClockOptions = {}): SimClock {
    const maxTime = Math.max(1, options.maxTime ?? 1000);
    const accel = Math.max(1, options.acceleration ?? 2.2);
    let targetDuration = Math.max(60, options.targetDurationSeconds ?? 8 * 3600);
    let time = Math.max(0, options.startTime ?? 0);
    let lastUnit = Math.floor(time);
    let speed = Math.max(0.1, options.speed ?? 1);
    let paused = Boolean(options.paused);
    const listeners = new Set<(unit: number) => void>();

    // Normalized integral of (1 + (accel - 1) * t) on [0, 1] is 1 + (accel - 1) / 2
    const meanFactor = 1 + (accel - 1) / 2;

    const currentRate = () => {
        const t = Math.min(1, Math.max(0, time / maxTime));
        const baseRate = maxTime / targetDuration;
        const curve = (1 + (accel - 1) * t) / meanFactor;
        return baseRate * curve;
    };

    return {
        get time() {
            return time;
        },
        get maxTime() {
            return maxTime;
        },
        get paused() {
            return paused;
        },
        get speed() {
            return speed;
        },
        get progress() {
            return Math.min(1, time / maxTime);
        },
        get complete() {
            return time >= maxTime;
        },
        get targetDurationSeconds() {
            return targetDuration;
        },
        step(realDt) {
            if (paused || time >= maxTime || realDt <= 0) return 0;
            const simDt = Math.min(maxTime - time, realDt * speed * currentRate());
            time += simDt;
            const nextUnit = Math.floor(time);
            while (lastUnit < nextUnit) {
                lastUnit++;
                for (const cb of listeners) cb(lastUnit);
            }
            return simDt;
        },
        setPaused(next) {
            paused = next;
        },
        togglePaused() {
            paused = !paused;
            return paused;
        },
        setSpeed(multiplier) {
            speed = Math.max(0.1, Math.min(200, multiplier));
        },
        setTargetDurationSeconds(totalSeconds) {
            targetDuration = Math.max(60, totalSeconds);
        },
        ratePerRealSecond: () => (paused ? 0 : currentRate() * speed),
        onUnitTick(cb) {
            listeners.add(cb);
            return () => listeners.delete(cb);
        },
        reset(startTime = 0) {
            time = Math.max(0, startTime);
            lastUnit = Math.floor(time);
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
                code: `import { createSimClock } from "./modules/sim-clock";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const simClock = createSimClock();`,
            },
            {
                file: "src/game.ts",
                seam: "update",
                code: `simClock.step(dt);`,
            },
        ],
    },
    {
        id: "spatial-hash",
        category: "Game Systems",
        description: "2D XZ spatial hash grid for fast radius, neighbor, and nearest-target queries.",
        dependencies: [],
        publicApi: [
            "createSpatialHash<T>(cellSize?)",
            "SpatialHash.upsert(id, x, z)",
            "SpatialHash.remove(id)",
            "SpatialHash.queryRadius(x, z, radius)",
            "SpatialHash.queryNearest(x, z, maxRadius, filter?)",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/spatial-hash.ts",
                content: `export interface SpatialHash<T = string> {
    upsert(id: T, x: number, z: number): void;
    remove(id: T): void;
    clear(): void;
    queryRadius(x: number, z: number, radius: number): T[];
    queryNearest(x: number, z: number, maxRadius: number, filter?: (id: T) => boolean): T | null;
}

export function createSpatialHash<T = string>(cellSize = 8): SpatialHash<T> {
    const inv = 1 / Math.max(0.5, cellSize);
    const cells = new Map<string, Set<T>>();
    const entries = new Map<T, { x: number; z: number; key: string }>();

    const keyOf = (cx: number, cz: number) => \`\${cx},\${cz}\`;

    const remove = (id: T) => {
        const prev = entries.get(id);
        if (!prev) return;
        const set = cells.get(prev.key);
        if (set) {
            set.delete(id);
            if (set.size === 0) cells.delete(prev.key);
        }
        entries.delete(id);
    };

    return {
        upsert(id, x, z) {
            const cx = Math.floor(x * inv);
            const cz = Math.floor(z * inv);
            const key = keyOf(cx, cz);
            const prev = entries.get(id);
            if (prev && prev.key === key) {
                prev.x = x;
                prev.z = z;
                return;
            }
            if (prev) remove(id);
            let set = cells.get(key);
            if (!set) {
                set = new Set();
                cells.set(key, set);
            }
            set.add(id);
            entries.set(id, { x, z, key });
        },
        remove,
        clear() {
            cells.clear();
            entries.clear();
        },
        queryRadius(x, z, radius) {
            const out: T[] = [];
            const rSq = radius * radius;
            const minCx = Math.floor((x - radius) * inv);
            const maxCx = Math.floor((x + radius) * inv);
            const minCz = Math.floor((z - radius) * inv);
            const maxCz = Math.floor((z + radius) * inv);
            for (let cz = minCz; cz <= maxCz; cz++) {
                for (let cx = minCx; cx <= maxCx; cx++) {
                    const set = cells.get(keyOf(cx, cz));
                    if (!set) continue;
                    for (const id of set) {
                        const pos = entries.get(id)!;
                        const dx = pos.x - x;
                        const dz = pos.z - z;
                        if (dx * dx + dz * dz <= rSq) out.push(id);
                    }
                }
            }
            return out;
        },
        queryNearest(x, z, maxRadius, filter) {
            let best: T | null = null;
            let bestSq = maxRadius * maxRadius;
            const minCx = Math.floor((x - maxRadius) * inv);
            const maxCx = Math.floor((x + maxRadius) * inv);
            const minCz = Math.floor((z - maxRadius) * inv);
            const maxCz = Math.floor((z + maxRadius) * inv);
            for (let cz = minCz; cz <= maxCz; cz++) {
                for (let cx = minCx; cx <= maxCx; cx++) {
                    const set = cells.get(keyOf(cx, cz));
                    if (!set) continue;
                    for (const id of set) {
                        if (filter && !filter(id)) continue;
                        const pos = entries.get(id)!;
                        const dx = pos.x - x;
                        const dz = pos.z - z;
                        const dSq = dx * dx + dz * dz;
                        if (dSq <= bestSq) {
                            bestSq = dSq;
                            best = id;
                        }
                    }
                }
            }
            return best;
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
                code: `import { createSpatialHash } from "./modules/spatial-hash";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `void createSpatialHash;`,
            },
        ],
    },
];
