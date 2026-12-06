import { buildGlb, downloadBytes, type GlbMeshInput } from "./glb";
import { Icons, UIShim, type WindowConfig } from "./ui";
import { type GizmoConfig, type MeshCreateConfig, type PipelineConfig, WebGPUHost } from "./webgpu";
import type { V3 } from "./math";

export type IconName = string;

const STORAGE_PREFIX = "mesha_web_store:";

export function installEntropyShim(gpu: WebGPUHost, ui: UIShim): {
    start: () => void;
} {
    const initCbs: (() => void)[] = [];
    const updateCbs: (() => void)[] = [];
    const uiMouseDownCbs: ((btn: number, x: number, y: number) => void)[] = [];
    const uiMouseUpCbs: ((btn: number) => void)[] = [];

    gpu.onPointerOverUI = () => ui.isPointerOverUI();

    window.addEventListener("pointerdown", e => {
        if (ui.isPointerOverUI()) {
            for (const cb of uiMouseDownCbs) cb(e.button, e.clientX, e.clientY);
        }
    });
    window.addEventListener("pointerup", e => {
        if (ui.isPointerOverUI()) {
            for (const cb of uiMouseUpCbs) cb(e.button);
        }
    });

    const controls = {
        _state: gpu.orbitState as unknown,
        enable: (_format: string, opts: { target?: V3; zoomSpeed?: number; panSpeed?: number } = {}) => {
            if (opts.target) gpu.orbitState.target = [...opts.target];
            if (opts.zoomSpeed !== undefined) gpu.orbitState.zoomSpeed = opts.zoomSpeed;
            if (opts.panSpeed !== undefined) gpu.orbitState.panSpeed = opts.panSpeed;
            gpu.orbitState.format = "orbit";
            gpu.orbitState.options = { addonName: "Mesha" };
        },
    };

    const addonApi = {
        onInit: (cb: () => void) => initCbs.push(cb),
        onUpdate: (cb: () => void) => updateCbs.push(cb),
        onUpdatePlus: (_scope: string, cb: () => void) => updateCbs.push(cb),
        registerTool: (_def: unknown, _handler: unknown) => {},
        Controls: controls,
        Input: {
            isPointerOverUI: () => ui.isPointerOverUI(),
            onMouseDown: (cb: (btn: number, x: number, y: number) => void) => {
                gpu.onMouseDown(cb);
                uiMouseDownCbs.push(cb);
            },
            onMouseMove: (cb: (x: number, y: number) => void) => gpu.onMouseMove(cb),
            onMouseUp: (cb: (btn: number) => void) => {
                gpu.onMouseUp(cb);
                uiMouseUpCbs.push(cb);
            },
            onKeyDown: (cb: (key: string, ctrl: boolean, shift: boolean) => void) => gpu.onKeyDown(cb),
        },
        IO: {
            store: {
                read: (path: string): string | null => localStorage.getItem(STORAGE_PREFIX + path),
                write: (path: string, text: string): void => { localStorage.setItem(STORAGE_PREFIX + path, text); },
            },
        },
        Model: {
            createMesh: (cfg: MeshCreateConfig) => gpu.createMesh(cfg),
            clearMesh: (id: string) => gpu.clearMesh(id),
        },
        UI: {
            createTab: (_cfg: unknown) => "mesha-tab",
        },
    };

    let throttleIntervalMs = 0;
    const EntropyObj = {
        Addon: {
            register: (_meta: unknown) => addonApi,
        },
        Controls: controls,
        Pipeline: {
            create: (cfg: PipelineConfig) => gpu.createPipeline(cfg),
        },
        Buffer: {
            create: (cfg: { size: number; usage: string }) => gpu.createBuffer(cfg.size),
            write: (id: string, data: Float32Array | ArrayBufferView) => gpu.writeBuffer(id, data),
        },
        Mesh: {
            writeVertices: (meshId: string, firstVertex: number, data: Float32Array) => gpu.writeVertices(meshId, firstVertex, data),
        },
        Camera: {
            getTransform: (): [V3, V3] => [gpu.camPos, gpu.camTarget],
            setTransform: (pos: V3, target: V3) => gpu.setCameraTransform(pos, target),
            screenToWorldRay: (x: number, y: number) => gpu.screenToWorldRay(x, y),
        },
        Gizmo: {
            show: (cfg: GizmoConfig) => gpu.showGizmo(cfg),
            hide: (id: string) => gpu.hideGizmo(id),
            updatePosition: (id: string, pos: V3) => gpu.updateGizmoPosition(id, pos),
            updateRotation: (id: string, rot: [number, number, number, number]) => gpu.updateGizmoRotation(id, rot),
            getState: (id: string) => gpu.getGizmoState(id),
        },
        Lighting: {
            updateSun: (_cfg: unknown) => {},
        },
        Model: {
            exportGlb: (meshes: GlbMeshInput[], filename: string) => {
                try {
                    const bytes = buildGlb(meshes);
                    downloadBytes(bytes, filename);
                    return { success: true, path: filename, error: null };
                } catch (e) {
                    return { success: false, path: null, error: (e as Error).message };
                }
            },
        },
        UI: {
            Widget: ui.Widget,
            createWindow: (cfg: WindowConfig) => ui.createWindow(cfg),
            setTheme: (theme: Record<string, unknown>) => ui.setTheme(theme),
            keyboardState: () => ({ typing: ui.isTyping() }),
        },
        Window: {
            getSize: (): [number, number] => [window.innerWidth, window.innerHeight],
        },
        Icons,
        generateUUID: () => crypto.randomUUID(),
        setGameMode: (_on: boolean) => {},
        setFrameThrottle: (ms: number) => { throttleIntervalMs = Math.max(0, ms); },
        println: (msg: string) => console.log(msg),
    };

    (globalThis as unknown as { Entropy: typeof EntropyObj }).Entropy = EntropyObj;

    window.addEventListener("resize", () => ui.layoutOnResize(window.innerWidth, window.innerHeight));

    return {
        start: () => {
            for (const cb of initCbs) cb();
            let lastFrame = -Infinity;
            const tick = (now: number) => {
                if (throttleIntervalMs <= 0 || now - lastFrame >= throttleIntervalMs) {
                    lastFrame = now;
                    for (const cb of updateCbs) cb();
                    ui.renderAll();
                    gpu.render();
                }
                requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        },
    };
}
