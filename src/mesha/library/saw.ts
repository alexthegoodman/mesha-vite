import type { ObjectDef } from "../mesha_object";

/**
 * Workshop saw resting flat on y = 0 with handle toward -Z and blade extending toward +Z:
 * Western handsaw, brass-backed tenon/backsaw, tubular hacksaw, and woodworker's coping saw.
 */
const saw: ObjectDef = {
    id: "mechanical.saw",
    name: "Saw",
    category: "Mechanical",
    tags: ["saw", "handsaw", "hacksaw", "backsaw", "coping saw", "woodworking", "tool", "workshop"],
    description: "Handsaw, brass-backed backsaw, tubular hacksaw, or coping saw with toothed blade, hollow grip handle, and tension hardware.",
    featured: ["style", "length", "bladeHeight", "teethCount", "brassScrews", "bladeFinish", "handleFinish"],
    groups: [
        { id: "form", label: "Type & Size" },
        { id: "details", label: "Blade & Handle" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        {
            id: "style", label: "Style", type: "enum", default: "handsaw",
            options: ["handsaw", "backsaw", "hacksaw", "coping"],
            optionLabels: ["Handsaw", "Backsaw", "Hacksaw", "Coping saw"],
            group: "form",
        },
        { id: "length", label: "Total length", type: "number", default: 0.50, min: 0.30, max: 0.65, unit: "m", decimals: 3, group: "form" },
        { id: "bladeHeight", label: "Blade width", type: "number", default: 0.105, min: 0.04, max: 0.145, unit: "m", decimals: 3, group: "form" },
        { id: "teethCount", label: "Saw teeth", type: "int", default: 22, min: 10, max: 40, group: "details" },
        { id: "bladeThickness", label: "Blade gauge", type: "number", default: 0.0016, min: 0.001, max: 0.003, unit: "m", decimals: 4, group: "details" },
        { id: "handleScale", label: "Handle scale", type: "number", default: 1.0, min: 0.8, max: 1.25, group: "form" },
        { id: "brassScrews", label: "Split-nut screws", type: "bool", default: true, group: "details", visibleIf: "=style == 'handsaw' || style == 'backsaw'" },
        { id: "hangingHole", label: "Blade hang hole", type: "bool", default: true, group: "details", visibleIf: "=style == 'handsaw'" },
        { id: "tensionNut", label: "Tension wing nut", type: "bool", default: true, group: "details", visibleIf: "=style == 'hacksaw' || style == 'coping'" },
        { id: "bladeFinish", label: "Blade", type: "material", default: "metal.steel", materials: ["metal"], group: "materials" },
        { id: "handleFinish", label: "Handle", type: "material", default: "wood.walnut", materials: ["wood", "plastic", "rubber", "paint"], group: "materials" },
        { id: "frameFinish", label: "Spine / bow frame", type: "material", default: "metal.brass", materials: ["metal", "paint", "plastic"], group: "materials", visibleIf: "=style != 'handsaw'" },
        { id: "hardwareFinish", label: "Screws & pins", type: "material", default: "metal.brass", materials: ["metal"], group: "materials" },
        { id: "seed", label: "Seed", type: "seed", default: 404, group: "materials", variation: 0 },
    ],
    derived: {
        isHand: "=style == 'handsaw'",
        isBack: "=style == 'backsaw'",
        isHack: "=style == 'hacksaw'",
        isCoping: "=style == 'coping'",
        L: "=isCoping ? min(length, 0.36) : length",
        // Blade width along X (cutting edge at -X, back/frame at +X)
        heelW: "=isHand ? bladeHeight : (isBack ? bladeHeight * 0.72 : (isHack ? 0.014 : 0.008))",
        toeW: "=isHand ? bladeHeight * 0.44 : heelW",
        bowW: "=isHack ? max(bladeHeight * 0.85, 0.075) : (isCoping ? max(bladeHeight * 0.95, 0.085) : heelW)",
        // Handle & thickness along Y
        handleT: "=0.022 * handleScale",
        frameR: "=isHack ? 0.0065 : 0.0045",
        yAxis: "=isCoping ? max(handleT * 0.65, frameR) : handleT / 2 + 0.001",
        // Z split
        handleLen: "=isCoping ? 0.115 * handleScale : 0.135 * handleScale",
        zBack: "=-L / 2",
        zJoin: "=zBack + handleLen",
        zFront: "=L / 2",
        bladeLen: "=max(0.14, zFront - zJoin)",
        toothPitch: "=(bladeLen - 0.024) / teethCount",
        toothH: "=isHack || isCoping ? 0.003 : 0.0055",
        // Hollow D-handle dimensions (for handsaw, backsaw, hacksaw)
        gripW: "=0.088 * handleScale",
        gripL: "=handleLen * 0.88",
        railW: "=0.020 * handleScale",
        xCut: "=-heelW * 0.38",
    },
    rules: [
        { check: "=bladeLen >= 0.14", message: "Saw length is too short for the handle." },
        { check: "=heelW >= 0.006", message: "Blade width is too narrow." },
    ],
    regions: {
        blade: { label: "Blade", material: "=bladeFinish" },
        handle: { label: "Handle", material: "=handleFinish" },
        frame: { label: "Spine / bow frame", material: "=frameFinish" },
        hardware: { label: "Screws & pins", material: "=hardwareFinish" },
    },
    presets: [
        { name: "Classic walnut handsaw", values: {} },
        { name: "Brass-backed tenon saw", values: { style: "backsaw", length: 0.38, bladeHeight: 0.095, frameFinish: "metal.brass", handleFinish: "wood.cherry" } },
        { name: "Tubular steel hacksaw", values: { style: "hacksaw", length: 0.44, bladeHeight: 0.10, teethCount: 28, frameFinish: "paint.navy", handleFinish: "rubber.black", hardwareFinish: "metal.chrome" } },
        { name: "Woodworker's coping saw", values: { style: "coping", length: 0.32, bladeHeight: 0.11, teethCount: 20, frameFinish: "metal.chrome", handleFinish: "wood.oak", hardwareFinish: "metal.brass" } },
        { name: "Contractor polymer saw", values: { style: "handsaw", length: 0.52, brassScrews: false, handleFinish: "plastic.red", bladeFinish: "metal.black" } },
    ],
    nodes: [
        // ===== 1. Saw Blade (Handsaw & Backsaw) =====
        {
            id: "handBladeOutline", type: "curve.points", output: false,
            when: "=isHand || isBack",
            points: [
                ["=xCut", "=zJoin - 0.028"],
                ["=xCut + heelW", "=zJoin - 0.028"],
                ["=xCut + toeW", "=zFront"],
                ["=xCut", "=zFront"],
            ],
        },
        {
            id: "hangHoleCurve", type: "curve.circle", output: false,
            when: "=isHand && hangingHole",
            radius: 0.0055, segments: 14,
            center: ["=xCut + toeW * 0.55", "=zFront - 0.022"],
        },
        {
            id: "handBladeMeshWithHole", type: "mesh.extrude", when: "=isHand && hangingHole",
            outline: "@handBladeOutline",
            holes: ["@hangHoleCurve"],
            height: "=bladeThickness",
            at: [0, "=yAxis - bladeThickness / 2", 0],
            region: "blade",
        },
        {
            id: "handBladeMeshPlain", type: "mesh.extrude", when: "=(isHand && !hangingHole) || isBack",
            outline: "@handBladeOutline",
            height: "=bladeThickness",
            at: [0, "=yAxis - bladeThickness / 2", 0],
            region: "blade",
        },
        {
            id: "backsawSpine", type: "mesh.box", when: "=isBack",
            size: [0.012, "=bladeThickness * 4.2", "=bladeLen + 0.012"], radius: 0.0015,
            at: ["=xCut + heelW - 0.003", "=yAxis", "=zJoin + bladeLen / 2 - 0.006"],
            region: "frame",
        },

        // ===== 2. Narrow Blade (Hacksaw & Coping Saw) =====
        {
            id: "narrowBlade", type: "mesh.box", when: "=isHack || isCoping",
            size: ["=heelW", "=bladeThickness", "=bladeLen - 0.036"], radius: 0.0002,
            at: ["=isHack ? xCut + heelW * 0.5 : 0", "=yAxis", "=zJoin + (bladeLen - 0.016) / 2"],
            region: "blade",
        },

        // ===== 3. Saw Teeth along Cutting Edge =====
        {
            id: "sawTeeth", type: "mesh.cone", repeat: "=teethCount",
            bottomRadius: "=min(toothPitch * 0.45, 0.005)", topRadius: 0.0003,
            height: "=toothH", segments: 4,
            rotate: [0, 0, 90],
            at: [
                "=isCoping ? -heelW * 0.5 : xCut",
                "=yAxis",
                "=zJoin + 0.012 + index * toothPitch",
            ],
            scale: [1, 1, "=bladeThickness / min(toothPitch * 0.45, 0.005) * 0.6"],
            region: "blade",
        },

        // ===== 4. Hollow D-Handle (Handsaw, Backsaw, Hacksaw) =====
        {
            id: "handleNose", type: "mesh.box", when: "=!isCoping",
            size: ["=gripW", "=handleT", "=railW * 1.15"], radius: "=handleT * 0.35",
            at: ["=xCut + heelW * 0.48", "=yAxis", "=zJoin - railW * 0.55"],
            region: "handle",
        },
        {
            id: "handleButt", type: "mesh.box", when: "=!isCoping",
            size: ["=gripW * 0.92", "=handleT", "=railW * 1.25"], radius: "=handleT * 0.38",
            at: ["=xCut + heelW * 0.48", "=yAxis", "=zBack + railW * 0.62"],
            region: "handle",
        },
        {
            id: "handleGripBar", type: "mesh.box", when: "=!isCoping",
            size: ["=railW * 1.05", "=handleT", "=gripL"], radius: "=handleT * 0.36",
            at: ["=xCut + heelW * 0.48 - gripW * 0.38", "=yAxis", "=zBack + gripL * 0.5"],
            region: "handle",
        },
        {
            id: "handleBackBar", type: "mesh.box", when: "=!isCoping",
            size: ["=railW * 0.88", "=handleT * 0.88", "=gripL"], radius: "=handleT * 0.32",
            at: ["=xCut + heelW * 0.48 + gripW * 0.38", "=yAxis", "=zBack + gripL * 0.5"],
            region: "handle",
        },
        {
            id: "handleScrews", type: "mesh.cylinder", when: "=(isHand || isBack) && brassScrews", repeat: 3,
            radius: 0.0055, height: "=handleT + 0.002", segments: 16, bevel: 0.001,
            at: [
                "=xCut + heelW * 0.48 + (index - 1) * 0.018",
                "=yAxis - (handleT + 0.002) / 2",
                "=zJoin - railW * 0.55",
            ],
            region: "hardware",
        },

        // ===== 5. Hacksaw Tubular Bow Frame =====
        {
            id: "hacksawBowPath", type: "path.points", output: false, when: "=isHack",
            fillet: 0.018,
            filletSegments: 6,
            points: [
                ["=xCut + heelW * 0.5", "=yAxis", "=zJoin - 0.01"],
                ["=xCut + bowW", "=yAxis", "=zJoin + 0.01"],
                ["=xCut + bowW", "=yAxis", "=zFront - 0.006"],
                ["=xCut + heelW * 0.5", "=yAxis", "=zFront - 0.006"],
            ],
        },
        {
            id: "hacksawBow", type: "mesh.sweep", when: "=isHack",
            path: "@hacksawBowPath",
            radius: "=frameR", sides: 14,
            region: "frame",
        },
        {
            id: "hacksawTensionPin", type: "mesh.cylinder", when: "=isHack",
            radius: 0.004, height: 0.024, segments: 12,
            rotate: [90, 0, 0], at: ["=xCut + heelW * 0.5", "=yAxis", "=zFront - 0.018"],
            region: "hardware",
        },
        {
            id: "hacksawWingNut", type: "mesh.box", when: "=isHack && tensionNut",
            size: [0.022, 0.005, 0.008], radius: 0.002,
            at: ["=xCut + heelW * 0.5", "=yAxis", "=zFront + 0.002"],
            region: "hardware",
        },

        // ===== 6. Coping Saw Turned Handle & C-Frame =====
        {
            id: "copingHandleProfile", type: "curve.points", output: false, smooth: 4, when: "=isCoping",
            points: [
                [0.009, 0],
                [0.014, "=handleLen * 0.22"],
                [0.011, "=handleLen * 0.65"],
                [0.013, "=handleLen * 0.88"],
                [0.009, "=handleLen"],
            ],
        },
        {
            id: "copingHandle", type: "mesh.lathe", when: "=isCoping",
            profile: "@copingHandleProfile", cap: true, segments: 20,
            rotate: [90, 0, 0], at: [0, "=yAxis", "=zBack"],
            region: "handle",
        },
        {
            id: "copingFerrule", type: "mesh.cylinder", when: "=isCoping",
            radius: 0.010, height: 0.014, segments: 16, bevel: 0.0015,
            rotate: [90, 0, 0], at: [0, "=yAxis", "=zJoin - 0.010"],
            region: "hardware",
        },
        {
            id: "copingFramePath", type: "path.points", output: false, when: "=isCoping",
            fillet: 0.016,
            filletSegments: 6,
            points: [
                [0, "=yAxis", "=zJoin"],
                ["=bowW", "=yAxis", "=zJoin + 0.012"],
                ["=bowW", "=yAxis", "=zFront - 0.008"],
                [0, "=yAxis", "=zFront - 0.008"],
            ],
        },
        {
            id: "copingFrame", type: "mesh.sweep", when: "=isCoping",
            path: "@copingFramePath",
            radius: "=frameR", sides: 12,
            region: "frame",
        },
        {
            id: "copingPin", type: "mesh.cylinder", when: "=isCoping && tensionNut",
            radius: 0.0035, height: 0.022, segments: 12,
            rotate: [90, 0, 0], at: [0, "=yAxis", "=zFront - 0.018"],
            region: "hardware",
        },
    ],
    limits: { maxSize: 0.85, minSize: 0.05, maxTriangles: 25000 },
};

export default saw;
