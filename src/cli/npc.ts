import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, dirname, extname, join, resolve } from "node:path";
import {
    compileWir,
    hiddenWidths,
    paramCount,
    toWeightsJson,
} from "../npc/wir";

export const NPC_HELP = `mesha npc - Compile WIR 0.2 NPC AI programs (.npc / .wir) to exact ReLU networks

USAGE:
  mesha npc compile <file.npc> [options]

COMPILE OPTIONS:
  -o, --out <path>           Output JSON path (default: <input>.json)
  --format <sparse|dense>    Weight JSON layout (default: sparse)
  --tol <number>             Assert check tolerance (default: 1e-6)
  --dry-run                  Compile and verify asserts without writing output
  --json                     Output machine-readable JSON summary

EXAMPLES:
  mesha npc compile ./grunt_brain.npc -o ./grunt_brain.json
  mesha npc compile ./tactics_sense.npc --format dense --out ./tactics_sense.json
  mesha npc compile ./ant_brain.npc --dry-run --json
`;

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

function defaultOutPath(inputPath: string): string {
    const ext = extname(inputPath);
    const stem = ext ? basename(inputPath, ext) : basename(inputPath);
    return join(dirname(inputPath), `${stem}.json`);
}

function countNonZeros(layers: ReadonlyArray<{ w: Float64Array }>): number {
    let nz = 0;
    for (const l of layers) {
        for (let i = 0; i < l.w.length; i++) {
            if (l.w[i] !== 0) nz++;
        }
    }
    return nz;
}

export interface NpcCompileResult {
    input: string;
    output: string;
    kind: "mlp" | "stencil";
    format: "sparse" | "dense";
    inputs: number;
    outputs: number;
    hidden: number[];
    params: number;
    nonZeroWeights: number;
    assertsPassed: number;
    bytes: number;
    dryRun: boolean;
}

export async function runNpcCompile(opts: {
    input: string;
    out?: string;
    format?: "sparse" | "dense";
    tolerance?: number;
    dryRun?: boolean;
}): Promise<NpcCompileResult> {
    const inputPath = resolve(opts.input);
    const format = opts.format ?? "sparse";
    const outPath = resolve(opts.out ?? defaultOutPath(inputPath));
    const dryRun = opts.dryRun ?? false;

    const src = await readFile(inputPath, "utf8");
    const compiled = compileWir(src, { tolerance: opts.tolerance });
    const payload = toWeightsJson(compiled, format);
    const text = JSON.stringify(payload, null, 2);
    const bytes = Buffer.byteLength(text, "utf8");

    if (!dryRun) {
        await mkdir(dirname(outPath), { recursive: true });
        await writeFile(outPath, text, "utf8");
    }

    return {
        input: inputPath,
        output: outPath,
        kind: compiled.stencil ? "stencil" : "mlp",
        format,
        inputs: compiled.weights.inputs.length,
        outputs: compiled.weights.outputs.length,
        hidden: hiddenWidths(compiled.weights),
        params: paramCount(compiled.weights),
        nonZeroWeights: countNonZeros(compiled.weights.layers),
        assertsPassed: compiled.program.asserts.length,
        bytes,
        dryRun,
    };
}

export async function handleNpcCommand(
    positional: string[],
    flags: Record<string, string | boolean | string[]>,
): Promise<void> {
    const sub = positional[1];
    const json = asBool(flags.json);

    if (!sub || flags.help) {
        console.log(NPC_HELP);
        return;
    }

    if (sub !== "compile") {
        throw new Error(`Unknown npc subcommand "${sub}". Run "mesha npc --help" for usage.`);
    }

    const input = positional[2];
    if (!input) {
        throw new Error("Usage: mesha npc compile <file.npc> [-o <out.json>] [--format sparse|dense]");
    }

    const rawFormat = asString(flags.format) ?? "sparse";
    if (rawFormat !== "sparse" && rawFormat !== "dense") {
        throw new Error(`Invalid --format "${rawFormat}". Expected "sparse" or "dense".`);
    }

    const rawTol = asString(flags.tol);
    let tolerance: number | undefined;
    if (rawTol !== undefined) {
        tolerance = Number(rawTol);
        if (!Number.isFinite(tolerance) || tolerance < 0) {
            throw new Error(`Invalid --tol "${rawTol}". Expected a non-negative number.`);
        }
    }

    const res = await runNpcCompile({
        input,
        out: asString(flags.out) ?? asString(flags.o),
        format: rawFormat,
        tolerance,
        dryRun: asBool(flags["dry-run"]),
    });

    if (json) {
        console.log(JSON.stringify(res, null, 2));
        return;
    }

    const prefix = res.dryRun ? "[DRY-RUN] " : "";
    const kb = (res.bytes / 1024).toFixed(1);
    const shape = `${res.inputs} -> [${res.hidden.join(", ")}] -> ${res.outputs}`;
    console.log(`${prefix}Compiled ${res.kind} (${res.format}): ${res.input}`);
    console.log(`  Shape: ${shape} (${res.params} params, ${res.nonZeroWeights} nonzero weights)`);
    if (res.assertsPassed > 0) {
        console.log(`  Asserts passed: ${res.assertsPassed}`);
    }
    console.log(`  Output: ${res.output} (${kb} KB)`);
}
