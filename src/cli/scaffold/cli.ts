import {
    explainModule,
    runScaffoldAdd,
    runScaffoldCheck,
    runScaffoldInspect,
    runScaffoldNew,
    SCAFFOLD_HELP,
} from "./commands";
import { listScaffoldModules } from "./registry";

function asString(v: string | boolean | string[] | undefined): string | undefined {
    if (typeof v === "string") return v;
    if (Array.isArray(v)) return v[v.length - 1];
    return undefined;
}

function asBool(v: string | boolean | string[] | undefined): boolean {
    if (v === true) return true;
    if (typeof v === "string") return v !== "false" && v !== "0";
    return false;
}

export async function handleScaffoldCommand(
    positional: string[],
    flags: Record<string, string | boolean | string[]>,
): Promise<void> {
    const sub = positional[1];
    const json = asBool(flags.json);
    const dryRun = asBool(flags["dry-run"]);
    const explainTarget = asString(flags.explain);

    if (explainTarget) {
        const mod = explainModule(explainTarget);
        if (json) {
            console.log(JSON.stringify(mod, null, 2));
            return;
        }
        console.log(`${mod.id} (${mod.category})`);
        console.log(`  ${mod.description}`);
        console.log(`  Dependencies: ${mod.dependencies.length ? mod.dependencies.join(", ") : "none"}`);
        console.log(`  Public API:`);
        for (const api of mod.publicApi) console.log(`    - ${api}`);
        console.log(`  Seams: ${mod.seams.map(s => `${s.file}#${s.seam}`).join(", ") || "none"}`);
        if (mod.uniforms.length) {
            console.log(`  Uniforms:`);
            for (const u of mod.uniforms) {
                console.log(`    - ${u.structName} (${u.byteLength} bytes) in ${u.shaderPath}`);
            }
        }
        return;
    }

    if (!sub || flags.help) {
        console.log(SCAFFOLD_HELP);
        return;
    }

    if (sub === "list") {
        const category = positional[2] ?? asString(flags.category);
        const mods = listScaffoldModules(category);
        if (json) {
            console.log(
                JSON.stringify(
                    mods.map(m => ({
                        id: m.id,
                        category: m.category,
                        description: m.description,
                        dependencies: m.dependencies,
                    })),
                    null,
                    2,
                ),
            );
            return;
        }
        for (const m of mods) {
            const deps = m.dependencies.length ? ` [deps: ${m.dependencies.join(", ")}]` : "";
            console.log(`${m.id.padEnd(18)} [${m.category}] ${m.description}${deps}`);
        }
        return;
    }

    if (sub === "new") {
        const name = positional[2];
        if (!name) throw new Error("Usage: mesha scaffold new <name> [--preset <p>] [--loop <l>] [--out <dir>]");
        const res = await runScaffoldNew({
            name,
            outDir: asString(flags.out),
            preset: asString(flags.preset),
            loop: asString(flags.loop),
            dryRun,
        });
        if (json) {
            console.log(JSON.stringify(res, null, 2));
            return;
        }
        console.log(`${res.dryRun ? "[DRY-RUN] " : ""}Scaffolded '${name}' at ${res.root}`);
        console.log(`  Files created: ${res.filesCreated.length}`);
        if (res.modulesAdded?.length) console.log(`  Preset modules: ${res.modulesAdded.join(", ")}`);
        return;
    }

    if (sub === "add") {
        const modules = positional.slice(2);
        const res = await runScaffoldAdd({
            root: asString(flags.root),
            modules,
            dryRun,
        });
        if (json) {
            console.log(JSON.stringify(res, null, 2));
            return;
        }
        console.log(`${res.dryRun ? "[DRY-RUN] " : ""}Added modules: ${res.modulesAdded?.join(", ") || "none"}`);
        console.log(`  Files created: ${res.filesCreated.length}, Modified: ${res.filesModified.length}`);
        for (const w of res.warnings) console.log(`  [WARN] ${w}`);
        return;
    }

    if (sub === "inspect") {
        const report = await runScaffoldInspect(asString(flags.root));
        if (json) {
            console.log(JSON.stringify(report, null, 2));
            return;
        }
        console.log(`Project: ${report.name} (preset=${report.preset}, loop=${report.loop})`);
        console.log(`Modules: ${report.modules.length ? report.modules.join(", ") : "none"}`);
        console.log(`Shaders: ${report.shaders.join(", ") || "none"}`);
        console.log(`Seams:`);
        for (const entry of report.seams) {
            for (const s of entry.seams) {
                console.log(`  ${entry.file}#${s.name} -> [${s.modules.join(", ")}]`);
            }
        }
        return;
    }

    if (sub === "check") {
        const report = await runScaffoldCheck(asString(flags.root));
        if (json) {
            console.log(JSON.stringify(report, null, 2));
        } else if (report.ok) {
            console.log(`OK: ${report.checkedSeams} seams and ${report.checkedUniforms} uniform layouts verified.`);
        } else {
            console.error(`Check failed with ${report.errors.length} error(s):`);
            for (const e of report.errors) console.error(`  - ${e}`);
        }
        if (!report.ok) process.exitCode = 1;
        return;
    }

    throw new Error(`Unknown scaffold subcommand '${sub}'. Run 'mesha scaffold --help' for usage.`);
}
