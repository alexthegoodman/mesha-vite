import type { ObjectDef } from "../mesha_object";

/**
 * Workshop hammer resting on y = 0 with handle along -Z and head at +Z:
 * carpenter's claw hammer, machinist's ball-peen, workshop mallet, and club sledge.
 */
const hammer: ObjectDef = {
    id: "mechanical.hammer",
    name: "Hammer",
    category: "Mechanical",
    tags: ["hammer", "claw hammer", "ball peen", "mallet", "sledge", "tool", "workshop"],
    description: "Claw hammer, ball-peen hammer, workshop mallet, or club sledge with contoured handle, grip sleeve, and overstrike collar.",
    featured: ["style", "length", "headWidth", "headDiameter", "gripSleeve", "headFinish", "handleFinish"],
    groups: [
        { id: "form", label: "Type & Size" },
        { id: "details", label: "Handle & Head Details" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        {
            id: "style", label: "Style", type: "enum", default: "claw",
            options: ["claw", "ball_peen", "mallet", "sledge"],
            optionLabels: ["Claw hammer", "Ball-peen", "Workshop mallet", "Club sledge"],
            group: "form",
        },
        { id: "length", label: "Total length", type: "number", default: 0.33, min: 0.24, max: 0.45, unit: "m", decimals: 3, group: "form" },
        { id: "headWidth", label: "Head width", type: "number", default: 0.125, min: 0.085, max: 0.165, unit: "m", decimals: 3, group: "form" },
        { id: "headDiameter", label: "Face diameter", type: "number", default: 0.030, min: 0.022, max: 0.060, unit: "m", decimals: 3, group: "form" },
        { id: "handleThickness", label: "Handle radius", type: "number", default: 0.015, min: 0.011, max: 0.022, unit: "m", decimals: 3, group: "form" },
        { id: "gripSleeve", label: "Rubber grip sleeve", type: "bool", default: true, group: "details" },
        { id: "collarGuard", label: "Overstrike collar", type: "bool", default: true, group: "details", visibleIf: "=style != 'mallet'" },
        { id: "hangingHole", label: "Lanyard ring", type: "bool", default: false, group: "details" },
        { id: "clawCurve", label: "Claw curve", type: "number", default: 0.022, min: 0.008, max: 0.036, unit: "m", decimals: 3, group: "details", visibleIf: "=style == 'claw'" },
        { id: "headFinish", label: "Head", type: "material", default: "metal.steel", materials: ["metal", "rubber", "wood"], group: "materials" },
        { id: "handleFinish", label: "Handle", type: "material", default: "wood.ash", materials: ["wood", "plastic", "metal", "rubber"], group: "materials" },
        { id: "gripFinish", label: "Grip & collar", type: "material", default: "rubber.black", materials: ["rubber", "plastic", "leather", "metal"], group: "materials" },
        { id: "seed", label: "Seed", type: "seed", default: 101, group: "materials", variation: 0 },
    ],
    derived: {
        isClaw: "=style == 'claw'",
        isBall: "=style == 'ball_peen'",
        isMallet: "=style == 'mallet'",
        isSledge: "=style == 'sledge'",
        L: "=length",
        hr: "=handleThickness",
        headR: "=isMallet ? max(headDiameter * 0.72, 0.026) : (isSledge ? max(headDiameter * 0.65, 0.024) : headDiameter / 2)",
        headW: "=isSledge ? min(headWidth, 0.115) : headWidth",
        // Center Y axis so the lowest part of head or handle rests cleanly on y = 0
        handleHalfY: "=hr * (gripSleeve ? 0.96 : 0.90) + (gripSleeve ? 0.0025 : 0)",
        yAxis: "=max(isMallet ? headR * 1.03 : headR, handleHalfY)",
        eyeLen: "=headR * 1.45",
        zBack: "=-L / 2",
        zHead: "=L / 2 - headR * 1.05",
        handleLen: "=zHead - zBack + headR * 0.35",
        gripLen: "=handleLen * 0.46",
        // Claw & face spans along X
        faceReach: "=isClaw ? headW * 0.44 : (isBall ? headW * 0.48 : headW * 0.5)",
        clawReach: "=headW * 0.56",
    },
    rules: [
        { check: "=handleLen >= 0.16", message: "Hammer length is too short for the head size." },
        { check: "=headW >= headR * 2.4", message: "Head width must exceed head diameter." },
    ],
    regions: {
        head: { label: "Hammer head", material: "=headFinish" },
        handle: { label: "Handle", material: "=handleFinish" },
        grip: { label: "Grip & collar", material: "=gripFinish" },
        wedge: { label: "Eye wedge", material: "metal.black" },
    },
    presets: [
        { name: "Carpenter's claw hammer", values: {} },
        { name: "Machinist's ball-peen", values: { style: "ball_peen", length: 0.31, headWidth: 0.105, headDiameter: 0.028, gripSleeve: false, handleFinish: "wood.oak", headFinish: "metal.black" } },
        { name: "Rubber workshop mallet", values: { style: "mallet", length: 0.32, headWidth: 0.105, headDiameter: 0.038, headFinish: "rubber.black", handleFinish: "wood.ash", gripSleeve: false } },
        { name: "Forged club sledge", values: { style: "sledge", length: 0.28, headWidth: 0.105, headDiameter: 0.040, headFinish: "metal.black", handleFinish: "plastic.red", gripFinish: "rubber.black" } },
        { name: "Fiberglass framing hammer", values: { style: "claw", length: 0.40, headWidth: 0.145, headDiameter: 0.034, handleFinish: "plastic.red", gripFinish: "rubber.black", headFinish: "metal.steel" } },
    ],
    nodes: [
        // ===== Contoured Ergonomic Handle (-Z to zHead) =====
        {
            id: "handleProfile", type: "curve.points", output: false, smooth: 4,
            points: [
                ["=hr * 0.85", 0],
                ["=hr * 1.12", "=handleLen * 0.06"],
                ["=hr * 0.96", "=handleLen * 0.24"],
                ["=hr * 0.78", "=handleLen * 0.48"],
                ["=hr * 0.82", "=handleLen * 0.76"],
                ["=hr * 0.95", "=handleLen"],
            ],
        },
        {
            id: "handleShaft", type: "mesh.lathe", profile: "@handleProfile", cap: true, segments: 24,
            rotate: [90, 0, 0], at: [0, "=yAxis", "=zBack"], scale: [1, 1, 0.78],
            region: "handle",
        },
        {
            id: "eyeWedge", type: "mesh.box",
            size: ["=hr * 1.4", "=hr * 1.1", 0.004], radius: 0.001,
            at: [0, "=yAxis", "=zHead + headR * 0.85"],
            region: "wedge",
        },

        // ===== Rubberized Grip Sleeve & Overstrike Collar =====
        {
            id: "gripSleeveMesh", type: "mesh.cone", when: "=gripSleeve",
            bottomRadius: "=hr * 1.16", topRadius: "=hr * 0.88", height: "=gripLen", bevel: 0.003,
            rotate: [90, 0, 0], at: [0, "=yAxis", "=zBack + 0.006"], scale: [1, 1, 0.80],
            region: "grip",
        },
        {
            id: "gripRibs", type: "mesh.torus", when: "=gripSleeve", repeat: 4,
            major: "=hr * 0.95", minor: 0.002, segments: 24, sides: 8,
            rotate: [90, 0, 0], at: [0, "=yAxis", "=zBack + 0.028 + index * 0.024"], scale: [1, 0.80, 1],
            region: "grip",
        },
        {
            id: "overstrikeCollar", type: "mesh.cylinder", when: "=collarGuard && !isMallet",
            radius: "=hr * 1.08", height: 0.024, bevel: 0.002,
            rotate: [90, 0, 0], at: [0, "=yAxis", "=zHead - headR * 0.95 - 0.024"], scale: [1, 1, 0.82],
            region: "grip",
        },
        {
            id: "lanyardRing", type: "mesh.torus", when: "=hangingHole",
            major: "=hr * 0.65", minor: 0.0022, segments: 20, sides: 10,
            at: [0, "=yAxis", "=zBack - hr * 0.35"],
            region: "wedge",
        },

        // ===== Common Head Eye Block (for Claw & Ball-Peen) =====
        {
            id: "headEye", type: "mesh.box", when: "=isClaw || isBall",
            size: ["=headR * 1.85", "=headR * 1.75", "=eyeLen * 1.25"], radius: "=headR * 0.25",
            at: [0, "=yAxis", "=zHead"],
            region: "head",
        },

        // ===== 1. Claw Hammer Head (+X striking face, -X twin curved claw) =====
        {
            id: "clawNeck", type: "mesh.cone", when: "=isClaw",
            bottomRadius: "=headR * 0.72", topRadius: "=headR * 0.96", height: "=faceReach * 0.55", bevel: 0.002,
            rotate: [0, 0, -90], at: ["=headR * 0.65", "=yAxis", "=zHead"],
            region: "head",
        },
        {
            id: "clawFace", type: "mesh.cylinder", when: "=isClaw",
            radius: "=headR", height: "=faceReach * 0.38", bevel: 0.0025,
            rotate: [0, 0, -90], at: ["=headR * 0.65 + faceReach * 0.50", "=yAxis", "=zHead"],
            region: "head",
        },
        {
            id: "clawProngLeftPath", type: "path.points", output: false, when: "=isClaw", smooth: 4,
            points: [
                ["=-headR * 0.65", "=yAxis + headR * 0.38", "=zHead + headR * 0.12"],
                ["=-clawReach * 0.52", "=yAxis + headR * 0.34", "=zHead - clawCurve * 0.35"],
                ["=-clawReach", "=yAxis + headR * 0.26", "=zHead - clawCurve"],
            ],
        },
        {
            id: "clawProngLeft", type: "mesh.sweep", when: "=isClaw",
            path: "@clawProngLeftPath",
            radius: "=headR * 0.26", sides: 8,
            region: "head",
        },
        {
            id: "clawProngRightPath", type: "path.points", output: false, when: "=isClaw", smooth: 4,
            points: [
                ["=-headR * 0.65", "=yAxis - headR * 0.38", "=zHead + headR * 0.12"],
                ["=-clawReach * 0.52", "=yAxis - headR * 0.34", "=zHead - clawCurve * 0.35"],
                ["=-clawReach", "=yAxis - headR * 0.26", "=zHead - clawCurve"],
            ],
        },
        {
            id: "clawProngRight", type: "mesh.sweep", when: "=isClaw",
            path: "@clawProngRightPath",
            radius: "=headR * 0.26", sides: 8,
            region: "head",
        },
        {
            id: "clawBridge", type: "mesh.box", when: "=isClaw",
            size: ["=clawReach * 0.42", "=headR * 1.45", "=headR * 0.72"], radius: 0.003,
            at: ["=-headR * 0.78 - clawReach * 0.16", "=yAxis", "=zHead + headR * 0.08"],
            region: "head",
        },

        // ===== 2. Ball-Peen Hammer Head =====
        {
            id: "ballNeck", type: "mesh.cone", when: "=isBall",
            bottomRadius: "=headR * 0.68", topRadius: "=headR * 0.94", height: "=faceReach * 0.55", bevel: 0.002,
            rotate: [0, 0, -90], at: ["=headR * 0.65", "=yAxis", "=zHead"],
            region: "head",
        },
        {
            id: "ballFace", type: "mesh.cylinder", when: "=isBall",
            radius: "=headR * 0.96", height: "=faceReach * 0.38", bevel: 0.0025,
            rotate: [0, 0, -90], at: ["=headR * 0.65 + faceReach * 0.50", "=yAxis", "=zHead"],
            region: "head",
        },
        {
            id: "peenNeck", type: "mesh.cone", when: "=isBall",
            bottomRadius: "=headR * 0.72", topRadius: "=headR * 0.62", height: "=faceReach * 0.52", bevel: 0.002,
            rotate: [0, 0, 90], at: ["=-headR * 0.65", "=yAxis", "=zHead"],
            region: "head",
        },
        {
            id: "peenBall", type: "mesh.sphere", when: "=isBall",
            radius: "=headR * 0.72",
            at: ["=-headR * 0.65 - faceReach * 0.52", "=yAxis", "=zHead"],
            region: "head",
        },

        // ===== 3. Workshop Mallet Head =====
        {
            id: "malletHead", type: "mesh.cylinder", when: "=isMallet",
            radius: "=headR", height: "=headW", segments: 32, bevel: "=headR * 0.14",
            rotate: [0, 0, -90], at: ["=-headW / 2", "=yAxis", "=zHead"],
            region: "head",
        },
        {
            id: "malletBand", type: "mesh.cylinder", when: "=isMallet",
            radius: "=headR * 1.03", height: "=headR * 1.25", segments: 32, bevel: 0.002,
            rotate: [0, 0, -90], at: ["=-headR * 0.625", "=yAxis", "=zHead"],
            region: "grip",
        },

        // ===== 4. Club Sledge Head =====
        {
            id: "sledgeBody", type: "mesh.cylinder", when: "=isSledge",
            radius: "=headR", height: "=headW * 0.72", segments: 8, bevel: 0.004,
            rotate: [0, 0, -90], at: ["=-headW * 0.36", "=yAxis", "=zHead"],
            region: "head",
        },
        {
            id: "sledgeFacePos", type: "mesh.cone", when: "=isSledge",
            bottomRadius: "=headR * 0.98", topRadius: "=headR * 0.80", height: "=headW * 0.14", segments: 8, bevel: 0.002,
            rotate: [0, 0, -90], at: ["=headW * 0.36", "=yAxis", "=zHead"],
            region: "head",
        },
        {
            id: "sledgeFaceNeg", type: "mesh.cone", when: "=isSledge",
            bottomRadius: "=headR * 0.98", topRadius: "=headR * 0.80", height: "=headW * 0.14", segments: 8, bevel: 0.002,
            rotate: [0, 0, 90], at: ["=-headW * 0.36", "=yAxis", "=zHead"],
            region: "head",
        },
    ],
    limits: { maxSize: 0.7, minSize: 0.05, maxTriangles: 25000 },
};

export default hammer;
