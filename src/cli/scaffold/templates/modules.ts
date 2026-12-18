import type { ScaffoldModuleDef } from "../types";

export const STARTER_MODULES: ScaffoldModuleDef[] = [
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
        id: "pbr-basic",
        category: "Visuals & Rendering",
        description: "Basic WGSL directional + ambient PBR-style lit mesh pipeline.",
        dependencies: [],
        publicApi: ["createPbrBasicPass(gpu)", "PbrBasicPass.addGlb(glb, options?)", "PbrBasicPass.draw(pass)", "PbrBasicPass.dispose()"],
        uniforms: [
            {
                structName: "PbrModelUniforms",
                shaderPath: "src/shaders/pbr-basic.wgsl",
                tsPath: "src/modules/pbr-basic.ts",
                byteLength: 96,
                fields: [
                    { name: "model", wgslType: "mat4x4<f32>", offset: 0, size: 64 },
                    { name: "baseColor", wgslType: "vec4<f32>", offset: 64, size: 16 },
                    { name: "materialParams", wgslType: "vec4<f32>", offset: 80, size: 16 },
                ],
            },
        ],
        files: [
            {
                path: "src/shaders/pbr-basic.wgsl",
                content: `struct CameraUniforms {
    viewProj: mat4x4<f32>,
    eyePos: vec4<f32>,
};

struct PbrModelUniforms {
    model: mat4x4<f32>,
    baseColor: vec4<f32>,
    materialParams: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;
@group(1) @binding(0) var<uniform> obj: PbrModelUniforms;

struct VIn {
    @location(0) pos: vec3<f32>,
    @location(1) normal: vec3<f32>,
};

struct VOut {
    @builtin(position) clipPos: vec4<f32>,
    @location(0) worldPos: vec3<f32>,
    @location(1) worldNormal: vec3<f32>,
};

@vertex
fn vs(i: VIn) -> VOut {
    var o: VOut;
    let wp = obj.model * vec4<f32>(i.pos, 1.0);
    o.clipPos = camera.viewProj * wp;
    o.worldPos = wp.xyz;
    o.worldNormal = (obj.model * vec4<f32>(i.normal, 0.0)).xyz;
    return o;
}

@fragment
fn fs(i: VOut) -> @location(0) vec4<f32> {
    let n = normalize(i.worldNormal);
    let l = normalize(vec3<f32>(0.5, 1.0, 0.4));
    let v = normalize(camera.eyePos.xyz - i.worldPos);
    let h = normalize(l + v);
    let ndotl = max(dot(n, l), 0.0);
    let roughness = clamp(obj.materialParams.x, 0.05, 1.0);
    let specPower = mix(64.0, 4.0, roughness);
    let spec = pow(max(dot(n, h), 0.0), specPower) * (1.0 - roughness) * 0.4;
    let color = obj.baseColor.rgb * (0.18 + 0.82 * ndotl) + vec3<f32>(spec);
    return vec4<f32>(color, obj.baseColor.a);
}
`,
            },
            {
                path: "src/modules/pbr-basic.ts",
                content: `import type { WebGPUContext } from "../core/context";
import { identity4, type M4 } from "../core/math";
import shaderCode from "../shaders/pbr-basic.wgsl?raw";

export const PBR_MODEL_BYTE_LENGTH = 96;

export interface PbrMeshOptions {
    model?: M4;
    baseColor?: [number, number, number, number];
    roughness?: number;
}

export interface GlbPrimitiveLike {
    positions: Float32Array;
    normals: Float32Array | null;
    indices: Uint16Array | Uint32Array | null;
}

export interface GlbLike {
    primitives: GlbPrimitiveLike[];
}

interface GpuMeshEntry {
    vertexBuffer: GPUBuffer;
    indexBuffer: GPUBuffer | null;
    indexFormat: GPUIndexFormat;
    count: number;
    uniformBuffer: GPUBuffer;
    bindGroup: GPUBindGroup;
}

export interface PbrBasicPass {
    addMesh(
        positions: Float32Array,
        normals: Float32Array | null,
        indices: Uint16Array | Uint32Array | null,
        options?: PbrMeshOptions,
    ): void;
    addGlb(glb: GlbLike, options?: PbrMeshOptions): void;
    draw(pass: GPURenderPassEncoder): void;
    dispose(): void;
}

export function createPbrBasicPass(gpu: WebGPUContext): PbrBasicPass {
    const { device } = gpu;
    const module = device.createShaderModule({ code: shaderCode });

    const objLayout = device.createBindGroupLayout({
        entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } }],
    });

    const pipeline = device.createRenderPipeline({
        layout: device.createPipelineLayout({ bindGroupLayouts: [gpu.cameraBindGroupLayout, objLayout] }),
        vertex: {
            module,
            entryPoint: "vs",
            buffers: [
                {
                    arrayStride: 24,
                    attributes: [
                        { shaderLocation: 0, offset: 0, format: "float32x3" },
                        { shaderLocation: 1, offset: 12, format: "float32x3" },
                    ],
                },
            ],
        },
        fragment: { module, entryPoint: "fs", targets: [{ format: gpu.format }] },
        primitive: { topology: "triangle-list", cullMode: "back" },
        depthStencil: { format: "depth24plus", depthWriteEnabled: true, depthCompare: "less" },
    });

    const customMeshes: GpuMeshEntry[] = [];

    const createMeshEntry = (
        positions: Float32Array,
        normals: Float32Array | null,
        indices: Uint16Array | Uint32Array | null,
        options: PbrMeshOptions = {},
    ): GpuMeshEntry => {
        const vertCount = Math.floor(positions.length / 3);
        const interleaved = new Float32Array(vertCount * 6);
        for (let i = 0; i < vertCount; i++) {
            const p = i * 3;
            const o = i * 6;
            interleaved[o] = positions[p];
            interleaved[o + 1] = positions[p + 1];
            interleaved[o + 2] = positions[p + 2];
            if (normals && p + 2 < normals.length) {
                interleaved[o + 3] = normals[p];
                interleaved[o + 4] = normals[p + 1];
                interleaved[o + 5] = normals[p + 2];
            } else {
                interleaved[o + 4] = 1;
            }
        }

        const vertexBuffer = device.createBuffer({
            size: Math.max(4, interleaved.byteLength),
            usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
        });
        device.queue.writeBuffer(vertexBuffer, 0, interleaved);

        let indexBuffer: GPUBuffer | null = null;
        let indexFormat: GPUIndexFormat = "uint16";
        let count = vertCount;

        if (indices && indices.length > 0) {
            indexFormat = indices instanceof Uint32Array ? "uint32" : "uint16";
            const paddedBytes = Math.ceil(indices.byteLength / 4) * 4;
            indexBuffer = device.createBuffer({
                size: Math.max(4, paddedBytes),
                usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
            });
            if (paddedBytes === indices.byteLength) {
                device.queue.writeBuffer(indexBuffer, 0, indices.buffer, indices.byteOffset, indices.byteLength);
            } else {
                const padded = new Uint8Array(paddedBytes);
                padded.set(new Uint8Array(indices.buffer, indices.byteOffset, indices.byteLength));
                device.queue.writeBuffer(indexBuffer, 0, padded);
            }
            count = indices.length;
        }

        const uniformData = new Float32Array(24);
        uniformData.set(options.model ?? identity4(), 0);
        uniformData.set(options.baseColor ?? [0.38, 0.65, 0.95, 1.0], 16);
        uniformData.set([options.roughness ?? 0.35, 0.0, 0.0, 0.0], 20);

        const uniformBuffer = device.createBuffer({
            size: PBR_MODEL_BYTE_LENGTH,
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        });
        device.queue.writeBuffer(uniformBuffer, 0, uniformData);

        const bindGroup = device.createBindGroup({
            layout: objLayout,
            entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
        });

        return { vertexBuffer, indexBuffer, indexFormat, count, uniformBuffer, bindGroup };
    };

    // Default unit cube fallback when no meshes have been added yet
    const defaultCube = createMeshEntry(
        new Float32Array([
            -0.5, -0.5, 0.5,  0.5, -0.5, 0.5,  0.5, 0.5, 0.5, -0.5, 0.5, 0.5,
             0.5, -0.5, -0.5, -0.5, -0.5, -0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5,
            -0.5, 0.5, 0.5,   0.5, 0.5, 0.5,   0.5, 0.5, -0.5, -0.5, 0.5, -0.5,
            -0.5, -0.5, -0.5, 0.5, -0.5, -0.5, 0.5, -0.5, 0.5, -0.5, -0.5, 0.5,
             0.5, -0.5, 0.5,  0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5, 0.5, 0.5,
            -0.5, -0.5, -0.5, -0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5, -0.5,
        ]),
        new Float32Array([
            0, 0, 1,  0, 0, 1,  0, 0, 1,  0, 0, 1,
            0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1,
            0, 1, 0,  0, 1, 0,  0, 1, 0,  0, 1, 0,
            0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0,
            1, 0, 0,  1, 0, 0,  1, 0, 0,  1, 0, 0,
            -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0,
        ]),
        new Uint16Array([
            0, 1, 2, 0, 2, 3,  4, 5, 6, 4, 6, 7,  8, 9, 10, 8, 10, 11,
            12, 13, 14, 12, 14, 15,  16, 17, 18, 16, 18, 19,  20, 21, 22, 20, 22, 23,
        ]),
    );

    const drawEntry = (pass: GPURenderPassEncoder, entry: GpuMeshEntry) => {
        pass.setBindGroup(1, entry.bindGroup);
        pass.setVertexBuffer(0, entry.vertexBuffer);
        if (entry.indexBuffer) {
            pass.setIndexBuffer(entry.indexBuffer, entry.indexFormat);
            pass.drawIndexed(entry.count);
        } else {
            pass.draw(entry.count);
        }
    };

    return {
        addMesh(positions, normals, indices, options) {
            customMeshes.push(createMeshEntry(positions, normals, indices, options));
        },
        addGlb(glb, options) {
            for (const prim of glb.primitives) {
                customMeshes.push(createMeshEntry(prim.positions, prim.normals, prim.indices, options));
            }
        },
        draw(pass) {
            pass.setPipeline(pipeline);
            pass.setBindGroup(0, gpu.cameraBindGroup);
            if (customMeshes.length === 0) {
                drawEntry(pass, defaultCube);
            } else {
                for (const entry of customMeshes) drawEntry(pass, entry);
            }
        },
        dispose() {
            defaultCube.vertexBuffer.destroy();
            defaultCube.indexBuffer?.destroy();
            defaultCube.uniformBuffer.destroy();
            for (const entry of customMeshes) {
                entry.vertexBuffer.destroy();
                entry.indexBuffer?.destroy();
                entry.uniformBuffer.destroy();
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
                code: `import { createPbrBasicPass } from "./modules/pbr-basic";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const pbrPass = createPbrBasicPass(gpu);`,
            },
            {
                file: "src/game.ts",
                seam: "render",
                code: `pbrPass.draw(pass);`,
            },
            {
                file: "src/game.ts",
                seam: "dispose",
                code: `pbrPass.dispose();`,
            },
        ],
    },
    {
        id: "debug-draw",
        category: "Visuals & Rendering",
        description: "Immediate-style WebGPU line-list debug renderer for axes and grids.",
        dependencies: [],
        publicApi: ["createDebugDraw(gpu)", "DebugDraw.line(a, b, color)", "DebugDraw.draw(pass)"],
        uniforms: [],
        files: [
            {
                path: "src/shaders/debug-draw.wgsl",
                content: `struct CameraUniforms {
    viewProj: mat4x4<f32>,
    eyePos: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;

struct VIn {
    @location(0) pos: vec3<f32>,
    @location(1) color: vec4<f32>,
};

struct VOut {
    @builtin(position) clipPos: vec4<f32>,
    @location(0) color: vec4<f32>,
};

@vertex
fn vs(i: VIn) -> VOut {
    var o: VOut;
    o.clipPos = camera.viewProj * vec4<f32>(i.pos, 1.0);
    o.color = i.color;
    return o;
}

@fragment
fn fs(i: VOut) -> @location(0) vec4<f32> {
    return i.color;
}
`,
            },
            {
                path: "src/modules/debug-draw.ts",
                content: `import type { WebGPUContext } from "../core/context";
import type { V3 } from "../core/math";
import shaderCode from "../shaders/debug-draw.wgsl?raw";

export interface DebugDraw {
    line(a: V3, b: V3, color?: [number, number, number, number]): void;
    draw(pass: GPURenderPassEncoder): void;
    dispose(): void;
}

export function createDebugDraw(gpu: WebGPUContext, maxLines = 2048): DebugDraw {
    const { device } = gpu;
    const module = device.createShaderModule({ code: shaderCode });
    const pipeline = device.createRenderPipeline({
        layout: device.createPipelineLayout({ bindGroupLayouts: [gpu.cameraBindGroupLayout] }),
        vertex: {
            module,
            entryPoint: "vs",
            buffers: [
                {
                    arrayStride: 28,
                    attributes: [
                        { shaderLocation: 0, offset: 0, format: "float32x3" },
                        { shaderLocation: 1, offset: 12, format: "float32x4" },
                    ],
                },
            ],
        },
        fragment: { module, entryPoint: "fs", targets: [{ format: gpu.format }] },
        primitive: { topology: "line-list" },
        depthStencil: { format: "depth24plus", depthWriteEnabled: false, depthCompare: "less-equal" },
    });

    const data = new Float32Array(maxLines * 2 * 7);
    const buffer = device.createBuffer({
        size: data.byteLength,
        usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    });
    let vertexCount = 0;

    return {
        line(a, b, color = [0.2, 0.9, 0.5, 1]) {
            if (vertexCount + 2 > maxLines * 2) return;
            const o = vertexCount * 7;
            data[o] = a[0]; data[o + 1] = a[1]; data[o + 2] = a[2];
            data[o + 3] = color[0]; data[o + 4] = color[1]; data[o + 5] = color[2]; data[o + 6] = color[3];
            data[o + 7] = b[0]; data[o + 8] = b[1]; data[o + 9] = b[2];
            data[o + 10] = color[0]; data[o + 11] = color[1]; data[o + 12] = color[2]; data[o + 13] = color[3];
            vertexCount += 2;
        },
        draw(pass) {
            if (vertexCount === 0) return;
            device.queue.writeBuffer(buffer, 0, data, 0, vertexCount * 7);
            pass.setPipeline(pipeline);
            pass.setBindGroup(0, gpu.cameraBindGroup);
            pass.setVertexBuffer(0, buffer);
            pass.draw(vertexCount);
            vertexCount = 0;
        },
        dispose() {
            buffer.destroy();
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
                code: `import { createDebugDraw } from "./modules/debug-draw";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const debugDraw = createDebugDraw(gpu);`,
            },
            {
                file: "src/game.ts",
                seam: "render",
                code: `debugDraw.line([-2, 0, 0], [2, 0, 0], [0.9, 0.3, 0.3, 1]);\ndebugDraw.line([0, 0, -2], [0, 0, 2], [0.3, 0.6, 0.9, 1]);\ndebugDraw.draw(pass);`,
            },
            {
                file: "src/game.ts",
                seam: "dispose",
                code: `debugDraw.dispose();`,
            },
        ],
    },
    {
        id: "glb-loader",
        category: "Assets & Loaders",
        description: "Zero-dependency binary .glb parser for Mesha-exported models.",
        dependencies: [],
        publicApi: ["parseGlb(buffer: ArrayBuffer)", "loadGlb(url: string)"],
        uniforms: [],
        files: [
            {
                path: "src/modules/glb-loader.ts",
                content: `export interface ParsedGlbPrimitive {
    positions: Float32Array;
    normals: Float32Array | null;
    uvs: Float32Array | null;
    indices: Uint16Array | Uint32Array | null;
}

export interface ParsedGlb {
    json: Record<string, unknown>;
    primitives: ParsedGlbPrimitive[];
}

export function parseGlb(buffer: ArrayBuffer): ParsedGlb {
    const dv = new DataView(buffer);
    if (dv.getUint32(0, true) !== 0x46546c67) {
        throw new Error("Invalid GLB magic header");
    }

    let offset = 12;
    let json: Record<string, unknown> | null = null;
    let bin: Uint8Array | null = null;

    while (offset < buffer.byteLength) {
        const chunkLen = dv.getUint32(offset, true);
        const chunkType = dv.getUint32(offset + 4, true);
        const chunkStart = offset + 8;
        if (chunkType === 0x4e4f534a) {
            const text = new TextDecoder().decode(new Uint8Array(buffer, chunkStart, chunkLen));
            json = JSON.parse(text) as Record<string, unknown>;
        } else if (chunkType === 0x004e4942) {
            bin = new Uint8Array(buffer, chunkStart, chunkLen);
        }
        offset = chunkStart + chunkLen;
    }

    if (!json || !bin) {
        throw new Error("GLB missing JSON or BIN chunk");
    }

    const accessors = (json.accessors ?? []) as Array<{
        bufferView?: number;
        byteOffset?: number;
        componentType: number;
        count: number;
        type: string;
    }>;
    const bufferViews = (json.bufferViews ?? []) as Array<{
        byteOffset?: number;
        byteLength: number;
    }>;
    const meshes = (json.meshes ?? []) as Array<{
        primitives: Array<{ attributes: Record<string, number>; indices?: number }>;
    }>;

    const readAccessor = (idx: number) => {
        const acc = accessors[idx];
        const bv = bufferViews[acc.bufferView ?? 0];
        const byteOffset = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0) + bin!.byteOffset;
        const comps = acc.type === "VEC3" ? 3 : acc.type === "VEC2" ? 2 : acc.type === "VEC4" ? 4 : 1;
        const len = acc.count * comps;
        if (acc.componentType === 5126) return new Float32Array(bin!.buffer, byteOffset, len);
        if (acc.componentType === 5123) return new Uint16Array(bin!.buffer, byteOffset, len);
        if (acc.componentType === 5125) return new Uint32Array(bin!.buffer, byteOffset, len);
        throw new Error(\`Unsupported GLB componentType: \${acc.componentType}\`);
    };

    const primitives: ParsedGlbPrimitive[] = [];
    for (const mesh of meshes) {
        for (const prim of mesh.primitives) {
            const pos = readAccessor(prim.attributes.POSITION) as Float32Array;
            const norm = prim.attributes.NORMAL !== undefined ? (readAccessor(prim.attributes.NORMAL) as Float32Array) : null;
            const uv = prim.attributes.TEXCOORD_0 !== undefined ? (readAccessor(prim.attributes.TEXCOORD_0) as Float32Array) : null;
            const indices = prim.indices !== undefined ? (readAccessor(prim.indices) as Uint16Array | Uint32Array) : null;
            primitives.push({ positions: pos, normals: norm, uvs: uv, indices });
        }
    }

    return { json, primitives };
}

export async function loadGlb(url: string): Promise<ParsedGlb> {
    const res = await fetch(url);
    if (!res.ok) throw new Error(\`Failed to fetch GLB '\${url}': \${res.status}\`);
    return parseGlb(await res.arrayBuffer());
}
`,
            },
        ],
        seams: [
            {
                file: "src/game.ts",
                seam: "imports",
                code: `import { loadGlb } from "./modules/glb-loader";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `void loadGlb;`,
            },
        ],
    },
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
        id: "perf-stats",
        category: "UI & Polish",
        description: "Minimal DOM overlay showing FPS and frame time in ms.",
        dependencies: [],
        publicApi: ["createPerfStats()", "PerfStats.tick(frameDt)", "PerfStats.dispose()"],
        uniforms: [],
        files: [
            {
                path: "src/modules/perf-stats.ts",
                content: `export interface PerfStats {
    tick(frameDt: number): void;
    dispose(): void;
}

export function createPerfStats(): PerfStats {
    const el = document.createElement("div");
    el.style.cssText =
        "position:fixed;top:8px;left:8px;padding:4px 8px;background:rgba(0,0,0,0.65);" +
        "color:#8ef5a7;font:12px/1.4 monospace;border-radius:4px;pointer-events:none;z-index:9999;";
    el.textContent = "FPS: --";
    document.body.appendChild(el);

    let frames = 0;
    let elapsed = 0;

    return {
        tick(frameDt) {
            frames++;
            elapsed += frameDt;
            if (elapsed >= 0.5) {
                const fps = Math.round(frames / elapsed);
                const ms = ((elapsed / frames) * 1000).toFixed(1);
                el.textContent = \`FPS: \${fps} (\${ms} ms)\`;
                frames = 0;
                elapsed = 0;
            }
        },
        dispose() {
            el.remove();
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
                code: `import { createPerfStats } from "./modules/perf-stats";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const perfStats = createPerfStats();`,
            },
            {
                file: "src/game.ts",
                seam: "render",
                code: `perfStats.tick(frameDt);`,
            },
            {
                file: "src/game.ts",
                seam: "dispose",
                code: `perfStats.dispose();`,
            },
        ],
    },
    {
        id: "ui-hud",
        category: "UI & Polish",
        description: "Minimal DOM/CSS HUD overlay with crosshair, health, prompt, and hotbar readout.",
        dependencies: [],
        publicApi: [
            "createHud()",
            "UiHud.setHealth(value, max?)",
            "UiHud.setPrompt(text)",
            "UiHud.setHotbar(items, activeIndex)",
            "UiHud.dispose()",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/ui-hud.ts",
                content: `export interface UiHud {
    setHealth(value: number, max?: number): void;
    setPrompt(text: string | null): void;
    setHotbar(items: Array<{ label: string; count: number }>, activeIndex: number): void;
    dispose(): void;
}

export function createHud(): UiHud {
    const root = document.createElement("div");
    root.style.cssText =
        "position:fixed;inset:0;pointer-events:none;font:13px/1.4 system-ui,sans-serif;color:#eef3f8;z-index:9000;";

    const crosshair = document.createElement("div");
    crosshair.style.cssText =
        "position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;" +
        "border-radius:50%;background:rgba(255,255,255,0.85);box-shadow:0 0 4px rgba(0,0,0,0.8);";

    const healthWrap = document.createElement("div");
    healthWrap.style.cssText =
        "position:absolute;left:16px;bottom:16px;width:180px;background:rgba(12,16,22,0.75);" +
        "border:1px solid rgba(255,255,255,0.14);border-radius:6px;padding:8px 10px;";
    const healthLabel = document.createElement("div");
    healthLabel.textContent = "HP 100 / 100";
    healthLabel.style.cssText = "font-size:11px;letter-spacing:0.04em;margin-bottom:4px;color:#b8d0e8;";
    const healthBarBg = document.createElement("div");
    healthBarBg.style.cssText = "height:6px;background:rgba(255,255,255,0.12);border-radius:3px;overflow:hidden;";
    const healthBarFill = document.createElement("div");
    healthBarFill.style.cssText = "height:100%;width:100%;background:#4ade80;transition:width 120ms ease;";
    healthBarBg.appendChild(healthBarFill);
    healthWrap.append(healthLabel, healthBarBg);

    const prompt = document.createElement("div");
    prompt.style.cssText =
        "position:absolute;left:50%;bottom:86px;transform:translateX(-50%);padding:6px 12px;" +
        "background:rgba(12,16,22,0.82);border:1px solid rgba(255,255,255,0.18);border-radius:6px;display:none;";

    const hotbar = document.createElement("div");
    hotbar.style.cssText =
        "position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;gap:6px;";

    root.append(crosshair, healthWrap, prompt, hotbar);
    document.body.appendChild(root);

    return {
        setHealth(value, max = 100) {
            const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
            healthLabel.textContent = \`HP \${Math.round(value)} / \${max}\`;
            healthBarFill.style.width = \`\${pct}%\`;
        },
        setPrompt(text) {
            if (!text) {
                prompt.style.display = "none";
            } else {
                prompt.textContent = text;
                prompt.style.display = "block";
            }
        },
        setHotbar(items, activeIndex) {
            hotbar.replaceChildren();
            items.forEach((item, idx) => {
                const slot = document.createElement("div");
                const active = idx === activeIndex;
                slot.style.cssText =
                    \`min-width:68px;padding:6px 8px;border-radius:6px;text-align:center;\` +
                    \`background:\${active ? "rgba(56,189,248,0.28)" : "rgba(12,16,22,0.75)"};\` +
                    \`border:1px solid \${active ? "#38bdf8" : "rgba(255,255,255,0.14)"};\`;
                slot.textContent = item.count > 0 ? \`\${idx + 1}. \${item.label} (\${item.count})\` : \`\${idx + 1}. —\`;
                hotbar.appendChild(slot);
            });
        },
        dispose() {
            root.remove();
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
                code: `import { createHud } from "./modules/ui-hud";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const hud = createHud();`,
            },
            {
                file: "src/game.ts",
                seam: "dispose",
                code: `hud.dispose();`,
            },
        ],
    },
    {
        id: "inventory",
        category: "Game Systems",
        description: "Slot-based item inventory with stacking, active selection, and add/remove.",
        dependencies: [],
        publicApi: [
            "createInventory(capacity?)",
            "Inventory.add(id, label, count?)",
            "Inventory.remove(id, count?)",
            "Inventory.select(index)",
            "Inventory.slots()",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/inventory.ts",
                content: `export interface InventorySlot {
    id: string;
    label: string;
    count: number;
}

export interface Inventory {
    readonly capacity: number;
    readonly activeIndex: number;
    add(id: string, label: string, count?: number): boolean;
    remove(id: string, count?: number): boolean;
    select(index: number): void;
    activeItem(): InventorySlot | null;
    slots(): Array<InventorySlot | null>;
}

export function createInventory(capacity = 5): Inventory {
    const items: Array<InventorySlot | null> = Array.from({ length: capacity }, () => null);
    let activeIndex = 0;

    return {
        capacity,
        get activeIndex() {
            return activeIndex;
        },
        add(id, label, count = 1) {
            if (count <= 0) return false;
            const existing = items.find(s => s && s.id === id);
            if (existing) {
                existing.count += count;
                return true;
            }
            const emptyIdx = items.findIndex(s => s === null);
            if (emptyIdx === -1) return false;
            items[emptyIdx] = { id, label, count };
            return true;
        },
        remove(id, count = 1) {
            const idx = items.findIndex(s => s && s.id === id);
            if (idx === -1 || !items[idx] || items[idx]!.count < count) return false;
            items[idx]!.count -= count;
            if (items[idx]!.count <= 0) items[idx] = null;
            return true;
        },
        select(index) {
            if (index >= 0 && index < capacity) activeIndex = index;
        },
        activeItem: () => items[activeIndex],
        slots: () => items.map(s => (s ? { ...s } : null)),
    };
}
`,
            },
        ],
        seams: [
            {
                file: "src/game.ts",
                seam: "imports",
                code: `import { createInventory } from "./modules/inventory";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const inventory = createInventory();`,
            },
        ],
    },
    {
        id: "dialogue-system",
        category: "Game Systems",
        description: "Branching dialogue state runner with minimal DOM overlay.",
        dependencies: [],
        publicApi: [
            "createDialogueSystem(nodes)",
            "DialogueSystem.start(nodeId)",
            "DialogueSystem.choose(index)",
            "DialogueSystem.close()",
            "DialogueSystem.isActive()",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/dialogue-system.ts",
                content: `export interface DialogueChoice {
    label: string;
    nextId: string | null;
    onSelect?: () => void;
}

export interface DialogueNode {
    id: string;
    speaker: string;
    text: string;
    choices: DialogueChoice[];
}

export interface DialogueSystem {
    start(nodeId: string): void;
    choose(index: number): void;
    close(): void;
    isActive(): boolean;
    dispose(): void;
}

export function createDialogueSystem(nodes: Record<string, DialogueNode>): DialogueSystem {
    let currentId: string | null = null;

    const panel = document.createElement("div");
    panel.style.cssText =
        "position:fixed;left:50%;bottom:130px;transform:translateX(-50%);width:min(520px,90vw);" +
        "padding:14px 16px;background:rgba(12,16,22,0.92);border:1px solid rgba(255,255,255,0.2);" +
        "border-radius:8px;color:#eef3f8;font:14px/1.5 system-ui,sans-serif;display:none;z-index:9500;";

    const speakerEl = document.createElement("div");
    speakerEl.style.cssText = "font-weight:700;color:#7dd3fc;margin-bottom:4px;";
    const textEl = document.createElement("div");
    textEl.style.cssText = "margin-bottom:10px;";
    const choicesEl = document.createElement("div");
    choicesEl.style.cssText = "display:flex;flex-direction:column;gap:4px;font-size:13px;color:#cbd5e1;";

    panel.append(speakerEl, textEl, choicesEl);
    document.body.appendChild(panel);

    const render = () => {
        if (!currentId || !nodes[currentId]) {
            panel.style.display = "none";
            return;
        }
        const node = nodes[currentId];
        speakerEl.textContent = node.speaker;
        textEl.textContent = node.text;
        choicesEl.replaceChildren();
        node.choices.forEach((c, idx) => {
            const row = document.createElement("div");
            row.textContent = \`[\${idx + 1}] \${c.label}\`;
            choicesEl.appendChild(row);
        });
        panel.style.display = "block";
    };

    return {
        start(nodeId) {
            currentId = nodes[nodeId] ? nodeId : null;
            render();
        },
        choose(index) {
            if (!currentId || !nodes[currentId]) return;
            const choice = nodes[currentId].choices[index];
            if (!choice) return;
            choice.onSelect?.();
            currentId = choice.nextId;
            render();
        },
        close() {
            currentId = null;
            render();
        },
        isActive: () => currentId !== null,
        dispose() {
            panel.remove();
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
                code: `import { createDialogueSystem } from "./modules/dialogue-system";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const dialogue = createDialogueSystem({});`,
            },
            {
                file: "src/game.ts",
                seam: "dispose",
                code: `dialogue.dispose();`,
            },
        ],
    },
];
