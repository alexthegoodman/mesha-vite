import type { ObjectDef } from "../mesha_object";

/**
 * Kitchen kettle (electric jug, gooseneck pour-over, or stovetop whistling kettle):
 * hollow lathed body with real wall thickness, spout, handle, lid with knob/button,
 * optional water gauge, and 360° power base. Spout points +X, handle on -X, controls +Z.
 */
const kettle: ObjectDef = {
    id: "household.kettle",
    name: "Kettle",
    category: "Household",
    tags: ["kettle", "tea kettle", "electric kettle", "gooseneck", "pour over", "stovetop", "kitchen", "appliance"],
    description: "Electric, gooseneck pour-over, or stovetop whistling kettle with hollow body, spout, handle, and lid.",
    featured: ["style", "diameter", "height", "powerBase", "lidOpen", "bodyFinish", "handleFinish"],
    groups: [
        { id: "form", label: "Style & Size" },
        { id: "details", label: "Spout, Lid & Base" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "electric", options: ["electric", "gooseneck", "stovetop"], optionLabels: ["Electric jug", "Gooseneck pour-over", "Stovetop whistling"], group: "form" },
        { id: "diameter", label: "Base diameter", type: "number", default: 0.16, min: 0.11, max: 0.24, unit: "m", decimals: 3, group: "form" },
        { id: "height", label: "Body height", type: "number", default: 0.21, min: 0.12, max: 0.28, unit: "m", decimals: 3, group: "form" },
        { id: "taper", label: "Top taper", type: "number", default: 0.78, min: 0.5, max: 0.96, group: "form", description: "Top radius relative to base radius." },
        { id: "wall", label: "Wall thickness", type: "number", default: 0.0035, min: 0.002, max: 0.008, unit: "m", decimals: 4, group: "form" },
        { id: "powerBase", label: "Power base", type: "bool", default: true, group: "details", visibleIf: "=style != 'stovetop'" },
        { id: "powerOn", label: "Power LED on", type: "bool", default: true, group: "details", visibleIf: "=style != 'stovetop' && powerBase" },
        { id: "waterWindow", label: "Water level window", type: "bool", default: true, group: "details", visibleIf: "=style == 'electric'" },
        { id: "lidOpen", label: "Lid open", type: "number", default: 0, min: 0, max: 75, unit: "°", group: "details" },
        { id: "spoutLength", label: "Spout reach", type: "number", default: 0.085, min: 0.04, max: 0.14, unit: "m", decimals: 3, group: "details", visibleIf: "=style != 'electric'" },
        { id: "whistleCap", label: "Whistle cap", type: "bool", default: true, group: "details", visibleIf: "=style == 'stovetop'" },
        { id: "bodyFinish", label: "Body", type: "material", default: "metal.steel", materials: ["metal", "paint", "ceramic", "glass"], group: "materials" },
        { id: "trimFinish", label: "Trim & lid", type: "material", default: "metal.chrome", materials: ["metal", "plastic"], group: "materials" },
        { id: "handleFinish", label: "Handle & knob", type: "material", default: "plastic.black", materials: ["plastic", "wood", "rubber"], group: "materials" },
        { id: "seed", label: "Seed", type: "seed", default: 31, group: "materials", variation: 0 },
    ],
    derived: {
        isElectric: "=style == 'electric'",
        isGooseneck: "=style == 'gooseneck'",
        isStovetop: "=style == 'stovetop'",
        hasBase: "=!isStovetop && powerBase",
        baseFootH: "=hasBase ? 0.004 : 0",
        baseH: "=hasBase ? 0.018 : 0",
        y0: "=baseFootH + baseH",
        R: "=diameter / 2",
        rTop: "=R * taper",
        rMid: "=isStovetop ? R * 0.96 : lerp(R, rTop, 0.42)",
        bodyH: "=isStovetop ? min(height, diameter * 0.92) : height",
        handleR: "=min(0.011, R * 0.14)",
        handleReach: "=R * 0.68",
        // Lid pivot at -X rim
        lidPivotX: "=-rTop + wall",
        lidPivotY: "=y0 + bodyH",
        lidRad: "=rad(lidOpen)",
        cosL: "=cos(lidRad)",
        sinL: "=sin(lidRad)",
        // Gooseneck spout curve coordinates
        neckStartX: "=R * 0.85",
        neckStartY: "=y0 + bodyH * 0.24",
        neckTipX: "=R + spoutLength",
        neckTipY: "=y0 + bodyH * 0.98",
        // Stovetop spout coordinates
        stoveSpoutX: "=lerp(R, rTop, 0.52)",
        stoveSpoutY: "=y0 + bodyH * 0.55",
    },
    rules: [
        { check: "=rTop >= wall * 3 + 0.025", message: "Top opening is too narrow for the wall thickness." },
        { check: "=bodyH >= 0.08", message: "Kettle body is too short." },
    ],
    regions: {
        body: { label: "Body", material: "=bodyFinish" },
        trim: { label: "Trim & lid", material: "=trimFinish" },
        handle: { label: "Handle & knob", material: "=handleFinish" },
        window: { label: "Water window", material: "glass.clear" },
        dark: { label: "Feet & seals", material: "rubber.black" },
        led: { label: "Power LED", material: "=powerOn ? 'glow.amber' : 'metal.black'" },
    },
    presets: [
        { name: "Brushed steel electric", values: {} },
        { name: "Matte black gooseneck", values: { style: "gooseneck", diameter: 0.145, height: 0.18, taper: 0.72, spoutLength: 0.105, bodyFinish: "paint.black", trimFinish: "metal.black", handleFinish: "wood.walnut" } },
        { name: "Retro copper stovetop", values: { style: "stovetop", diameter: 0.2, height: 0.165, taper: 0.58, spoutLength: 0.075, bodyFinish: "metal.copper", trimFinish: "metal.brass", handleFinish: "wood.cherry" } },
        { name: "Sage electric", values: { style: "electric", diameter: 0.165, height: 0.22, taper: 0.75, bodyFinish: "paint.sage", trimFinish: "metal.chrome", handleFinish: "plastic.white" } },
        { name: "Glass & steel electric", values: { style: "electric", diameter: 0.155, height: 0.215, taper: 0.86, bodyFinish: "glass.clear", trimFinish: "metal.steel", handleFinish: "plastic.black", waterWindow: false } },
    ],
    nodes: [
        // Optional 360° power base resting on y = 0
        {
            id: "baseFeet", type: "mesh.cylinder", when: "=hasBase", repeat: 4,
            radius: 0.008, height: "=baseFootH", bevel: 0.001,
            at: ["=cos(rad(index * 90 + 45)) * R * 0.82", 0, "=sin(rad(index * 90 + 45)) * R * 0.82"],
            region: "dark",
        },
        {
            id: "powerBaseDisc", type: "mesh.cylinder", when: "=hasBase",
            radius: "=R * 1.06", height: "=baseH", bevel: 0.003,
            at: [0, "=baseFootH", 0], region: "handle",
        },
        {
            id: "baseTrimRing", type: "mesh.cylinder", when: "=hasBase",
            radius: "=R * 1.07", height: 0.003,
            at: [0, "=baseFootH + baseH * 0.65", 0], region: "trim",
        },
        {
            id: "powerSwitch", type: "mesh.box", when: "=hasBase",
            size: [0.016, 0.007, 0.012], radius: 0.002,
            at: [0, "=baseFootH + baseH * 0.5", "=R * 1.06"], region: "trim",
        },
        {
            id: "powerLed", type: "mesh.cylinder", when: "=hasBase",
            radius: 0.0028, height: 0.004, rotate: [90, 0, 0],
            at: ["=0.022", "=baseFootH + baseH * 0.5", "=R * 1.055"], region: "led",
        },

        // Hollow lathed kettle body with real wall thickness
        {
            id: "bodyProfile", type: "curve.points", output: false, smooth: 0,
            points: [
                [0, "=y0"],
                ["=R * 0.94", "=y0"],
                ["=R", "=y0 + 0.008"],
                ["=rMid", "=y0 + bodyH * 0.48"],
                ["=rTop", "=y0 + bodyH - 0.005"],
                ["=rTop + 0.003", "=y0 + bodyH"],
                ["=rTop - wall * 0.4", "=y0 + bodyH"],
                ["=rTop - wall", "=y0 + bodyH - 0.006"],
                ["=rMid - wall", "=y0 + bodyH * 0.48"],
                ["=R - wall", "=y0 + wall + 0.006"],
                [0, "=y0 + wall"],
            ],
        },
        { id: "kettleBody", type: "mesh.lathe", profile: "@bodyProfile", segments: 64, smoothAngle: 55, region: "body" },
        // Bottom exterior collar ring (lathed so it never fills the interior floor)
        {
            id: "bottomCollarProfile", type: "curve.points", output: false, smooth: 0,
            points: [
                ["=R * 0.96", "=y0"],
                ["=R * 1.01", "=y0"],
                ["=R * 1.01", "=y0 + 0.012"],
                ["=R - 0.001", "=y0 + 0.012"],
            ],
        },
        { id: "bottomCollar", type: "mesh.lathe", profile: "@bottomCollarProfile", segments: 64, region: "trim" },

        // Articulated lid (pivots around [lidPivotX, lidPivotY, 0] in XY plane)
        {
            id: "lidDisc", type: "mesh.cylinder",
            radius: "=rTop - wall * 0.6", height: 0.01, bevel: 0.003,
            rotate: [0, 0, "=lidOpen"],
            at: ["=lidPivotX + (rTop - wall) * cosL - 0.002 * sinL", "=lidPivotY + (rTop - wall) * sinL + 0.002 * cosL", 0],
            region: "trim",
        },
        {
            id: "lidKnobStem", type: "mesh.cylinder",
            radius: 0.007, height: 0.012,
            rotate: [0, 0, "=lidOpen"],
            at: ["=lidPivotX + (rTop - wall) * cosL - 0.012 * sinL", "=lidPivotY + (rTop - wall) * sinL + 0.012 * cosL", 0],
            region: "trim",
        },
        {
            id: "lidKnob", type: "mesh.cylinder",
            radius: "=isElectric ? 0.016 : 0.019", height: "=isElectric ? 0.007 : 0.016", bevel: 0.004,
            rotate: [0, 0, "=lidOpen"],
            at: ["=lidPivotX + (rTop - wall) * cosL - 0.021 * sinL", "=lidPivotY + (rTop - wall) * sinL + 0.021 * cosL", 0],
            region: "handle",
        },

        // Water level window on +Z front (electric style)
        {
            id: "waterFrame", type: "mesh.box", when: "=isElectric && waterWindow",
            size: [0.022, "=bodyH * 0.58", 0.01], radius: 0.004,
            at: [0, "=y0 + bodyH * 0.48", "=lerp(R, rTop, 0.48) - 0.002"], region: "trim",
        },
        {
            id: "waterPane", type: "mesh.box", when: "=isElectric && waterWindow",
            size: [0.013, "=bodyH * 0.52", 0.008], radius: 0.002,
            at: [0, "=y0 + bodyH * 0.48", "=lerp(R, rTop, 0.48) + 0.001"], region: "window",
        },

        // Spout (style-specific, pointing +X)
        // 1. Electric pouring lip
        {
            id: "electricSpout", type: "mesh.cone", when: "=isElectric",
            bottomRadius: 0.018, topRadius: 0.009, height: 0.036, bevel: 0.002,
            rotate: [0, 0, -52],
            at: ["=rTop - 0.006", "=y0 + bodyH * 0.84", 0],
            region: "trim",
        },
        // 2. Gooseneck S-curve spout
        {
            id: "gooseneckPath", type: "path.points", when: "=isGooseneck", output: false,
            fillet: 0.022, filletSegments: 10,
            points: [
                ["=neckStartX - 0.008", "=neckStartY", 0],
                ["=R + spoutLength * 0.45", "=neckStartY + 0.015", 0],
                ["=R + spoutLength * 0.65", "=neckTipY - 0.02", 0],
                ["=neckTipX", "=neckTipY", 0],
            ],
        },
        { id: "gooseneckSpout", type: "mesh.sweep", when: "=isGooseneck", path: "@gooseneckPath", radius: 0.0085, sides: 16, taper: 0.72, region: "body" },
        // 3. Stovetop conical spout + optional whistle cap
        {
            id: "stovetopSpout", type: "mesh.cone", when: "=isStovetop",
            bottomRadius: 0.024, topRadius: 0.011, height: "=spoutLength + 0.025", bevel: 0.002,
            rotate: [0, 0, -50],
            at: ["=stoveSpoutX - 0.006", "=stoveSpoutY", 0],
            region: "body",
        },
        {
            id: "whistleCapMesh", type: "mesh.cylinder", when: "=isStovetop && whistleCap",
            radius: 0.013, height: 0.012, bevel: 0.003,
            rotate: [0, 0, -50],
            at: ["=stoveSpoutX + (spoutLength + 0.016) * 0.766", "=stoveSpoutY + (spoutLength + 0.016) * 0.643", 0],
            region: "trim",
        },

        // Handle on -X (all styles) or arched bail handle on stovetop
        {
            id: "sideHandlePath", type: "path.points", when: "=!isStovetop", output: false,
            fillet: 0.018, filletSegments: 8,
            points: [
                ["=-rTop + 0.008", "=y0 + bodyH * 0.84", 0],
                ["=-R - handleReach", "=y0 + bodyH * 0.82", 0],
                ["=-R - handleReach * 0.92", "=y0 + bodyH * 0.25", 0],
                ["=-R + 0.008", "=y0 + bodyH * 0.23", 0],
            ],
        },
        { id: "sideHandle", type: "mesh.sweep", when: "=!isStovetop", path: "@sideHandlePath", radius: "=handleR", sides: 16, region: "handle" },
        {
            id: "bailHandlePath", type: "path.points", when: "=isStovetop", output: false,
            fillet: 0.032, filletSegments: 10,
            points: [
                ["=-R * 0.68", "=y0 + bodyH * 0.62", 0],
                ["=-R * 0.74", "=y0 + bodyH + 0.075", 0],
                ["=R * 0.74", "=y0 + bodyH + 0.075", 0],
                ["=R * 0.68", "=y0 + bodyH * 0.62", 0],
            ],
        },
        { id: "bailHandle", type: "mesh.sweep", when: "=isStovetop", path: "@bailHandlePath", radius: 0.007, sides: 14, region: "trim" },
        {
            id: "bailGrip", type: "mesh.cylinder", when: "=isStovetop",
            radius: 0.012, height: "=R * 0.85", bevel: 0.004,
            rotate: [0, 0, 90],
            at: ["=R * 0.425", "=y0 + bodyH + 0.075", 0],
            region: "handle",
        },
    ],
    limits: { maxSize: 0.45, minSize: 0.08, maxTriangles: 35000 },
};

export default kettle;
