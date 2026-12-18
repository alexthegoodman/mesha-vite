import type { ScaffoldModuleDef, ScaffoldPreset } from "./types";
import { STARTER_MODULES } from "./templates/modules/index";

const MODULE_MAP = new Map<string, ScaffoldModuleDef>(STARTER_MODULES.map(m => [m.id, m]));

export const PRESET_MODULES: Record<ScaffoldPreset, string[]> = {
    blank: [],
    fps: ["camera-fps", "pbr-basic", "debug-draw", "perf-stats"],
    "third-person": ["camera-orbit", "pbr-basic", "debug-draw", "perf-stats"],
    "top-down": ["camera-topdown", "instancing", "ecs", "perf-stats"],
};

export function listScaffoldModules(category?: string): ScaffoldModuleDef[] {
    if (!category) return STARTER_MODULES;
    const norm = category.toLowerCase();
    return STARTER_MODULES.filter(m => m.category.toLowerCase().includes(norm));
}

export function getScaffoldModule(id: string): ScaffoldModuleDef | undefined {
    return MODULE_MAP.get(id);
}

export function resolveModuleDependencies(requestedIds: string[]): ScaffoldModuleDef[] {
    const visited = new Set<string>();
    const visiting = new Set<string>();
    const ordered: ScaffoldModuleDef[] = [];

    const visit = (id: string) => {
        if (visited.has(id)) return;
        if (visiting.has(id)) {
            throw new Error(`Circular module dependency detected at '${id}'`);
        }
        const mod = MODULE_MAP.get(id);
        if (!mod) {
            const available = STARTER_MODULES.map(m => m.id).join(", ");
            throw new Error(`Unknown scaffold module '${id}'. Available: ${available}`);
        }
        visiting.add(id);
        for (const dep of mod.dependencies) {
            visit(dep);
        }
        visiting.delete(id);
        visited.add(id);
        ordered.push(mod);
    };

    for (const id of requestedIds) {
        visit(id);
    }
    return ordered;
}
