import { access, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { getScaffoldModule, listScaffoldModules, PRESET_MODULES, resolveModuleDependencies } from "./registry";
import { injectIntoSeam, parseSeams, type ParsedSeam } from "./seams";
import { renderBaseFiles } from "./templates/base";
import type {
    ScaffoldLoop,
    ScaffoldManifest,
    ScaffoldModuleDef,
    ScaffoldPreset,
    ScaffoldResult,
    SeamName,
} from "./types";
import { validateUniformSpec } from "./wgsl_check";

export const SCAFFOLD_HELP = `mesha scaffold - Modular WebGPU + WGSL game scaffolding

USAGE:
  mesha scaffold new <name> [options]       Create a new WebGPU + WGSL game project
  mesha scaffold add <module...> [options]  Add modules and wire them into seams
  mesha scaffold list [category] [options]  List available scaffold modules
  mesha scaffold inspect [options]          Map active modules, seams, and uniforms
  mesha scaffold check [options]            Validate seam integrity and WGSL uniform alignment

NEW OPTIONS:
  --preset <blank|fps|third-person|top-down>  Starter module bundle (default: blank)
  --loop <fixed|variable>                     Game loop mode (default: fixed)
  --out <dir>                                 Target directory (default: ./<name>)

COMMON OPTIONS:
  --root <dir>                                Project directory for add/inspect/check (default: .)
  --explain <module>                          Show module API, uniforms, and seam hooks
  --dry-run                                   Preview changes without writing files
  --json                                      Output machine-readable JSON
`;

const VALID_PRESETS = new Set<ScaffoldPreset>(["blank", "fps", "third-person", "top-down"]);
const VALID_LOOPS = new Set<ScaffoldLoop>(["fixed", "variable"]);
const MANIFEST_FILE = "mesha.scaffold.json";

async function fileExists(path: string): Promise<boolean> {
    try {
        await access(path);
        return true;
    } catch {
        return false;
    }
}

async function readManifest(root: string): Promise<ScaffoldManifest> {
    const manifestPath = join(root, MANIFEST_FILE);
    if (!(await fileExists(manifestPath))) {
        throw new Error(`No ${MANIFEST_FILE} found in ${root}. Run 'mesha scaffold new <name>' first.`);
    }
    const raw = await readFile(manifestPath, "utf8");
    return JSON.parse(raw) as ScaffoldManifest;
}

async function writeProjectFile(filePath: string, content: string, dryRun: boolean): Promise<void> {
    if (dryRun) return;
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, content, "utf8");
}

export async function runScaffoldNew(options: {
    name: string;
    outDir?: string;
    preset?: string;
    loop?: string;
    dryRun?: boolean;
}): Promise<ScaffoldResult> {
    const name = options.name.trim();
    if (!name) throw new Error("Project name is required: mesha scaffold new <name>");

    const preset = (options.preset ?? "blank") as ScaffoldPreset;
    if (!VALID_PRESETS.has(preset)) {
        throw new Error(`Invalid --preset '${preset}'. Expected: blank, fps, third-person, top-down`);
    }

    const loop = (options.loop ?? "fixed") as ScaffoldLoop;
    if (!VALID_LOOPS.has(loop)) {
        throw new Error(`Invalid --loop '${loop}'. Expected: fixed, variable`);
    }

    const dryRun = Boolean(options.dryRun);
    const root = resolve(options.outDir ?? name);

    if (await fileExists(join(root, MANIFEST_FILE))) {
        throw new Error(`Target directory already contains ${MANIFEST_FILE}: ${root}`);
    }

    const files = renderBaseFiles(name, preset, loop);
    const filesCreated: string[] = [];
    const fileContents = new Map<string, string>();

    for (const f of files) {
        fileContents.set(f.path, f.content);
        filesCreated.push(f.path);
    }

    const presetMods = PRESET_MODULES[preset];
    const seamsModified: Array<{ file: string; seam: SeamName; moduleId: string }> = [];
    const modulesAdded: string[] = [];

    if (presetMods.length > 0) {
        const resolved = resolveModuleDependencies(presetMods);
        const manifest = JSON.parse(fileContents.get(MANIFEST_FILE)!) as ScaffoldManifest;

        for (const mod of resolved) {
            modulesAdded.push(mod.id);
            manifest.modules.push(mod.id);
            for (const u of mod.uniforms) manifest.uniforms.push(u);

            for (const f of mod.files) {
                if (!fileContents.has(f.path)) filesCreated.push(f.path);
                fileContents.set(f.path, f.content);
            }
            for (const hook of mod.seams) {
                const cur = fileContents.get(hook.file);
                if (!cur) throw new Error(`Preset seam target '${hook.file}' not found`);
                const { updated, modified } = injectIntoSeam(cur, hook.seam, mod.id, hook.code);
                if (modified) {
                    fileContents.set(hook.file, updated);
                    seamsModified.push({ file: hook.file, seam: hook.seam, moduleId: mod.id });
                }
            }
        }
        fileContents.set(MANIFEST_FILE, JSON.stringify(manifest, null, 2) + "\n");
    }

    if (!dryRun) {
        for (const [relPath, content] of fileContents) {
            await writeProjectFile(join(root, relPath), content, false);
        }
    }

    return {
        command: "new",
        dryRun,
        root,
        filesCreated,
        filesModified: [],
        seamsModified,
        modulesAdded,
        warnings: [],
        nextCommands: [
            `cd ${options.outDir ?? name}`,
            "npm install",
            "mesha scaffold check",
        ],
    };
}

export async function runScaffoldAdd(options: {
    root?: string;
    modules: string[];
    dryRun?: boolean;
}): Promise<ScaffoldResult> {
    if (options.modules.length === 0) {
        throw new Error("At least one module id is required: mesha scaffold add <module...>");
    }

    const root = resolve(options.root ?? ".");
    const dryRun = Boolean(options.dryRun);
    const manifest = await readManifest(root);
    const resolved = resolveModuleDependencies(options.modules);

    const installedSet = new Set(manifest.modules);
    const filesCreated: string[] = [];
    const filesModified = new Set<string>();
    const seamsModified: Array<{ file: string; seam: SeamName; moduleId: string }> = [];
    const modulesAdded: string[] = [];
    const warnings: string[] = [];

    const workingFiles = new Map<string, string>();
    const loadTargetFile = async (relPath: string): Promise<string> => {
        const cached = workingFiles.get(relPath);
        if (cached !== undefined) return cached;
        const abs = join(root, relPath);
        if (!(await fileExists(abs))) {
            throw new Error(`Seam target file '${relPath}' does not exist in ${root}`);
        }
        const content = await readFile(abs, "utf8");
        workingFiles.set(relPath, content);
        return content;
    };

    for (const mod of resolved) {
        const alreadyInstalled = installedSet.has(mod.id);
        if (alreadyInstalled) {
            warnings.push(`Module '${mod.id}' is already installed; ensuring files and seams are intact.`);
        } else {
            installedSet.add(mod.id);
            manifest.modules.push(mod.id);
            modulesAdded.push(mod.id);
        }

        for (const u of mod.uniforms) {
            if (!manifest.uniforms.some(existing => existing.structName === u.structName && existing.shaderPath === u.shaderPath)) {
                manifest.uniforms.push(u);
            }
        }

        for (const f of mod.files) {
            const abs = join(root, f.path);
            if (!(await fileExists(abs))) {
                filesCreated.push(f.path);
                workingFiles.set(f.path, f.content);
            }
        }

        for (const hook of mod.seams) {
            const current = await loadTargetFile(hook.file);
            const { updated, modified } = injectIntoSeam(current, hook.seam, mod.id, hook.code);
            if (modified) {
                workingFiles.set(hook.file, updated);
                filesModified.add(hook.file);
                seamsModified.push({ file: hook.file, seam: hook.seam, moduleId: mod.id });
            }
        }
    }

    if (modulesAdded.length > 0 || seamsModified.length > 0) {
        workingFiles.set(MANIFEST_FILE, JSON.stringify(manifest, null, 2) + "\n");
        filesModified.add(MANIFEST_FILE);
    }

    if (!dryRun) {
        for (const [relPath, content] of workingFiles) {
            await writeProjectFile(join(root, relPath), content, false);
        }
    }

    return {
        command: "add",
        dryRun,
        root,
        filesCreated,
        filesModified: [...filesModified],
        seamsModified,
        modulesAdded,
        warnings,
        nextCommands: ["mesha scaffold check", "mesha scaffold inspect"],
    };
}

export function explainModule(moduleId: string): ScaffoldModuleDef {
    const mod = getScaffoldModule(moduleId);
    if (!mod) {
        const available = listScaffoldModules().map(m => m.id).join(", ");
        throw new Error(`Unknown scaffold module '${moduleId}'. Available: ${available}`);
    }
    return mod;
}

async function collectFiles(dir: string, root: string): Promise<string[]> {
    if (!(await fileExists(dir))) return [];
    const entries = await readdir(dir, { withFileTypes: true });
    const out: string[] = [];
    for (const entry of entries) {
        if (entry.name === "node_modules" || entry.name === "dist" || entry.name.startsWith(".")) continue;
        const abs = join(dir, entry.name);
        if (entry.isDirectory()) {
            out.push(...(await collectFiles(abs, root)));
        } else {
            out.push(relative(root, abs).replace(/\\/g, "/"));
        }
    }
    return out;
}

export interface InspectReport {
    root: string;
    name: string;
    preset: ScaffoldPreset;
    loop: ScaffoldLoop;
    modules: string[];
    seams: Array<{ file: string; seams: ParsedSeam[] }>;
    shaders: string[];
    uniforms: Array<{ structName: string; shaderPath: string; tsPath: string; byteLength: number }>;
}

export async function runScaffoldInspect(rootDir = "."): Promise<InspectReport> {
    const root = resolve(rootDir);
    const manifest = await readManifest(root);
    const allFiles = await collectFiles(join(root, "src"), root);

    const seams: Array<{ file: string; seams: ParsedSeam[] }> = [];
    const shaders: string[] = [];

    for (const relPath of allFiles) {
        if (relPath.endsWith(".wgsl")) {
            shaders.push(relPath);
        } else if (relPath.endsWith(".ts") || relPath.endsWith(".js")) {
            const content = await readFile(join(root, relPath), "utf8");
            if (content.includes("@mesha:seam:")) {
                const parsed = parseSeams(content);
                seams.push({ file: relPath, seams: parsed.seams });
            }
        }
    }

    return {
        root,
        name: manifest.name,
        preset: manifest.preset,
        loop: manifest.loop,
        modules: manifest.modules,
        seams,
        shaders,
        uniforms: manifest.uniforms.map(u => ({
            structName: u.structName,
            shaderPath: u.shaderPath,
            tsPath: u.tsPath,
            byteLength: u.byteLength,
        })),
    };
}

export interface CheckReport {
    ok: boolean;
    root: string;
    checkedSeams: number;
    checkedUniforms: number;
    errors: string[];
}

export async function runScaffoldCheck(rootDir = "."): Promise<CheckReport> {
    const root = resolve(rootDir);
    const manifest = await readManifest(root);
    const errors: string[] = [];
    let checkedSeams = 0;
    let checkedUniforms = 0;

    // 1. Validate seam syntax in src/
    const srcFiles = await collectFiles(join(root, "src"), root);
    const seamsByFile = new Map<string, ParsedSeam[]>();
    for (const relPath of srcFiles) {
        if (!relPath.endsWith(".ts") && !relPath.endsWith(".js")) continue;
        const content = await readFile(join(root, relPath), "utf8");
        if (content.includes("@mesha:")) {
            const parsed = parseSeams(content);
            checkedSeams += parsed.seams.length;
            for (const err of parsed.errors) {
                errors.push(`${relPath}: ${err}`);
            }
            seamsByFile.set(relPath, parsed.seams);
        }
    }

    // 2. Verify installed module files & seam registrations
    for (const modId of manifest.modules) {
        const mod = getScaffoldModule(modId);
        if (!mod) {
            errors.push(`Manifest lists unknown module '${modId}'`);
            continue;
        }
        for (const f of mod.files) {
            if (!(await fileExists(join(root, f.path)))) {
                errors.push(`Module '${modId}' is missing file '${f.path}'`);
            }
        }
        for (const hook of mod.seams) {
            const fileSeams = seamsByFile.get(hook.file);
            const seam = fileSeams?.find(s => s.name === hook.seam);
            if (!seam) {
                errors.push(`Module '${modId}' expects seam '${hook.seam}' in '${hook.file}'`);
            } else if (!seam.modules.includes(modId)) {
                errors.push(`Module '${modId}' is missing block in seam '${hook.seam}' of '${hook.file}'`);
            }
        }
    }

    // 3. Validate WGSL uniform struct alignment against TS buffers
    for (const u of manifest.uniforms) {
        checkedUniforms++;
        const wgslAbs = join(root, u.shaderPath);
        if (!(await fileExists(wgslAbs))) {
            errors.push(`Uniform '${u.structName}': missing shader '${u.shaderPath}'`);
            continue;
        }
        const wgslSource = await readFile(wgslAbs, "utf8");
        const tsAbs = join(root, u.tsPath);
        const tsSource = (await fileExists(tsAbs)) ? await readFile(tsAbs, "utf8") : undefined;
        errors.push(...validateUniformSpec(u, wgslSource, tsSource));
    }

    return {
        ok: errors.length === 0,
        root,
        checkedSeams,
        checkedUniforms,
        errors,
    };
}
