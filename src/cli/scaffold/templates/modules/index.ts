import type { ScaffoldModuleDef } from "../../types";
import { AI_MODULES } from "./ai";
import { ASSET_MODULES } from "./assets";
import { CORE_MODULES } from "./core";
import { INPUT_CAMERA_MODULES } from "./input_camera";
import { RENDERING_MODULES } from "./rendering";
import { STRATEGY_MODULES } from "./strategy";
import { SYSTEM_MODULES } from "./systems";
import { UI_MODULES } from "./ui";

export const STARTER_MODULES: ScaffoldModuleDef[] = [
    ...INPUT_CAMERA_MODULES,
    ...RENDERING_MODULES,
    ...ASSET_MODULES,
    ...CORE_MODULES,
    ...STRATEGY_MODULES,
    ...SYSTEM_MODULES,
    ...AI_MODULES,
    ...UI_MODULES,
];
