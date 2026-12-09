import "@phosphor-icons/web/regular/style.css";
import "./style.css";
import { WebGPUHost } from "./shim/webgpu";
import { UIShim } from "./shim/ui";
import { installEntropyShim } from "./shim/entropy";

async function boot(): Promise<void> {
    const app = document.querySelector<HTMLDivElement>("#app")!;
    app.innerHTML = "";

    const canvas = document.createElement("canvas");
    canvas.className = "mesha-canvas";
    app.appendChild(canvas);

    const gpu = new WebGPUHost(canvas);
    try {
        await gpu.init();
    } catch (err) {
        const msg = document.createElement("div");
        msg.className = "mesha-error";
        msg.innerHTML = `<h2>WebGPU Unavailable</h2><p>${(err as Error).message}</p>`;
        app.appendChild(msg);
        return;
    }

    const ui = new UIShim(app);
    const { start } = installEntropyShim(gpu, ui);

    // Dynamic import so globalThis.Entropy and GPUDevice are ready before mesha_addon executes.
    await import("./mesha/mesha_addon");
    start();
}

void boot();
