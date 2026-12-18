import type { ScaffoldModuleDef } from "../../types";

export const STRATEGY_MODULES: ScaffoldModuleDef[] = [
    {
        id: "progression-tracks",
        category: "Game Systems",
        description: "Multi-track progression/tech system supporting linear auto-discovery and optional prerequisites.",
        dependencies: [],
        publicApi: [
            "createProgressionTracks(tracks)",
            "ProgressionTracks.advance(ownerId, trackId, rate, dt)",
            "ProgressionTracks.unlock(ownerId, nodeId)",
            "ProgressionTracks.hasUnlocked(ownerId, nodeId)",
            "ProgressionTracks.getTrackProgress(ownerId, trackId)",
            "ProgressionTracks.onUnlock(cb)",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/progression-tracks.ts",
                content: `export interface ProgressionNode<TMeta = Record<string, unknown>> {
    id: string;
    label: string;
    cost: number;
    prerequisites?: string[];
    meta?: TMeta;
}

export interface ProgressionTrack<TMeta = Record<string, unknown>> {
    id: string;
    label: string;
    nodes: ProgressionNode<TMeta>[];
}

export interface TrackProgressSnapshot<TMeta = Record<string, unknown>> {
    trackId: string;
    unlockedCount: number;
    totalCount: number;
    nextNode: ProgressionNode<TMeta> | null;
    points: number;
    ratio: number;
}

export interface ProgressionUnlockEvent<TMeta = Record<string, unknown>> {
    ownerId: string;
    trackId: string;
    node: ProgressionNode<TMeta>;
}

export interface ProgressionTracks<TMeta = Record<string, unknown>> {
    getTrack(trackId: string): ProgressionTrack<TMeta> | undefined;
    getTracks(): ReadonlyArray<ProgressionTrack<TMeta>>;
    hasUnlocked(ownerId: string, nodeId: string): boolean;
    getUnlocked(ownerId: string): string[];
    canUnlock(ownerId: string, nodeId: string): boolean;
    unlock(ownerId: string, nodeId: string): boolean;
    advance(ownerId: string, trackId: string, ratePerUnit: number, dt: number): ProgressionNode<TMeta>[];
    getTrackProgress(ownerId: string, trackId: string): TrackProgressSnapshot<TMeta> | null;
    onUnlock(cb: (ev: ProgressionUnlockEvent<TMeta>) => void): () => void;
}

export function createProgressionTracks<TMeta = Record<string, unknown>>(
    tracks: ReadonlyArray<ProgressionTrack<TMeta>>,
): ProgressionTracks<TMeta> {
    const trackMap = new Map<string, ProgressionTrack<TMeta>>();
    const nodeIndex = new Map<string, { trackId: string; node: ProgressionNode<TMeta> }>();
    for (const t of tracks) {
        trackMap.set(t.id, t);
        for (const n of t.nodes) {
            nodeIndex.set(n.id, { trackId: t.id, node: n });
        }
    }

    const unlockedByOwner = new Map<string, Set<string>>();
    const pointsByOwner = new Map<string, Map<string, number>>();
    const listeners = new Set<(ev: ProgressionUnlockEvent<TMeta>) => void>();

    const getUnlockedSet = (ownerId: string) => {
        let s = unlockedByOwner.get(ownerId);
        if (!s) {
            s = new Set();
            unlockedByOwner.set(ownerId, s);
        }
        return s;
    };

    const getPointsMap = (ownerId: string) => {
        let m = pointsByOwner.get(ownerId);
        if (!m) {
            m = new Map();
            pointsByOwner.set(ownerId, m);
        }
        return m;
    };

    const emitUnlock = (ownerId: string, trackId: string, node: ProgressionNode<TMeta>) => {
        for (const cb of listeners) cb({ ownerId, trackId, node });
    };

    const canUnlock = (ownerId: string, nodeId: string) => {
        const entry = nodeIndex.get(nodeId);
        if (!entry) return false;
        const unlocked = getUnlockedSet(ownerId);
        if (unlocked.has(nodeId)) return false;
        const prereqs = entry.node.prerequisites;
        return !prereqs || prereqs.every(p => unlocked.has(p));
    };

    const nextAvailableNode = (ownerId: string, track: ProgressionTrack<TMeta>) => {
        const unlocked = getUnlockedSet(ownerId);
        return track.nodes.find(n => !unlocked.has(n.id) && (!n.prerequisites || n.prerequisites.every(p => unlocked.has(p)))) ?? null;
    };

    return {
        getTrack: trackId => trackMap.get(trackId),
        getTracks: () => tracks,
        hasUnlocked: (ownerId, nodeId) => getUnlockedSet(ownerId).has(nodeId),
        getUnlocked: ownerId => [...getUnlockedSet(ownerId)],
        canUnlock,
        unlock(ownerId, nodeId) {
            if (!canUnlock(ownerId, nodeId)) return false;
            const entry = nodeIndex.get(nodeId)!;
            getUnlockedSet(ownerId).add(nodeId);
            emitUnlock(ownerId, entry.trackId, entry.node);
            return true;
        },
        advance(ownerId, trackId, ratePerUnit, dt) {
            const track = trackMap.get(trackId);
            if (!track || ratePerUnit <= 0 || dt <= 0) return [];
            const ptsMap = getPointsMap(ownerId);
            let pts = (ptsMap.get(trackId) ?? 0) + ratePerUnit * dt;
            const unlockedNow: ProgressionNode<TMeta>[] = [];
            const unlockedSet = getUnlockedSet(ownerId);

            while (true) {
                const next = nextAvailableNode(ownerId, track);
                if (!next || pts < next.cost) break;
                pts -= next.cost;
                unlockedSet.add(next.id);
                unlockedNow.push(next);
                emitUnlock(ownerId, trackId, next);
            }
            ptsMap.set(trackId, pts);
            return unlockedNow;
        },
        getTrackProgress(ownerId, trackId) {
            const track = trackMap.get(trackId);
            if (!track) return null;
            const unlocked = getUnlockedSet(ownerId);
            const unlockedCount = track.nodes.filter(n => unlocked.has(n.id)).length;
            const nextNode = nextAvailableNode(ownerId, track);
            const points = getPointsMap(ownerId).get(trackId) ?? 0;
            const ratio = nextNode ? Math.min(1, points / Math.max(1e-6, nextNode.cost)) : 1;
            return {
                trackId,
                unlockedCount,
                totalCount: track.nodes.length,
                nextNode,
                points,
                ratio,
            };
        },
        onUnlock(cb) {
            listeners.add(cb);
            return () => listeners.delete(cb);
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
                code: `import { createProgressionTracks } from "./modules/progression-tracks";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `void createProgressionTracks;`,
            },
        ],
    },
    {
        id: "economy",
        category: "Game Systems",
        description: "Multi-resource economy ledger with continuous rates, upkeep, and austerity callbacks.",
        dependencies: [],
        publicApi: [
            "createEconomy(resources)",
            "Economy.ensureOwner(ownerId, initial?)",
            "Economy.get(ownerId, resource)",
            "Economy.canAfford(ownerId, costs)",
            "Economy.spend(ownerId, costs)",
            "Economy.tick(ownerId, dt, rates)",
            "Economy.onAusterity(cb)",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/economy.ts",
                content: `export type ResourceBag = Record<string, number>;

export interface EconomyTickRates {
    income?: ResourceBag;
    upkeep?: ResourceBag;
}

export interface AusterityEvent {
    ownerId: string;
    resource: string;
    deficit: number;
}

export interface Economy {
    ensureOwner(ownerId: string, initial?: ResourceBag): void;
    get(ownerId: string, resource: string): number;
    getAll(ownerId: string): ResourceBag;
    add(ownerId: string, resource: string, amount: number): void;
    canAfford(ownerId: string, costs: ResourceBag): boolean;
    spend(ownerId: string, costs: ResourceBag): boolean;
    tick(ownerId: string, dt: number, rates: EconomyTickRates): ResourceBag;
    onAusterity(cb: (ev: AusterityEvent) => void): () => void;
}

export function createEconomy(resourceIds: ReadonlyArray<string>): Economy {
    const ledgers = new Map<string, ResourceBag>();
    const austerityListeners = new Set<(ev: AusterityEvent) => void>();

    const ensureOwner = (ownerId: string, initial?: ResourceBag) => {
        if (ledgers.has(ownerId)) return;
        const bag: ResourceBag = {};
        for (const r of resourceIds) {
            bag[r] = initial?.[r] ?? 0;
        }
        ledgers.set(ownerId, bag);
    };

    const getBag = (ownerId: string) => {
        ensureOwner(ownerId);
        return ledgers.get(ownerId)!;
    };

    return {
        ensureOwner,
        get: (ownerId, resource) => getBag(ownerId)[resource] ?? 0,
        getAll: ownerId => ({ ...getBag(ownerId) }),
        add(ownerId, resource, amount) {
            const bag = getBag(ownerId);
            bag[resource] = Math.max(0, (bag[resource] ?? 0) + amount);
        },
        canAfford(ownerId, costs) {
            const bag = getBag(ownerId);
            for (const [res, amt] of Object.entries(costs)) {
                if ((bag[res] ?? 0) + 1e-9 < amt) return false;
            }
            return true;
        },
        spend(ownerId, costs) {
            const bag = getBag(ownerId);
            for (const [res, amt] of Object.entries(costs)) {
                if ((bag[res] ?? 0) + 1e-9 < amt) return false;
            }
            for (const [res, amt] of Object.entries(costs)) {
                bag[res] = Math.max(0, (bag[res] ?? 0) - amt);
            }
            return true;
        },
        tick(ownerId, dt, rates) {
            const bag = getBag(ownerId);
            const netRates: ResourceBag = {};
            if (dt <= 0) return netRates;

            for (const r of resourceIds) {
                const inc = rates.income?.[r] ?? 0;
                const upk = rates.upkeep?.[r] ?? 0;
                const net = inc - upk;
                netRates[r] = net;
                const nextVal = (bag[r] ?? 0) + net * dt;
                if (nextVal < 0) {
                    const deficit = -nextVal;
                    bag[r] = 0;
                    for (const cb of austerityListeners) {
                        cb({ ownerId, resource: r, deficit });
                    }
                } else {
                    bag[r] = nextVal;
                }
            }
            return netRates;
        },
        onAusterity(cb) {
            austerityListeners.add(cb);
            return () => austerityListeners.delete(cb);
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
                code: `import { createEconomy } from "./modules/economy";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `void createEconomy;`,
            },
        ],
    },
    {
        id: "production-queue",
        category: "Game Systems",
        description: "Single-active FIFO construction/production queue per entity or city.",
        dependencies: [],
        publicApi: [
            "createProductionQueue<TPayload>()",
            "ProductionQueue.enqueue(queueId, item)",
            "ProductionQueue.cancel(queueId, index?)",
            "ProductionQueue.current(queueId)",
            "ProductionQueue.tick(queueId, workRate, dt)",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/production-queue.ts",
                content: `export interface ProductionItem<TPayload = unknown> {
    id: string;
    label: string;
    workRequired: number;
    progress: number;
    payload: TPayload;
}

export interface EnqueueProductionInput<TPayload = unknown> {
    id: string;
    label: string;
    workRequired: number;
    payload: TPayload;
}

export interface ProductionQueue<TPayload = unknown> {
    enqueue(queueId: string, item: EnqueueProductionInput<TPayload>): ProductionItem<TPayload>;
    cancel(queueId: string, index?: number): ProductionItem<TPayload> | null;
    current(queueId: string): ProductionItem<TPayload> | null;
    list(queueId: string): ReadonlyArray<ProductionItem<TPayload>>;
    clear(queueId: string): void;
    tick(queueId: string, workRate: number, dt: number): ProductionItem<TPayload>[];
}

export function createProductionQueue<TPayload = unknown>(): ProductionQueue<TPayload> {
    const queues = new Map<string, ProductionItem<TPayload>[]>();

    const getList = (queueId: string) => {
        let q = queues.get(queueId);
        if (!q) {
            q = [];
            queues.set(queueId, q);
        }
        return q;
    };

    return {
        enqueue(queueId, input) {
            const item: ProductionItem<TPayload> = {
                id: input.id,
                label: input.label,
                workRequired: Math.max(1e-6, input.workRequired),
                progress: 0,
                payload: input.payload,
            };
            getList(queueId).push(item);
            return item;
        },
        cancel(queueId, index = 0) {
            const q = queues.get(queueId);
            if (!q || index < 0 || index >= q.length) return null;
            return q.splice(index, 1)[0];
        },
        current(queueId) {
            const q = queues.get(queueId);
            return q && q.length > 0 ? q[0] : null;
        },
        list: queueId => queues.get(queueId) ?? [],
        clear(queueId) {
            queues.delete(queueId);
        },
        tick(queueId, workRate, dt) {
            const q = queues.get(queueId);
            if (!q || q.length === 0 || workRate <= 0 || dt <= 0) return [];
            let remaining = workRate * dt;
            const completed: ProductionItem<TPayload>[] = [];
            while (q.length > 0 && remaining > 0) {
                const head = q[0];
                const needed = head.workRequired - head.progress;
                if (remaining + 1e-9 >= needed) {
                    remaining -= needed;
                    head.progress = head.workRequired;
                    completed.push(q.shift()!);
                } else {
                    head.progress += remaining;
                    remaining = 0;
                }
            }
            return completed;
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
                code: `import { createProductionQueue } from "./modules/production-queue";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `void createProductionQueue;`,
            },
        ],
    },
    {
        id: "territory",
        category: "Game Systems",
        description: "Continuous non-grid territory ownership via nearest-anchor influence zones and capture events.",
        dependencies: [],
        publicApi: [
            "createTerritorySystem(options?)",
            "TerritorySystem.addAnchor(anchor)",
            "TerritorySystem.ownerAt(x, z)",
            "TerritorySystem.captureAnchor(anchorId, newOwnerId)",
            "TerritorySystem.territoryShares(bounds, step?)",
            "TerritorySystem.onCapture(cb)",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/territory.ts",
                content: `export interface TerritoryAnchor {
    id: string;
    ownerId: string;
    x: number;
    z: number;
    influence?: number;
}

export interface TerritoryCaptureEvent {
    anchorId: string;
    previousOwnerId: string;
    newOwnerId: string;
}

export interface TerritoryLookup {
    anchorId: string;
    ownerId: string;
    distance: number;
}

export interface TerritorySystem {
    addAnchor(anchor: TerritoryAnchor): void;
    getAnchor(anchorId: string): TerritoryAnchor | undefined;
    getAnchors(): ReadonlyArray<TerritoryAnchor>;
    ownerAt(x: number, z: number): TerritoryLookup | null;
    captureAnchor(anchorId: string, newOwnerId: string): boolean;
    territoryShares(
        bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
        samplesPerAxis?: number,
        isLand?: (x: number, z: number) => boolean,
    ): Record<string, number>;
    onCapture(cb: (ev: TerritoryCaptureEvent) => void): () => void;
}

export function createTerritorySystem(): TerritorySystem {
    const anchors = new Map<string, TerritoryAnchor>();
    const listeners = new Set<(ev: TerritoryCaptureEvent) => void>();

    const ownerAt = (x: number, z: number): TerritoryLookup | null => {
        let best: TerritoryAnchor | null = null;
        let bestScore = Infinity;
        let bestDist = Infinity;

        for (const a of anchors.values()) {
            const dist = Math.hypot(x - a.x, z - a.z);
            const score = dist / Math.max(0.1, a.influence ?? 1);
            if (score < bestScore) {
                bestScore = score;
                bestDist = dist;
                best = a;
            }
        }
        return best ? { anchorId: best.id, ownerId: best.ownerId, distance: bestDist } : null;
    };

    return {
        addAnchor(anchor) {
            anchors.set(anchor.id, { ...anchor, influence: anchor.influence ?? 1 });
        },
        getAnchor: id => anchors.get(id),
        getAnchors: () => [...anchors.values()],
        ownerAt,
        captureAnchor(anchorId, newOwnerId) {
            const a = anchors.get(anchorId);
            if (!a || a.ownerId === newOwnerId) return false;
            const prev = a.ownerId;
            a.ownerId = newOwnerId;
            for (const cb of listeners) {
                cb({ anchorId, previousOwnerId: prev, newOwnerId });
            }
            return true;
        },
        territoryShares(bounds, samplesPerAxis = 24, isLand) {
            const counts: Record<string, number> = {};
            let total = 0;
            const dx = (bounds.maxX - bounds.minX) / samplesPerAxis;
            const dz = (bounds.maxZ - bounds.minZ) / samplesPerAxis;
            for (let iz = 0; iz < samplesPerAxis; iz++) {
                const z = bounds.minZ + (iz + 0.5) * dz;
                for (let ix = 0; ix < samplesPerAxis; ix++) {
                    const x = bounds.minX + (ix + 0.5) * dx;
                    if (isLand && !isLand(x, z)) continue;
                    const hit = ownerAt(x, z);
                    if (!hit) continue;
                    counts[hit.ownerId] = (counts[hit.ownerId] ?? 0) + 1;
                    total++;
                }
            }
            if (total === 0) return {};
            const shares: Record<string, number> = {};
            for (const [k, v] of Object.entries(counts)) {
                shares[k] = v / total;
            }
            return shares;
        },
        onCapture(cb) {
            listeners.add(cb);
            return () => listeners.delete(cb);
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
                code: `import { createTerritorySystem } from "./modules/territory";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `void createTerritorySystem;`,
            },
        ],
    },
    {
        id: "steering-swarm",
        category: "AI & Navigation",
        description: "Swarm/flocking steering with distance/cooldown movement, natural mixing, and component-health real-time combat.",
        dependencies: [],
        publicApi: [
            "createSwarmSystem(options?)",
            "SwarmSystem.spawnSwarm(spec)",
            "SwarmSystem.orderMove(swarmId, tx, tz)",
            "SwarmSystem.getSwarmStatus(swarmId)",
            "SwarmSystem.step(dt, terrainSpeedMod?)",
            "SwarmSystem.onSwarmDefeated(cb)",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/steering-swarm.ts",
                content: `export type SwarmBehavior = "arrive" | "flank" | "spread";

export interface SwarmMember {
    id: number;
    kind: string;
    x: number;
    z: number;
    vx: number;
    vz: number;
    hp: number;
    maxHp: number;
    damage: number;
    range: number;
    speed: number;
    radius: number;
    attackCooldown: number;
}

export interface Swarm {
    id: string;
    ownerId: string;
    kind: string;
    domain: "ground" | "air" | "naval" | "space";
    behavior: SwarmBehavior;
    targetX: number;
    targetZ: number;
    moveRange: number;
    moveCooldownDuration: number;
    moveCooldown: number;
    members: SwarmMember[];
}

export interface SpawnSwarmSpec {
    id: string;
    ownerId: string;
    kind: string;
    domain?: "ground" | "air" | "naval" | "space";
    behavior?: SwarmBehavior;
    x: number;
    z: number;
    count: number;
    hp: number;
    damage: number;
    range?: number;
    speed?: number;
    radius?: number;
    moveRange?: number;
    moveCooldown?: number;
}

export interface SwarmStatus {
    id: string;
    status: "ready" | "moving" | "cooling";
    cooldownRemaining: number;
    centerX: number;
    centerZ: number;
    aliveCount: number;
}

export interface SwarmSystemOptions {
    isHostile?: (ownerA: string, ownerB: string) => boolean;
    mergeRadius?: number;
    terrainSpeedModifier?: (x: number, z: number, domain: Swarm["domain"]) => number;
}

export interface SwarmSystem {
    spawnSwarm(spec: SpawnSwarmSpec): Swarm;
    getSwarm(swarmId: string): Swarm | undefined;
    getSwarms(): ReadonlyArray<Swarm>;
    removeSwarm(swarmId: string): void;
    getSwarmCenter(swarmId: string): [number, number] | null;
    getSwarmStatus(swarmId: string): SwarmStatus | null;
    orderMove(swarmId: string, tx: number, tz: number): boolean;
    step(dt: number): void;
    onSwarmDefeated(cb: (swarm: Swarm) => void): () => void;
    onMemberDied(cb: (swarm: Swarm, member: SwarmMember) => void): () => void;
}

export function createSwarmSystem(options: SwarmSystemOptions = {}): SwarmSystem {
    const swarms = new Map<string, Swarm>();
    const defeatedListeners = new Set<(swarm: Swarm) => void>();
    const memberDiedListeners = new Set<(swarm: Swarm, member: SwarmMember) => void>();
    const isHostile = options.isHostile ?? ((a, b) => a !== b);
    const mergeRadius = options.mergeRadius ?? 2.2;
    const terrainMod = options.terrainSpeedModifier ?? (() => 1);
    let nextMemberId = 1;

    const centerOf = (s: Swarm): [number, number] => {
        if (s.members.length === 0) return [s.targetX, s.targetZ];
        let sx = 0, sz = 0;
        for (const m of s.members) {
            sx += m.x;
            sz += m.z;
        }
        return [sx / s.members.length, sz / s.members.length];
    };

    return {
        spawnSwarm(spec) {
            const count = Math.max(1, Math.min(64, Math.round(spec.count)));
            const radius = spec.radius ?? 0.5;
            const members: SwarmMember[] = [];
            for (let i = 0; i < count; i++) {
                const angle = (i / count) * Math.PI * 2;
                const dist = count === 1 ? 0 : Math.sqrt(i + 0.5) * radius * 1.4;
                members.push({
                    id: nextMemberId++,
                    kind: spec.kind,
                    x: spec.x + Math.cos(angle) * dist,
                    z: spec.z + Math.sin(angle) * dist,
                    vx: 0,
                    vz: 0,
                    hp: spec.hp,
                    maxHp: spec.hp,
                    damage: spec.damage,
                    range: spec.range ?? 3.2,
                    speed: spec.speed ?? 4.5,
                    radius,
                    attackCooldown: 0,
                });
            }
            const swarm: Swarm = {
                id: spec.id,
                ownerId: spec.ownerId,
                kind: spec.kind,
                domain: spec.domain ?? "ground",
                behavior: spec.behavior ?? "arrive",
                targetX: spec.x,
                targetZ: spec.z,
                moveRange: spec.moveRange ?? 28,
                moveCooldownDuration: spec.moveCooldown ?? 3.0,
                moveCooldown: 0,
                members,
            };
            swarms.set(spec.id, swarm);
            return swarm;
        },
        getSwarm: id => swarms.get(id),
        getSwarms: () => [...swarms.values()],
        removeSwarm(id) {
            swarms.delete(id);
        },
        getSwarmCenter(id) {
            const s = swarms.get(id);
            return s ? centerOf(s) : null;
        },
        getSwarmStatus(id) {
            const s = swarms.get(id);
            if (!s) return null;
            const [cx, cz] = centerOf(s);
            const distToTarget = Math.hypot(s.targetX - cx, s.targetZ - cz);
            const status =
                s.moveCooldown > 0.01 ? "cooling" : distToTarget > 1.2 ? "moving" : "ready";
            return {
                id: s.id,
                status,
                cooldownRemaining: s.moveCooldown,
                centerX: cx,
                centerZ: cz,
                aliveCount: s.members.length,
            };
        },
        orderMove(swarmId, tx, tz) {
            const s = swarms.get(swarmId);
            if (!s || s.moveCooldown > 0.01 || s.members.length === 0) return false;
            const [cx, cz] = centerOf(s);
            const dx = tx - cx;
            const dz = tz - cz;
            const dist = Math.hypot(dx, dz);
            if (dist < 0.1) return false;
            const clamped = Math.min(dist, s.moveRange);
            s.targetX = cx + (dx / dist) * clamped;
            s.targetZ = cz + (dz / dist) * clamped;
            s.moveCooldown = s.moveCooldownDuration;
            return true;
        },
        step(dt) {
            if (dt <= 0) return;
            const list = [...swarms.values()];

            // 1. Cooldowns & natural mixing of nearby friendly swarms in same domain
            for (const s of list) {
                if (s.moveCooldown > 0) s.moveCooldown = Math.max(0, s.moveCooldown - dt);
            }
            if (mergeRadius > 0) {
                const removed = new Set<string>();
                for (let i = 0; i < list.length; i++) {
                    const a = list[i];
                    if (removed.has(a.id) || a.members.length === 0) continue;
                    const [ax, az] = centerOf(a);
                    for (let j = i + 1; j < list.length; j++) {
                        const b = list[j];
                        if (removed.has(b.id) || b.members.length === 0) continue;
                        if (a.ownerId !== b.ownerId || a.domain !== b.domain) continue;
                        if (a.members.length + b.members.length > 24) continue;
                        const [bx, bz] = centerOf(b);
                        if (Math.hypot(ax - bx, az - bz) < mergeRadius) {
                            a.members.push(...b.members);
                            b.members = [];
                            removed.add(b.id);
                            swarms.delete(b.id);
                        }
                    }
                }
            }

            // 2. Steering movement (arrive + separation + cohesion + optional flank/spread)
            for (const s of swarms.values()) {
                if (s.members.length === 0) continue;
                const [cx, cz] = centerOf(s);
                const dirToTgtX = s.targetX - cx;
                const dirToTgtZ = s.targetZ - cz;
                const distToTgt = Math.hypot(dirToTgtX, dirToTgtZ) || 1;
                const perpX = -dirToTgtZ / distToTgt;
                const perpZ = dirToTgtX / distToTgt;

                for (let i = 0; i < s.members.length; i++) {
                    const m = s.members[i];
                    let fx = (s.targetX - m.x) * 0.9;
                    let fz = (s.targetZ - m.z) * 0.9;

                    if (s.behavior === "flank") {
                        const side = i % 2 === 0 ? 1 : -1;
                        const flankOffset = Math.min(4, distToTgt * 0.35) * side;
                        fx += perpX * flankOffset;
                        fz += perpZ * flankOffset;
                    } else if (s.behavior === "spread") {
                        fx += (m.x - cx) * 0.55;
                        fz += (m.z - cz) * 0.55;
                    }

                    // Separation
                    for (let j = 0; j < s.members.length; j++) {
                        if (i === j) continue;
                        const o = s.members[j];
                        const dx = m.x - o.x;
                        const dz = m.z - o.z;
                        const d = Math.hypot(dx, dz);
                        const minSep = m.radius + o.radius + 0.55;
                        if (d > 0.001 && d < minSep) {
                            const push = ((minSep - d) / minSep) * 6.0;
                            fx += (dx / d) * push;
                            fz += (dz / d) * push;
                        }
                    }

                    const speedMult = terrainMod(m.x, m.z, s.domain);
                    const maxSpd = m.speed * Math.max(0.1, speedMult);
                    const fLen = Math.hypot(fx, fz);
                    if (fLen > maxSpd) {
                        fx = (fx / fLen) * maxSpd;
                        fz = (fz / fLen) * maxSpd;
                    }
                    m.vx += (fx - m.vx) * Math.min(1, dt * 4.5);
                    m.vz += (fz - m.vz) * Math.min(1, dt * 4.5);
                    const nx = m.x + m.vx * dt;
                    const nz = m.z + m.vz * dt;
                    if (terrainMod(nx, nz, s.domain) > 0) {
                        m.x = nx;
                        m.z = nz;
                    }
                }
            }

            // 3. Real-time component-health combat
            const pendingDamage = new Map<SwarmMember, { swarm: Swarm; dmg: number }>();
            const activeSwarms = [...swarms.values()];
            for (const attacker of activeSwarms) {
                for (const m of attacker.members) {
                    if (m.attackCooldown > 0) {
                        m.attackCooldown -= dt;
                        continue;
                    }
                    let targetSwarm: Swarm | null = null;
                    let targetMember: SwarmMember | null = null;
                    let bestDistSq = m.range * m.range;

                    for (const enemy of activeSwarms) {
                        if (!isHostile(attacker.ownerId, enemy.ownerId)) continue;
                        for (const em of enemy.members) {
                            const dx = em.x - m.x;
                            const dz = em.z - m.z;
                            const dSq = dx * dx + dz * dz;
                            if (dSq <= bestDistSq) {
                                bestDistSq = dSq;
                                targetSwarm = enemy;
                                targetMember = em;
                            }
                        }
                    }
                    if (targetMember && targetSwarm) {
                        m.attackCooldown = 0.8;
                        const prev = pendingDamage.get(targetMember);
                        if (prev) prev.dmg += m.damage;
                        else pendingDamage.set(targetMember, { swarm: targetSwarm, dmg: m.damage });
                    }
                }
            }

            for (const [member, info] of pendingDamage) {
                member.hp -= info.dmg;
                if (member.hp <= 0) {
                    const idx = info.swarm.members.indexOf(member);
                    if (idx !== -1) {
                        info.swarm.members.splice(idx, 1);
                        for (const cb of memberDiedListeners) cb(info.swarm, member);
                    }
                }
            }

            for (const s of [...swarms.values()]) {
                if (s.members.length === 0) {
                    swarms.delete(s.id);
                    for (const cb of defeatedListeners) cb(s);
                }
            }
        },
        onSwarmDefeated(cb) {
            defeatedListeners.add(cb);
            return () => defeatedListeners.delete(cb);
        },
        onMemberDied(cb) {
            memberDiedListeners.add(cb);
            return () => memberDiedListeners.delete(cb);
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
                code: `import { createSwarmSystem } from "./modules/steering-swarm";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `void createSwarmSystem;`,
            },
        ],
    },
    {
        id: "relations",
        category: "Game Systems",
        description: "Pairwise faction relation matrix with trade, embargoes, war state, and decaying historical memory.",
        dependencies: [],
        publicApi: [
            "createRelationsSystem(options?)",
            "RelationsSystem.getScore(a, b)",
            "RelationsSystem.getStatus(a, b)",
            "RelationsSystem.recordTrade(a, b, kind, magnitude)",
            "RelationsSystem.setWar(a, b, active, memoryYears?)",
            "RelationsSystem.tickYears(dtYears)",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/relations.ts",
                content: `export type RelationStatus = "war" | "embargo" | "hostile" | "neutral" | "friendly" | "allied";

export interface RelationMemory {
    kind: string;
    impact: number;
    remainingYears: number;
}

export interface RelationsOptions {
    jitterFn?: () => number;
}

export interface RelationsSystem {
    getScore(a: string, b: string): number;
    getStatus(a: string, b: string): RelationStatus;
    isAtWar(a: string, b: string): boolean;
    isEmbargoed(a: string, b: string): boolean;
    modify(a: string, b: string, delta: number, jitterScale?: number): number;
    addMemory(a: string, b: string, kind: string, impact: number, years: number): void;
    recordTrade(a: string, b: string, kind: "resource" | "tech", value?: number): boolean;
    setWar(a: string, b: string, active: boolean, memoryYears?: number): void;
    setEmbargo(a: string, b: string, active: boolean): void;
    getMemories(a: string, b: string): ReadonlyArray<RelationMemory>;
    tickYears(dtYears: number): void;
}

export function createRelationsSystem(options: RelationsOptions = {}): RelationsSystem {
    const jitterFn = options.jitterFn ?? (() => (Math.random() * 2 - 1));
    const scores = new Map<string, number>();
    const wars = new Set<string>();
    const embargoes = new Set<string>();
    const memories = new Map<string, RelationMemory[]>();

    const keyOf = (a: string, b: string) => (a < b ? \`\${a}::\${b}\` : \`\${b}::\${a}\`);
    const clamp = (v: number) => Math.max(-100, Math.min(100, v));

    const getBase = (a: string, b: string) => scores.get(keyOf(a, b)) ?? 0;

    const getScore = (a: string, b: string) => {
        if (a === b) return 100;
        const k = keyOf(a, b);
        const mems = memories.get(k);
        const memTotal = mems ? mems.reduce((sum, m) => sum + m.impact, 0) : 0;
        return clamp((scores.get(k) ?? 0) + memTotal);
    };

    return {
        getScore,
        isAtWar: (a, b) => a !== b && wars.has(keyOf(a, b)),
        isEmbargoed: (a, b) => a !== b && embargoes.has(keyOf(a, b)),
        getStatus(a, b) {
            if (a === b) return "allied";
            const k = keyOf(a, b);
            if (wars.has(k)) return "war";
            if (embargoes.has(k)) return "embargo";
            const s = getScore(a, b);
            if (s <= -35) return "hostile";
            if (s >= 60) return "allied";
            if (s >= 25) return "friendly";
            return "neutral";
        },
        modify(a, b, delta, jitterScale = 0) {
            if (a === b) return 100;
            const k = keyOf(a, b);
            const jitter = jitterScale > 0 ? jitterFn() * jitterScale : 0;
            const next = clamp(getBase(a, b) + delta + jitter);
            scores.set(k, next);
            return getScore(a, b);
        },
        addMemory(a, b, kind, impact, years) {
            if (a === b) return;
            const k = keyOf(a, b);
            let list = memories.get(k);
            if (!list) {
                list = [];
                memories.set(k, list);
            }
            list.push({ kind, impact, remainingYears: Math.max(1, years) });
        },
        recordTrade(a, b, kind, value = 1) {
            if (a === b) return false;
            const k = keyOf(a, b);
            if (wars.has(k) || embargoes.has(k)) return false;
            const baseGain = kind === "tech" ? 18 : 6;
            const gain = baseGain * Math.max(0.5, value);
            const jitter = jitterFn() * (kind === "tech" ? 5 : 2.5);
            scores.set(k, clamp(getBase(a, b) + gain + jitter));
            return true;
        },
        setWar(a, b, active, memoryYears = 50) {
            if (a === b) return;
            const k = keyOf(a, b);
            if (active) {
                wars.add(k);
                embargoes.delete(k);
                this.addMemory(a, b, "war", -45, Math.max(20, Math.min(100, memoryYears)));
            } else {
                wars.delete(k);
            }
        },
        setEmbargo(a, b, active) {
            if (a === b) return;
            const k = keyOf(a, b);
            if (active) embargoes.add(k);
            else embargoes.delete(k);
        },
        getMemories: (a, b) => memories.get(keyOf(a, b)) ?? [],
        tickYears(dtYears) {
            if (dtYears <= 0) return;
            for (const [k, list] of memories) {
                for (let i = list.length - 1; i >= 0; i--) {
                    list[i].remainingYears -= dtYears;
                    if (list[i].remainingYears <= 0) list.splice(i, 1);
                }
                if (list.length === 0) memories.delete(k);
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
                code: `import { createRelationsSystem } from "./modules/relations";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `void createRelationsSystem;`,
            },
        ],
    },
    {
        id: "delegate-policy",
        category: "AI & Navigation",
        description: "Autonomous delegate controller with toggle cooldown, warmup ramp, and historical precedent tracking.",
        dependencies: [],
        publicApi: [
            "createDelegatePolicy(options?)",
            "DelegatePolicy.toggle(enabled?)",
            "DelegatePolicy.recordPrecedent(category, weight?)",
            "DelegatePolicy.getSentiment()",
            "DelegatePolicy.tick(dt, onDecision)",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/delegate-policy.ts",
                content: `export interface DelegatePolicyOptions {
    toggleCooldown?: number;
    warmupDuration?: number;
    decisionInterval?: number;
    initialEnabled?: boolean;
}

export interface DelegateSnapshot {
    enabled: boolean;
    warmup: number;
    toggleCooldownRemaining: number;
    sentiment: Record<string, number>;
    dominantPolicy: string | null;
}

export interface DelegatePolicy {
    readonly enabled: boolean;
    readonly warmup: number;
    readonly toggleCooldownRemaining: number;
    toggle(next?: boolean): boolean;
    recordPrecedent(category: string, weight?: number): void;
    getSentiment(): Record<string, number>;
    getDominantPolicy(): string | null;
    getSnapshot(): DelegateSnapshot;
    tick(dt: number, onDecision?: (dominantPolicy: string | null, efficiency: number) => void): void;
}

export function createDelegatePolicy(options: DelegatePolicyOptions = {}): DelegatePolicy {
    const toggleCooldownDur = options.toggleCooldown ?? 15;
    const warmupDur = Math.max(0.1, options.warmupDuration ?? 10);
    const decisionInterval = Math.max(0.25, options.decisionInterval ?? 4);

    let enabled = Boolean(options.initialEnabled);
    let warmup = enabled ? 1 : 0;
    let toggleCooldown = 0;
    let decisionTimer = 0;
    const precedent = new Map<string, number>();

    const getSentiment = (): Record<string, number> => {
        let total = 0;
        for (const v of precedent.values()) total += v;
        if (total <= 0) return {};
        const out: Record<string, number> = {};
        for (const [k, v] of precedent) out[k] = v / total;
        return out;
    };

    const getDominantPolicy = (): string | null => {
        let bestKey: string | null = null;
        let bestVal = 0;
        for (const [k, v] of precedent) {
            if (v > bestVal) {
                bestVal = v;
                bestKey = k;
            }
        }
        return bestKey;
    };

    return {
        get enabled() {
            return enabled;
        },
        get warmup() {
            return warmup;
        },
        get toggleCooldownRemaining() {
            return toggleCooldown;
        },
        toggle(next) {
            const desired = next ?? !enabled;
            if (desired === enabled) return true;
            if (toggleCooldown > 0.01) return false;
            enabled = desired;
            toggleCooldown = toggleCooldownDur;
            if (enabled) warmup = 0;
            decisionTimer = 0;
            return true;
        },
        recordPrecedent(category, weight = 1) {
            if (weight <= 0) return;
            precedent.set(category, (precedent.get(category) ?? 0) + weight);
        },
        getSentiment,
        getDominantPolicy,
        getSnapshot: () => ({
            enabled,
            warmup,
            toggleCooldownRemaining: toggleCooldown,
            sentiment: getSentiment(),
            dominantPolicy: getDominantPolicy(),
        }),
        tick(dt, onDecision) {
            if (dt <= 0) return;
            if (toggleCooldown > 0) toggleCooldown = Math.max(0, toggleCooldown - dt);
            if (!enabled) {
                warmup = Math.max(0, warmup - dt / warmupDur);
                return;
            }
            warmup = Math.min(1, warmup + dt / warmupDur);
            decisionTimer += dt;
            if (decisionTimer >= decisionInterval && warmup > 0.15) {
                decisionTimer -= decisionInterval;
                onDecision?.(getDominantPolicy(), warmup);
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
                code: `import { createDelegatePolicy } from "./modules/delegate-policy";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `void createDelegatePolicy;`,
            },
        ],
    },
];
