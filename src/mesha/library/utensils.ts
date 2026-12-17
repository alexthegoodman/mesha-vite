import type { ObjectDef } from "../mesha_object";

/**
 * Kitchen utensils and cutlery resting on y = 0, handle toward -Z and working head toward +Z:
 * chef's knife, slotted/solid spatula, soup ladle, wooden spoon, balloon whisk, fork, and dinner spoon.
 */
const utensils: ObjectDef = {
    id: "household.utensils",
    name: "Kitchen Utensils",
    category: "Household",
    tags: ["utensils", "cutlery", "knife", "chef knife", "spatula", "ladle", "spoon", "whisk", "fork", "kitchen", "cooking"],
    description: "Chef's knife, spatula, ladle, wooden spoon, balloon whisk, fork, and dinner spoon.",
    featured: ["style", "length", "headSize", "handleThickness", "headFinish", "handleFinish"],
    groups: [
        { id: "form", label: "Type & Size" },
        { id: "details", label: "Head Details" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        {
            id: "style", label: "Utensil", type: "enum", default: "chef_knife",
            options: ["chef_knife", "spatula", "ladle", "wooden_spoon", "whisk", "fork", "dinner_spoon"],
            optionLabels: ["Chef's knife", "Spatula", "Ladle", "Wooden spoon", "Balloon whisk", "Fork", "Dinner spoon"],
            group: "form",
        },
        { id: "length", label: "Total length", type: "number", default: 0.32, min: 0.17, max: 0.44, unit: "m", decimals: 3, group: "form" },
        { id: "headSize", label: "Head scale", type: "number", default: 1, min: 0.7, max: 1.35, group: "form" },
        { id: "handleThickness", label: "Handle radius", type: "number", default: 0.011, min: 0.004, max: 0.018, unit: "m", decimals: 3, group: "form" },
        { id: "hangingLoop", label: "Hanging loop", type: "bool", default: true, group: "details", visibleIf: "=style != 'chef_knife' && style != 'fork' && style != 'dinner_spoon'" },
        { id: "rivets", label: "Handle rivets", type: "bool", default: true, group: "details", visibleIf: "=style == 'chef_knife'" },
        { id: "slotted", label: "Slotted blade", type: "bool", default: true, group: "details", visibleIf: "=style == 'spatula'" },
        { id: "tines", label: "Tines", type: "int", default: 4, min: 3, max: 4, group: "details", visibleIf: "=style == 'fork'" },
        { id: "wireCount", label: "Whisk wires", type: "int", default: 6, min: 4, max: 8, group: "details", visibleIf: "=style == 'whisk'" },
        { id: "headFinish", label: "Working head", type: "material", default: "metal.steel", materials: ["metal", "wood", "plastic", "rubber"], group: "materials" },
        { id: "handleFinish", label: "Handle", type: "material", default: "wood.walnut", materials: ["wood", "plastic", "metal", "rubber"], group: "materials" },
        { id: "bolsterFinish", label: "Bolster & rivets", type: "material", default: "metal.chrome", materials: ["metal", "plastic"], group: "materials" },
        { id: "seed", label: "Seed", type: "seed", default: 53, group: "materials", variation: 0 },
    ],
    derived: {
        isKnife: "=style == 'chef_knife'",
        isSpatula: "=style == 'spatula'",
        isLadle: "=style == 'ladle'",
        isWoodSpoon: "=style == 'wooden_spoon'",
        isWhisk: "=style == 'whisk'",
        isFork: "=style == 'fork'",
        isDinnerSpoon: "=style == 'dinner_spoon'",
        isCutlery: "=isFork || isDinnerSpoon",
        L: "=isCutlery ? min(length, 0.23) : max(length, 0.24)",
        hr: "=isCutlery ? min(handleThickness, 0.007) : handleThickness",
        // Center Y of the handle axis so the whole utensil rests on y >= 0
        whiskR: "=0.03 * headSize",
        ladleR: "=0.042 * headSize",
        ladleD: "=0.032 * headSize",
        yAxis: "=isWhisk ? max(hr, whiskR + 0.002) : (isLadle ? max(hr, ladleD) : max(hr, hr * 0.85 + 0.0025))",
        // Z split between handle (-Z) and head (+Z)
        handleLen: "=isKnife ? L * 0.38 : (isWhisk ? L * 0.44 : L * 0.52)",
        zBack: "=-L / 2",
        zJoin: "=zBack + handleLen",
        zFront: "=L / 2",
        headLen: "=zFront - zJoin",
        // Spatula dimensions
        spatW: "=0.072 * headSize",
        spatL: "=min(headLen * 0.65, 0.115 * headSize)",
        // Spoon / fork dimensions
        spoonW: "=(isWoodSpoon ? 0.056 : 0.038) * headSize",
        spoonL: "=(isWoodSpoon ? 0.085 : 0.058) * headSize",
        forkW: "=0.026 * headSize",
        forkL: "=0.055 * headSize",
    },
    rules: [
        { check: "=L >= 0.15", message: "Utensil length is too short." },
        { check: "=hr >= 0.0035", message: "Handle radius is too thin." },
    ],
    regions: {
        head: { label: "Working head", material: "=headFinish" },
        handle: { label: "Handle", material: "=handleFinish" },
        bolster: { label: "Bolster & rivets", material: "=bolsterFinish" },
    },
    presets: [
        { name: "Walnut chef's knife", values: {} },
        { name: "Slotted steel spatula", values: { style: "spatula", length: 0.34, slotted: true, headFinish: "metal.steel", handleFinish: "plastic.black" } },
        { name: "Stainless soup ladle", values: { style: "ladle", length: 0.32, headFinish: "metal.steel", handleFinish: "metal.steel", bolsterFinish: "metal.chrome" } },
        { name: "Oak wooden spoon", values: { style: "wooden_spoon", length: 0.30, hangingLoop: false, headFinish: "wood.oak", handleFinish: "wood.oak" } },
        { name: "Balloon whisk", values: { style: "whisk", length: 0.29, wireCount: 6, headFinish: "metal.steel", handleFinish: "metal.steel" } },
        { name: "Chrome table fork", values: { style: "fork", length: 0.205, handleThickness: 0.006, headFinish: "metal.chrome", handleFinish: "metal.chrome" } },
    ],
    nodes: [
        // ===== Common handle along -Z to zJoin =====
        {
            id: "handleShaft", type: "mesh.cone", when: "=!isKnife",
            bottomRadius: "=hr * 0.85", topRadius: "=isCutlery ? hr * 0.55 : hr * 0.72",
            height: "=handleLen", bevel: "=min(hr * 0.35, 0.003)",
            rotate: [90, 0, 0], at: [0, "=yAxis", "=zBack"],
            scale: [1, "=isCutlery ? 0.55 : 0.82", 1],
            region: "handle",
        },
        {
            id: "hangingRing", type: "mesh.torus", when: "=hangingLoop && !isKnife && !isCutlery",
            major: "=hr * 0.85", minor: 0.0022,
            at: [0, "=yAxis", "=zBack - hr * 0.5"],
            region: "bolster",
        },
        {
            id: "ferrule", type: "mesh.cylinder", when: "=!isKnife && !isCutlery && !isWoodSpoon",
            radius: "=hr * 0.82", height: 0.014, bevel: 0.002,
            rotate: [90, 0, 0], at: [0, "=yAxis", "=zJoin - 0.007"],
            region: "bolster",
        },

        // ===== 1. Chef's Knife =====
        {
            id: "knifeHandle", type: "mesh.box", when: "=isKnife",
            size: ["=hr * 1.9", "=hr * 1.7", "=handleLen"], radius: "=hr * 0.5",
            at: [0, "=yAxis", "=zBack + handleLen / 2"],
            region: "handle",
        },
        {
            id: "knifeBolster", type: "mesh.box", when: "=isKnife",
            size: ["=hr * 2.1", "=hr * 1.5", 0.016], radius: 0.003,
            at: [0, "=yAxis", "=zJoin"],
            region: "bolster",
        },
        {
            id: "knifeRivets", type: "mesh.cylinder", when: "=isKnife && rivets", repeat: 3,
            radius: 0.0025, height: "=hr * 1.98",
            at: [0, "=yAxis - hr * 0.99", "=zBack + handleLen * (0.2 + index * 0.3)"],
            region: "bolster",
        },
        {
            id: "bladeOutline", type: "curve.points", when: "=isKnife", output: false, closed: true, smooth: 0,
            points: [
                ["=-0.006", "=zJoin"],
                ["=0.044 * headSize", "=zJoin + 0.004"],
                ["=0.042 * headSize", "=zJoin + headLen * 0.42"],
                ["=0.026 * headSize", "=zJoin + headLen * 0.78"],
                ["=-0.002", "=zFront"],
                ["=-0.006", "=zJoin + headLen * 0.5"],
            ],
        },
        {
            id: "knifeBlade", type: "mesh.extrude", when: "=isKnife",
            outline: "@bladeOutline", height: 0.0028, bevel: 0.0008,
            at: [0, "=yAxis - 0.0014", 0],
            region: "head",
        },

        // ===== 2. Spatula =====
        {
            id: "spatulaNeck", type: "mesh.box", when: "=isSpatula",
            size: [0.011, 0.0035, "=headLen - spatL + 0.01"], radius: 0.001,
            at: [0, "=yAxis * 0.75", "=zJoin + (headLen - spatL) / 2"],
            region: "head",
        },
        {
            id: "spatOutline", type: "curve.rect", when: "=isSpatula", output: false,
            width: "=spatW", height: "=spatL", radius: 0.008, cornerSegments: 6,
        },
        {
            id: "spatSlotOne", type: "curve.rect", when: "=isSpatula && slotted", output: false,
            width: 0.006, height: "=spatL * 0.62", radius: 0.0025, cornerSegments: 4,
        },
        {
            id: "spatSlots", type: "curves.linear", when: "=isSpatula && slotted", output: false,
            curve: "@spatSlotOne", count: 3, offset: ["=spatW * 0.24", 0], centered: true,
        },
        {
            id: "spatulaBladeSolid", type: "mesh.extrude", when: "=isSpatula && !slotted",
            outline: "@spatOutline", height: 0.0025, bevel: 0.0007,
            at: [0, "=yAxis * 0.45", "=zFront - spatL / 2"],
            region: "head",
        },
        {
            id: "spatulaBladeSlotted", type: "mesh.extrude", when: "=isSpatula && slotted",
            outline: "@spatOutline", holes: "@spatSlots", height: 0.0025, bevel: 0.0007,
            at: [0, "=yAxis * 0.45", "=zFront - spatL / 2"],
            region: "head",
        },

        // ===== 3. Ladle =====
        {
            id: "ladleNeck", type: "mesh.cylinder", when: "=isLadle",
            radius: 0.004, height: "=headLen - ladleR + 0.008", bevel: 0.001,
            rotate: [90, 0, 0], at: [0, "=yAxis", "=zJoin"],
            region: "head",
        },
        {
            id: "ladleProfile", type: "curve.points", when: "=isLadle", output: false, smooth: 0,
            points: [
                [0, 0],
                ["=ladleR * 0.7", "=ladleD * 0.18"],
                ["=ladleR", "=ladleD"],
                ["=ladleR - 0.0025", "=ladleD"],
                ["=ladleR * 0.68 - 0.0025", "=ladleD * 0.2"],
                [0, 0.0025],
            ],
        },
        {
            id: "ladleBowl", type: "mesh.lathe", when: "=isLadle",
            profile: "@ladleProfile", segments: 40, smoothAngle: 55,
            at: [0, 0, "=zFront - ladleR"],
            region: "head",
        },

        // ===== 4. Wooden Spoon & Dinner Spoon =====
        {
            id: "spoonNeck", type: "mesh.box", when: "=isWoodSpoon || isDinnerSpoon",
            size: [0.009, 0.004, "=headLen - spoonL * 0.8 + 0.01"], radius: 0.0015,
            at: [0, "=yAxis", "=zJoin + (headLen - spoonL * 0.8) / 2"],
            region: "head",
        },
        {
            id: "spoonBowlProfile", type: "curve.points", when: "=isWoodSpoon || isDinnerSpoon", output: false, smooth: 0,
            points: [
                [0, 0],
                ["=spoonW * 0.42", "=0.004"],
                ["=spoonW * 0.5", "=0.012"],
                ["=spoonW * 0.5 - 0.003", "=0.012"],
                ["=spoonW * 0.38 - 0.002", "=0.005"],
                [0, 0.003],
            ],
        },
        {
            id: "spoonBowl", type: "mesh.lathe", when: "=isWoodSpoon || isDinnerSpoon",
            profile: "@spoonBowlProfile", segments: 36, smoothAngle: 55,
            scale: [1, 1, "=spoonL / spoonW"],
            at: [0, "=yAxis - 0.008", "=zFront - spoonL * 0.5"],
            region: "head",
        },

        // ===== 5. Balloon Whisk =====
        {
            id: "whiskWirePath", type: "path.points", when: "=isWhisk", output: false,
            fillet: 0.018, filletSegments: 8,
            points: [
                [0, 0, "=zJoin"],
                ["=whiskR", 0, "=zJoin + headLen * 0.55"],
                ["=whiskR * 0.65", 0, "=zFront"],
                ["=-whiskR * 0.65", 0, "=zFront"],
                ["=-whiskR", 0, "=zJoin + headLen * 0.55"],
                [0, 0, "=zJoin"],
            ],
        },
        {
            id: "whiskWires", type: "mesh.sweep", when: "=isWhisk", repeat: "=wireCount",
            path: "@whiskWirePath", radius: 0.0014, sides: 8,
            rotate: [0, 0, "=index * 180 / wireCount"],
            at: [0, "=yAxis", 0],
            region: "head",
        },

        // ===== 6. Fork =====
        {
            id: "forkNeck", type: "mesh.box", when: "=isFork",
            size: [0.007, 0.003, "=headLen - forkL + 0.01"], radius: 0.001,
            at: [0, "=yAxis", "=zJoin + (headLen - forkL) / 2"],
            region: "head",
        },
        {
            id: "forkShoulder", type: "mesh.box", when: "=isFork",
            size: ["=forkW", 0.003, 0.014], radius: 0.0015,
            at: [0, "=yAxis", "=zFront - forkL + 0.007"],
            region: "head",
        },
        {
            id: "forkTines", type: "mesh.cone", when: "=isFork", repeat: "=tines",
            bottomRadius: 0.0018, topRadius: 0.0007, height: "=forkL - 0.01",
            rotate: [90, 0, 0], scale: [1, 0.65, 1],
            at: ["=(index - (tines - 1) / 2) * (forkW * 0.82 / (tines - 1))", "=yAxis", "=zFront - forkL + 0.01"],
            region: "head",
        },
    ],
    limits: { maxSize: 0.55, minSize: 0.02, maxTriangles: 25000 },
};

export default utensils;
