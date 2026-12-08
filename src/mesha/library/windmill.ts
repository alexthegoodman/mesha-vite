import type { ObjectDef } from "../mesha_object";

// A farmstead wind-pump lattice tower or masonry/smock tower windmill centered on X = 0 and
// Z = 0, resting on y = 0, with its rotor facing +Z (adjustable via yawAngle and rotorSpin).

const legX = (rExpr: string, iExpr: string) => `=(${rExpr}) * sin(rad(45 + (${iExpr}) * 90))`;
const legZ = (rExpr: string, iExpr: string) => `=(${rExpr}) * cos(rad(45 + (${iExpr}) * 90))`;

export const windmillDef: ObjectDef = {
    id: "architecture.windmill",
    name: "Windmill",
    category: "Architecture",
    tags: [
        "windmill", "wind pump", "wind turbine", "farm", "ranch", "tower", "blades",
        "rotor", "sails", "vane", "agricultural", "wasteland", "landmark", "architecture",
    ],
    description: "A farmstead wind-pump lattice tower or masonry tower windmill with rotating multi-blade rotor or canvas sails, tail vane, platform deck, pump rod and ladder.",
    featured: ["style", "towerHeight", "rotorDiameter", "bladeCount", "yawAngle", "rotorSpin", "towerFinish", "bladeFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "structure", label: "Tower" },
        { id: "rotor", label: "Rotor & vane" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        // --- Dimensions ---
        { id: "towerHeight", label: "Tower height", type: "number", default: 9.5, min: 4.5, max: 16.0, unit: "m", group: "size" },
        { id: "rotorDiameter", label: "Rotor diameter", type: "number", default: 3.4, min: 1.8, max: 7.5, unit: "m", group: "size" },
        { id: "baseWidth", label: "Base width", type: "number", default: 2.2, min: 1.2, max: 4.5, unit: "m", group: "size" },

        // --- Tower ---
        { id: "style", label: "Style", type: "enum", default: "farm", options: ["farm", "tower"], optionLabels: ["Ranch wind-pump", "Masonry tower mill"], group: "structure" },
        { id: "tierCount", label: "Bracing tiers", type: "int", default: 4, min: 2, max: 6, group: "structure", visibleIf: "=style == 'farm'" },
        { id: "platform", label: "Service platform", type: "bool", default: true, group: "structure", visibleIf: "=style == 'farm'" },
        { id: "pumpRod", label: "Pump rod & wellhead", type: "bool", default: true, group: "structure", visibleIf: "=style == 'farm'" },
        { id: "ladder", label: "Access ladder", type: "bool", default: true, group: "structure", visibleIf: "=style == 'farm'" },
        { id: "towerSides", label: "Tower sides", type: "int", default: 8, min: 6, max: 32, group: "structure", visibleIf: "=style == 'tower'", description: "8 for an octagonal smock mill, 24–32 for a round stone tower." },
        { id: "windows", label: "Tower windows", type: "bool", default: true, group: "structure", visibleIf: "=style == 'tower'" },

        // --- Rotor & vane ---
        { id: "bladeCount", label: "Rotor blades", type: "int", default: 12, min: 6, max: 18, group: "rotor", visibleIf: "=style == 'farm'" },
        { id: "tailVane", label: "Tail vane", type: "bool", default: true, group: "rotor", visibleIf: "=style == 'farm'" },
        { id: "rotorSpin", label: "Rotor angle", type: "number", default: 15, min: 0, max: 360, unit: "deg", group: "rotor" },
        { id: "yawAngle", label: "Head yaw", type: "number", default: 0, min: -180, max: 180, unit: "deg", group: "rotor" },

        // --- Materials ---
        { id: "towerFinish", label: "Tower", type: "material", default: "metal.steel", materials: ["metal", "wood", "masonry", "stone", "paint"], group: "materials" },
        { id: "bladeFinish", label: "Blades / sails", type: "material", default: "metal.zinc", materials: ["metal", "paint", "wood", "fabric", "canvas", "cloth"], group: "materials" },
        { id: "capFinish", label: "Tail vane / cap", type: "material", default: "paint.crimson", materials: ["paint", "metal", "roofing", "wood"], group: "materials" },
        { id: "trimFinish", label: "Hub, rod & trim", type: "material", default: "metal.black", materials: ["metal", "wood", "paint"], group: "materials" },
        { id: "foundationFinish", label: "Foundation", type: "material", default: "masonry.concrete", materials: ["masonry", "stone"], group: "materials" },
        { id: "seed", label: "Seed", type: "seed", default: 23, group: "materials", variation: 0 },
    ],
    derived: {
        R: "=rotorDiameter / 2",
        plinthH: 0.35,
        botR: "=baseWidth * 0.7071",
        topR: "=style == 'farm' ? clamp(baseWidth * 0.16, 0.24, 0.48) : baseWidth * 0.32",
        tierH: "=(towerHeight - plinthH) / tierCount",
        hubY: "=style == 'farm' ? towerHeight + 0.42 : towerHeight + 0.52",
        hubZ: "=style == 'farm' ? 0.52 : topR + 0.55",
        bladeInnerR: "=R * 0.26",
        bladeLen: "=R - bladeInnerR",
        bladeMidR: "=bladeInnerR + bladeLen * 0.5",
        bladeW: "=clamp(2 * PI * (R * 0.65) / bladeCount * 0.72, 0.12, 0.45)",
        tailLen: "=clamp(R * 1.05, 1.1, 2.4)",

        // Ladder along front (+Z) face of the lattice tower.
        ladderBotZ: "=baseWidth / 2 + 0.06",
        ladderTopZ: "=topR * 0.7071 + 0.06",
        ladderSlope: "=deg(atan2(ladderBotZ - ladderTopZ, towerHeight - plinthH - 0.8))",
        ladderLen: "=hypot(ladderBotZ - ladderTopZ, towerHeight - plinthH - 0.8)",
        nRungs: "=max(6, floor(ladderLen / 0.32))",
    },
    rules: [
        { check: "=hubY - R > 1.2", message: "The rotor blades come too close to the ground." },
        { check: "=style != 'farm' || towerHeight >= tierCount * 1.2 + 0.6", message: "Tower is too short for that many bracing tiers." },
        { check: "=style != 'tower' || baseWidth >= 1.6", message: "Masonry tower base must be at least 1.6 m wide." },
    ],
    regions: {
        tower: { label: "Tower", material: "=towerFinish" },
        blades: { label: "Blades / sails", material: "=bladeFinish" },
        cap: { label: "Tail vane / cap", material: "=capFinish" },
        trim: { label: "Hub, rod & trim", material: "=trimFinish" },
        foundation: { label: "Foundation", material: "=foundationFinish" },
    },
    presets: [
        { name: "Ranch wind pump", values: {} },
        {
            name: "Weathered timber farm",
            values: {
                style: "farm", towerHeight: 8.5, rotorDiameter: 3.0, bladeCount: 10,
                towerFinish: "wood.weathered", bladeFinish: "metal.rust",
                capFinish: "paint.terracotta", trimFinish: "metal.rustDark", foundationFinish: "masonry.fieldstone",
            },
        },
        {
            name: "Stone tower mill",
            values: {
                style: "tower", towerHeight: 9.0, baseWidth: 3.6, rotorDiameter: 6.4,
                towerSides: 32, windows: true, rotorSpin: 22, yawAngle: 0,
                towerFinish: "masonry.fieldstone", bladeFinish: "canvas.white",
                capFinish: "roofing.slate", trimFinish: "wood.weathered", foundationFinish: "stone.granite",
            },
        },
        {
            name: "Wasteland scrap mill",
            values: {
                style: "farm", towerHeight: 10.5, rotorDiameter: 4.2, bladeCount: 8,
                yawAngle: 35, rotorSpin: 42, pumpRod: true, platform: true,
                towerFinish: "metal.rustDark", bladeFinish: "metal.corrugatedRust",
                capFinish: "metal.rustRed", trimFinish: "metal.rust", foundationFinish: "masonry.darkConcrete",
            },
        },
    ],
    nodes: [
        // ================= Farm Lattice Tower =================
        {
            id: "footings", type: "mesh.cylinder", when: "=style == 'farm'", repeat: 4,
            radius: 0.22, height: "=plinthH", segments: 10, bevel: 0.02, bevelSegments: 2,
            at: [legX("botR", "index"), 0, legZ("botR", "index")],
            region: "foundation",
        },
        {
            id: "latticeLegs", type: "mesh.sweep", when: "=style == 'farm'", repeat: 4,
            path: [
                [legX("botR", "index"), "=plinthH - 0.02", legZ("botR", "index")],
                [legX("topR", "index"), "=towerHeight", legZ("topR", "index")],
            ],
            radius: 0.065, sides: 6, region: "tower",
        },
        {
            id: "latticeGirts", type: "mesh.sweep", when: "=style == 'farm'", repeat: "=4 * tierCount",
            path: [
                [
                    legX("lerp(botR, topR, (floor(index / 4) + 1) / tierCount)", "index % 4"),
                    "=plinthH + (floor(index / 4) + 1) * tierH - 0.03",
                    legZ("lerp(botR, topR, (floor(index / 4) + 1) / tierCount)", "index % 4"),
                ],
                [
                    legX("lerp(botR, topR, (floor(index / 4) + 1) / tierCount)", "(index % 4) + 1"),
                    "=plinthH + (floor(index / 4) + 1) * tierH - 0.03",
                    legZ("lerp(botR, topR, (floor(index / 4) + 1) / tierCount)", "(index % 4) + 1"),
                ],
            ],
            radius: 0.032, sides: 6, region: "tower",
        },
        {
            id: "latticeXBraceA", type: "mesh.sweep", when: "=style == 'farm'", repeat: "=4 * tierCount",
            path: [
                [
                    legX("lerp(botR, topR, floor(index / 4) / tierCount)", "index % 4"),
                    "=plinthH + floor(index / 4) * tierH + 0.03",
                    legZ("lerp(botR, topR, floor(index / 4) / tierCount)", "index % 4"),
                ],
                [
                    legX("lerp(botR, topR, (floor(index / 4) + 1) / tierCount)", "(index % 4) + 1"),
                    "=plinthH + (floor(index / 4) + 1) * tierH - 0.04",
                    legZ("lerp(botR, topR, (floor(index / 4) + 1) / tierCount)", "(index % 4) + 1"),
                ],
            ],
            radius: 0.018, sides: 5, region: "trim",
        },
        {
            id: "latticeXBraceB", type: "mesh.sweep", when: "=style == 'farm'", repeat: "=4 * tierCount",
            path: [
                [
                    legX("lerp(botR, topR, floor(index / 4) / tierCount)", "(index % 4) + 1"),
                    "=plinthH + floor(index / 4) * tierH + 0.03",
                    legZ("lerp(botR, topR, floor(index / 4) / tierCount)", "(index % 4) + 1"),
                ],
                [
                    legX("lerp(botR, topR, (floor(index / 4) + 1) / tierCount)", "index % 4"),
                    "=plinthH + (floor(index / 4) + 1) * tierH - 0.04",
                    legZ("lerp(botR, topR, (floor(index / 4) + 1) / tierCount)", "index % 4"),
                ],
            ],
            radius: 0.018, sides: 5, region: "trim",
        },
        // Service platform near the top of the lattice tower.
        {
            id: "serviceDeck", type: "mesh.box", when: "=style == 'farm' && platform",
            size: ["=topR * 2.5", 0.07, "=topR * 2.5"], radius: 0.015, segments: 1,
            at: [0, "=towerHeight - 0.9", 0], region: "tower",
        },
        {
            id: "turntableNeck", type: "mesh.cylinder", when: "=style == 'farm'",
            radius: 0.16, height: 0.36, segments: 16,
            at: [0, "=towerHeight - 0.05", 0], region: "trim",
        },
        // Central pump rod & wellhead.
        {
            id: "wellPad", type: "mesh.cylinder", when: "=style == 'farm' && pumpRod",
            radius: 0.34, height: 0.24, segments: 14, bevel: 0.02, bevelSegments: 2,
            at: [0, 0, 0], region: "foundation",
        },
        {
            id: "wellStand", type: "mesh.cylinder", when: "=style == 'farm' && pumpRod",
            radius: 0.09, height: 0.95, segments: 12,
            at: [0, 0.22, 0], region: "trim",
        },
        {
            id: "wellSpout", type: "mesh.cylinder", when: "=style == 'farm' && pumpRod",
            radius: 0.045, height: 0.36, segments: 10, rotate: [90, 0, 0],
            at: [0, 0.88, 0.04], region: "trim",
        },
        {
            id: "pumpRodShaft", type: "mesh.cylinder", when: "=style == 'farm' && pumpRod",
            radius: 0.024, height: "=towerHeight - 0.9", segments: 8,
            at: [0, 0.95, 0], region: "trim",
        },
        // Access ladder along +Z face.
        {
            id: "ladderRails", type: "mesh.box", when: "=style == 'farm' && ladder", repeat: 2,
            size: [0.028, "=ladderLen", 0.045], radius: 0.005, segments: 1,
            at: ["=(index == 0 ? -1 : 1) * 0.17", "=plinthH + (towerHeight - plinthH - 0.8) / 2", "=(ladderBotZ + ladderTopZ) / 2"],
            rotate: ["=-ladderSlope", 0, 0], region: "trim",
        },
        {
            id: "ladderRungs", type: "mesh.cylinder", when: "=style == 'farm' && ladder", repeat: "=nRungs",
            radius: 0.012, height: 0.34, segments: 8, rotate: [0, 0, -90],
            at: [-0.17, "=plinthH + 0.2 + (index / max(1, nRungs - 1)) * (towerHeight - plinthH - 1.1)", "=lerp(ladderBotZ, ladderTopZ, (index / max(1, nRungs - 1)))"],
            region: "trim",
        },

        // ================= Masonry / Smock Tower Mill =================
        {
            id: "millPlinth", type: "mesh.cylinder", when: "=style == 'tower'",
            radius: "=baseWidth * 0.56", height: "=plinthH", segments: "=towerSides", bevel: 0.03, bevelSegments: 2,
            at: [0, 0, 0], region: "foundation",
        },
        {
            id: "millBody", type: "mesh.cone", when: "=style == 'tower'",
            bottomRadius: "=baseWidth * 0.52", topRadius: "=topR", height: "=towerHeight - plinthH", segments: "=towerSides", bevel: 0.02,
            at: [0, "=plinthH", 0], region: "tower",
        },
        {
            id: "millCornice", type: "mesh.cylinder", when: "=style == 'tower'",
            radius: "=topR + 0.08", height: 0.14, segments: "=towerSides", bevel: 0.02, bevelSegments: 2,
            at: [0, "=towerHeight - 0.1", 0], region: "trim",
        },
        {
            id: "millDoorFrame", type: "mesh.box", when: "=style == 'tower'",
            size: [0.96, 1.85, 0.22], radius: 0.02, segments: 2,
            at: [0, "=plinthH + 0.92", "=baseWidth * 0.49"], region: "trim",
        },
        {
            id: "millDoorPanel", type: "mesh.box", when: "=style == 'tower'",
            size: [0.78, 1.72, 0.08], radius: 0.01, segments: 1,
            at: [0, "=plinthH + 0.88", "=baseWidth * 0.52"], region: "cap",
        },
        {
            id: "millWindows", type: "mesh.box", when: "=style == 'tower' && windows", repeat: 2,
            size: [0.44, 0.64, 0.16], radius: 0.015, segments: 1,
            at: [0, "=plinthH + (towerHeight - plinthH) * (0.46 + index * 0.28)", "=lerp(baseWidth * 0.5, topR, 0.46 + index * 0.28) - 0.02"],
            rotate: [5, 0, 0], region: "trim",
        },

        // ================= Rotating Head Assembly (built at y = 0, then yawed) =================
        // Farm gearbox + rotor + tail vane.
        {
            id: "farmGearbox", type: "mesh.box", when: "=style == 'farm'", output: false,
            size: [0.34, 0.36, 0.68], radius: 0.04, segments: 2,
            at: [0, 0, 0.08], region: "trim",
        },
        {
            id: "farmAxle", type: "mesh.cylinder", when: "=style == 'farm'", output: false,
            radius: 0.06, height: 0.48, segments: 12, rotate: [90, 0, 0],
            at: [0, 0, 0.24], region: "trim",
        },
        {
            id: "farmHub", type: "mesh.cylinder", when: "=style == 'farm'", output: false,
            radius: 0.14, height: 0.18, segments: 16, rotate: [90, 0, 0],
            at: [0, 0, "=hubZ - 0.09"], region: "trim",
        },
        {
            id: "farmHubNose", type: "mesh.cone", when: "=style == 'farm'", output: false,
            bottomRadius: 0.14, topRadius: 0.03, height: 0.16, segments: 16, rotate: [90, 0, 0],
            at: [0, 0, "=hubZ + 0.09"], region: "cap",
        },
        {
            id: "farmInnerRing", type: "mesh.torus", when: "=style == 'farm'", output: false,
            major: "=bladeInnerR + 0.06", minor: 0.018, segments: 32, sides: 6, rotate: [90, 0, 0],
            at: [0, 0, "=hubZ"], region: "trim",
        },
        {
            id: "farmOuterRing", type: "mesh.torus", when: "=style == 'farm'", output: false,
            major: "=R * 0.88", minor: 0.018, segments: 40, sides: 6, rotate: [90, 0, 0],
            at: [0, 0, "=hubZ"], region: "trim",
        },
        {
            id: "farmSpokes", type: "mesh.cylinder", when: "=style == 'farm'", output: false, repeat: 6,
            radius: 0.016, height: "=R * 0.88", segments: 6,
            at: [0, 0, "=hubZ"],
            rotate: [0, 0, "=-(rotorSpin + index * 60)"], region: "trim",
        },
        {
            id: "farmBlades", type: "mesh.box", when: "=style == 'farm'", output: false, repeat: "=bladeCount",
            size: ["=bladeW", "=bladeLen", 0.018], radius: 0.004, segments: 1,
            at: ["=bladeMidR * sin(rad(rotorSpin + index * 360 / bladeCount))", "=bladeMidR * cos(rad(rotorSpin + index * 360 / bladeCount))", "=hubZ"],
            rotate: [0, 22, "=-(rotorSpin + index * 360 / bladeCount)"], region: "blades",
        },
        {
            id: "tailBoom", type: "mesh.cylinder", when: "=style == 'farm' && tailVane", output: false,
            radius: 0.025, height: "=tailLen", segments: 8, rotate: [-90, 0, 0],
            at: [0, 0.04, -0.2], region: "trim",
        },
        {
            id: "tailFin", type: "mesh.box", when: "=style == 'farm' && tailVane", output: false,
            size: [0.024, "=clamp(R * 0.42, 0.42, 0.95)", "=tailLen * 0.55"], radius: 0.006, segments: 1,
            at: [0, 0.06, "=-0.2 - tailLen * 0.72"], region: "cap",
        },

        // Tower-mill cap + 4 lattice canvas sails + tailpole.
        {
            id: "millCap", type: "mesh.cone", when: "=style == 'tower'", output: false,
            bottomRadius: "=topR + 0.16", topRadius: 0.08, height: "=clamp(topR * 1.15, 0.85, 1.8)", segments: 24, bevel: 0.02,
            at: [0, -0.52, 0], region: "cap",
        },
        {
            id: "millWindshaft", type: "mesh.cylinder", when: "=style == 'tower'", output: false,
            radius: 0.14, height: "=topR + 0.72", segments: 14, rotate: [90, 0, 0],
            at: [0, 0, 0], region: "trim",
        },
        {
            id: "millSailSpars", type: "mesh.box", when: "=style == 'tower'", output: false, repeat: 4,
            size: [0.1, "=R", 0.1], radius: 0.012, segments: 1,
            at: ["=(R * 0.5) * sin(rad(rotorSpin + index * 90))", "=(R * 0.5) * cos(rad(rotorSpin + index * 90))", "=hubZ"],
            rotate: [0, 0, "=-(rotorSpin + index * 90)"], region: "trim",
        },
        {
            id: "millSailCanvas", type: "mesh.box", when: "=style == 'tower'", output: false, repeat: 4,
            size: ["=clamp(R * 0.24, 0.35, 0.75)", "=R * 0.78", 0.025], radius: 0.006, segments: 1,
            at: [
                "=(R * 0.58) * sin(rad(rotorSpin + index * 90)) + clamp(R * 0.13, 0.2, 0.42) * cos(rad(rotorSpin + index * 90))",
                "=(R * 0.58) * cos(rad(rotorSpin + index * 90)) - clamp(R * 0.13, 0.2, 0.42) * sin(rad(rotorSpin + index * 90))",
                "=hubZ + 0.03",
            ],
            rotate: [0, 14, "=-(rotorSpin + index * 90)"], region: "blades",
        },
        {
            id: "millTailpole", type: "mesh.sweep", when: "=style == 'tower'", output: false,
            path: [[0, -0.25, "=-topR * 0.6"], [0, "=-towerHeight + 1.2", "=-baseWidth * 0.95"]],
            radius: 0.06, sides: 8, region: "trim",
        },

        // Join and yaw the active head assembly.
        {
            id: "headAssembly", type: "geo.join",
            meshes: [
                "@farmGearbox", "@farmAxle", "@farmHub", "@farmHubNose",
                "@farmInnerRing", "@farmOuterRing", "@farmSpokes", "@farmBlades",
                "@tailBoom", "@tailFin",
                "@millCap", "@millWindshaft", "@millSailSpars", "@millSailCanvas", "@millTailpole",
            ],
            rotate: [0, "=yawAngle", 0],
            at: [0, "=hubY", 0],
        },
    ],
    limits: { maxSize: 30, minSize: 2.0, maxTriangles: 150000 },
};

export default windmillDef;
