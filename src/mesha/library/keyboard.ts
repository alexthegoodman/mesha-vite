import type { ObjectDef } from "../mesha_object";

/**
 * Standalone computer keyboard facing +Z: mechanical, slim, or retro chassis
 * with rubber feet, flip-out tilt legs, individual keycaps, optional RGB underglow,
 * and optional cushioned wrist rest.
 */
const keyboard: ObjectDef = {
    id: "household.keyboard",
    name: "Keyboard",
    category: "Household",
    tags: ["keyboard", "mechanical", "typing", "office", "computer", "desk", "peripheral"],
    description: "Standalone mechanical, slim, or retro keyboard with keycaps, flip-out feet, and optional wrist rest.",
    featured: ["style", "width", "tilt", "wristRest", "rgbGlow", "bodyFinish", "keycapFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Style & Ergonomics" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "mechanical", options: ["mechanical", "slim", "retro"], optionLabels: ["Mechanical", "Slim chiclet", "Retro beige"], group: "layout" },
        { id: "width", label: "Width", type: "number", default: 0.36, min: 0.28, max: 0.46, unit: "m", group: "size" },
        { id: "depth", label: "Depth", type: "number", default: 0.135, min: 0.105, max: 0.175, unit: "m", group: "size" },
        { id: "tilt", label: "Typing angle", type: "number", default: 6, min: 0, max: 12, unit: "°", group: "layout" },
        { id: "wristRest", label: "Wrist rest", type: "bool", default: false, group: "layout" },
        { id: "rgbGlow", label: "Key backlight", type: "bool", default: true, group: "layout", visibleIf: "=style == 'mechanical'" },
        { id: "wireless", label: "Wireless", type: "bool", default: false, group: "layout" },
        { id: "bodyFinish", label: "Chassis", type: "material", default: "metal.gunmetal", materials: ["metal", "paint", "plastic", "composite"], group: "materials" },
        { id: "keycapFinish", label: "Keycaps", type: "material", default: "plastic.black", materials: ["plastic", "paint", "composite"], group: "materials" },
        { id: "accentFinish", label: "Accent keys", type: "material", default: "paint.signal", materials: ["paint", "plastic", "metal"], group: "materials" },
        { id: "glowFinish", label: "Backlight", type: "material", default: "glow.cyan", materials: ["glow"], group: "materials", visibleIf: "=style == 'mechanical' && rgbGlow" },
        { id: "restFinish", label: "Wrist rest", type: "material", default: "leather.black", materials: ["leather", "fabric", "rubber", "wood"], group: "materials", visibleIf: "=wristRest" },
        { id: "seed", label: "Seed", type: "seed", default: 41, group: "materials", variation: 0 },
    ],
    derived: {
        isSlim: "=style == 'slim'",
        isRetro: "=style == 'retro'",
        caseH: "=isSlim ? 0.009 : (isRetro ? 0.026 : 0.018)",
        keyH: "=isSlim ? 0.003 : 0.008",
        tRad: "=rad(tilt)",
        sinT: "=sin(tRad)",
        cosT: "=cos(tRad)",
        footH: "=max(0.004, (depth / 2) * sinT + 0.002)",
        kbYc: "=footH + caseH / 2",
        keyPitchX: "=(width - 0.024) / 14",
        keyPitchZ: "=(depth - 0.020) / 5",
        keyLocalY: "=caseH / 2 + keyH / 2 - 0.001",
    },
    rules: [
        { check: "=width >= 0.26 && depth >= 0.10", message: "Keyboard dimensions are too small." },
        { check: "=tilt >= 0 && tilt <= 12", message: "Typing angle must be between 0° and 12°." },
    ],
    regions: {
        body: { label: "Chassis", material: "=bodyFinish" },
        keycap: { label: "Keycaps", material: "=keycapFinish" },
        accent: { label: "Accent keys", material: "=accentFinish" },
        glow: { label: "Backlight", material: "=glowFinish" },
        rest: { label: "Wrist rest", material: "=restFinish" },
        dark: { label: "Feet & cable", material: "rubber.black" },
    },
    presets: [
        { name: "Gunmetal mechanical", values: {} },
        { name: "Slim silver wireless", values: { style: "slim", width: 0.32, depth: 0.115, tilt: 3, wireless: true, bodyFinish: "metal.aluminum", keycapFinish: "plastic.white", accentFinish: "metal.chrome" } },
        { name: "Retro 80s beige", values: { style: "retro", width: 0.44, depth: 0.16, tilt: 7, bodyFinish: "paint.cream", keycapFinish: "plastic.grey", accentFinish: "paint.navy" } },
        { name: "Stealth with wrist rest", values: { style: "mechanical", wristRest: true, rgbGlow: true, bodyFinish: "paint.black", keycapFinish: "composite.slate", glowFinish: "glow.magenta" } },
    ],
    nodes: [
        // Rubber feet & rear tilt legs
        { id: "frontFeet", type: "mesh.cylinder", repeat: 2, radius: 0.007, height: "=footH", at: ["=(index == 0 ? -1 : 1) * (width / 2 - 0.024)", 0, "=depth / 2 - 0.02"], region: "dark" },
        { id: "rearFeet", type: "mesh.box", repeat: 2, size: [0.014, "=footH + depth * sinT * 0.65", 0.012], radius: 0.002, at: ["=(index == 0 ? -1 : 1) * (width / 2 - 0.026)", "=(footH + depth * sinT * 0.65) / 2", "=-depth / 2 + 0.02"], region: "dark" },

        // Main chassis
        { id: "chassis", type: "mesh.box", size: ["=width", "=caseH", "=depth"], radius: "=isSlim ? 0.0025 : 0.0045", rotate: ["=tilt", 0, 0], at: [0, "=kbYc", 0], region: "body" },
        { id: "glowPlate", type: "mesh.box", when: "=style == 'mechanical' && rgbGlow", size: ["=width - 0.018", 0.002, "=depth - 0.016"], radius: 0.001, rotate: ["=tilt", 0, 0], at: [0, "=kbYc + (caseH / 2 + 0.0005) * cosT", "=(caseH / 2 + 0.0005) * sinT"], region: "glow" },

        // Individual keycaps (5x14 grid, skipping spacebar & Esc)
        {
            id: "keycaps", type: "mesh.box", repeat: 70,
            keep: "=(floor(index / 14) != 4 || (index % 14) < 4 || (index % 14) > 8) && !(floor(index / 14) == 0 && (index % 14) == 0)",
            size: ["=keyPitchX * 0.78", "=keyH", "=keyPitchZ * 0.76"], radius: 0.0015, rotate: ["=tilt", 0, 0],
            at: [
                "=(index % 14 - 6.5) * keyPitchX",
                "=kbYc + keyLocalY * cosT - (floor(index / 14) - 2) * keyPitchZ * sinT",
                "=keyLocalY * sinT + (floor(index / 14) - 2) * keyPitchZ * cosT",
            ],
            region: "keycap",
        },
        { id: "escKey", type: "mesh.box", size: ["=keyPitchX * 0.78", "=keyH", "=keyPitchZ * 0.76"], radius: 0.0015, rotate: ["=tilt", 0, 0], at: ["=-6.5 * keyPitchX", "=kbYc + keyLocalY * cosT + 2 * keyPitchZ * sinT", "=keyLocalY * sinT - 2 * keyPitchZ * cosT"], region: "accent" },
        { id: "spacebar", type: "mesh.box", size: ["=keyPitchX * 4.8", "=keyH", "=keyPitchZ * 0.76"], radius: 0.0015, rotate: ["=tilt", 0, 0], at: ["=-keyPitchX * 0.5", "=kbYc + keyLocalY * cosT - 2 * keyPitchZ * sinT", "=keyLocalY * sinT + 2 * keyPitchZ * cosT"], region: "keycap" },

        // Optional wrist rest & cable
        { id: "wristRest", type: "mesh.box", when: "=wristRest", size: ["=width", 0.016, 0.078], radius: 0.006, at: [0, 0.008, "=depth / 2 + 0.048"], region: "rest" },
        { id: "cable", type: "mesh.cylinder", when: "=!wireless", radius: 0.0022, height: 0.18, rotate: [90, 0, 0], at: [0, "=kbYc", "=-depth / 2 - 0.09"], region: "dark" },
    ],
    limits: { maxSize: 0.60, minSize: 0.15, maxTriangles: 45000 },
};

export default keyboard;
