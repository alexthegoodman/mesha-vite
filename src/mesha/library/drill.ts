import type { ObjectDef } from "../mesha_object";

/**
 * Cordless power drill, impact driver, and hammer drill standing upright on y = 0,
 * chuck pointing toward +Z.
 */
const drill: ObjectDef = {
    id: "mechanical.drill",
    name: "Power Drill",
    category: "Mechanical",
    tags: ["drill", "cordless drill", "impact driver", "hammer drill", "power tool", "workshop"],
    description: "Cordless drill/driver, impact driver, or hammer drill with battery pack, trigger, 3-jaw chuck, optional bit, and LED work light.",
    featured: ["style", "length", "height", "hasBattery", "batterySize", "hasBit", "bitType", "bodyFinish"],
    groups: [
        { id: "form", label: "Type & Size" },
        { id: "chuck", label: "Chuck & Bit" },
        { id: "details", label: "Battery & Features" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        {
            id: "style", label: "Style", type: "enum", default: "cordless",
            options: ["cordless", "impact", "hammer_drill"],
            optionLabels: ["Cordless drill", "Impact driver", "Hammer drill"],
            group: "form",
        },
        { id: "length", label: "Body length", type: "number", default: 0.21, min: 0.14, max: 0.30, unit: "m", decimals: 3, group: "form" },
        { id: "height", label: "Total height", type: "number", default: 0.23, min: 0.18, max: 0.29, unit: "m", decimals: 3, group: "form" },
        { id: "gripAngle", label: "Grip rake", type: "number", default: 16, min: 10, max: 25, unit: "°", group: "form" },
        { id: "chuckOpen", label: "Chuck jaw open", type: "number", default: 0.2, min: 0, max: 1, group: "chuck", visibleIf: "=style != 'impact'" },
        { id: "hasBit", label: "Install bit", type: "bool", default: true, group: "chuck" },
        {
            id: "bitType", label: "Bit type", type: "enum", default: "twist",
            options: ["twist", "spade", "phillips"],
            optionLabels: ["Twist drill", "Spade bit", "Phillips driver"],
            group: "chuck", visibleIf: "=hasBit",
        },
        { id: "bitLength", label: "Bit length", type: "number", default: 0.075, min: 0.035, max: 0.14, unit: "m", decimals: 3, group: "chuck", visibleIf: "=hasBit" },
        { id: "hasBattery", label: "Battery pack", type: "bool", default: true, group: "details" },
        {
            id: "batterySize", label: "Battery pack", type: "enum", default: "extended",
            options: ["compact", "extended"],
            optionLabels: ["Compact", "Extended"],
            group: "details", visibleIf: "=hasBattery",
        },
        { id: "workLight", label: "LED work light", type: "bool", default: true, group: "details" },
        { id: "beltClip", label: "Belt clip", type: "bool", default: false, group: "details" },
        { id: "bodyFinish", label: "Housing", type: "material", default: "paint.terracotta", materials: ["paint", "plastic", "metal"], group: "materials" },
        { id: "gripFinish", label: "Rubber grip", type: "material", default: "rubber.black", materials: ["rubber", "plastic"], group: "materials" },
        { id: "metalFinish", label: "Chuck & metal", type: "material", default: "metal.black", materials: ["metal"], group: "materials" },
        { id: "glowFinish", label: "LED light", type: "material", default: "glow.white", materials: ["glow"], group: "materials", visibleIf: "=workLight" },
        { id: "seed", label: "Seed", type: "seed", default: 303, group: "materials", variation: 0 },
    ],
    derived: {
        isCordless: "=style == 'cordless'",
        isImpact: "=style == 'impact'",
        isHammer: "=style == 'hammer_drill'",
        L: "=isImpact ? min(length, 0.175) : (isHammer ? max(length, 0.23) : length)",
        H: "=height",
        motorR: "=isImpact ? 0.028 : (isHammer ? 0.036 : 0.031)",
        batH: "=hasBattery ? (batterySize == 'extended' ? 0.056 : 0.036) : 0.014",
        batW: "=0.076",
        batL: "=0.114",
        motorY: "=H - motorR",
        gripH: "=max(0.08, motorY - batH)",
        gripRad: "=rad(gripAngle)",
        gripDz: "=tan(gripRad) * gripH * 0.5",
        gripCenterY: "=batH + gripH * 0.48",
        gripCenterZ: "=-L * 0.10",
        // Motor barrel extends along Z
        barrelLen: "=L * 0.64",
        zRear: "=gripCenterZ + gripDz - barrelLen * 0.45",
        zBarrelFront: "=zRear + barrelLen",
        chuckLen: "=isImpact ? 0.026 : L * 0.24",
        zChuckTip: "=zBarrelFront + chuckLen",
        jawOffset: "=0.004 + chuckOpen * 0.0055",
    },
    rules: [
        { check: "=H >= batH + motorR * 2 + 0.07", message: "Drill height is too short for the battery and motor." },
        { check: "=L >= 0.12", message: "Drill body length is too short." },
    ],
    regions: {
        body: { label: "Housing", material: "=bodyFinish" },
        grip: { label: "Rubber grip", material: "=gripFinish" },
        metal: { label: "Chuck & metal", material: "=metalFinish" },
        dark: { label: "Vents & trigger", material: "plastic.black" },
        glow: { label: "LED light", material: "=glowFinish" },
    },
    presets: [
        { name: "Contractor yellow/orange", values: {} },
        { name: "Compact teal impact", values: { style: "impact", length: 0.155, height: 0.205, batterySize: "compact", bodyFinish: "paint.sage", bitType: "phillips", bitLength: 0.05 } },
        { name: "Heavy hammer drill", values: { style: "hammer_drill", length: 0.26, height: 0.25, bodyFinish: "plastic.red", metalFinish: "metal.steel", bitLength: 0.11 } },
        { name: "Matte black pro", values: { style: "cordless", bodyFinish: "plastic.black", gripFinish: "rubber.black", metalFinish: "metal.black", glowFinish: "glow.cyan" } },
        { name: "Industrial brushed steel", values: { style: "cordless", bodyFinish: "metal.steel", metalFinish: "metal.chrome", beltClip: true } },
    ],
    nodes: [
        // ===== Base / Battery Pack resting on y = 0 =====
        {
            id: "batBumper", type: "mesh.box", when: "=hasBattery",
            size: ["=batW", 0.008, "=batL"], radius: 0.003,
            at: [0, 0.004, "=gripCenterZ - gripDz * 0.35 + 0.012"],
            region: "grip",
        },
        {
            id: "batBody", type: "mesh.box", when: "=hasBattery",
            size: ["=batW * 0.96", "=batH - 0.006", "=batL * 0.96"], radius: 0.005,
            at: [0, "=0.006 + (batH - 0.006) / 2", "=gripCenterZ - gripDz * 0.35 + 0.012"],
            region: "dark",
        },
        {
            id: "batLatches", type: "mesh.box", when: "=hasBattery", repeat: 2,
            size: [0.006, 0.012, 0.022], radius: 0.002,
            at: ["=(index * 2 - 1) * (batW * 0.49)", "=batH * 0.72", "=gripCenterZ - gripDz * 0.35 + 0.012"],
            region: "body",
        },
        {
            id: "gripFoot", type: "mesh.box", when: "=!hasBattery",
            size: [0.044, "=batH", 0.068], radius: 0.005,
            at: [0, "=batH / 2", "=gripCenterZ - gripDz * 0.45"],
            region: "grip",
        },
        {
            id: "beltClipMesh", type: "mesh.box", when: "=beltClip",
            size: [0.004, 0.036, 0.018], radius: 0.0015,
            at: ["=batW * 0.52", "=batH * 0.65", "=gripCenterZ - 0.015"],
            region: "metal",
        },

        // ===== Pistol Grip, Trigger & LED Work Light =====
        {
            id: "gripCore", type: "mesh.box",
            size: [0.034, "=gripH + 0.02", 0.046], radius: 0.014,
            rotate: ["=gripAngle", 0, 0], at: [0, "=gripCenterY", "=gripCenterZ"],
            region: "body",
        },
        {
            id: "gripOvermold", type: "mesh.box",
            size: [0.037, "=gripH * 0.78", 0.049], radius: 0.015,
            rotate: ["=gripAngle", 0, 0], at: [0, "=gripCenterY - 0.004", "=gripCenterZ - 0.002"],
            region: "grip",
        },
        {
            id: "triggerButton", type: "mesh.box",
            size: [0.014, 0.024, 0.020], radius: 0.004,
            rotate: ["=gripAngle", 0, 0], at: [0, "=motorY - motorR - 0.016", "=gripCenterZ + gripDz * 0.42 + 0.026"],
            region: "dark",
        },
        {
            id: "fwdRevSwitch", type: "mesh.cylinder",
            radius: 0.0045, height: 0.044, segments: 12, bevel: 0.001,
            rotate: [0, 0, 90], at: [0.022, "=motorY - motorR - 0.004", "=gripCenterZ + gripDz * 0.45 + 0.014"],
            region: "dark",
        },
        {
            id: "workLightHousing", type: "mesh.box", when: "=workLight",
            size: [0.018, 0.012, 0.016], radius: 0.003,
            at: [0, "=batH + 0.010", "=gripCenterZ - gripDz * 0.35 + batL * 0.42"],
            region: "dark",
        },
        {
            id: "workLightLens", type: "mesh.box", when: "=workLight",
            size: [0.013, 0.008, 0.004], radius: 0.001,
            at: [0, "=batH + 0.011", "=gripCenterZ - gripDz * 0.35 + batL * 0.42 + 0.008"],
            region: "glow",
        },

        // ===== Motor Housing & Cooling Vents =====
        {
            id: "motorBody", type: "mesh.cylinder",
            radius: "=motorR", height: "=barrelLen", segments: 28, bevel: 0.006,
            rotate: [90, 0, 0], at: [0, "=motorY", "=zRear"],
            region: "body",
        },
        {
            id: "rearCap", type: "mesh.cylinder",
            radius: "=motorR * 0.94", height: 0.014, segments: 24, bevel: 0.004,
            rotate: [90, 0, 0], at: [0, "=motorY", "=zRear - 0.006"],
            region: "grip",
        },
        {
            id: "ventSlots", type: "mesh.box", repeat: 4,
            size: ["=motorR * 2.06", 0.0035, 0.006], radius: 0.001,
            at: [0, "=motorY", "=zRear + 0.018 + index * 0.010"],
            region: "dark",
        },
        {
            id: "gearboxCollar", type: "mesh.cylinder",
            radius: "=motorR * 0.88", height: 0.022, segments: 24, bevel: 0.002,
            rotate: [90, 0, 0], at: [0, "=motorY", "=zBarrelFront - 0.018"],
            region: "dark",
        },

        // ===== Clutch Ring & 3-Jaw Chuck (Cordless & Hammer Drill) =====
        {
            id: "clutchRing", type: "mesh.cylinder", when: "=!isImpact",
            radius: "=motorR * 0.84", height: 0.016, segments: 18, bevel: 0.002,
            rotate: [90, 0, 0], at: [0, "=motorY", "=zBarrelFront"],
            region: "metal",
        },
        {
            id: "chuckSleeve", type: "mesh.cone", when: "=!isImpact",
            bottomRadius: "=motorR * 0.78", topRadius: "=motorR * 0.64", height: "=chuckLen", segments: 24, bevel: 0.002,
            rotate: [90, 0, 0], at: [0, "=motorY", "=zBarrelFront + 0.014"],
            region: "metal",
        },
        {
            id: "chuckJaws", type: "mesh.cone", when: "=!isImpact", repeat: 3,
            bottomRadius: 0.0045, topRadius: 0.002, height: 0.016, segments: 8,
            rotate: [90, 0, 0],
            at: [
                "=cos(index * 2.0944) * jawOffset",
                "=motorY + sin(index * 2.0944) * jawOffset",
                "=zBarrelFront + chuckLen + 0.006",
            ],
            region: "metal",
        },

        // ===== Impact Driver Hex Collet =====
        {
            id: "impactAnvil", type: "mesh.cylinder", when: "=isImpact",
            radius: "=motorR * 0.68", height: 0.018, segments: 16, bevel: 0.003,
            rotate: [90, 0, 0], at: [0, "=motorY", "=zBarrelFront"],
            region: "metal",
        },
        {
            id: "impactCollet", type: "mesh.cylinder", when: "=isImpact",
            radius: "=motorR * 0.48", height: 0.018, segments: 6, bevel: 0.002,
            rotate: [90, 0, 0], at: [0, "=motorY", "=zBarrelFront + 0.014"],
            region: "body",
        },

        // ===== Hammer Drill Auxiliary Handle & Depth Rod =====
        {
            id: "auxCollar", type: "mesh.cylinder", when: "=isHammer",
            radius: "=motorR * 0.96", height: 0.018, segments: 24, bevel: 0.002,
            rotate: [90, 0, 0], at: [0, "=motorY", "=zBarrelFront - 0.012"],
            region: "dark",
        },
        {
            id: "auxHandle", type: "mesh.cylinder", when: "=isHammer",
            radius: 0.013, height: 0.11, segments: 16, bevel: 0.004,
            rotate: [0, 0, 90], at: ["=-0.028", "=motorY", "=zBarrelFront - 0.003"],
            region: "grip",
        },
        {
            id: "depthRod", type: "mesh.cylinder", when: "=isHammer",
            radius: 0.0028, height: 0.14, segments: 10, bevel: 0.001,
            rotate: [90, 0, 0], at: [0.026, "=motorY + 0.024", "=zBarrelFront - 0.04"],
            region: "metal",
        },

        // ===== Installed Bit =====
        {
            id: "bitShank", type: "mesh.cylinder", when: "=hasBit",
            radius: "=bitType == 'phillips' ? 0.0036 : 0.0042", height: "=bitLength", segments: "=bitType == 'phillips' ? 6 : 16", bevel: 0.0008,
            rotate: [90, 0, 0], at: [0, "=motorY", "=zChuckTip"],
            region: "metal",
        },
        {
            id: "twistTip", type: "mesh.cone", when: "=hasBit && bitType == 'twist'",
            bottomRadius: 0.0042, topRadius: 0.0004, height: 0.009, segments: 12,
            rotate: [90, 0, 0], at: [0, "=motorY", "=zChuckTip + bitLength"],
            region: "metal",
        },
        {
            id: "spadePaddle", type: "mesh.box", when: "=hasBit && bitType == 'spade'",
            size: [0.019, 0.0025, 0.024], radius: 0.0008,
            at: [0, "=motorY", "=zChuckTip + bitLength - 0.008"],
            region: "metal",
        },
        {
            id: "phillipsTip", type: "mesh.cone", when: "=hasBit && bitType == 'phillips'",
            bottomRadius: 0.0035, topRadius: 0.001, height: 0.010, segments: 4,
            rotate: [90, 0, 0], at: [0, "=motorY", "=zChuckTip + bitLength"],
            region: "metal",
        },
    ],
    limits: { maxSize: 0.55, minSize: 0.08, maxTriangles: 25000 },
};

export default drill;
