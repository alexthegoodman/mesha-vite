import type { SeamName } from "./types";

export interface ParsedSeam {
    name: SeamName;
    startLine: number;
    endLine: number;
    modules: string[];
}

const SEAM_START_RE = /^(\s*)\/\/\s*@mesha:seam:([a-z-]+)\s*$/;
const SEAM_END_RE = /^(\s*)\/\/\s*@mesha:endseam:([a-z-]+)\s*$/;
const MOD_BEGIN_RE = /^(\s*)\/\/\s*@mesha:begin:([a-z0-9-]+)\s*$/;
const MOD_END_RE = /^(\s*)\/\/\s*@mesha:end:([a-z0-9-]+)\s*$/;

export function parseSeams(source: string): { seams: ParsedSeam[]; errors: string[] } {
    const lines = source.split(/\r?\n/);
    const seams: ParsedSeam[] = [];
    const errors: string[] = [];

    let openSeam: { name: SeamName; startLine: number; modules: string[] } | null = null;
    let openMod: string | null = null;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const lineNo = i + 1;

        const startMatch = line.match(SEAM_START_RE);
        if (startMatch) {
            if (openSeam) {
                errors.push(`Line ${lineNo}: nested seam '${startMatch[2]}' inside '${openSeam.name}'`);
            }
            openSeam = { name: startMatch[2] as SeamName, startLine: lineNo, modules: [] };
            continue;
        }

        const endMatch = line.match(SEAM_END_RE);
        if (endMatch) {
            const name = endMatch[2];
            if (!openSeam) {
                errors.push(`Line ${lineNo}: unexpected endseam '${name}' without matching seam start`);
            } else if (openSeam.name !== name) {
                errors.push(`Line ${lineNo}: endseam '${name}' does not match open seam '${openSeam.name}'`);
                openSeam = null;
            } else {
                if (openMod) {
                    errors.push(`Line ${lineNo}: unclosed module block '${openMod}' before endseam '${name}'`);
                    openMod = null;
                }
                seams.push({
                    name: openSeam.name,
                    startLine: openSeam.startLine,
                    endLine: lineNo,
                    modules: openSeam.modules,
                });
                openSeam = null;
            }
            continue;
        }

        const modBegin = line.match(MOD_BEGIN_RE);
        if (modBegin) {
            if (!openSeam) {
                errors.push(`Line ${lineNo}: module block '${modBegin[2]}' outside any @mesha:seam`);
            } else if (openMod) {
                errors.push(`Line ${lineNo}: nested module block '${modBegin[2]}' inside '${openMod}'`);
            } else {
                openMod = modBegin[2];
                openSeam.modules.push(openMod);
            }
            continue;
        }

        const modEnd = line.match(MOD_END_RE);
        if (modEnd) {
            if (!openMod || openMod !== modEnd[2]) {
                errors.push(`Line ${lineNo}: mismatched @mesha:end:${modEnd[2]}`);
            } else {
                openMod = null;
            }
        }
    }

    if (openSeam) {
        errors.push(`Line ${openSeam.startLine}: unclosed seam '${openSeam.name}'`);
    }

    return { seams, errors };
}

export function injectIntoSeam(
    source: string,
    seamName: SeamName,
    moduleId: string,
    code: string,
): { updated: string; modified: boolean } {
    const eol = source.includes("\r\n") ? "\r\n" : "\n";
    const lines = source.split(/\r?\n/);

    let seamStartIdx = -1;
    let seamEndIdx = -1;
    let indent = "";

    for (let i = 0; i < lines.length; i++) {
        const startMatch = lines[i].match(SEAM_START_RE);
        if (startMatch && startMatch[2] === seamName) {
            seamStartIdx = i;
            indent = startMatch[1];
            continue;
        }
        const endMatch = lines[i].match(SEAM_END_RE);
        if (endMatch && endMatch[2] === seamName && seamStartIdx !== -1) {
            seamEndIdx = i;
            break;
        }
    }

    if (seamStartIdx === -1 || seamEndIdx === -1) {
        throw new Error(`Seam '@mesha:seam:${seamName}' not found or unclosed`);
    }

    // Idempotency: if moduleId is already present in this seam, skip
    for (let i = seamStartIdx + 1; i < seamEndIdx; i++) {
        const m = lines[i].match(MOD_BEGIN_RE);
        if (m && m[2] === moduleId) {
            return { updated: source, modified: false };
        }
    }

    const codeLines = code
        .replace(/\r?\n$/, "")
        .split(/\r?\n/)
        .map(l => (l.length ? `${indent}${l}` : l));

    const block = [
        `${indent}// @mesha:begin:${moduleId}`,
        ...codeLines,
        `${indent}// @mesha:end:${moduleId}`,
    ];

    lines.splice(seamEndIdx, 0, ...block);
    return { updated: lines.join(eol), modified: true };
}
