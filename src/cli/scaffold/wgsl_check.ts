import type { UniformSpec } from "./types";

export interface WgslFieldLayout {
    name: string;
    wgslType: string;
    offset: number;
    size: number;
    align: number;
}

export interface WgslStructLayout {
    name: string;
    size: number;
    align: number;
    fields: WgslFieldLayout[];
}

function alignUp(value: number, align: number): number {
    return Math.ceil(value / align) * align;
}

export function wgslTypeMetrics(rawType: string): { size: number; align: number } | null {
    const t = rawType.replace(/\s+/g, "");
    switch (t) {
        case "f32":
        case "i32":
        case "u32":
            return { size: 4, align: 4 };
        case "vec2<f32>":
        case "vec2<i32>":
        case "vec2<u32>":
        case "vec2f":
        case "vec2i":
        case "vec2u":
            return { size: 8, align: 8 };
        case "vec3<f32>":
        case "vec3<i32>":
        case "vec3<u32>":
        case "vec3f":
        case "vec3i":
        case "vec3u":
            return { size: 12, align: 16 };
        case "vec4<f32>":
        case "vec4<i32>":
        case "vec4<u32>":
        case "vec4f":
        case "vec4i":
        case "vec4u":
            return { size: 16, align: 16 };
        case "mat3x3<f32>":
        case "mat3x3f":
            return { size: 48, align: 16 };
        case "mat4x4<f32>":
        case "mat4x4f":
            return { size: 64, align: 16 };
    }

    const arrMatch = t.match(/^array<(.+),(\d+)>$/);
    if (arrMatch) {
        const elem = wgslTypeMetrics(arrMatch[1]);
        const count = Number(arrMatch[2]);
        if (!elem || !Number.isFinite(count) || count <= 0) return null;
        const stride = alignUp(elem.size, elem.align);
        return { size: stride * count, align: elem.align };
    }

    return null;
}

export function parseWgslStructs(wgslSource: string): WgslStructLayout[] {
    const stripped = wgslSource
        .replace(/\/\/.*$/gm, "")
        .replace(/\/\*[\s\S]*?\*\//g, "");

    const structs: WgslStructLayout[] = [];
    const structRe = /struct\s+([A-Za-z_][A-Za-z0-9_]*)\s*\{([^}]*)\}/g;

    for (const match of stripped.matchAll(structRe)) {
        const name = match[1];
        const body = match[2];
        const members = body
            .split(/[,;]/)
            .map(s => s.trim())
            .filter(Boolean);

        let offset = 0;
        let maxAlign = 4;
        const fields: WgslFieldLayout[] = [];
        let valid = true;

        for (const member of members) {
            const cleaned = member.replace(/@[a-zA-Z0-9_]+(?:\([^)]*\))?\s*/g, "").trim();
            const colonIdx = cleaned.indexOf(":");
            if (colonIdx === -1) continue;
            const fieldName = cleaned.slice(0, colonIdx).trim();
            const fieldType = cleaned.slice(colonIdx + 1).trim();
            const metrics = wgslTypeMetrics(fieldType);
            if (!metrics) {
                valid = false;
                break;
            }
            offset = alignUp(offset, metrics.align);
            fields.push({
                name: fieldName,
                wgslType: fieldType,
                offset,
                size: metrics.size,
                align: metrics.align,
            });
            offset += metrics.size;
            if (metrics.align > maxAlign) maxAlign = metrics.align;
        }

        if (valid) {
            const totalSize = alignUp(offset, Math.max(16, maxAlign));
            structs.push({ name, size: totalSize, align: maxAlign, fields });
        }
    }

    return structs;
}

export function validateUniformSpec(
    spec: UniformSpec,
    wgslSource: string,
    tsSource?: string,
): string[] {
    const errors: string[] = [];
    const structs = parseWgslStructs(wgslSource);
    const target = structs.find(s => s.name === spec.structName);

    if (!target) {
        errors.push(`WGSL struct '${spec.structName}' not found in ${spec.shaderPath}`);
        return errors;
    }

    if (spec.byteLength < target.size) {
        errors.push(
            `Uniform '${spec.structName}' (${spec.tsPath}): TS byteLength ${spec.byteLength} is smaller than WGSL struct size ${target.size}`,
        );
    } else if (spec.byteLength !== target.size) {
        errors.push(
            `Uniform '${spec.structName}' (${spec.tsPath}): TS byteLength ${spec.byteLength} does not match WGSL padded size ${target.size}`,
        );
    }

    for (const expectedField of spec.fields) {
        const actual = target.fields.find(f => f.name === expectedField.name);
        if (!actual) {
            errors.push(`Uniform '${spec.structName}': missing field '${expectedField.name}' in ${spec.shaderPath}`);
            continue;
        }
        if (actual.offset !== expectedField.offset) {
            errors.push(
                `Uniform '${spec.structName}.${expectedField.name}': WGSL offset is ${actual.offset} bytes, expected ${expectedField.offset} bytes`,
            );
        }
        if (actual.size !== expectedField.size) {
            errors.push(
                `Uniform '${spec.structName}.${expectedField.name}': WGSL size is ${actual.size} bytes, expected ${expectedField.size} bytes`,
            );
        }
    }

    if (tsSource) {
        const floatLen = spec.byteLength / 4;
        const hasMatchingFloatArray =
            new RegExp(`new\\s+Float32Array\\(\\s*${floatLen}\\s*\\)`).test(tsSource) ||
            new RegExp(`new\\s+ArrayBuffer\\(\\s*${spec.byteLength}\\s*\\)`).test(tsSource) ||
            new RegExp(`BYTE_LENGTH\\s*=\\s*${spec.byteLength}\\b`).test(tsSource);
        if (!hasMatchingFloatArray) {
            errors.push(
                `Uniform '${spec.structName}' (${spec.tsPath}): could not verify ${spec.byteLength}-byte (${floatLen}-float) buffer allocation in TS source`,
            );
        }
    }

    return errors;
}
