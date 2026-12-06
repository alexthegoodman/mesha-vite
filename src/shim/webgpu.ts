import {
    type M4, type V3,
    add, closestTOnAxis, invert4, lookAt, mul4, norm, perspective, rayPlane, scale, sub, transformPoint, unproject,
} from "./math";

export interface BindingSpec {
    group: number;
    binding: number;
    resource: { type: "Buffer"; value: { id: string } };
}

export interface PipelineConfig {
    name?: string;
    vertexShader: string;
    fragmentShader: string;
    extraBindGroups?: { entries: { binding: number; visibility: string[]; resourceType: string }[] }[];
}

export interface MeshCreateConfig {
    id: string;
    position: V3;
    vertexData: number[] | Float32Array;
    indexData: number[] | Uint32Array;
    pipelineId: string;
    bindings: BindingSpec[];
}

export interface GizmoConfig {
    position: V3;
    mode: "translate" | "rotate" | "translate_rotate";
    rotation?: [number, number, number, number];
    space?: "world" | "local";
    onTransform?: (delta: V3) => void;
    onRotate?: (rotation: [number, number, number, number]) => void;
    onComplete?: () => void;
}

interface StoredPipeline {
    pipeline: GPURenderPipeline;
    extraLayout: GPUBindGroupLayout;
}

interface StoredMesh {
    vertexBuffer: GPUBuffer;
    indexBuffer: GPUBuffer;
    indexCount: number;
    pipelineId: string;
    extraBindGroup: GPUBindGroup;
}

const GIZMO_WGSL = /* wgsl */ `
struct Cam { view_proj: mat4x4<f32>, view_pos: vec4<f32> };
@group(0) @binding(0) var<uniform> cam: Cam;
struct VIn { @location(0) pos: vec3<f32>, @location(1) col: vec4<f32> };
struct VOut { @builtin(position) pos: vec4<f32>, @location(0) col: vec4<f32> };
@vertex fn vs(i: VIn) -> VOut {
    var o: VOut;
    o.pos = cam.view_proj * vec4<f32>(i.pos, 1.0);
    o.col = i.col;
    return o;
}
@fragment fn fs(i: VOut) -> @location(0) vec4<f32> { return i.col; }
`;

export class WebGPUHost {
    readonly canvas: HTMLCanvasElement;
    device!: GPUDevice;
    context!: GPUCanvasContext;
    format!: GPUTextureFormat;
    depthTexture!: GPUTexture;
    cameraBuffer!: GPUBuffer;
    cameraBindGroupLayout!: GPUBindGroupLayout;
    cameraBindGroup!: GPUBindGroup;
    emptyBindGroupLayout!: GPUBindGroupLayout;
    emptyBindGroup!: GPUBindGroup;

    private pipelines = new Map<string, StoredPipeline>();
    private buffers = new Map<string, GPUBuffer>();
    private meshes = new Map<string, StoredMesh>();
    private nextId = 1;

    // Camera & Orbit
    camPos: V3 = [1.7, 1.25, 2.3];
    camTarget: V3 = [0, 0.45, 0];
    fovDeg = 45;
    viewProj: M4 = new Float32Array(16);
    invViewProj: M4 = new Float32Array(16);

    orbitState: {
        format: string;
        position: V3;
        target: V3;
        distance: number;
        yaw: number;
        pitch: number;
        zoomSpeed: number;
        panSpeed: number;
        options: { addonName: string };
    } = {
        format: "orbit",
        position: [1.7, 1.25, 2.3],
        target: [0, 0.45, 0],
        distance: 2.8,
        yaw: 0.93,
        pitch: 0.29,
        zoomSpeed: 0.05,
        panSpeed: 0.005,
        options: { addonName: "Mesha" },
    };

    // Gizmo
    private gizmoPipeline!: GPURenderPipeline;
    private gizmoVertexBuffer!: GPUBuffer;
    private activeGizmo: { id: string; cfg: GizmoConfig } | null = null;
    private gizmoDrag:
        | { kind: "axis"; axisIdx: 0 | 1 | 2; startT: number; startPos: V3 }
        | { kind: "rotY"; startAngle: number; startQuat: [number, number, number, number] }
        | null = null;
    private hoverHandle: string | null = null;

    // Input hooks
    onPointerOverUI: () => boolean = () => false;
    private mouseDownCbs: ((btn: number, x: number, y: number) => void)[] = [];
    private mouseMoveCbs: ((x: number, y: number) => void)[] = [];
    private mouseUpCbs: ((btn: number) => void)[] = [];
    private keyDownCbs: ((key: string, ctrl: boolean, shift: boolean) => void)[] = [];
    private dragMode: "none" | "orbit" | "pan" = "none";
    private lastPointer: [number, number] = [0, 0];
    private downPointer: [number, number] | null = null;

    constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas;
    }

    async init(): Promise<void> {
        if (!navigator.gpu) {
            throw new Error("WebGPU is not supported in this browser. Try Chrome, Edge, or Safari 26+.");
        }
        const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
        if (!adapter) throw new Error("No WebGPU GPUAdapter found.");
        this.device = await adapter.requestDevice();
        const ctx = this.canvas.getContext("webgpu");
        if (!ctx) throw new Error("Could not acquire WebGPU canvas context.");
        this.context = ctx;
        this.format = navigator.gpu.getPreferredCanvasFormat();
        this.context.configure({ device: this.device, format: this.format, alphaMode: "opaque" });

        this.cameraBindGroupLayout = this.device.createBindGroupLayout({
            entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } }],
        });
        this.emptyBindGroupLayout = this.device.createBindGroupLayout({ entries: [] });
        this.emptyBindGroup = this.device.createBindGroup({ layout: this.emptyBindGroupLayout, entries: [] });

        this.cameraBuffer = this.device.createBuffer({
            size: 80,
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        });
        this.cameraBindGroup = this.device.createBindGroup({
            layout: this.cameraBindGroupLayout,
            entries: [{ binding: 0, resource: { buffer: this.cameraBuffer } }],
        });

        // Gizmo overlay pipeline
        const gMod = this.device.createShaderModule({ code: GIZMO_WGSL });
        this.gizmoPipeline = this.device.createRenderPipeline({
            layout: this.device.createPipelineLayout({ bindGroupLayouts: [this.cameraBindGroupLayout] }),
            vertex: {
                module: gMod,
                entryPoint: "vs",
                buffers: [{
                    arrayStride: 28,
                    attributes: [
                        { shaderLocation: 0, offset: 0, format: "float32x3" },
                        { shaderLocation: 1, offset: 12, format: "float32x4" },
                    ],
                }],
            },
            fragment: {
                module: gMod,
                entryPoint: "fs",
                targets: [{
                    format: this.format,
                    blend: {
                        color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha", operation: "add" },
                        alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" },
                    },
                }],
            },
            primitive: { topology: "line-list" },
            depthStencil: { format: "depth32float", depthWriteEnabled: false, depthCompare: "always" },
        });
        this.gizmoVertexBuffer = this.device.createBuffer({
            size: 4096,
            usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
        });

        this.resizeDepth();
        this.attachEvents();
    }

    private resizeDepth(): void {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
        const h = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
        if (this.canvas.width !== w || this.canvas.height !== h || !this.depthTexture) {
            this.canvas.width = w;
            this.canvas.height = h;
            this.depthTexture?.destroy();
            this.depthTexture = this.device.createTexture({
                size: [w, h],
                format: "depth32float",
                usage: GPUTextureUsage.RENDER_ATTACHMENT,
            });
        }
    }

    private attachEvents(): void {
        window.addEventListener("resize", () => this.resizeDepth());
        this.canvas.addEventListener("contextmenu", e => e.preventDefault());

        this.canvas.addEventListener("pointerdown", e => {
            const x = e.clientX, y = e.clientY;
            this.lastPointer = [x, y];
            this.downPointer = [x, y];
            this.canvas.setPointerCapture(e.pointerId);

            // Check gizmo hit on left click
            if (e.button === 0 && this.activeGizmo) {
                const hit = this.hitTestGizmo(x, y);
                if (hit) {
                    this.startGizmoDrag(hit, x, y);
                    for (const cb of this.mouseDownCbs) cb(e.button, x, y);
                    return;
                }
            }

            if (e.button === 1 || (e.button === 0 && e.altKey)) {
                this.dragMode = "orbit";
            } else if (e.button === 2 || (e.button === 0 && e.shiftKey)) {
                this.dragMode = "pan";
            } else {
                this.dragMode = "none";
            }

            for (const cb of this.mouseDownCbs) cb(e.button, x, y);
        });

        window.addEventListener("pointermove", e => {
            const x = e.clientX, y = e.clientY;
            const dx = x - this.lastPointer[0];
            const dy = y - this.lastPointer[1];
            this.lastPointer = [x, y];

            if (this.gizmoDrag) {
                this.updateGizmoDrag(x, y);
                for (const cb of this.mouseMoveCbs) cb(x, y);
                return;
            }

            // Left-drag > 4px on canvas also orbits for trackpad convenience
            if (this.dragMode === "none" && this.downPointer && (e.buttons & 1) && !this.onPointerOverUI()) {
                if (Math.hypot(x - this.downPointer[0], y - this.downPointer[1]) > 4) {
                    this.dragMode = "orbit";
                }
            }

            if (this.dragMode === "orbit") {
                this.orbitState.yaw += dx * 0.0065;
                this.orbitState.pitch = Math.max(-1.45, Math.min(1.45, this.orbitState.pitch + dy * 0.0065));
                this.syncCameraFromOrbit();
            } else if (this.dragMode === "pan") {
                const forward = norm(sub(this.camTarget, this.camPos));
                const right = norm([forward[2], 0, -forward[0]]);
                const up = norm([
                    forward[1] * right[2] - forward[2] * right[1],
                    forward[2] * right[0] - forward[0] * right[2],
                    forward[0] * right[1] - forward[1] * right[0],
                ]);
                const panScale = this.orbitState.distance * 0.0014;
                const move = add(scale(right, dx * panScale), scale(up, dy * panScale));
                this.orbitState.target = add(this.orbitState.target, move);
                this.syncCameraFromOrbit();
            } else if (this.activeGizmo && !this.onPointerOverUI()) {
                this.hoverHandle = this.hitTestGizmo(x, y);
            }

            for (const cb of this.mouseMoveCbs) cb(x, y);
        });

        window.addEventListener("pointerup", e => {
            if (this.gizmoDrag) {
                this.gizmoDrag = null;
                this.activeGizmo?.cfg.onComplete?.();
            }
            this.dragMode = "none";
            this.downPointer = null;
            for (const cb of this.mouseUpCbs) cb(e.button);
        });

        this.canvas.addEventListener("wheel", e => {
            e.preventDefault();
            const factor = Math.exp(e.deltaY * 0.0012 * Math.max(0.2, this.orbitState.zoomSpeed * 20));
            this.orbitState.distance = Math.max(0.15, Math.min(250, this.orbitState.distance * factor));
            this.syncCameraFromOrbit();
        }, { passive: false });

        window.addEventListener("keydown", e => {
            for (const cb of this.keyDownCbs) cb(e.key, e.ctrlKey || e.metaKey, e.shiftKey);
        });
    }

    private syncCameraFromOrbit(): void {
        const { target, distance, yaw, pitch } = this.orbitState;
        const cp = Math.cos(pitch);
        const pos: V3 = [
            target[0] + distance * cp * Math.cos(yaw),
            target[1] + distance * Math.sin(pitch),
            target[2] + distance * cp * Math.sin(yaw),
        ];
        this.orbitState.position = pos;
        this.camPos = [...pos];
        this.camTarget = [...target];
    }

    setCameraTransform(pos: V3, target: V3): void {
        this.camPos = [...pos];
        this.camTarget = [...target];
        const dx = pos[0] - target[0], dy = pos[1] - target[1], dz = pos[2] - target[2];
        const dist = Math.max(0.001, Math.hypot(dx, dy, dz));
        this.orbitState.position = [...pos];
        this.orbitState.target = [...target];
        this.orbitState.distance = dist;
        this.orbitState.yaw = Math.atan2(dz, dx);
        this.orbitState.pitch = Math.asin(Math.max(-1, Math.min(1, dy / dist)));
    }

    screenToWorldRay(x: number, y: number): { origin: V3; direction: V3 } {
        const rect = this.canvas.getBoundingClientRect();
        const ndcX = ((x - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        const ndcY = 1 - ((y - rect.top) / Math.max(1, rect.height)) * 2;
        this.updateMatrices();
        const nearP = unproject(ndcX, ndcY, 0, this.invViewProj);
        const farP = unproject(ndcX, ndcY, 1, this.invViewProj);
        return { origin: nearP, direction: norm(sub(farP, nearP)) };
    }

    // --- Entropy GPU resource API ---

    createPipeline(cfg: PipelineConfig): string {
        const id = `pipe_${this.nextId++}`;
        const vMod = this.device.createShaderModule({ code: cfg.vertexShader });
        const fMod = cfg.fragmentShader === cfg.vertexShader ? vMod : this.device.createShaderModule({ code: cfg.fragmentShader });
        const entries: GPUBindGroupLayoutEntry[] = (cfg.extraBindGroups?.[0]?.entries ?? []).map(e => ({
            binding: e.binding,
            visibility:
                (e.visibility.includes("Vertex") ? GPUShaderStage.VERTEX : 0) |
                (e.visibility.includes("Fragment") ? GPUShaderStage.FRAGMENT : 0),
            buffer: { type: "uniform" as GPUBufferBindingType },
        }));
        const extraLayout = this.device.createBindGroupLayout({ entries });
        const layout = this.device.createPipelineLayout({
            bindGroupLayouts: [this.cameraBindGroupLayout, this.emptyBindGroupLayout, extraLayout],
        });
        const pipeline = this.device.createRenderPipeline({
            layout,
            vertex: {
                module: vMod,
                entryPoint: "vs_main",
                buffers: [{
                    arrayStride: 48,
                    attributes: [
                        { shaderLocation: 0, offset: 0, format: "float32x3" },
                        { shaderLocation: 1, offset: 12, format: "float32x3" },
                        { shaderLocation: 2, offset: 24, format: "float32x2" },
                        { shaderLocation: 3, offset: 32, format: "float32x4" },
                    ],
                }],
            },
            fragment: {
                module: fMod,
                entryPoint: "fs_main",
                targets: [{ format: this.format }],
            },
            primitive: { topology: "triangle-list", cullMode: "none" },
            depthStencil: { format: "depth32float", depthWriteEnabled: true, depthCompare: "less" },
        });
        this.pipelines.set(id, { pipeline, extraLayout });
        return id;
    }

    createBuffer(size: number): string {
        const id = `buf_${this.nextId++}`;
        const aligned = Math.max(16, Math.ceil(size / 16) * 16);
        const buf = this.device.createBuffer({
            size: aligned,
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        });
        this.buffers.set(id, buf);
        return id;
    }

    writeBuffer(id: string, data: Float32Array | ArrayBufferView): void {
        const buf = this.buffers.get(id);
        if (!buf) return;
        this.device.queue.writeBuffer(buf, 0, data.buffer, data.byteOffset, data.byteLength);
    }

    createMesh(cfg: MeshCreateConfig): void {
        this.clearMesh(cfg.id);
        const pipe = this.pipelines.get(cfg.pipelineId);
        if (!pipe) return;
        const vArr = cfg.vertexData instanceof Float32Array ? cfg.vertexData : new Float32Array(cfg.vertexData);
        const iArr = cfg.indexData instanceof Uint32Array ? cfg.indexData : new Uint32Array(cfg.indexData);
        if (!vArr.length || !iArr.length) return;

        const vertexBuffer = this.device.createBuffer({
            size: Math.max(4, Math.ceil(vArr.byteLength / 4) * 4),
            usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
        });
        this.device.queue.writeBuffer(vertexBuffer, 0, vArr.buffer, vArr.byteOffset, vArr.byteLength);

        const indexBuffer = this.device.createBuffer({
            size: Math.max(4, Math.ceil(iArr.byteLength / 4) * 4),
            usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
        });
        this.device.queue.writeBuffer(indexBuffer, 0, iArr.buffer, iArr.byteOffset, iArr.byteLength);

        const entries: GPUBindGroupEntry[] = cfg.bindings
            .filter(b => b.group === 2)
            .map(b => ({ binding: b.binding, resource: { buffer: this.buffers.get(b.resource.value.id)! } }))
            .filter(e => Boolean((e.resource as GPUBufferBinding).buffer));

        const extraBindGroup = this.device.createBindGroup({ layout: pipe.extraLayout, entries });
        this.meshes.set(cfg.id, { vertexBuffer, indexBuffer, indexCount: iArr.length, pipelineId: cfg.pipelineId, extraBindGroup });
    }

    clearMesh(id: string): void {
        const m = this.meshes.get(id);
        if (!m) return;
        m.vertexBuffer.destroy();
        m.indexBuffer.destroy();
        this.meshes.delete(id);
    }

    writeVertices(meshId: string, firstVertex: number, data: Float32Array): void {
        const m = this.meshes.get(meshId);
        if (!m) return;
        this.device.queue.writeBuffer(m.vertexBuffer, firstVertex * 48, data.buffer, data.byteOffset, data.byteLength);
    }

    // --- Gizmo ---

    showGizmo(cfg: GizmoConfig): string {
        const id = `gizmo_${this.nextId++}`;
        this.activeGizmo = { id, cfg: { ...cfg } };
        return id;
    }

    hideGizmo(id: string): void {
        if (!id || this.activeGizmo?.id === id) {
            this.activeGizmo = null;
            this.gizmoDrag = null;
            this.hoverHandle = null;
        }
    }

    updateGizmoPosition(id: string, pos: V3): void {
        if (this.activeGizmo?.id === id) this.activeGizmo.cfg.position = [...pos];
    }

    updateGizmoRotation(id: string, rot: [number, number, number, number]): void {
        if (this.activeGizmo?.id === id) this.activeGizmo.cfg.rotation = [...rot];
    }

    getGizmoState(id: string): { isActive: boolean } | null {
        if (this.activeGizmo?.id !== id) return null;
        return { isActive: this.gizmoDrag !== null };
    }

    private gizmoScale(): number {
        if (!this.activeGizmo) return 0.5;
        const d = Math.hypot(
            this.camPos[0] - this.activeGizmo.cfg.position[0],
            this.camPos[1] - this.activeGizmo.cfg.position[1],
            this.camPos[2] - this.activeGizmo.cfg.position[2],
        );
        return Math.max(0.22, d * 0.16);
    }

    private projectToScreen(p: V3): [number, number] | null {
        const [x, y, _z, w] = transformPoint(this.viewProj, p);
        if (w <= 1e-4) return null;
        const rect = this.canvas.getBoundingClientRect();
        return [
            rect.left + ((x / w) * 0.5 + 0.5) * rect.width,
            rect.top + (0.5 - (y / w) * 0.5) * rect.height,
        ];
    }

    private hitTestGizmo(sx: number, sy: number): string | null {
        if (!this.activeGizmo) return null;
        this.updateMatrices();
        const origin = this.activeGizmo.cfg.position;
        const s = this.gizmoScale();
        const p0 = this.projectToScreen(origin);
        if (!p0) return null;

        const axes: [string, V3][] = [["x", [1, 0, 0]], ["y", [0, 1, 0]], ["z", [0, 0, 1]]];
        let best: { id: string; dist: number } | null = null;
        for (const [name, dir] of axes) {
            const p1 = this.projectToScreen(add(origin, scale(dir, s)));
            if (!p1) continue;
            const vx = p1[0] - p0[0], vy = p1[1] - p0[1];
            const len2 = vx * vx + vy * vy || 1;
            const t = Math.max(0.08, Math.min(1.05, ((sx - p0[0]) * vx + (sy - p0[1]) * vy) / len2));
            const cx = p0[0] + vx * t, cy = p0[1] + vy * t;
            const d = Math.hypot(sx - cx, sy - cy);
            if (d < 12 && (!best || d < best.dist)) best = { id: name, dist: d };
        }
        if (best) return best.id;

        // Y-rotation ring at height origin[1] + 0.02, radius s * 0.72
        const r = s * 0.72;
        const segs = 32;
        for (let i = 0; i < segs; i++) {
            const a = (i / segs) * Math.PI * 2;
            const pt = this.projectToScreen([origin[0] + Math.cos(a) * r, origin[1] + 0.02, origin[2] + Math.sin(a) * r]);
            if (!pt) continue;
            const d = Math.hypot(sx - pt[0], sy - pt[1]);
            if (d < 10) return "rotY";
        }
        return null;
    }

    private startGizmoDrag(handle: string, sx: number, sy: number): void {
        if (!this.activeGizmo) return;
        const ray = this.screenToWorldRay(sx, sy);
        const pos = this.activeGizmo.cfg.position;
        if (handle === "rotY") {
            const hit = rayPlane(ray.origin, ray.direction, [pos[0], pos[1] + 0.02, pos[2]], [0, 1, 0]);
            const angle = hit ? Math.atan2(hit[2] - pos[2], hit[0] - pos[0]) : 0;
            this.gizmoDrag = { kind: "rotY", startAngle: angle, startQuat: this.activeGizmo.cfg.rotation ?? [0, 0, 0, 1] };
        } else {
            const axisIdx = handle === "x" ? 0 : handle === "y" ? 1 : 2;
            const dir: V3 = axisIdx === 0 ? [1, 0, 0] : axisIdx === 1 ? [0, 1, 0] : [0, 0, 1];
            const t = closestTOnAxis(ray.origin, ray.direction, pos, dir);
            this.gizmoDrag = { kind: "axis", axisIdx, startT: t, startPos: [...pos] };
        }
    }

    private updateGizmoDrag(sx: number, sy: number): void {
        if (!this.activeGizmo || !this.gizmoDrag) return;
        const ray = this.screenToWorldRay(sx, sy);
        const pos = this.activeGizmo.cfg.position;
        if (this.gizmoDrag.kind === "axis") {
            const idx = this.gizmoDrag.axisIdx;
            const dir: V3 = idx === 0 ? [1, 0, 0] : idx === 1 ? [0, 1, 0] : [0, 0, 1];
            const t = closestTOnAxis(ray.origin, ray.direction, this.gizmoDrag.startPos, dir);
            const targetVal = this.gizmoDrag.startPos[idx] + (t - this.gizmoDrag.startT);
            const delta: V3 = [0, 0, 0];
            delta[idx] = targetVal - pos[idx];
            this.activeGizmo.cfg.onTransform?.(delta);
        } else {
            const hit = rayPlane(ray.origin, ray.direction, [pos[0], pos[1] + 0.02, pos[2]], [0, 1, 0]);
            if (!hit) return;
            const angle = Math.atan2(hit[2] - pos[2], hit[0] - pos[0]);
            const dAngle = -(angle - this.gizmoDrag.startAngle);
            const qy: [number, number, number, number] = [0, Math.sin(dAngle / 2), 0, Math.cos(dAngle / 2)];
            // Multiply qy * startQuat
            const [ax, ay, az, aw] = qy;
            const [bx, by, bz, bw] = this.gizmoDrag.startQuat;
            const out: [number, number, number, number] = [
                aw * bx + ax * bw + ay * bz - az * by,
                aw * by - ax * bz + ay * bw + az * bx,
                aw * bz + ax * by - ay * bx + az * bw,
                aw * bw - ax * bx - ay * by - az * bz,
            ];
            this.activeGizmo.cfg.onRotate?.(out);
        }
    }

    // --- Input subscription ---
    onMouseDown(cb: (btn: number, x: number, y: number) => void): void { this.mouseDownCbs.push(cb); }
    onMouseMove(cb: (x: number, y: number) => void): void { this.mouseMoveCbs.push(cb); }
    onMouseUp(cb: (btn: number) => void): void { this.mouseUpCbs.push(cb); }
    onKeyDown(cb: (key: string, ctrl: boolean, shift: boolean) => void): void { this.keyDownCbs.push(cb); }

    // --- Frame render ---

    private updateMatrices(): void {
        const aspect = Math.max(0.1, this.canvas.width / Math.max(1, this.canvas.height));
        const proj = perspective((this.fovDeg * Math.PI) / 180, aspect, 0.05, 500);
        const view = lookAt(this.camPos, this.camTarget, [0, 1, 0]);
        this.viewProj = mul4(proj, view);
        this.invViewProj = invert4(this.viewProj) ?? new Float32Array(16);
    }

    render(): void {
        this.resizeDepth();
        this.updateMatrices();

        const camData = new Float32Array(20);
        camData.set(this.viewProj, 0);
        camData[16] = this.camPos[0]; camData[17] = this.camPos[1]; camData[18] = this.camPos[2]; camData[19] = 1;
        this.device.queue.writeBuffer(this.cameraBuffer, 0, camData);

        const encoder = this.device.createCommandEncoder();
        const view = this.context.getCurrentTexture().createView();
        const pass = encoder.beginRenderPass({
            colorAttachments: [{
                view,
                clearValue: { r: 0.14, g: 0.15, b: 0.17, a: 1 },
                loadOp: "clear",
                storeOp: "store",
            }],
            depthStencilAttachment: {
                view: this.depthTexture.createView(),
                depthClearValue: 1.0,
                depthLoadOp: "clear",
                depthStoreOp: "store",
            },
        });

        let lastPipeId = "";
        for (const m of this.meshes.values()) {
            const p = this.pipelines.get(m.pipelineId);
            if (!p) continue;
            if (m.pipelineId !== lastPipeId) {
                pass.setPipeline(p.pipeline);
                pass.setBindGroup(0, this.cameraBindGroup);
                pass.setBindGroup(1, this.emptyBindGroup);
                lastPipeId = m.pipelineId;
            }
            pass.setBindGroup(2, m.extraBindGroup);
            pass.setVertexBuffer(0, m.vertexBuffer);
            pass.setIndexBuffer(m.indexBuffer, "uint32");
            pass.drawIndexed(m.indexCount);
        }

        if (this.activeGizmo) {
            const verts = this.buildGizmoVertices();
            if (verts.length) {
                this.device.queue.writeBuffer(this.gizmoVertexBuffer, 0, verts.buffer, verts.byteOffset, verts.byteLength);
                pass.setPipeline(this.gizmoPipeline);
                pass.setBindGroup(0, this.cameraBindGroup);
                pass.setVertexBuffer(0, this.gizmoVertexBuffer);
                pass.draw(verts.length / 7);
            }
        }

        pass.end();
        this.device.queue.submit([encoder.finish()]);
    }

    private buildGizmoVertices(): Float32Array {
        if (!this.activeGizmo) return new Float32Array(0);
        const o = this.activeGizmo.cfg.position;
        const s = this.gizmoScale();
        const data: number[] = [];
        const pushLine = (a: V3, b: V3, c: [number, number, number, number]) => {
            data.push(a[0], a[1], a[2], c[0], c[1], c[2], c[3]);
            data.push(b[0], b[1], b[2], c[0], c[1], c[2], c[3]);
        };
        const active = this.gizmoDrag?.kind === "axis"
            ? (["x", "y", "z"] as const)[this.gizmoDrag.axisIdx]
            : this.hoverHandle;

        pushLine(o, [o[0] + s, o[1], o[2]], active === "x" ? [1, 0.55, 0.5, 1] : [0.95, 0.28, 0.28, 0.95]);
        pushLine(o, [o[0], o[1] + s, o[2]], active === "y" ? [0.6, 1, 0.6, 1] : [0.3, 0.9, 0.35, 0.95]);
        pushLine(o, [o[0], o[1], o[2] + s], active === "z" ? [0.6, 0.8, 1, 1] : [0.3, 0.6, 1, 0.95]);

        const r = s * 0.72;
        const segs = 36;
        const rotCol: [number, number, number, number] =
            this.gizmoDrag?.kind === "rotY" || this.hoverHandle === "rotY" ? [1, 0.85, 0.45, 1] : [0.96, 0.66, 0.38, 0.8];
        for (let i = 0; i < segs; i++) {
            const a0 = (i / segs) * Math.PI * 2;
            const a1 = ((i + 1) / segs) * Math.PI * 2;
            pushLine(
                [o[0] + Math.cos(a0) * r, o[1] + 0.02, o[2] + Math.sin(a0) * r],
                [o[0] + Math.cos(a1) * r, o[1] + 0.02, o[2] + Math.sin(a1) * r],
                rotCol,
            );
        }
        return new Float32Array(data);
    }
}
