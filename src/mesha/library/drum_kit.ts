import type { ObjectDef } from "../mesha_object";

/**
 * Drum Kit facing +Z (audience side), drummer seated at -Z:
 * bass/kick drum with spurs & pedal, snare on tripod stand, 1-2 rack toms on tom arms,
 * floor tom on 3 legs, hi-hat with dual cymbals & pedal, crash & ride cymbals on tripod stands,
 * optional extra crash, drum throne, and stage rug.
 */
const drumKit: ObjectDef = {
    id: "household.drum_kit",
    name: "Drum Kit",
    category: "Household",
    tags: ["drums", "drum kit", "percussion", "snare", "cymbal", "instrument", "music"],
    description: "Complete acoustic drum kit with kick drum and pedal, snare on stand, 1-2 rack toms, floor tom, hi-hat, crash and ride cymbals, optional extra crash, throne, and rug.",
    featured: ["kitSize", "rackToms", "extraCrash", "includeThrone", "includeRug", "shellFinish", "cymbalFinish", "hardwareFinish"],
    groups: [
        { id: "layout", label: "Kit Configuration" },
        { id: "size", label: "Sizing" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "kitSize", label: "Kit configuration", type: "enum", default: "standard", options: ["jazz", "standard", "rock"], optionLabels: ["Jazz bop (compact)", "Standard 5-piece", "Arena rock"], group: "layout" },
        { id: "rackToms", label: "Rack toms", type: "int", default: 2, min: 1, max: 2, group: "layout" },
        { id: "extraCrash", label: "Second crash cymbal", type: "bool", default: false, group: "layout" },
        { id: "includeThrone", label: "Drum throne", type: "bool", default: true, group: "layout" },
        { id: "includeRug", label: "Drum rug", type: "bool", default: false, group: "layout" },
        { id: "kickDia", label: "Kick diameter", type: "number", default: 0.56, min: 0.44, max: 0.64, unit: "m", group: "size" },
        { id: "kickDepth", label: "Kick depth", type: "number", default: 0.45, min: 0.34, max: 0.52, unit: "m", group: "size" },
        { id: "shellFinish", label: "Drum shells", type: "material", default: "paint.crimson", materials: ["paint", "wood", "composite"], group: "materials" },
        { id: "snareFinish", label: "Snare shell", type: "material", default: "metal.chrome", materials: ["metal", "wood", "paint"], group: "materials" },
        { id: "headFinish", label: "Drum heads", type: "material", default: "paint.white", materials: ["paint", "plastic"], group: "materials" },
        { id: "cymbalFinish", label: "Cymbals", type: "material", default: "metal.brass", materials: ["metal"], group: "materials" },
        { id: "hardwareFinish", label: "Stands & hardware", type: "material", default: "metal.chrome", materials: ["metal", "paint"], group: "materials" },
        { id: "throneFinish", label: "Throne seat", type: "material", default: "leather.black", materials: ["leather", "fabric"], group: "materials", visibleIf: "=includeThrone" },
        { id: "rugFinish", label: "Drum rug", type: "material", default: "fabric.charcoal", materials: ["fabric"], group: "materials", visibleIf: "=includeRug" },
        { id: "seed", label: "Seed", type: "seed", default: 1, group: "materials", variation: 0 },
    ],
    derived: {
        isJazz: "=kitSize == 'jazz'",
        isRock: "=kitSize == 'rock'",
        rugH: "=includeRug ? 0.006 : 0",
        yFloor: "=rugH",

        // Kick drum datums
        kickR: "=kickDia / 2",
        yKickC: "=yFloor + kickR + 0.025",
        zKickC: "=0.16",

        // Snare datums (+X, drummer's left)
        xSnare: "=0.27",
        zSnare: "=-0.22",
        ySnare: "=yFloor + 0.68",

        // Floor tom datums (-X, drummer's right)
        xFloorTom: "=-0.46",
        zFloorTom: "=-0.18",
        floorTomR: "=isJazz ? 0.18 : 0.205",
        floorTomH: "=isJazz ? 0.36 : 0.40",
        yFloorTomB: "=yFloor + 0.26",

        // Cymbal stand datums
        xHihat: "=0.54",
        zHihat: "=-0.14",
        yHihat: "=yFloor + 0.94",
        xCrash1: "=0.56",
        zCrash1: "=0.20",
        yCrash1: "=yFloor + 1.18",
        xRide: "=-0.56",
        zRide: "=0.14",
        yRide: "=yFloor + 1.08",
        xCrash2: "=-0.72",
        zCrash2: "=0.32",
        yCrash2: "=yFloor + 1.24",

        // Throne
        zThrone: "=-0.64",
        yThrone: "=yFloor + 0.50",
    },
    rules: [
        { check: "=kickDia >= 0.44 && kickDia <= 0.64", message: "Kick diameter must be between 0.44 m and 0.64 m." },
        { check: "=kickDepth >= 0.34 && kickDepth <= 0.52", message: "Kick depth must be between 0.34 m and 0.52 m." },
    ],
    regions: {
        shell: { label: "Drum shells", material: "=shellFinish" },
        snare: { label: "Snare shell", material: "=snareFinish" },
        head: { label: "Drum heads", material: "=headFinish" },
        cymbal: { label: "Cymbals", material: "=cymbalFinish" },
        hardware: { label: "Stands & hardware", material: "=hardwareFinish" },
        throne: { label: "Throne seat", material: "=throneFinish" },
        rug: { label: "Drum rug", material: "=rugFinish" },
        dark: { label: "Rubber feet & pads", material: "rubber.black" },
    },
    presets: [
        { name: "Classic rock kit", values: {} },
        {
            name: "Jazz bop kit",
            values: {
                kitSize: "jazz", rackToms: 1, kickDia: 0.46, kickDepth: 0.36,
                shellFinish: "wood.walnut", snareFinish: "wood.oak", cymbalFinish: "metal.bronze",
                hardwareFinish: "metal.chrome", includeThrone: true,
            },
        },
        {
            name: "Arena metal kit",
            values: {
                kitSize: "rock", rackToms: 2, extraCrash: true, kickDia: 0.61, kickDepth: 0.48,
                shellFinish: "paint.black", snareFinish: "metal.black", headFinish: "paint.black",
                hardwareFinish: "metal.black", cymbalFinish: "metal.brass",
            },
        },
        {
            name: "Vintage pearl white",
            values: {
                kitSize: "standard", rackToms: 2, shellFinish: "paint.white",
                snareFinish: "metal.chrome", hardwareFinish: "metal.brass",
                cymbalFinish: "metal.brass", throneFinish: "fabric.oatmeal",
            },
        },
        {
            name: "Studio walnut with rug",
            values: {
                kitSize: "standard", rackToms: 2, extraCrash: true, includeRug: true,
                shellFinish: "wood.cherry", snareFinish: "metal.steel",
                cymbalFinish: "metal.bronze", rugFinish: "fabric.navy",
            },
        },
    ],
    nodes: [
        // --- Optional Drum Rug ---
        {
            id: "drumRug", type: "mesh.box", when: "=includeRug",
            size: [1.90, "=rugH", 1.65], radius: 0.002,
            at: [0, "=rugH / 2", -0.05], region: "rug",
        },

        // --- Bass / Kick Drum, Hoops, Lugs, Spurs & Kick Pedal ---
        {
            id: "kickShell", type: "mesh.cylinder",
            radius: "=kickR", height: "=kickDepth", segments: 32,
            rotate: [90, 0, 0],
            at: [0, "=yKickC", "=zKickC - kickDepth / 2"], region: "shell",
        },
        {
            id: "kickHeads", type: "mesh.cylinder", repeat: 2,
            radius: "=kickR - 0.008", height: 0.008, segments: 32,
            rotate: [90, 0, 0],
            at: [0, "=yKickC", "=zKickC + (index == 0 ? 1 : -1) * (kickDepth / 2 - 0.006)"],
            region: "head",
        },
        {
            id: "kickHoops", type: "mesh.torus", repeat: 2,
            major: "=kickR + 0.004", minor: 0.012, segments: 32, sides: 10,
            rotate: [90, 0, 0],
            at: [0, "=yKickC", "=zKickC + (index == 0 ? 1 : -1) * (kickDepth / 2 - 0.008)"],
            region: "shell",
        },
        {
            id: "kickLugs", type: "mesh.box", repeat: 16,
            size: [0.018, 0.022, 0.036], radius: 0.004,
            rotate: [0, 0, "=deg((index % 8) / 8 * 2 * PI)"],
            at: [
                "=cos((index % 8) / 8 * 2 * PI) * (kickR + 0.008)",
                "=yKickC + sin((index % 8) / 8 * 2 * PI) * (kickR + 0.008)",
                "=zKickC + (index < 8 ? 1 : -1) * (kickDepth / 2 - 0.055)",
            ],
            region: "hardware",
        },
        // Kick drum spurs (resting cleanly on yFloor)
        {
            id: "kickSpurs", type: "mesh.cylinder", repeat: 2,
            radius: 0.007, height: "=yKickC - yFloor - 0.02", segments: 10,
            rotate: [-18, 0, "=(index == 0 ? -1 : 1) * 28"],
            at: ["=(index == 0 ? -1 : 1) * (kickR + 0.09)", "=yFloor + 0.012", "=zKickC + 0.06"],
            region: "hardware",
        },
        {
            id: "kickSpurFeet", type: "mesh.sphere", repeat: 2,
            radius: 0.012, segments: 10, rings: 8,
            at: ["=(index == 0 ? -1 : 1) * (kickR + 0.09)", "=yFloor + 0.012", "=zKickC + 0.06"],
            region: "dark",
        },
        // Kick pedal & beater
        {
            id: "kickPedalBase", type: "mesh.box",
            size: [0.095, 0.012, 0.24], radius: 0.003,
            at: [0, "=yFloor + 0.006", "=zKickC - kickDepth / 2 - 0.12"], region: "dark",
        },
        {
            id: "kickPedalBoard", type: "mesh.box",
            size: [0.075, 0.010, 0.21], radius: 0.003,
            rotate: [14, 0, 0],
            at: [0, "=yFloor + 0.036", "=zKickC - kickDepth / 2 - 0.12"], region: "hardware",
        },
        {
            id: "kickBeaterShaft", type: "mesh.cylinder",
            radius: 0.004, height: "=yKickC - yFloor", segments: 8,
            rotate: [10, 0, 0],
            at: [0, "=yFloor + 0.04", "=zKickC - kickDepth / 2 - 0.03"], region: "hardware",
        },
        {
            id: "kickBeaterHead", type: "mesh.cylinder",
            radius: 0.022, height: 0.032, segments: 12,
            rotate: [90, 0, 0],
            at: [0, "=yKickC", "=zKickC - kickDepth / 2 - 0.02"], region: "head",
        },

        // --- Rack Toms & Tom Mount ---
        {
            id: "tomMountPost", type: "mesh.cylinder",
            radius: 0.012, height: 0.26, segments: 12,
            at: [0, "=yKickC + kickR - 0.01", "=zKickC + 0.02"], region: "hardware",
        },
        {
            id: "tomArms", type: "mesh.cylinder", repeat: "=rackToms",
            radius: 0.008, height: 0.18, segments: 10,
            rotate: [0, 0, "=rackToms == 1 ? 0 : (index == 0 ? 58 : -58)"],
            at: [0, "=yKickC + kickR + 0.18", "=zKickC + 0.02"], region: "hardware",
        },
        {
            id: "rackTomShells", type: "mesh.cylinder", repeat: "=rackToms",
            radius: "=rackToms == 1 ? 0.155 : (index == 0 ? 0.165 : 0.150)",
            height: 0.22, segments: 24,
            rotate: [-24, 0, 0],
            at: [
                "=rackToms == 1 ? 0 : (index == 0 ? -0.175 : 0.175)",
                "=yKickC + kickR + 0.12",
                "=zKickC - 0.03",
            ],
            region: "shell",
        },
        {
            id: "rackTomHeads", type: "mesh.cylinder", repeat: "=rackToms",
            radius: "=rackToms == 1 ? 0.150 : (index == 0 ? 0.160 : 0.145)",
            height: 0.008, segments: 24,
            rotate: [-24, 0, 0],
            at: [
                "=rackToms == 1 ? 0 : (index == 0 ? -0.175 : 0.175)",
                "=yKickC + kickR + 0.12 + 0.22 * cos(rad(24))",
                "=zKickC - 0.03 - 0.22 * sin(rad(24))",
            ],
            region: "head",
        },
        {
            id: "rackTomHoops", type: "mesh.torus", repeat: "=rackToms",
            major: "=rackToms == 1 ? 0.157 : (index == 0 ? 0.167 : 0.152)",
            minor: 0.007, segments: 24, sides: 8,
            rotate: [-24, 0, 0],
            at: [
                "=rackToms == 1 ? 0 : (index == 0 ? -0.175 : 0.175)",
                "=yKickC + kickR + 0.12 + 0.22 * cos(rad(24))",
                "=zKickC - 0.03 - 0.22 * sin(rad(24))",
            ],
            region: "hardware",
        },

        // --- Snare Drum & Tripod Stand ---
        {
            id: "snareShell", type: "mesh.cylinder",
            radius: 0.178, height: 0.14, segments: 28,
            rotate: [-8, 0, 0],
            at: ["=xSnare", "=ySnare - 0.12", "=zSnare"], region: "snare",
        },
        {
            id: "snareHead", type: "mesh.cylinder",
            radius: 0.172, height: 0.008, segments: 28,
            rotate: [-8, 0, 0],
            at: ["=xSnare", "=ySnare - 0.12 + 0.14 * cos(rad(8))", "=zSnare - 0.14 * sin(rad(8))"],
            region: "head",
        },
        {
            id: "snareHoops", type: "mesh.torus", repeat: 2,
            major: 0.180, minor: 0.007, segments: 28, sides: 8,
            rotate: [-8, 0, 0],
            at: [
                "=xSnare",
                "=ySnare - 0.12 + (index == 0 ? 0.005 : 0.138) * cos(rad(8))",
                "=zSnare - (index == 0 ? 0.005 : 0.138) * sin(rad(8))",
            ],
            region: "hardware",
        },
        {
            id: "snareStandPost", type: "mesh.cylinder",
            radius: 0.011, height: "=ySnare - yFloor - 0.26", segments: 10,
            at: ["=xSnare", "=yFloor + 0.14", "=zSnare"], region: "hardware",
        },
        {
            id: "snareStandLegs", type: "mesh.cylinder", repeat: 3,
            radius: 0.007, height: 0.26, segments: 10,
            rotate: ["=sin(rad(index * 120)) * 42", 0, "=cos(rad(index * 120)) * 42"],
            at: ["=xSnare + cos(rad(index * 120)) * 0.17", "=yFloor + 0.012", "=zSnare - sin(rad(index * 120)) * 0.17"],
            region: "hardware",
        },
        {
            id: "snareStandFeet", type: "mesh.sphere", repeat: 3,
            radius: 0.011, segments: 8, rings: 6,
            at: ["=xSnare + cos(rad(index * 120)) * 0.17", "=yFloor + 0.011", "=zSnare - sin(rad(index * 120)) * 0.17"],
            region: "dark",
        },

        // --- Floor Tom & 3 Legs ---
        {
            id: "floorTomShell", type: "mesh.cylinder",
            radius: "=floorTomR", height: "=floorTomH", segments: 28,
            at: ["=xFloorTom", "=yFloorTomB", "=zFloorTom"], region: "shell",
        },
        {
            id: "floorTomHead", type: "mesh.cylinder",
            radius: "=floorTomR - 0.006", height: 0.008, segments: 28,
            at: ["=xFloorTom", "=yFloorTomB + floorTomH - 0.002", "=zFloorTom"], region: "head",
        },
        {
            id: "floorTomHoops", type: "mesh.torus", repeat: 2,
            major: "=floorTomR + 0.003", minor: 0.007, segments: 28, sides: 8,
            at: ["=xFloorTom", "=yFloorTomB + (index == 0 ? 0.005 : floorTomH - 0.005)", "=zFloorTom"],
            region: "hardware",
        },
        {
            id: "floorTomLegs", type: "mesh.cylinder", repeat: 3,
            radius: 0.006, height: "=yFloorTomB + floorTomH * 0.55 - yFloor", segments: 10,
            at: [
                "=xFloorTom + cos(rad(index * 120)) * (floorTomR + 0.016)",
                "=yFloor + 0.008",
                "=zFloorTom + sin(rad(index * 120)) * (floorTomR + 0.016)",
            ],
            region: "hardware",
        },
        {
            id: "floorTomFeet", type: "mesh.sphere", repeat: 3,
            radius: 0.011, segments: 8, rings: 6,
            at: [
                "=xFloorTom + cos(rad(index * 120)) * (floorTomR + 0.016)",
                "=yFloor + 0.011",
                "=zFloorTom + sin(rad(index * 120)) * (floorTomR + 0.016)",
            ],
            region: "dark",
        },

        // --- Hi-Hat Stand, Pedal & Dual Cymbals ---
        {
            id: "hihatPost", type: "mesh.cylinder",
            radius: 0.010, height: "=yHihat - yFloor + 0.10", segments: 10,
            at: ["=xHihat", "=yFloor + 0.16", "=zHihat"], region: "hardware",
        },
        {
            id: "hihatLegs", type: "mesh.cylinder", repeat: 3,
            radius: 0.007, height: 0.30, segments: 10,
            rotate: ["=sin(rad(index * 120)) * 42", 0, "=cos(rad(index * 120)) * 42"],
            at: ["=xHihat + cos(rad(index * 120)) * 0.19", "=yFloor + 0.012", "=zHihat - sin(rad(index * 120)) * 0.19"],
            region: "hardware",
        },
        {
            id: "hihatFeet", type: "mesh.sphere", repeat: 3,
            radius: 0.011, segments: 8, rings: 6,
            at: ["=xHihat + cos(rad(index * 120)) * 0.19", "=yFloor + 0.011", "=zHihat - sin(rad(index * 120)) * 0.19"],
            region: "dark",
        },
        {
            id: "hihatPedal", type: "mesh.box",
            size: [0.07, 0.012, 0.22], radius: 0.003,
            rotate: [14, -22, 0],
            at: ["=xHihat - 0.03", "=yFloor + 0.034", "=zHihat - 0.12"], region: "hardware",
        },
        {
            id: "hihatCymbals", type: "mesh.lathe", repeat: 2,
            profile: [
                [0, 0.022], [0.045, 0.018], [0.178, 0.0], [0.178, -0.003], [0.045, 0.014], [0, 0.018],
            ],
            segments: 28,
            rotate: ["=index == 0 ? 180 : 0", 0, 0],
            at: ["=xHihat", "=yHihat + (index == 0 ? -0.012 : 0.012)", "=zHihat"],
            region: "cymbal",
        },

        // --- Crash Cymbal & Stand (+X) ---
        {
            id: "crash1Post", type: "mesh.cylinder",
            radius: 0.009, height: "=yCrash1 - yFloor", segments: 10,
            at: ["=xCrash1", "=yFloor + 0.18", "=zCrash1"], region: "hardware",
        },
        {
            id: "crash1Legs", type: "mesh.cylinder", repeat: 3,
            radius: 0.007, height: 0.34, segments: 10,
            rotate: ["=sin(rad(index * 120)) * 42", 0, "=cos(rad(index * 120)) * 42"],
            at: ["=xCrash1 + cos(rad(index * 120)) * 0.21", "=yFloor + 0.012", "=zCrash1 - sin(rad(index * 120)) * 0.21"],
            region: "hardware",
        },
        {
            id: "crash1Feet", type: "mesh.sphere", repeat: 3,
            radius: 0.011, segments: 8, rings: 6,
            at: ["=xCrash1 + cos(rad(index * 120)) * 0.21", "=yFloor + 0.011", "=zCrash1 - sin(rad(index * 120)) * 0.21"],
            region: "dark",
        },
        {
            id: "crash1Cymbal", type: "mesh.lathe",
            profile: [
                [0, 0.028], [0.055, 0.022], [0.225, 0.0], [0.225, -0.003], [0.055, 0.018], [0, 0.024],
            ],
            segments: 32,
            rotate: [-16, 0, -10],
            at: ["=xCrash1", "=yCrash1 + 0.18", "=zCrash1"], region: "cymbal",
        },

        // --- Ride Cymbal & Stand (-X) ---
        {
            id: "ridePost", type: "mesh.cylinder",
            radius: 0.009, height: "=yRide - yFloor", segments: 10,
            at: ["=xRide", "=yFloor + 0.18", "=zRide"], region: "hardware",
        },
        {
            id: "rideLegs", type: "mesh.cylinder", repeat: 3,
            radius: 0.007, height: 0.34, segments: 10,
            rotate: ["=sin(rad(index * 120)) * 42", 0, "=cos(rad(index * 120)) * 42"],
            at: ["=xRide + cos(rad(index * 120)) * 0.21", "=yFloor + 0.012", "=zRide - sin(rad(index * 120)) * 0.21"],
            region: "hardware",
        },
        {
            id: "rideFeet", type: "mesh.sphere", repeat: 3,
            radius: 0.011, segments: 8, rings: 6,
            at: ["=xRide + cos(rad(index * 120)) * 0.21", "=yFloor + 0.011", "=zRide - sin(rad(index * 120)) * 0.21"],
            region: "dark",
        },
        {
            id: "rideCymbal", type: "mesh.lathe",
            profile: [
                [0, 0.032], [0.065, 0.025], [0.255, 0.0], [0.255, -0.003], [0.065, 0.020], [0, 0.028],
            ],
            segments: 32,
            rotate: [-14, 0, 12],
            at: ["=xRide", "=yRide + 0.18", "=zRide"], region: "cymbal",
        },

        // --- Optional Second Crash Cymbal (-X) ---
        {
            id: "crash2Post", type: "mesh.cylinder", when: "=extraCrash",
            radius: 0.009, height: "=yCrash2 - yFloor", segments: 10,
            at: ["=xCrash2", "=yFloor + 0.18", "=zCrash2"], region: "hardware",
        },
        {
            id: "crash2Legs", type: "mesh.cylinder", when: "=extraCrash", repeat: 3,
            radius: 0.007, height: 0.34, segments: 10,
            rotate: ["=sin(rad(index * 120)) * 42", 0, "=cos(rad(index * 120)) * 42"],
            at: ["=xCrash2 + cos(rad(index * 120)) * 0.21", "=yFloor + 0.012", "=zCrash2 - sin(rad(index * 120)) * 0.21"],
            region: "hardware",
        },
        {
            id: "crash2Feet", type: "mesh.sphere", when: "=extraCrash", repeat: 3,
            radius: 0.011, segments: 8, rings: 6,
            at: ["=xCrash2 + cos(rad(index * 120)) * 0.21", "=yFloor + 0.011", "=zCrash2 - sin(rad(index * 120)) * 0.21"],
            region: "dark",
        },
        {
            id: "crash2Cymbal", type: "mesh.lathe", when: "=extraCrash",
            profile: [
                [0, 0.026], [0.050, 0.020], [0.205, 0.0], [0.205, -0.003], [0.050, 0.016], [0, 0.022],
            ],
            segments: 32,
            rotate: [-18, 0, 14],
            at: ["=xCrash2", "=yCrash2 + 0.18", "=zCrash2"], region: "cymbal",
        },

        // --- Optional Drum Throne ---
        {
            id: "thronePost", type: "mesh.cylinder", when: "=includeThrone",
            radius: 0.014, height: "=yThrone - yFloor - 0.14", segments: 12,
            at: [0, "=yFloor + 0.10", "=zThrone"], region: "hardware",
        },
        {
            id: "throneLegs", type: "mesh.cylinder", when: "=includeThrone", repeat: 3,
            radius: 0.008, height: 0.26, segments: 10,
            rotate: ["=sin(rad(index * 120)) * 44", 0, "=cos(rad(index * 120)) * 44"],
            at: ["=cos(rad(index * 120)) * 0.18", "=yFloor + 0.012", "=zThrone - sin(rad(index * 120)) * 0.18"],
            region: "hardware",
        },
        {
            id: "throneFeet", type: "mesh.sphere", when: "=includeThrone", repeat: 3,
            radius: 0.011, segments: 8, rings: 6,
            at: ["=cos(rad(index * 120)) * 0.18", "=yFloor + 0.011", "=zThrone - sin(rad(index * 120)) * 0.18"],
            region: "dark",
        },
        {
            id: "throneSeat", type: "mesh.cylinder", when: "=includeThrone",
            radius: 0.165, height: 0.075, segments: 24, bevel: 0.018, bevelSegments: 3,
            at: [0, "=yThrone - 0.04", "=zThrone"], region: "throne",
        },
    ],
    limits: { maxSize: 3.0, minSize: 0.4, maxTriangles: 60000 },
};

export default drumKit;
