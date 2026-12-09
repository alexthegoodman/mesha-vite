import type { ObjectDef } from "../mesha_object";

// A tracked hydraulic excavator facing +Z, centered on X = 0, resting cleanly on y = 0.
// Features a tracked undercarriage with sprockets, idlers, rollers, grouser cleats, and optional
// front dozer blade; a 360-degree slewing upper house with sculpted counterweight, exhaust
// stack, and enclosed glass cab with interior seat & joysticks; and an articulated gooseneck
// boom, dipper stick, hydraulic cylinders, and toothed digging bucket.

export const excavatorDef: ObjectDef = {
    id: "transport.excavator",
    name: "Excavator",
    category: "Transport",
    tags: [
        "excavator", "digger", "construction", "industrial", "vehicle", "heavy",
        "tracked", "hydraulic", "bucket", "earthmover", "machinery", "equipment",
    ],
    description: "A tracked hydraulic excavator with 360-degree slewing upper house, enclosed glass cab, optional dozer blade, gooseneck boom, dipper stick, and toothed bucket.",
    featured: [
        "swingAngle", "boomAngle", "stickAngle", "bucketAngle",
        "dozerBlade", "bucketWidth", "bodyFinish", "trackFinish",
    ],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "arm", label: "Boom, stick and bucket" },
        { id: "chassis", label: "Undercarriage and cab" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        // --- Dimensions ---
        { id: "trackLength", label: "Track length", type: "number", default: 3.1, min: 2.4, max: 4.1, unit: "m", group: "size" },
        { id: "trackWidth", label: "Undercarriage width", type: "number", default: 2.15, min: 1.65, max: 2.75, unit: "m", group: "size" },
        { id: "boomLength", label: "Boom length", type: "number", default: 2.75, min: 2.2, max: 3.5, unit: "m", group: "size" },
        { id: "bucketWidth", label: "Bucket width", type: "number", default: 0.72, min: 0.45, max: 1.1, unit: "m", group: "size" },

        // --- Boom, stick and bucket ---
        { id: "swingAngle", label: "House swing", type: "number", default: 0, min: -180, max: 180, unit: "deg", group: "arm" },
        { id: "boomAngle", label: "Boom angle", type: "number", default: 38, min: 26, max: 68, unit: "deg", group: "arm" },
        { id: "stickAngle", label: "Stick angle", type: "number", default: -18, min: -55, max: 40, unit: "deg", group: "arm" },
        { id: "bucketAngle", label: "Bucket curl", type: "number", default: 18, min: -60, max: 70, unit: "deg", group: "arm" },

        // --- Undercarriage and cab ---
        { id: "dozerBlade", label: "Front dozer blade", type: "bool", default: true, group: "chassis" },
        { id: "lights", label: "Work lights & beacon", type: "bool", default: true, group: "chassis" },

        // --- Materials ---
        { id: "bodyFinish", label: "House and boom", type: "material", default: "paint.signal", materials: ["paint", "metal", "composite"], group: "materials" },
        { id: "chassisFinish", label: "Undercarriage and bucket", type: "material", default: "metal.gunmetal", materials: ["metal", "paint"], group: "materials" },
        { id: "trackFinish", label: "Tracks", type: "material", default: "metal.black", materials: ["metal", "rubber"], group: "materials" },
        { id: "cabFinish", label: "Cab frame", type: "material", default: "metal.black", materials: ["metal", "paint"], group: "materials" },
        { id: "seatFinish", label: "Seat", type: "material", default: "fabric.charcoal", materials: ["fabric", "leather"], group: "materials" },
        { id: "glassFinish", label: "Cab glass", type: "material", default: "glass.window", materials: ["glass"], group: "materials" },
        { id: "beaconFinish", label: "Warning beacon", type: "material", default: "glow.amber", materials: ["glow"], group: "materials", visibleIf: "=lights" },
    ],
    derived: {
        // Track & undercarriage geometry
        shoeW: "=clamp(trackWidth * 0.22, 0.36, 0.56)",
        trackX: "=trackWidth / 2 - shoeW / 2",
        trackR: "=clamp(trackLength * 0.11, 0.28, 0.38)",
        trackH: "=trackR * 2",
        trackSpan: "=trackLength - trackH",
        carbodyY: "=trackH * 0.68",
        slewTopY: "=carbodyY + 0.34",

        // Upper house dimensions
        houseW: "=clamp(trackWidth * 0.94, 1.55, 2.45)",
        houseL: "=clamp(trackLength * 0.78, 1.95, 3.05)",
        deckY: "=slewTopY + 0.06",
        cwH: 0.78,
        cabW: "=clamp(houseW * 0.44, 0.76, 1.04)",
        cabH: 1.44,
        cabL: "=clamp(houseL * 0.56, 1.15, 1.65)",
        cabX: "=-houseW * 0.25",
        cabZ: "=houseL * 0.08",

        // Articulated boom, stick & bucket kinematics
        stickLen: "=clamp(boomLength * 0.58, 1.25, 1.85)",
        boomX: "=houseW * 0.12",
        boomPivotY: "=deckY + 0.38",
        boomPivotZ: "=houseL * 0.18",
        // Gooseneck boom mid-knuckle & tip in boom-local coordinates
        boomMidZ: "=boomLength * 0.52",
        boomMidY: "=boomLength * 0.16",
        boomTipZ: "=boomLength",
        boomTipY: "=-boomLength * 0.04",
        bucketR: 0.34,

        // Boom lift cylinder kinematics (house lug -> boom underside lug)
        cylY0: "=deckY + 0.22",
        cylZ0: "=boomPivotZ + 0.12",
        cylY1: "=boomPivotY + (boomLength * 0.42) * sin(rad(boomAngle)) - 0.08 * cos(rad(boomAngle))",
        cylZ1: "=boomPivotZ + (boomLength * 0.42) * cos(rad(boomAngle)) + 0.08 * sin(rad(boomAngle))",
        cylDy: "=cylY1 - cylY0",
        cylDz: "=cylZ1 - cylZ0",
        cylLen: "=sqrt(cylDy * cylDy + cylDz * cylDz)",
        cylPitch: "=deg(atan2(cylDz, cylDy))",

        // Stick cylinder kinematics (boom top lug -> stick top lug in boom-local space)
        sCylY0: "=boomMidY * 0.55 + 0.16",
        sCylZ0: "=boomMidZ * 0.42",
        sCylY1: "=boomTipY + 0.26 * cos(rad(stickAngle))",
        sCylZ1: "=boomTipZ - 0.26 * sin(rad(stickAngle))",
        sCylDy: "=sCylY1 - sCylY0",
        sCylDz: "=sCylZ1 - sCylZ0",
        sCylLen: "=sqrt(sCylDy * sCylDy + sCylDz * sCylDz)",
        sCylPitch: "=deg(atan2(sCylDz, sCylDy))",
    },
    rules: [
        { check: "=trackWidth >= shoeW * 2.5", message: "Undercarriage width is too narrow for the tracks." },
        { check: "=boomLength >= stickLen + 0.75", message: "Boom must be longer than the dipper stick for ground clearance." },
    ],
    regions: {
        body: { label: "House & boom", material: "=bodyFinish" },
        chassis: { label: "Undercarriage & bucket", material: "=chassisFinish" },
        tracks: { label: "Tracks", material: "=trackFinish" },
        cab: { label: "Cab frame", material: "=cabFinish" },
        chrome: { label: "Hydraulic rods", material: "metal.chrome" },
        seat: { label: "Seat & controls", material: "=seatFinish" },
        glass: { label: "Cab glass", material: "=glassFinish" },
        headlights: { label: "Work lights", material: "glow.warmWhite" },
        beacon: { label: "Warning beacon", material: "=beaconFinish" },
        exhaust: { label: "Exhaust & teeth", material: "metal.steel" },
    },
    presets: [
        {
            name: "Construction yellow",
            values: {},
        },
        {
            name: "Compact urban digger",
            values: {
                trackLength: 2.5, trackWidth: 1.75, boomLength: 2.3, bucketWidth: 0.52,
                swingAngle: 28, boomAngle: 44, stickAngle: -28, bucketAngle: 32,
                dozerBlade: true, bodyFinish: "composite.orange",
            },
        },
        {
            name: "Heavy quarry excavator",
            values: {
                trackLength: 3.9, trackWidth: 2.65, boomLength: 3.35, bucketWidth: 0.98,
                swingAngle: -35, boomAngle: 32, stickAngle: 12, bucketAngle: -20,
                dozerBlade: false, bodyFinish: "paint.crimson", chassisFinish: "metal.black",
                glassFinish: "glass.windowTinted",
            },
        },
        {
            name: "Mining teal",
            values: {
                trackLength: 3.5, trackWidth: 2.4, boomLength: 3.05, bucketWidth: 0.86,
                swingAngle: 90, boomAngle: 52, stickAngle: -10, bucketAngle: 15,
                dozerBlade: false, bodyFinish: "paint.teal", cabFinish: "paint.white",
            },
        },
        {
            name: "Wasteland salvage",
            values: {
                dozerBlade: false, lights: false,
                swingAngle: -22, boomAngle: 30, stickAngle: -35, bucketAngle: 40,
                bodyFinish: "metal.rustYellow", chassisFinish: "metal.rustDark",
                trackFinish: "metal.rust", cabFinish: "metal.rustDark", seatFinish: "fabric.rust",
            },
        },
    ],
    nodes: [
        // ================= Tracked Undercarriage (Rests on y = 0) =================
        { id: "trackSideBeam", type: "mesh.box", output: false, size: ["=shoeW * 0.62", "=trackH * 0.56", "=trackSpan"], radius: 0.02, segments: 2, at: [0, "=trackR", 0], region: "chassis" },
        { id: "sprocketRear", type: "mesh.cylinder", output: false, radius: "=trackR - 0.035", height: "=shoeW * 0.78", segments: 20, bevel: 0.015, bevelSegments: 2, rotate: [0, 0, -90], at: ["=-shoeW * 0.39", "=trackR", "=-trackSpan / 2"], region: "chassis" },
        { id: "idlerFront", type: "mesh.cylinder", output: false, radius: "=trackR - 0.035", height: "=shoeW * 0.78", segments: 20, bevel: 0.015, bevelSegments: 2, rotate: [0, 0, -90], at: ["=-shoeW * 0.39", "=trackR", "=trackSpan / 2"], region: "chassis" },
        { id: "lowerRollers", type: "mesh.cylinder", output: false, repeat: 5, radius: 0.09, height: "=shoeW * 0.72", segments: 12, rotate: [0, 0, -90], at: ["=-shoeW * 0.36", 0.11, "=(index - 2) * (trackSpan * 0.2)"], region: "chassis" },
        // Track belt top, bottom, and curved ends (bottom rests at y = 0)
        { id: "trackBeltBottom", type: "mesh.box", output: false, size: ["=shoeW", 0.045, "=trackSpan"], radius: 0.008, segments: 1, at: [0, 0.0225, 0], region: "tracks" },
        { id: "trackBeltTop", type: "mesh.box", output: false, size: ["=shoeW", 0.045, "=trackSpan"], radius: 0.008, segments: 1, at: [0, "=trackH - 0.0225", 0], region: "tracks" },
        { id: "trackEndRear", type: "mesh.cylinder", output: false, radius: "=trackR", height: "=shoeW", segments: 20, bevel: 0.008, bevelSegments: 2, rotate: [0, 0, -90], at: ["=-shoeW / 2", "=trackR", "=-trackSpan / 2"], region: "tracks" },
        { id: "trackEndFront", type: "mesh.cylinder", output: false, radius: "=trackR", height: "=shoeW", segments: 20, bevel: 0.008, bevelSegments: 2, rotate: [0, 0, -90], at: ["=-shoeW / 2", "=trackR", "=trackSpan / 2"], region: "tracks" },
        { id: "grousersBottom", type: "mesh.box", output: false, repeat: 8, size: ["=shoeW * 0.96", 0.016, 0.04], at: [0, 0.008, "=(index - 3.5) * (trackSpan / 7.5)"], region: "tracks" },
        { id: "grousersTop", type: "mesh.box", output: false, repeat: 8, size: ["=shoeW * 0.96", 0.016, 0.04], at: [0, "=trackH + 0.004", "=(index - 3.5) * (trackSpan / 7.5)"], region: "tracks" },
        { id: "trackUnitProto", type: "geo.join", output: false, meshes: ["@trackSideBeam", "@sprocketRear", "@idlerFront", "@lowerRollers", "@trackBeltBottom", "@trackBeltTop", "@trackEndRear", "@trackEndFront", "@grousersBottom", "@grousersTop"] },
        {
            id: "tracks", type: "geo.transform", repeat: 2, mesh: "@trackUnitProto",
            at: ["=(index == 0 ? -1 : 1) * trackX", 0, 0],
        },

        // Center carbody H-frame & slewing ring
        { id: "carbodyCross", type: "mesh.box", size: ["=trackWidth - shoeW", 0.24, "=trackSpan * 0.52"], radius: 0.02, segments: 2, at: [0, "=carbodyY", 0], region: "chassis" },
        { id: "slewRing", type: "mesh.cylinder", radius: "=clamp(trackWidth * 0.26, 0.42, 0.62)", height: 0.22, segments: 24, bevel: 0.015, bevelSegments: 2, at: [0, "=carbodyY + 0.12", 0], region: "chassis" },

        // Optional front dozer blade (lifts slightly clear of y = 0)
        { id: "bladeArms", type: "mesh.box", when: "=dozerBlade", repeat: 2, size: [0.09, 0.1, 0.72], radius: 0.012, segments: 1, rotate: [12, 0, 0], at: ["=(index == 0 ? -1 : 1) * (trackWidth * 0.28)", "=carbodyY - 0.1", "=trackLength * 0.48"], region: "chassis" },
        { id: "bladeMoldboard", type: "mesh.box", when: "=dozerBlade", size: ["=trackWidth + 0.08", 0.42, 0.09], radius: 0.02, segments: 2, rotate: [-10, 0, 0], at: [0, 0.26, "=trackLength * 0.62"], region: "chassis" },
        { id: "bladeEdge", type: "mesh.box", when: "=dozerBlade", size: ["=trackWidth + 0.1", 0.05, 0.04], radius: 0.005, segments: 1, at: [0, 0.065, "=trackLength * 0.64"], region: "exhaust" },

        // ================= Rotating Upper House (Swings by swingAngle) =================
        { id: "houseDeck", type: "mesh.box", output: false, size: ["=houseW", 0.16, "=houseL * 0.88"], radius: 0.03, segments: 2, at: [0, "=deckY + 0.08", "=-houseL * 0.04"], region: "chassis" },
        // Rounded rear counterweight
        { id: "counterweight", type: "mesh.box", output: false, size: ["=houseW", "=cwH", 0.62], radius: 0.14, segments: 3, at: [0, "=deckY + cwH / 2 + 0.04", "=-houseL * 0.42"], region: "body" },
        { id: "cwVents", type: "mesh.box", output: false, repeat: 4, size: ["=houseW * 0.54", 0.025, 0.03], at: [0, "=deckY + cwH - 0.14 - index * 0.065", "=-houseL * 0.42 - 0.305"], region: "chassis" },
        // Engine compartment hood & exhaust stack
        { id: "engineHood", type: "mesh.box", output: false, size: ["=houseW * 0.56", 0.56, "=houseL * 0.46"], radius: 0.08, segments: 3, at: ["=houseW * 0.18", "=deckY + 0.42", "=-houseL * 0.16"], region: "body" },
        { id: "exhaustPipe", type: "mesh.cylinder", output: false, radius: 0.042, height: 0.52, segments: 14, at: ["=houseW * 0.3", "=deckY + 0.62", "=-houseL * 0.28"], region: "exhaust" },
        { id: "exhaustTip", type: "mesh.cylinder", output: false, radius: 0.038, height: 0.12, segments: 12, rotate: [-32, 0, 0], at: ["=houseW * 0.3", "=deckY + 1.14", "=-houseL * 0.28"], region: "exhaust" },

        // Enclosed Glass Cab (offset to -X)
        { id: "cabBase", type: "mesh.box", output: false, size: ["=cabW", 0.14, "=cabL"], radius: 0.02, segments: 2, at: ["=cabX", "=deckY + 0.12", "=cabZ"], region: "cab" },
        {
            id: "cabPosts", type: "mesh.box", output: false, repeat: 4,
            size: [0.055, "=cabH", 0.055], radius: 0.008, segments: 1,
            at: [
                "=cabX + (index % 2 == 0 ? -1 : 1) * (cabW / 2 - 0.03)",
                "=deckY + 0.16 + cabH / 2",
                "=cabZ + (index < 2 ? -1 : 1) * (cabL / 2 - 0.03)",
            ],
            region: "cab",
        },
        { id: "cabRoof", type: "mesh.box", output: false, size: ["=cabW + 0.06", 0.08, "=cabL + 0.08"], radius: 0.025, segments: 2, at: ["=cabX", "=deckY + 0.18 + cabH", "=cabZ"], region: "body" },
        // Glazing panes
        { id: "cabWindshield", type: "mesh.box", output: false, size: ["=cabW - 0.1", "=cabH - 0.24", 0.016], at: ["=cabX", "=deckY + 0.2 + cabH / 2", "=cabZ + cabL / 2 - 0.03"], region: "glass" },
        { id: "cabRearGlass", type: "mesh.box", output: false, size: ["=cabW - 0.1", "=cabH - 0.34", 0.016], at: ["=cabX", "=deckY + 0.25 + cabH / 2", "=cabZ - cabL / 2 + 0.03"], region: "glass" },
        { id: "cabSideGlass", type: "mesh.box", output: false, repeat: 2, size: [0.016, "=cabH - 0.26", "=cabL - 0.14"], at: ["=cabX + (index == 0 ? -1 : 1) * (cabW / 2 - 0.025)", "=deckY + 0.22 + cabH / 2", "=cabZ"], region: "glass" },
        // Interior operator seat & dual joysticks
        { id: "cabSeatCushion", type: "mesh.box", output: false, size: [0.42, 0.09, 0.38], radius: 0.025, segments: 2, at: ["=cabX", "=deckY + 0.42", "=cabZ - 0.08"], region: "seat" },
        { id: "cabSeatBack", type: "mesh.box", output: false, size: [0.4, 0.42, 0.09], radius: 0.025, segments: 2, rotate: [-10, 0, 0], at: ["=cabX", "=deckY + 0.66", "=cabZ - 0.25"], region: "seat" },
        { id: "cabJoysticks", type: "mesh.cylinder", output: false, repeat: 2, radius: 0.014, height: 0.2, segments: 8, rotate: [12, 0, 0], at: ["=cabX + (index == 0 ? -0.22 : 0.22)", "=deckY + 0.56", "=cabZ + 0.06"], region: "cab" },
        // Work lights & roof beacon
        { id: "cabHeadlights", type: "mesh.box", output: false, when: "=lights", repeat: 2, size: [0.1, 0.07, 0.05], radius: 0.01, segments: 1, at: ["=cabX + (index == 0 ? -0.22 : 0.22)", "=deckY + 0.16 + cabH", "=cabZ + cabL / 2 + 0.03"], region: "headlights" },
        { id: "beaconBase", type: "mesh.cylinder", output: false, when: "=lights", radius: 0.045, height: 0.04, segments: 14, at: ["=cabX", "=deckY + 0.22 + cabH", "=cabZ - cabL / 2 + 0.12"], region: "cab" },
        { id: "beaconDome", type: "mesh.cylinder", output: false, when: "=lights", radius: 0.036, height: 0.08, segments: 14, bevel: 0.015, bevelSegments: 2, at: ["=cabX", "=deckY + 0.26 + cabH", "=cabZ - cabL / 2 + 0.12"], region: "beacon" },

        // ================= Articulated Bucket -> Stick -> Boom =================
        // 1. Bucket (local origin at bucket hinge pin)
        {
            id: "bucketSideProfile", type: "curve.points", output: false, closed: true,
            points: [
                [0, 0],
                [0.12, -0.06],
                [0.34, -0.24],
                [0.36, -0.46],
                [0.08, -0.54],
                [-0.22, -0.44],
                [-0.3, -0.18],
                [-0.14, 0.04],
            ],
        },
        {
            id: "bucketBody", type: "mesh.extrude", output: false,
            outline: "@bucketSideProfile", height: "=bucketWidth", bevel: 0.012, bevelSegments: 2,
            rotate: [0, 0, 90],
            at: ["=bucketWidth / 2", 0, 0],
            region: "chassis",
        },
        {
            id: "bucketTeeth", type: "mesh.cone", output: false, repeat: 4,
            bottomRadius: 0.032, topRadius: 0.008, height: 0.14, segments: 6,
            rotate: [-110, 0, 0],
            at: ["=(index - 1.5) * (bucketWidth * 0.24)", -0.35, -0.44],
            region: "exhaust",
        },
        { id: "bucketUnit", type: "geo.join", output: false, meshes: ["@bucketBody", "@bucketTeeth"] },
        {
            id: "bucketPlaced", type: "geo.transform", output: false, mesh: "@bucketUnit",
            rotate: ["=bucketAngle", 0, 0],
            at: [0, "=-stickLen", 0],
        },

        // 2. Dipper Stick (local origin at boom-tip pin; extends down to -stickLen)
        { id: "stickArm", type: "mesh.box", output: false, size: [0.16, "=stickLen + 0.34", 0.22], radius: 0.025, segments: 2, at: [0, "=-stickLen / 2 + 0.16", 0], region: "body" },
        { id: "stickCylBarrel", type: "mesh.cylinder", output: false, radius: 0.052, height: "=stickLen * 0.56", segments: 14, at: [0, "=-stickLen * 0.62", 0.16], region: "chassis" },
        { id: "stickCylRod", type: "mesh.cylinder", output: false, radius: 0.028, height: "=stickLen * 0.45", segments: 12, at: [0, "=-stickLen * 0.96", 0.16], region: "chrome" },
        { id: "stickUnit", type: "geo.join", output: false, meshes: ["@stickArm", "@stickCylBarrel", "@stickCylRod", "@bucketPlaced"] },
        {
            id: "stickPlaced", type: "geo.transform", output: false, mesh: "@stickUnit",
            rotate: ["=stickAngle", 0, 0],
            at: [0, "=boomTipY", "=boomTipZ"],
        },

        // 3. Gooseneck Boom (local origin at house boom-foot pin; extends along +Z to boomTipZ)
        {
            id: "boomProfile", type: "curve.points", output: false, closed: true,
            points: [
                [-0.14, 0],
                [0.16, 0.02],
                ["=boomMidY + 0.2", "=boomMidZ"],
                ["=boomTipY + 0.11", "=boomTipZ + 0.06"],
                ["=boomTipY - 0.1", "=boomTipZ + 0.06"],
                ["=boomMidY - 0.14", "=boomMidZ + 0.06"],
            ],
        },
        {
            id: "boomMain", type: "mesh.extrude", output: false,
            outline: "@boomProfile", height: 0.22, bevel: 0.015, bevelSegments: 2,
            rotate: [0, 0, 90],
            at: [0.11, 0, 0],
            region: "body",
        },
        { id: "boomStickCylBarrel", type: "mesh.cylinder", output: false, radius: 0.056, height: "=sCylLen * 0.56", segments: 14, rotate: ["=sCylPitch", 0, 0], at: [0, "=sCylY0", "=sCylZ0"], region: "chassis" },
        { id: "boomStickCylRod", type: "mesh.cylinder", output: false, radius: 0.032, height: "=sCylLen * 0.52", segments: 12, rotate: ["=sCylPitch", 0, 0], at: [0, "=sCylY0 + sCylDy * 0.48", "=sCylZ0 + sCylDz * 0.48"], region: "chrome" },
        { id: "boomUnit", type: "geo.join", output: false, meshes: ["@boomMain", "@boomStickCylBarrel", "@boomStickCylRod", "@stickPlaced"] },
        {
            id: "boomPlaced", type: "geo.transform", output: false, mesh: "@boomUnit",
            rotate: ["=-boomAngle", 0, 0],
            at: ["=boomX", "=boomPivotY", "=boomPivotZ"],
        },
        // Dual main boom lift cylinders on the house (aimed from house lug to boom lug)
        { id: "boomLiftBarrels", type: "mesh.cylinder", output: false, repeat: 2, radius: 0.06, height: "=cylLen * 0.56", segments: 14, rotate: ["=cylPitch", 0, 0], at: ["=boomX + (index == 0 ? -0.17 : 0.17)", "=cylY0", "=cylZ0"], region: "chassis" },
        { id: "boomLiftRods", type: "mesh.cylinder", output: false, repeat: 2, radius: 0.035, height: "=cylLen * 0.52", segments: 12, rotate: ["=cylPitch", 0, 0], at: ["=boomX + (index == 0 ? -0.17 : 0.17)", "=cylY0 + cylDy * 0.48", "=cylZ0 + cylDz * 0.48"], region: "chrome" },

        // Join entire upper house + boom assembly and slew by swingAngle
        {
            id: "upperHouseUnit", type: "geo.join", output: false,
            meshes: [
                "@houseDeck", "@counterweight", "@cwVents", "@engineHood", "@exhaustPipe", "@exhaustTip",
                "@cabBase", "@cabPosts", "@cabRoof", "@cabWindshield", "@cabRearGlass", "@cabSideGlass",
                "@cabSeatCushion", "@cabSeatBack", "@cabJoysticks", "@cabHeadlights", "@beaconBase", "@beaconDome",
                "@boomPlaced", "@boomLiftBarrels", "@boomLiftRods",
            ],
        },
        {
            id: "upperHouse", type: "geo.transform", mesh: "@upperHouseUnit",
            rotate: [0, "=swingAngle", 0],
            at: [0, 0, 0],
        },
    ],
    limits: { maxSize: 12, minSize: 1.8, maxTriangles: 140000 },
};

export default excavatorDef;
