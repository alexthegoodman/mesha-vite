import type { ScaffoldLoop, ScaffoldManifest, ScaffoldPreset, UniformSpec } from "../types";

export const BASE_CAMERA_UNIFORM: UniformSpec = {
    structName: "CameraUniforms",
    shaderPath: "src/shaders/camera.wgsl",
    tsPath: "src/core/context.ts",
    byteLength: 80,
    fields: [
        { name: "viewProj", wgslType: "mat4x4<f32>", offset: 0, size: 64 },
        { name: "eyePos", wgslType: "vec4<f32>", offset: 64, size: 16 },
    ],
};

export function renderBaseFiles(
    name: string,
    preset: ScaffoldPreset,
    loop: ScaffoldLoop,
): Array<{ path: string; content: string }> {
    const manifest: ScaffoldManifest = {
        version: 1,
        name,
        preset,
        loop,
        modules: [],
        uniforms: [BASE_CAMERA_UNIFORM],
    };

    const pkg = {
        name,
        private: true,
        version: "0.0.1",
        type: "module",
        scripts: {
            dev: "vite",
            build: "tsc --noEmit && vite build",
            preview: "vite preview",
        },
        devDependencies: {
            "@webgpu/types": "^0.1.74",
            typescript: "^5.8.0",
            vite: "^6.2.0",
        },
    };

    const tsconfig = {
        compilerOptions: {
            target: "ES2023",
            module: "ESNext",
            lib: ["ES2023", "DOM"],
            types: ["@webgpu/types"],
            moduleResolution: "bundler",
            allowImportingTsExtensions: true,
            noEmit: true,
            strict: true,
            skipLibCheck: true,
        },
        include: ["src"],
    };

    const indexHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${name}</title>
  <style>
    html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; background: #0d1117; }
    canvas { display: block; width: 100%; height: 100%; }
  </style>
</head>
<body>
  <canvas id="app"></canvas>
  <script type="module" src="/src/main.ts"></script>
</body>
</html>
`;

    const mathTs = `export type V3 = [number, number, number];
export type M4 = Float32Array;

export function perspective(fovyRad: number, aspect: number, near: number, far: number): M4 {
    const f = 1 / Math.tan(fovyRad / 2);
    const nf = 1 / (near - far);
    const m = new Float32Array(16);
    m[0] = f / aspect;
    m[5] = f;
    m[10] = far * nf;
    m[11] = -1;
    m[14] = far * near * nf;
    return m;
}

export function lookAt(eye: V3, target: V3, up: V3 = [0, 1, 0]): M4 {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;

    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    len = Math.hypot(xx, xy, xz);
    if (len < 1e-6) {
        xx = 1; xy = 0; xz = 0;
    } else {
        xx /= len; xy /= len; xz /= len;
    }

    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;

    const m = new Float32Array(16);
    m[0] = xx; m[1] = yx; m[2] = zx; m[3] = 0;
    m[4] = xy; m[5] = yy; m[6] = zy; m[7] = 0;
    m[8] = xz; m[9] = yz; m[10] = zz; m[11] = 0;
    m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    m[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    m[15] = 1;
    return m;
}

export function mul4(a: M4, b: M4): M4 {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
        const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
        out[c * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
        out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
        out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
        out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return out;
}

export function identity4(): M4 {
    const m = new Float32Array(16);
    m[0] = 1; m[5] = 1; m[10] = 1; m[15] = 1;
    return m;
}
`;

    const cameraWgsl = `struct CameraUniforms {
    viewProj: mat4x4<f32>,
    eyePos: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;
`;

    const contextTs = `import { lookAt, mul4, perspective, type M4, type V3 } from "./math";

export const CAMERA_UNIFORM_BYTE_LENGTH = 80;

export interface WebGPUContext {
    canvas: HTMLCanvasElement;
    device: GPUDevice;
    context: GPUCanvasContext;
    format: GPUTextureFormat;
    depthTexture: GPUTexture;
    cameraBuffer: GPUBuffer;
    cameraBindGroupLayout: GPUBindGroupLayout;
    cameraBindGroup: GPUBindGroup;
    aspect: number;
    setCamera(eye: V3, target: V3, fovRad?: number): void;
    resize(): void;
    dispose(): void;
}

export async function createWebGPUContext(canvas: HTMLCanvasElement): Promise<WebGPUContext> {
    if (!navigator.gpu) {
        throw new Error("WebGPU is not supported in this browser.");
    }
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) {
        throw new Error("Failed to acquire WebGPU adapter.");
    }
    const device = await adapter.requestDevice();
    const context = canvas.getContext("webgpu");
    if (!context) {
        throw new Error("Failed to acquire WebGPU canvas context.");
    }

    const format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({ device, format, alphaMode: "opaque" });

    const cameraData = new Float32Array(20);
    const cameraBuffer = device.createBuffer({
        size: CAMERA_UNIFORM_BYTE_LENGTH,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });

    const cameraBindGroupLayout = device.createBindGroupLayout({
        entries: [
            {
                binding: 0,
                visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
                buffer: { type: "uniform" },
            },
        ],
    });

    const cameraBindGroup = device.createBindGroup({
        layout: cameraBindGroupLayout,
        entries: [{ binding: 0, resource: { buffer: cameraBuffer } }],
    });

    const createDepth = () => {
        const w = Math.max(1, canvas.width);
        const h = Math.max(1, canvas.height);
        return device.createTexture({
            size: [w, h],
            format: "depth24plus",
            usage: GPUTextureUsage.RENDER_ATTACHMENT,
        });
    };

    const syncCanvasSize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
        const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
            return true;
        }
        return false;
    };

    syncCanvasSize();
    let depthTexture = createDepth();

    const ctx: WebGPUContext = {
        canvas,
        device,
        context,
        format,
        depthTexture,
        cameraBuffer,
        cameraBindGroupLayout,
        cameraBindGroup,
        get aspect() {
            return canvas.width / Math.max(1, canvas.height);
        },
        setCamera(eye: V3, target: V3, fovRad = Math.PI / 3) {
            const proj: M4 = perspective(fovRad, ctx.aspect, 0.1, 2000);
            const view: M4 = lookAt(eye, target);
            const vp = mul4(proj, view);
            cameraData.set(vp, 0);
            cameraData[16] = eye[0];
            cameraData[17] = eye[1];
            cameraData[18] = eye[2];
            cameraData[19] = 1;
            device.queue.writeBuffer(cameraBuffer, 0, cameraData);
        },
        resize() {
            if (syncCanvasSize()) {
                depthTexture.destroy();
                depthTexture = createDepth();
                ctx.depthTexture = depthTexture;
            }
        },
        dispose() {
            depthTexture.destroy();
            cameraBuffer.destroy();
            device.destroy();
        },
    };

    ctx.setCamera([0, 2, 5], [0, 0, 0]);
    return ctx;
}
`;

    const loopTs =
        loop === "fixed"
            ? `export interface LoopCallbacks {
    update(dt: number): void;
    render(alpha: number, frameDt: number): void;
}

export function startLoop(callbacks: LoopCallbacks, fixedDt = 1 / 60): () => void {
    let rafId = 0;
    let last = performance.now();
    let acc = 0;
    let running = true;

    const frame = (now: number) => {
        if (!running) return;
        const frameDt = Math.min((now - last) / 1000, 0.1);
        last = now;
        acc += frameDt;

        while (acc >= fixedDt) {
            callbacks.update(fixedDt);
            acc -= fixedDt;
        }

        callbacks.render(acc / fixedDt, frameDt);
        rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
        running = false;
        cancelAnimationFrame(rafId);
    };
}
`
            : `export interface LoopCallbacks {
    update(dt: number): void;
    render(alpha: number, frameDt: number): void;
}

export function startLoop(callbacks: LoopCallbacks): () => void {
    let rafId = 0;
    let last = performance.now();
    let running = true;

    const frame = (now: number) => {
        if (!running) return;
        const dt = Math.min((now - last) / 1000, 0.1);
        last = now;
        callbacks.update(dt);
        callbacks.render(1, dt);
        rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
        running = false;
        cancelAnimationFrame(rafId);
    };
}
`;

    const gameTs = `import type { WebGPUContext } from "./core/context";
// @mesha:seam:imports
// @mesha:endseam:imports

export interface GameInstance {
    update(dt: number): void;
    render(alpha: number, frameDt: number): void;
    dispose(): void;
}

export function createGame(gpu: WebGPUContext): GameInstance {
    // @mesha:seam:init
    // @mesha:endseam:init

    return {
        update(dt: number) {
            void dt;
            // @mesha:seam:update
            // @mesha:endseam:update
        },
        render(alpha: number, frameDt: number) {
            void alpha;
            void frameDt;
            gpu.resize();
            const encoder = gpu.device.createCommandEncoder();
            const pass = encoder.beginRenderPass({
                colorAttachments: [
                    {
                        view: gpu.context.getCurrentTexture().createView(),
                        clearValue: { r: 0.06, g: 0.08, b: 0.11, a: 1 },
                        loadOp: "clear",
                        storeOp: "store",
                    },
                ],
                depthStencilAttachment: {
                    view: gpu.depthTexture.createView(),
                    depthClearValue: 1,
                    depthLoadOp: "clear",
                    depthStoreOp: "store",
                },
            });

            // @mesha:seam:render
            // @mesha:endseam:render

            pass.end();
            gpu.device.queue.submit([encoder.finish()]);
        },
        dispose() {
            // @mesha:seam:dispose
            // @mesha:endseam:dispose
        },
    };
}
`;

    const viteEnvDts = `/// <reference types="vite/client" />
declare module "*.wgsl?raw" {
    const code: string;
    export default code;
}
`;

    const mainTs = `import { createWebGPUContext } from "./core/context";
import { startLoop } from "./core/loop";
import { createGame } from "./game";

async function boot() {
    const canvas = document.getElementById("app");
    if (!(canvas instanceof HTMLCanvasElement)) {
        throw new Error("Missing #app canvas element");
    }
    const gpu = await createWebGPUContext(canvas);
    const game = createGame(gpu);
    const stop = startLoop({
        update: dt => game.update(dt),
        render: (alpha, frameDt) => game.render(alpha, frameDt),
    });

    window.addEventListener("beforeunload", () => {
        stop();
        game.dispose();
        gpu.dispose();
    });
}

boot().catch(err => {
    console.error(err);
});
`;

    return [
        { path: "package.json", content: JSON.stringify(pkg, null, 2) + "\n" },
        { path: "tsconfig.json", content: JSON.stringify(tsconfig, null, 2) + "\n" },
        { path: "index.html", content: indexHtml },
        { path: "mesha.scaffold.json", content: JSON.stringify(manifest, null, 2) + "\n" },
        { path: "src/core/math.ts", content: mathTs },
        { path: "src/core/context.ts", content: contextTs },
        { path: "src/core/loop.ts", content: loopTs },
        { path: "src/shaders/camera.wgsl", content: cameraWgsl },
        { path: "src/game.ts", content: gameTs },
        { path: "src/vite-env.d.ts", content: viteEnvDts },
        { path: "src/main.ts", content: mainTs },
    ];
}
