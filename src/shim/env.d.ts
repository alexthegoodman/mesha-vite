/// <reference types="@webgpu/types" />
import type { WindowConfig } from "./ui";

declare global {
    var Entropy: {
        UI: {
            createWindow: (config: WindowConfig) => string;
            [key: string]: any;
        };
        [key: string]: any;
    };
}
