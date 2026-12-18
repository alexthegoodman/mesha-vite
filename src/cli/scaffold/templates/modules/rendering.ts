import type { ScaffoldModuleDef } from "../../types";

export const RENDERING_MODULES: ScaffoldModuleDef[] = [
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
        id: "instancing",
        category: "Visuals & Rendering",
        description: "GPU-instanced lit mesh renderer with dynamic per-instance transforms and RGBA tinting.",
        dependencies: [],
        publicApi: [
            "createInstancedPass(gpu)",
            "InstancedPass.registerGlb(key, glb)",
            "InstancedPass.registerMesh(key, positions, normals, indices)",
            "InstancedPass.setInstances(key, items)",
            "composeModelMatrix(x, y, z, yaw?, sx?, sy?, sz?)",
            "InstancedPass.draw(pass)",
            "InstancedPass.dispose()",
        ],
        uniforms: [
            {
                structName: "InstancingLightUniforms",
                shaderPath: "src/shaders/instancing.wgsl",
                tsPath: "src/modules/instancing.ts",
                byteLength: 32,
                fields: [
                    { name: "lightDir", wgslType: "vec4<f32>", offset: 0, size: 16 },
                    { name: "ambientColor", wgslType: "vec4<f32>", offset: 16, size: 16 },
                ],
            },
        ],
        files: [
            {
                path: "src/shaders/instancing.wgsl",
                content: `struct CameraUniforms {
    viewProj: mat4x4<f32>,
    eyePos: vec4<f32>,
};

struct InstancingLightUniforms {
    lightDir: vec4<f32>,
    ambientColor: vec4<f32>,
};

struct InstanceData {
    model: mat4x4<f32>,
    color: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;
@group(1) @binding(0) var<storage, read> instances: array<InstanceData>;
@group(1) @binding(1) var<uniform> light: InstancingLightUniforms;

struct VIn {
    @location(0) pos: vec3<f32>,
    @location(1) normal: vec3<f32>,
};

struct VOut {
    @builtin(position) clipPos: vec4<f32>,
    @location(0) worldPos: vec3<f32>,
    @location(1) worldNormal: vec3<f32>,
    @location(2) color: vec4<f32>,
};

@vertex
fn vs(i: VIn, @builtin(instance_index) idx: u32) -> VOut {
    let inst = instances[idx];
    var o: VOut;
    let wp = inst.model * vec4<f32>(i.pos, 1.0);
    o.clipPos = camera.viewProj * wp;
    o.worldPos = wp.xyz;
    o.worldNormal = (inst.model * vec4<f32>(i.normal, 0.0)).xyz;
    o.color = inst.color;
    return o;
}

@fragment
fn fs(i: VOut) -> @location(0) vec4<f32> {
    let n = normalize(i.worldNormal);
    let l = normalize(light.lightDir.xyz);
    let v = normalize(camera.eyePos.xyz - i.worldPos);
    let h = normalize(l + v);
    let ndotl = max(dot(n, l), 0.0);
    let hemi = mix(vec3<f32>(0.22, 0.24, 0.28), vec3<f32>(0.68, 0.72, 0.78), n.y * 0.5 + 0.5);
    let rim = pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.18;
    let spec = pow(max(dot(n, h), 0.0), 32.0) * 0.24;
    let lit = i.color.rgb * (light.ambientColor.rgb * 0.5 + hemi * 0.65 + vec3<f32>(0.72 * ndotl)) + vec3<f32>(spec + rim);
    return vec4<f32>(lit, i.color.a);
}
`,
            },
            {
                path: "src/modules/instancing.ts",
                content: `import type { WebGPUContext } from "../core/context";
import type { M4 } from "../core/math";
import shaderCode from "../shaders/instancing.wgsl?raw";

export const INSTANCING_LIGHT_BYTE_LENGTH = 32;
const FLOATS_PER_INSTANCE = 20;
const BYTES_PER_INSTANCE = FLOATS_PER_INSTANCE * 4;

export interface GlbPrimitiveLike {
    positions: Float32Array;
    normals: Float32Array | null;
    indices: Uint16Array | Uint32Array | null;
}

export interface GlbLike {
    primitives: GlbPrimitiveLike[];
}

export interface InstanceTransform {
    model: M4;
    color: [number, number, number, number];
}

export interface InstancedPass {
    registerMesh(
        key: string,
        positions: Float32Array,
        normals: Float32Array | null,
        indices: Uint16Array | Uint32Array | null,
    ): void;
    registerGlb(key: string, glb: GlbLike): void;
    setInstances(key: string, items: ReadonlyArray<InstanceTransform>): void;
    setLight(dir: [number, number, number], ambient?: [number, number, number]): void;
    hasPrototype(key: string): boolean;
    draw(pass: GPURenderPassEncoder): void;
    dispose(): void;
}

export function composeModelMatrix(
    x: number,
    y: number,
    z: number,
    yaw = 0,
    sx = 1,
    sy = sx,
    sz = sx,
): M4 {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const m = new Float32Array(16);
    m[0] = c * sx;
    m[2] = -s * sx;
    m[5] = sy;
    m[8] = s * sz;
    m[10] = c * sz;
    m[12] = x;
    m[13] = y;
    m[14] = z;
    m[15] = 1;
    return m;
}

interface PrimitiveBuffers {
    vertexBuffer: GPUBuffer;
    indexBuffer: GPUBuffer | null;
    indexFormat: GPUIndexFormat;
    count: number;
}

interface PrototypeEntry {
    primitives: PrimitiveBuffers[];
    instanceBuffer: GPUBuffer;
    instanceCapacity: number;
    instanceCount: number;
    bindGroup: GPUBindGroup;
    cpuData: Float32Array<ArrayBuffer>;
}

export function createInstancedPass(gpu: WebGPUContext): InstancedPass {
    const { device } = gpu;
    const module = device.createShaderModule({ code: shaderCode });

    const lightData = new Float32Array([0.45, 1.0, 0.35, 0, 0.28, 0.30, 0.34, 1]);
    const lightBuffer = device.createBuffer({
        size: INSTANCING_LIGHT_BYTE_LENGTH,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(lightBuffer, 0, lightData);

    const groupLayout = device.createBindGroupLayout({
        entries: [
            { binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: "read-only-storage" } },
            { binding: 1, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
        ],
    });

    const pipeline = device.createRenderPipeline({
        layout: device.createPipelineLayout({ bindGroupLayouts: [gpu.cameraBindGroupLayout, groupLayout] }),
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

    const prototypes = new Map<string, PrototypeEntry>();

    const buildPrimBuffers = (
        positions: Float32Array,
        normals: Float32Array | null,
        indices: Uint16Array | Uint32Array | null,
    ): PrimitiveBuffers => {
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
        return { vertexBuffer, indexBuffer, indexFormat, count };
    };

    const ensureEntry = (key: string, primitives: PrimitiveBuffers[]) => {
        const existing = prototypes.get(key);
        if (existing) {
            for (const p of existing.primitives) {
                p.vertexBuffer.destroy();
                p.indexBuffer?.destroy();
            }
            existing.primitives = primitives;
            return;
        }
        const initialCapacity = 32;
        const instanceBuffer = device.createBuffer({
            size: initialCapacity * BYTES_PER_INSTANCE,
            usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
        });
        const bindGroup = device.createBindGroup({
            layout: groupLayout,
            entries: [
                { binding: 0, resource: { buffer: instanceBuffer } },
                { binding: 1, resource: { buffer: lightBuffer } },
            ],
        });
        prototypes.set(key, {
            primitives,
            instanceBuffer,
            instanceCapacity: initialCapacity,
            instanceCount: 0,
            bindGroup,
            cpuData: new Float32Array(initialCapacity * FLOATS_PER_INSTANCE),
        });
    };

    return {
        registerMesh(key, positions, normals, indices) {
            ensureEntry(key, [buildPrimBuffers(positions, normals, indices)]);
        },
        registerGlb(key, glb) {
            if (glb.primitives.length === 0) return;
            ensureEntry(
                key,
                glb.primitives.map(p => buildPrimBuffers(p.positions, p.normals, p.indices)),
            );
        },
        setInstances(key, items) {
            const entry = prototypes.get(key);
            if (!entry) return;
            entry.instanceCount = items.length;
            if (items.length === 0) return;

            if (items.length > entry.instanceCapacity) {
                let nextCap = entry.instanceCapacity;
                while (nextCap < items.length) nextCap *= 2;
                entry.instanceBuffer.destroy();
                entry.instanceBuffer = device.createBuffer({
                    size: nextCap * BYTES_PER_INSTANCE,
                    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
                });
                entry.bindGroup = device.createBindGroup({
                    layout: groupLayout,
                    entries: [
                        { binding: 0, resource: { buffer: entry.instanceBuffer } },
                        { binding: 1, resource: { buffer: lightBuffer } },
                    ],
                });
                entry.cpuData = new Float32Array(nextCap * FLOATS_PER_INSTANCE);
                entry.instanceCapacity = nextCap;
            }

            const data = entry.cpuData;
            for (let i = 0; i < items.length; i++) {
                const o = i * FLOATS_PER_INSTANCE;
                data.set(items[i].model, o);
                const c = items[i].color;
                data[o + 16] = c[0];
                data[o + 17] = c[1];
                data[o + 18] = c[2];
                data[o + 19] = c[3];
            }
            device.queue.writeBuffer(entry.instanceBuffer, 0, data, 0, items.length * FLOATS_PER_INSTANCE);
        },
        setLight(dir, ambient = [0.28, 0.30, 0.34]) {
            lightData[0] = dir[0];
            lightData[1] = dir[1];
            lightData[2] = dir[2];
            lightData[4] = ambient[0];
            lightData[5] = ambient[1];
            lightData[6] = ambient[2];
            device.queue.writeBuffer(lightBuffer, 0, lightData);
        },
        hasPrototype: key => prototypes.has(key),
        draw(pass) {
            pass.setPipeline(pipeline);
            pass.setBindGroup(0, gpu.cameraBindGroup);
            for (const entry of prototypes.values()) {
                if (entry.instanceCount === 0) continue;
                pass.setBindGroup(1, entry.bindGroup);
                for (const p of entry.primitives) {
                    pass.setVertexBuffer(0, p.vertexBuffer);
                    if (p.indexBuffer) {
                        pass.setIndexBuffer(p.indexBuffer, p.indexFormat);
                        pass.drawIndexed(p.count, entry.instanceCount);
                    } else {
                        pass.draw(p.count, entry.instanceCount);
                    }
                }
            }
        },
        dispose() {
            lightBuffer.destroy();
            for (const entry of prototypes.values()) {
                entry.instanceBuffer.destroy();
                for (const p of entry.primitives) {
                    p.vertexBuffer.destroy();
                    p.indexBuffer?.destroy();
                }
            }
            prototypes.clear();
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
                code: `import { createInstancedPass } from "./modules/instancing";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const instancedPass = createInstancedPass(gpu);`,
            },
            {
                file: "src/game.ts",
                seam: "render",
                code: `instancedPass.draw(pass);`,
            },
            {
                file: "src/game.ts",
                seam: "dispose",
                code: `instancedPass.dispose();`,
            },
        ],
    },
    {
        id: "terrain-plane",
        category: "Visuals & Rendering",
        description: "Procedural vertex-colored XZ terrain mesh with fast in-place color updates for territory overlays.",
        dependencies: [],
        publicApi: [
            "createTerrainPlane(gpu, options?)",
            "TerrainPlane.updateColors(colorFn)",
            "TerrainPlane.setTexture(width, height, rgba)",
            "TerrainPlane.heightAt(x, z)",
            "TerrainPlane.draw(pass)",
            "TerrainPlane.dispose()",
        ],
        uniforms: [
            {
                structName: "TerrainUniforms",
                shaderPath: "src/shaders/terrain-plane.wgsl",
                tsPath: "src/modules/terrain-plane.ts",
                byteLength: 32,
                fields: [
                    { name: "sunDir", wgslType: "vec4<f32>", offset: 0, size: 16 },
                    { name: "params", wgslType: "vec4<f32>", offset: 16, size: 16 },
                ],
            },
        ],
        files: [
            {
                path: "src/shaders/terrain-plane.wgsl",
                content: `struct CameraUniforms {
    viewProj: mat4x4<f32>,
    eyePos: vec4<f32>,
};

struct TerrainUniforms {
    sunDir: vec4<f32>,
    params: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;
@group(1) @binding(0) var<uniform> terrain: TerrainUniforms;
@group(1) @binding(1) var overlaySampler: sampler;
@group(1) @binding(2) var overlayTex: texture_2d<f32>;

struct VIn {
    @location(0) pos: vec3<f32>,
    @location(1) normal: vec3<f32>,
    @location(2) color: vec3<f32>,
    @location(3) uv: vec2<f32>,
};

struct VOut {
    @builtin(position) clipPos: vec4<f32>,
    @location(0) worldNormal: vec3<f32>,
    @location(1) color: vec3<f32>,
    @location(2) uv: vec2<f32>,
};

@vertex
fn vs(i: VIn) -> VOut {
    var o: VOut;
    o.clipPos = camera.viewProj * vec4<f32>(i.pos, 1.0);
    o.worldNormal = i.normal;
    o.color = i.color;
    o.uv = i.uv;
    return o;
}

@fragment
fn fs(i: VOut) -> @location(0) vec4<f32> {
    let n = normalize(i.worldNormal);
    let l = normalize(terrain.sunDir.xyz);
    let ndotl = max(dot(n, l), 0.0);
    let ambient = terrain.params.x;
    let useTex = terrain.params.y;
    let texCol = textureSample(overlayTex, overlaySampler, i.uv).rgb;
    let base = mix(i.color, texCol, useTex);
    let lit = base * (ambient + (1.0 - ambient) * ndotl);
    return vec4<f32>(lit, 1.0);
}
`,
            },
            {
                path: "src/modules/terrain-plane.ts",
                content: `import type { WebGPUContext } from "../core/context";
import shaderCode from "../shaders/terrain-plane.wgsl?raw";

export const TERRAIN_UNIFORM_BYTE_LENGTH = 32;

export interface TerrainPlaneOptions {
    width?: number;
    depth?: number;
    segmentsX?: number;
    segmentsZ?: number;
    heightFn?: (x: number, z: number) => number;
    colorFn?: (x: number, z: number, height: number) => [number, number, number];
    ambient?: number;
}

export interface TerrainPlane {
    readonly width: number;
    readonly depth: number;
    heightAt(x: number, z: number): number;
    updateColors(colorFn: (x: number, z: number, height: number) => [number, number, number]): void;
    setTexture(texWidth: number, texHeight: number, rgba: Uint8Array<ArrayBuffer>): void;
    draw(pass: GPURenderPassEncoder): void;
    dispose(): void;
}

export function createTerrainPlane(gpu: WebGPUContext, options: TerrainPlaneOptions = {}): TerrainPlane {
    const { device } = gpu;
    const width = options.width ?? 160;
    const depth = options.depth ?? 160;
    const segX = Math.max(2, options.segmentsX ?? 64);
    const segZ = Math.max(2, options.segmentsZ ?? 64);
    const heightFn = options.heightFn ?? (() => 0);
    const colorFn = options.colorFn ?? ((_x, _z, h) => (h < -0.2 ? [0.10, 0.24, 0.38] : h > 2.0 ? [0.36, 0.36, 0.38] : [0.22, 0.30, 0.24]));

    const cols = segX + 1;
    const rows = segZ + 1;
    const vertCount = cols * rows;
    const heights = new Float32Array(vertCount);
    const STRIDE_FLOATS = 11; // pos(3) + normal(3) + color(3) + uv(2)
    const vertices = new Float32Array(vertCount * STRIDE_FLOATS);
    const indices = new Uint32Array(segX * segZ * 6);

    const stepX = width / segX;
    const stepZ = depth / segZ;

    for (let r = 0; r < rows; r++) {
        const z = -depth / 2 + r * stepZ;
        const v = r / segZ;
        for (let c = 0; c < cols; c++) {
            const x = -width / 2 + c * stepX;
            const u = c / segX;
            const i = r * cols + c;
            const h = heightFn(x, z);
            heights[i] = h;
            const o = i * STRIDE_FLOATS;
            vertices[o] = x;
            vertices[o + 1] = h;
            vertices[o + 2] = z;
            const col = colorFn(x, z, h);
            vertices[o + 6] = col[0];
            vertices[o + 7] = col[1];
            vertices[o + 8] = col[2];
            vertices[o + 9] = u;
            vertices[o + 10] = v;
        }
    }

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const hL = heights[r * cols + Math.max(0, c - 1)];
            const hR = heights[r * cols + Math.min(cols - 1, c + 1)];
            const hD = heights[Math.max(0, r - 1) * cols + c];
            const hU = heights[Math.min(rows - 1, r + 1) * cols + c];
            const nx = (hL - hR) / (2 * stepX);
            const nz = (hD - hU) / (2 * stepZ);
            const len = Math.hypot(nx, 1, nz) || 1;
            const o = (r * cols + c) * STRIDE_FLOATS;
            vertices[o + 3] = nx / len;
            vertices[o + 4] = 1 / len;
            vertices[o + 5] = nz / len;
        }
    }

    let k = 0;
    for (let r = 0; r < segZ; r++) {
        for (let c = 0; c < segX; c++) {
            const a = r * cols + c;
            const b = a + 1;
            const d = (r + 1) * cols + c;
            const e = d + 1;
            indices[k++] = a;
            indices[k++] = d;
            indices[k++] = b;
            indices[k++] = b;
            indices[k++] = d;
            indices[k++] = e;
        }
    }

    const vertexBuffer = device.createBuffer({
        size: vertices.byteLength,
        usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(vertexBuffer, 0, vertices);

    const indexBuffer = device.createBuffer({
        size: indices.byteLength,
        usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(indexBuffer, 0, indices);

    const uniformData = new Float32Array([0.45, 1.0, 0.35, 0, options.ambient ?? 0.38, 0, 0, 0]);
    const uniformBuffer = device.createBuffer({
        size: TERRAIN_UNIFORM_BYTE_LENGTH,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(uniformBuffer, 0, uniformData);

    const sampler = device.createSampler({
        magFilter: "linear",
        minFilter: "linear",
        addressModeU: "clamp-to-edge",
        addressModeV: "clamp-to-edge",
    });

    let overlayTexture = device.createTexture({
        size: [1, 1],
        format: "rgba8unorm",
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    });
    device.queue.writeTexture(
        { texture: overlayTexture },
        new Uint8Array([255, 255, 255, 255]),
        { bytesPerRow: 4 },
        [1, 1],
    );
    let texW = 1;
    let texH = 1;

    const groupLayout = device.createBindGroupLayout({
        entries: [
            { binding: 0, visibility: GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
            { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "filtering" } },
            { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
        ],
    });
    const buildBindGroup = () =>
        device.createBindGroup({
            layout: groupLayout,
            entries: [
                { binding: 0, resource: { buffer: uniformBuffer } },
                { binding: 1, resource: sampler },
                { binding: 2, resource: overlayTexture.createView() },
            ],
        });
    let bindGroup = buildBindGroup();

    const module = device.createShaderModule({ code: shaderCode });
    const pipeline = device.createRenderPipeline({
        layout: device.createPipelineLayout({ bindGroupLayouts: [gpu.cameraBindGroupLayout, groupLayout] }),
        vertex: {
            module,
            entryPoint: "vs",
            buffers: [
                {
                    arrayStride: STRIDE_FLOATS * 4,
                    attributes: [
                        { shaderLocation: 0, offset: 0, format: "float32x3" },
                        { shaderLocation: 1, offset: 12, format: "float32x3" },
                        { shaderLocation: 2, offset: 24, format: "float32x3" },
                        { shaderLocation: 3, offset: 36, format: "float32x2" },
                    ],
                },
            ],
        },
        fragment: { module, entryPoint: "fs", targets: [{ format: gpu.format }] },
        primitive: { topology: "triangle-list", cullMode: "back" },
        depthStencil: { format: "depth24plus", depthWriteEnabled: true, depthCompare: "less" },
    });

    return {
        width,
        depth,
        heightAt: (x, z) => heightFn(x, z),
        updateColors(nextColorFn) {
            for (let r = 0; r < rows; r++) {
                const z = -depth / 2 + r * stepZ;
                for (let c = 0; c < cols; c++) {
                    const x = -width / 2 + c * stepX;
                    const i = r * cols + c;
                    const col = nextColorFn(x, z, heights[i]);
                    const o = i * STRIDE_FLOATS;
                    vertices[o + 6] = col[0];
                    vertices[o + 7] = col[1];
                    vertices[o + 8] = col[2];
                }
            }
            device.queue.writeBuffer(vertexBuffer, 0, vertices);
        },
        setTexture(nextW, nextH, rgba) {
            if (nextW !== texW || nextH !== texH) {
                overlayTexture.destroy();
                overlayTexture = device.createTexture({
                    size: [nextW, nextH],
                    format: "rgba8unorm",
                    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
                });
                texW = nextW;
                texH = nextH;
                bindGroup = buildBindGroup();
            }
            device.queue.writeTexture(
                { texture: overlayTexture },
                rgba,
                { bytesPerRow: nextW * 4 },
                [nextW, nextH],
            );
            uniformData[5] = 1.0;
            device.queue.writeBuffer(uniformBuffer, 0, uniformData);
        },
        draw(pass) {
            pass.setPipeline(pipeline);
            pass.setBindGroup(0, gpu.cameraBindGroup);
            pass.setBindGroup(1, bindGroup);
            pass.setVertexBuffer(0, vertexBuffer);
            pass.setIndexBuffer(indexBuffer, "uint32");
            pass.drawIndexed(indices.length);
        },
        dispose() {
            overlayTexture.destroy();
            vertexBuffer.destroy();
            indexBuffer.destroy();
            uniformBuffer.destroy();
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
                code: `import { createTerrainPlane } from "./modules/terrain-plane";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const terrain = createTerrainPlane(gpu);`,
            },
            {
                file: "src/game.ts",
                seam: "render",
                code: `terrain.draw(pass);`,
            },
            {
                file: "src/game.ts",
                seam: "dispose",
                code: `terrain.dispose();`,
            },
        ],
    },
];
