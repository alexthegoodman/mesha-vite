import type { ScaffoldModuleDef } from "../../types";

export const INPUT_CAMERA_MODULES: ScaffoldModuleDef[] = [
    {
        id: "input-keyboard",
        category: "Input & Camera",
        description: "Zero-dependency keyboard state tracker with held, pressed, and axis helpers.",
        dependencies: [],
        publicApi: ["createKeyboardInput(target?: Window)", "KeyboardInput.isDown(code)", "KeyboardInput.axis(neg, pos)"],
        uniforms: [],
        files: [
            {
                path: "src/modules/input-keyboard.ts",
                content: `export interface KeyboardInput {
    isDown(code: string): boolean;
    axis(negCode: string, posCode: string): number;
    dispose(): void;
}

export function createKeyboardInput(target: Window = window): KeyboardInput {
    const down = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => down.add(e.code);
    const onKeyUp = (e: KeyboardEvent) => down.delete(e.code);
    const onBlur = () => down.clear();

    target.addEventListener("keydown", onKeyDown);
    target.addEventListener("keyup", onKeyUp);
    target.addEventListener("blur", onBlur);

    return {
        isDown: code => down.has(code),
        axis: (negCode, posCode) => (down.has(posCode) ? 1 : 0) - (down.has(negCode) ? 1 : 0),
        dispose() {
            target.removeEventListener("keydown", onKeyDown);
            target.removeEventListener("keyup", onKeyUp);
            target.removeEventListener("blur", onBlur);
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
                code: `import { createKeyboardInput } from "./modules/input-keyboard";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const keyboard = createKeyboardInput();`,
            },
            {
                file: "src/game.ts",
                seam: "dispose",
                code: `keyboard.dispose();`,
            },
        ],
    },
    {
        id: "pointer-lock",
        category: "Input & Camera",
        description: "Pointer Lock API wrapper with accumulated mouse look delta.",
        dependencies: [],
        publicApi: ["createPointerLock(canvas)", "PointerLockInput.consumeDelta()", "PointerLockInput.isLocked()"],
        uniforms: [],
        files: [
            {
                path: "src/modules/pointer-lock.ts",
                content: `export interface PointerLockInput {
    isLocked(): boolean;
    consumeDelta(): [number, number];
    dispose(): void;
}

export function createPointerLock(canvas: HTMLCanvasElement): PointerLockInput {
    let dx = 0;
    let dy = 0;

    const onClick = () => {
        if (document.pointerLockElement !== canvas) {
            canvas.requestPointerLock();
        }
    };
    const onMouseMove = (e: MouseEvent) => {
        if (document.pointerLockElement === canvas) {
            dx += e.movementX;
            dy += e.movementY;
        }
    };

    canvas.addEventListener("click", onClick);
    document.addEventListener("mousemove", onMouseMove);

    return {
        isLocked: () => document.pointerLockElement === canvas,
        consumeDelta() {
            const out: [number, number] = [dx, dy];
            dx = 0;
            dy = 0;
            return out;
        },
        dispose() {
            canvas.removeEventListener("click", onClick);
            document.removeEventListener("mousemove", onMouseMove);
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
                code: `import { createPointerLock } from "./modules/pointer-lock";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const pointer = createPointerLock(gpu.canvas);`,
            },
            {
                file: "src/game.ts",
                seam: "dispose",
                code: `pointer.dispose();`,
            },
        ],
    },
    {
        id: "camera-fps",
        category: "Input & Camera",
        description: "First-person WASD + mouselook camera controller.",
        dependencies: ["input-keyboard", "pointer-lock"],
        publicApi: ["createFpsCamera(options?)", "FpsCamera.update(dt, keyboard, pointer, gpu)"],
        uniforms: [],
        files: [
            {
                path: "src/modules/camera-fps.ts",
                content: `import type { WebGPUContext } from "../core/context";
import type { V3 } from "../core/math";
import type { KeyboardInput } from "./input-keyboard";
import type { PointerLockInput } from "./pointer-lock";

export interface FpsCamera {
    position: V3;
    yaw: number;
    pitch: number;
    update(dt: number, keyboard: KeyboardInput, pointer: PointerLockInput, gpu: WebGPUContext): void;
}

export function createFpsCamera(startPos: V3 = [0, 1.7, 5]): FpsCamera {
    const position: V3 = [...startPos];
    let yaw = 0;
    let pitch = 0;
    const speed = 5;
    const sensitivity = 0.0022;

    return {
        position,
        get yaw() {
            return yaw;
        },
        get pitch() {
            return pitch;
        },
        update(dt, keyboard, pointer, gpu) {
            const [mx, my] = pointer.consumeDelta();
            yaw -= mx * sensitivity;
            pitch = Math.max(-1.5, Math.min(1.5, pitch - my * sensitivity));

            const fwdX = -Math.sin(yaw);
            const fwdZ = -Math.cos(yaw);
            const rightX = Math.cos(yaw);
            const rightZ = -Math.sin(yaw);

            const moveF = keyboard.axis("KeyS", "KeyW");
            const moveR = keyboard.axis("KeyA", "KeyD");
            position[0] += (fwdX * moveF + rightX * moveR) * speed * dt;
            position[2] += (fwdZ * moveF + rightZ * moveR) * speed * dt;

            const lookX = position[0] + fwdX * Math.cos(pitch);
            const lookY = position[1] + Math.sin(pitch);
            const lookZ = position[2] + fwdZ * Math.cos(pitch);
            gpu.setCamera(position, [lookX, lookY, lookZ]);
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
                code: `import { createFpsCamera } from "./modules/camera-fps";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const fpsCamera = createFpsCamera();`,
            },
            {
                file: "src/game.ts",
                seam: "update",
                code: `fpsCamera.update(dt, keyboard, pointer, gpu);`,
            },
        ],
    },
    {
        id: "camera-orbit",
        category: "Input & Camera",
        description: "Orbit, pan, and zoom camera around a 3D target.",
        dependencies: [],
        publicApi: ["createOrbitCamera(canvas, target?)", "OrbitCamera.apply(gpu)", "OrbitCamera.dispose()"],
        uniforms: [],
        files: [
            {
                path: "src/modules/camera-orbit.ts",
                content: `import type { WebGPUContext } from "../core/context";
import type { V3 } from "../core/math";

export interface OrbitCamera {
    apply(gpu: WebGPUContext): void;
    dispose(): void;
}

export function createOrbitCamera(canvas: HTMLCanvasElement, target: V3 = [0, 0, 0]): OrbitCamera {
    let yaw = 0.6;
    let pitch = 0.4;
    let distance = 6;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onDown = (e: PointerEvent) => {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
        if (!dragging) return;
        yaw -= (e.clientX - lastX) * 0.006;
        pitch = Math.max(-1.4, Math.min(1.4, pitch + (e.clientY - lastY) * 0.006));
        lastX = e.clientX;
        lastY = e.clientY;
    };
    const onUp = () => {
        dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        distance = Math.max(1.2, Math.min(80, distance * (1 + Math.sign(e.deltaY) * 0.1)));
    };

    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    return {
        apply(gpu) {
            const cosP = Math.cos(pitch);
            const eye: V3 = [
                target[0] + distance * cosP * Math.sin(yaw),
                target[1] + distance * Math.sin(pitch),
                target[2] + distance * cosP * Math.cos(yaw),
            ];
            gpu.setCamera(eye, target);
        },
        dispose() {
            canvas.removeEventListener("pointerdown", onDown);
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
            canvas.removeEventListener("wheel", onWheel);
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
                code: `import { createOrbitCamera } from "./modules/camera-orbit";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const orbitCamera = createOrbitCamera(gpu.canvas);`,
            },
            {
                file: "src/game.ts",
                seam: "update",
                code: `orbitCamera.apply(gpu);`,
            },
            {
                file: "src/game.ts",
                seam: "dispose",
                code: `orbitCamera.dispose();`,
            },
        ],
    },
    {
        id: "raycast",
        category: "Input & Camera",
        description: "Screen-to-ray unprojection, ground plane intersection, and sphere picking math.",
        dependencies: [],
        publicApi: [
            "invert4(m)",
            "screenToRay(clientX, clientY, rect, viewProj)",
            "rayPlaneY(ray, y?)",
            "raySphere(ray, center, radius)",
            "pickNearestSphere(ray, candidates)",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/raycast.ts",
                content: `import type { M4, V3 } from "../core/math";

export interface Ray3 {
    origin: V3;
    direction: V3;
}

export interface SphereTarget<T = string> {
    id: T;
    center: V3;
    radius: number;
}

export interface RayHit<T = string> {
    id: T;
    distance: number;
    point: V3;
}

export function invert4(m: M4): M4 | null {
    const out = new Float32Array(16);
    const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
    const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
    const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
    const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];

    const b00 = a00 * a11 - a01 * a10;
    const b01 = a00 * a12 - a02 * a10;
    const b02 = a00 * a13 - a03 * a10;
    const b03 = a01 * a12 - a02 * a11;
    const b04 = a01 * a13 - a03 * a11;
    const b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30;
    const b07 = a20 * a32 - a22 * a30;
    const b08 = a20 * a33 - a23 * a30;
    const b09 = a21 * a32 - a22 * a31;
    const b10 = a21 * a33 - a23 * a31;
    const b11 = a22 * a33 - a23 * a32;

    const det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (Math.abs(det) < 1e-12) return null;
    const invDet = 1 / det;

    out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * invDet;
    out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * invDet;
    out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * invDet;
    out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * invDet;
    out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * invDet;
    out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * invDet;
    out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * invDet;
    out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * invDet;
    out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * invDet;
    out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * invDet;
    out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * invDet;
    out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * invDet;
    out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * invDet;
    out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * invDet;
    out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * invDet;
    out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * invDet;
    return out;
}

function transformPoint(m: M4, x: number, y: number, z: number): V3 {
    const w = m[3] * x + m[7] * y + m[11] * z + m[15] || 1;
    return [
        (m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
        (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
        (m[2] * x + m[6] * y + m[10] * z + m[14]) / w,
    ];
}

export function screenToRay(
    clientX: number,
    clientY: number,
    rect: { left: number; top: number; width: number; height: number },
    viewProj: M4,
): Ray3 | null {
    const inv = invert4(viewProj);
    if (!inv || rect.width <= 0 || rect.height <= 0) return null;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = 1 - ((clientY - rect.top) / rect.height) * 2;
    const near = transformPoint(inv, ndcX, ndcY, 0);
    const far = transformPoint(inv, ndcX, ndcY, 1);
    const dx = far[0] - near[0];
    const dy = far[1] - near[1];
    const dz = far[2] - near[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    return {
        origin: near,
        direction: [dx / len, dy / len, dz / len],
    };
}

export function rayPlaneY(ray: Ray3, y = 0): V3 | null {
    const dy = ray.direction[1];
    if (Math.abs(dy) < 1e-6) return null;
    const t = (y - ray.origin[1]) / dy;
    if (t < 0) return null;
    return [
        ray.origin[0] + ray.direction[0] * t,
        y,
        ray.origin[2] + ray.direction[2] * t,
    ];
}

export function raySphere(ray: Ray3, center: V3, radius: number): number | null {
    const ocX = ray.origin[0] - center[0];
    const ocY = ray.origin[1] - center[1];
    const ocZ = ray.origin[2] - center[2];
    const b = ocX * ray.direction[0] + ocY * ray.direction[1] + ocZ * ray.direction[2];
    const c = ocX * ocX + ocY * ocY + ocZ * ocZ - radius * radius;
    const disc = b * b - c;
    if (disc < 0) return null;
    const t = -b - Math.sqrt(disc);
    if (t >= 0) return t;
    const t2 = -b + Math.sqrt(disc);
    return t2 >= 0 ? t2 : null;
}

export function pickNearestSphere<T>(ray: Ray3, candidates: ReadonlyArray<SphereTarget<T>>): RayHit<T> | null {
    let best: RayHit<T> | null = null;
    for (const c of candidates) {
        const t = raySphere(ray, c.center, c.radius);
        if (t !== null && (!best || t < best.distance)) {
            best = {
                id: c.id,
                distance: t,
                point: [
                    ray.origin[0] + ray.direction[0] * t,
                    ray.origin[1] + ray.direction[1] * t,
                    ray.origin[2] + ray.direction[2] * t,
                ],
            };
        }
    }
    return best;
}
`,
            },
        ],
        seams: [
            {
                file: "src/game.ts",
                seam: "imports",
                code: `import { rayPlaneY, screenToRay } from "./modules/raycast";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `void rayPlaneY; void screenToRay;`,
            },
        ],
    },
    {
        id: "camera-topdown",
        category: "Input & Camera",
        description: "Bounded top-down strategy/RTS camera with WASD/drag pan, zoom, tilt, and ground picking.",
        dependencies: ["input-keyboard", "raycast"],
        publicApi: [
            "createTopDownCamera(canvas, options?)",
            "TopDownCamera.apply(gpu, dt, keyboard)",
            "TopDownCamera.setTarget(x, z)",
            "TopDownCamera.screenToGround(clientX, clientY, planeY?)",
            "TopDownCamera.getState()",
            "TopDownCamera.dispose()",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/camera-topdown.ts",
                content: `import type { WebGPUContext } from "../core/context";
import { lookAt, mul4, perspective, type M4, type V3 } from "../core/math";
import type { KeyboardInput } from "./input-keyboard";
import { rayPlaneY, screenToRay } from "./raycast";

export interface TopDownCameraOptions {
    target?: [number, number];
    distance?: number;
    minDistance?: number;
    maxDistance?: number;
    pitch?: number;
    yaw?: number;
    fovRad?: number;
    panSpeed?: number;
    bounds?: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export interface TopDownCameraState {
    targetX: number;
    targetZ: number;
    distance: number;
    pitch: number;
    yaw: number;
    eye: V3;
    viewProj: M4;
}

export interface TopDownCamera {
    apply(gpu: WebGPUContext, dt: number, keyboard?: KeyboardInput): void;
    setTarget(x: number, z: number): void;
    setDistance(d: number): void;
    screenToGround(clientX: number, clientY: number, planeY?: number): V3 | null;
    getState(): TopDownCameraState;
    dispose(): void;
}

export function createTopDownCamera(
    canvas: HTMLCanvasElement,
    options: TopDownCameraOptions = {},
): TopDownCamera {
    const minDist = options.minDistance ?? 12;
    const maxDist = options.maxDistance ?? 300;
    const fovRad = options.fovRad ?? Math.PI / 3;
    const panSpeed = options.panSpeed ?? 1.1;
    const bounds = options.bounds ?? { minX: -120, maxX: 120, minZ: -120, maxZ: 120 };

    let targetX = options.target?.[0] ?? 0;
    let targetZ = options.target?.[1] ?? 0;
    let distance = Math.max(minDist, Math.min(maxDist, options.distance ?? 55));
    let pitch = options.pitch ?? 1.02;
    let yaw = options.yaw ?? 0;

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let lastViewProj: M4 = mul4(perspective(fovRad, 16 / 9, 0.1, 2000), lookAt([0, 40, 30], [0, 0, 0]));
    let lastEye: V3 = [0, 40, 30];

    const clampTarget = () => {
        targetX = Math.max(bounds.minX, Math.min(bounds.maxX, targetX));
        targetZ = Math.max(bounds.minZ, Math.min(bounds.maxZ, targetZ));
    };

    const onDown = (e: PointerEvent) => {
        if (e.button === 1 || e.button === 2 || (e.button === 0 && e.shiftKey)) {
            dragging = true;
            lastX = e.clientX;
            lastY = e.clientY;
        }
    };
    const onMove = (e: PointerEvent) => {
        if (!dragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        const scale = distance * 0.0018;
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        targetX -= (dx * cosY + dy * sinY) * scale;
        targetZ -= (-dx * sinY + dy * cosY) * scale;
        clampTarget();
    };
    const onUp = () => {
        dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        distance = Math.max(minDist, Math.min(maxDist, distance * (1 + Math.sign(e.deltaY) * 0.12)));
    };
    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("contextmenu", onContextMenu);

    return {
        apply(gpu, dt, keyboard) {
            if (keyboard) {
                const moveR = keyboard.axis("KeyA", "KeyD") || keyboard.axis("ArrowLeft", "ArrowRight");
                const moveF = keyboard.axis("KeyS", "KeyW") || keyboard.axis("ArrowDown", "ArrowUp");
                const rot = keyboard.axis("KeyQ", "KeyE");
                yaw += rot * 1.4 * dt;

                const cosY = Math.cos(yaw);
                const sinY = Math.sin(yaw);
                const step = distance * panSpeed * dt;
                targetX += (moveR * cosY - moveF * sinY) * step;
                targetZ += (-moveR * sinY - moveF * cosY) * step;
                clampTarget();
            }

            const cosP = Math.cos(pitch);
            const eye: V3 = [
                targetX + distance * cosP * Math.sin(yaw),
                distance * Math.sin(pitch),
                targetZ + distance * cosP * Math.cos(yaw),
            ];
            const target: V3 = [targetX, 0, targetZ];
            lastEye = eye;
            lastViewProj = mul4(perspective(fovRad, gpu.aspect, 0.1, 2000), lookAt(eye, target));
            gpu.setCamera(eye, target, fovRad);
        },
        setTarget(x, z) {
            targetX = x;
            targetZ = z;
            clampTarget();
        },
        setDistance(d) {
            distance = Math.max(minDist, Math.min(maxDist, d));
        },
        screenToGround(clientX, clientY, planeY = 0) {
            const ray = screenToRay(clientX, clientY, canvas.getBoundingClientRect(), lastViewProj);
            if (!ray) return null;
            return rayPlaneY(ray, planeY);
        },
        getState: () => ({
            targetX,
            targetZ,
            distance,
            pitch,
            yaw,
            eye: [...lastEye] as V3,
            viewProj: new Float32Array(lastViewProj),
        }),
        dispose() {
            canvas.removeEventListener("pointerdown", onDown);
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
            canvas.removeEventListener("wheel", onWheel);
            canvas.removeEventListener("contextmenu", onContextMenu);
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
                code: `import { createTopDownCamera } from "./modules/camera-topdown";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const topDownCamera = createTopDownCamera(gpu.canvas);`,
            },
            {
                file: "src/game.ts",
                seam: "update",
                code: `topDownCamera.apply(gpu, dt, keyboard);`,
            },
            {
                file: "src/game.ts",
                seam: "dispose",
                code: `topDownCamera.dispose();`,
            },
        ],
    },
];
