type V3 = [number, number, number];
interface OrbitState {
    format: string;
    position: V3;
    target: V3;
    distance: number;
    yaw: number;
    pitch: number;
    options?: { addonName?: string | null };
}

const owner = globalThis as { __entropyViewOwner?: string };
const orbit = (): OrbitState | null =>
    ((globalThis as unknown as { Entropy?: { Controls?: { _state?: OrbitState | null } } }).Entropy?.Controls?._state) ?? null;

export function claimView(app: string, takeOver: () => void): boolean {
    if (owner.__entropyViewOwner === app) return false;
    owner.__entropyViewOwner = app;
    takeOver();
    return true;
}

export function orbitView(app: string): { pos: V3; target: V3 } | null {
    const st = orbit();
    if (st?.format !== "orbit" || st.options?.addonName !== app || !st.position || !st.target) return null;
    return { pos: [...st.position], target: [...st.target] };
}

export function seedOrbit(pos: V3, target: V3): void {
    const st = orbit();
    if (!st) return;
    const dx = pos[0] - target[0], dy = pos[1] - target[1], dz = pos[2] - target[2];
    st.position = [...pos];
    st.target = [...target];
    st.distance = Math.max(0.001, Math.hypot(dx, dy, dz));
    st.yaw = Math.atan2(dz, dx);
    st.pitch = Math.asin(Math.max(-1, Math.min(1, dy / st.distance)));
}
