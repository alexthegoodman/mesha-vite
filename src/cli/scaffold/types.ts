export type ScaffoldPreset = "blank" | "fps" | "third-person" | "top-down";
export type ScaffoldLoop = "fixed" | "variable";
export type SeamName = "imports" | "init" | "update" | "render" | "dispose";

export interface UniformFieldSpec {
    name: string;
    wgslType: string;
    offset: number;
    size: number;
}

export interface UniformSpec {
    structName: string;
    shaderPath: string;
    tsPath: string;
    byteLength: number;
    fields: UniformFieldSpec[];
}

export interface ModuleFileSpec {
    path: string;
    content: string;
}

export interface ModuleSeamHook {
    file: string;
    seam: SeamName;
    code: string;
}

export interface ScaffoldModuleDef {
    id: string;
    category: string;
    description: string;
    dependencies: string[];
    publicApi: string[];
    uniforms: UniformSpec[];
    files: ModuleFileSpec[];
    seams: ModuleSeamHook[];
}

export interface ScaffoldManifest {
    version: 1;
    name: string;
    preset: ScaffoldPreset;
    loop: ScaffoldLoop;
    modules: string[];
    uniforms: UniformSpec[];
}

export interface ScaffoldResult {
    command: string;
    dryRun: boolean;
    root: string;
    filesCreated: string[];
    filesModified: string[];
    seamsModified: Array<{ file: string; seam: SeamName; moduleId: string }>;
    modulesAdded?: string[];
    warnings: string[];
    nextCommands: string[];
}
