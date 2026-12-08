import type { ObjectDef } from "../mesha_object";

// A farm tractor facing +Z, centered on X = 0 and Z = 0, resting on y = 0 (all four tires
// touch y = 0). Features lugged rear and steered front tires, sculpted hood with grille and
// headlights, exhaust stack, curved rear fenders, rear three-point hitch, and an operator
// station selectable between open vintage, ROPS roll-bar canopy, or enclosed glass cab.

const FENDER_N = 10;
const fenderArc = (rIn: string, rOut: string, a0: number, a1: number): [string, string][] => [
    ...Array.from({ length: FENDER_N + 1 }, (_, k) => {
        const a = a0 + ((a1 - a0) * k) / FENDER_N;
        return [`=(${rOut}) * cos(rad(${a}))`, `=(${rOut}) * sin(rad(${a}))`] as [string, string];
    }),
    ...Array.from({ length: FENDER_N + 1 }, (_, k) => {
        const a = a1 - ((a1 - a0) * k) / FENDER_N;
        return [`=(${rIn}) * cos(rad(${a}))`, `=(${rIn}) * sin(rad(${a}))`] as [string, string];
    }),
];

export const tractorDef: ObjectDef = {
    id: "transport.tractor",
    name: "Tractor",
    category: "Transport",
    tags: [
        "tractor", "farm", "agricultural", "vehicle", "machine", "vintage", "modern",
        "diesel", "rop", "cab", "hitch", "tires", "ranch", "equipment",
    ],
    description: "A farm tractor with lugged rear and steered front tires, sculpted hood and grille, exhaust stack, curved fenders, three-point hitch and open, ROPS or enclosed glass cab.",
    featured: ["cabStyle", "wheelbase", "rearWheelDiameter", "steerAngle", "dualRear", "frontWeights", "bodyFinish", "rimFinish"],
    groups: [
        { id: "chassis", label: "Chassis and wheels" },
        { id: "cab", label: "Operator station" },
        { id: "details", label: "Equipment" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        // --- Chassis and wheels ---
        { id: "wheelbase", label: "Wheelbase", type: "number", default: 2.35, min: 1.85, max: 2.9, unit: "m", group: "chassis" },
        { id: "trackWidth", label: "Track width", type: "number", default: 1.72, min: 1.4, max: 2.15, unit: "m", group: "chassis" },
        { id: "rearWheelDiameter", label: "Rear wheel diameter", type: "number", default: 1.56, min: 1.25, max: 1.9, unit: "m", group: "chassis" },
        { id: "frontWheelDiameter", label: "Front wheel diameter", type: "number", default: 0.86, min: 0.68, max: 1.1, unit: "m", group: "chassis" },
        { id: "dualRear", label: "Dual rear tires", type: "bool", default: false, group: "chassis" },
        { id: "steerAngle", label: "Front wheel steer", type: "number", default: 0, min: -30, max: 30, unit: "deg", group: "chassis" },

        // --- Operator station ---
        { id: "cabStyle", label: "Cab style", type: "enum", default: "rops", options: ["open", "rops", "cab"], optionLabels: ["Open station", "ROPS canopy", "Enclosed glass cab"], group: "cab" },
        { id: "cabHeight", label: "Cab / ROPS height", type: "number", default: 1.45, min: 1.2, max: 1.75, unit: "m", group: "cab", visibleIf: "=cabStyle != 'open'" },

        // --- Equipment ---
        { id: "exhaust", label: "Vertical exhaust stack", type: "bool", default: true, group: "details" },
        { id: "frontWeights", label: "Front suitcase weights", type: "bool", default: true, group: "details" },
        { id: "rearHitch", label: "Three-point hitch", type: "bool", default: true, group: "details" },
        { id: "headlights", label: "Headlights", type: "bool", default: true, group: "details" },

        // --- Materials ---
        { id: "bodyFinish", label: "Hood and fenders", type: "material", default: "paint.brunswick", materials: ["paint", "metal"], group: "materials" },
        { id: "rimFinish", label: "Wheel rims", type: "material", default: "paint.signal", materials: ["paint", "metal"], group: "materials" },
        { id: "chassisFinish", label: "Chassis and engine", type: "material", default: "metal.black", materials: ["metal", "paint"], group: "materials" },
        { id: "seatFinish", label: "Seat", type: "material", default: "leather.black", materials: ["leather", "fabric", "rubber"], group: "materials" },
        { id: "glassFinish", label: "Cab glass", type: "material", default: "glass.window", materials: ["glass"], group: "materials", visibleIf: "=cabStyle == 'cab'" },
        { id: "tireFinish", label: "Tires", type: "material", default: "rubber.black", materials: ["rubber", "metal"], group: "materials" },
        { id: "seed", label: "Seed", type: "seed", default: 11, group: "materials", variation: 0 },
    ],
    derived: {
        // Wheel radii and axle positions.
        rR: "=rearWheelDiameter / 2",
        rF: "=frontWheelDiameter / 2",
        wR: "=clamp(rearWheelDiameter * 0.28, 0.34, 0.52)",
        wF: "=clamp(frontWheelDiameter * 0.28, 0.19, 0.30)",
        zR: "=-wheelbase * 0.44",
        zF: "=wheelbase * 0.56",
        xR: "=trackWidth / 2",
        xF: "=trackWidth * 0.46",

        // Chassis and hood heights.
        deckY: "=max(rF + 0.14, rR * 0.62)",
        hoodW: "=clamp(trackWidth * 0.34, 0.54, 0.72)",
        hoodH: "=clamp(rR * 0.62, 0.44, 0.64)",
        hoodTopY: "=deckY + hoodH",
        zCowl: "=zR + rR * 0.48",
        zNose: "=zF + rF * 0.58",
        hoodLen: "=zNose - zCowl",

        // Seat and cab dimensions.
        seatY: "=deckY + 0.32",
        seatZ: "=zR + 0.08",
        cabW: "=clamp(trackWidth - wR - 0.16, 0.96, 1.32)",
        cabL: "=clamp(wheelbase * 0.48, 1.05, 1.38)",
        cabZ0: "=zR - 0.28",
        cabZ1: "=cabZ0 + cabL",
        cabTopY: "=deckY + cabHeight",
    },
    rules: [
        { check: "=rearWheelDiameter > frontWheelDiameter + 0.25", message: "Rear wheels should be larger than front wheels." },
        { check: "=trackWidth >= hoodW + wR + 0.36", message: "Track width is too narrow for the rear tires and body." },
        { check: "=wheelbase >= rR + rF + 0.35", message: "Wheelbase is too short for these tire sizes." },
    ],
    regions: {
        body: { label: "Hood and fenders", material: "=bodyFinish" },
        rims: { label: "Wheel rims", material: "=rimFinish" },
        chassis: { label: "Chassis and engine", material: "=chassisFinish" },
        tires: { label: "Tires", material: "=tireFinish" },
        seat: { label: "Seat", material: "=seatFinish" },
        glass: { label: "Cab glass", material: "=glassFinish" },
        lights: { label: "Headlights", material: "glow.warmWhite" },
        exhaust: { label: "Exhaust and grille", material: "metal.gunmetal" },
    },
    presets: [
        { name: "Green row-crop", values: {} },
        {
            name: "Red vintage",
            values: {
                cabStyle: "open", wheelbase: 2.05, trackWidth: 1.54, rearWheelDiameter: 1.42, frontWheelDiameter: 0.76,
                dualRear: false, frontWeights: false, exhaust: true,
                bodyFinish: "paint.crimson", rimFinish: "paint.cream", chassisFinish: "metal.gunmetal", seatFinish: "leather.tan",
            },
        },
        {
            name: "Modern cab duals",
            values: {
                cabStyle: "cab", cabHeight: 1.55, wheelbase: 2.65, trackWidth: 1.92, rearWheelDiameter: 1.75, frontWheelDiameter: 0.96,
                dualRear: true, frontWeights: true, steerAngle: 12,
                bodyFinish: "paint.navy", rimFinish: "paint.white", chassisFinish: "metal.black", seatFinish: "fabric.charcoal",
            },
        },
        {
            name: "Harvest orange",
            values: {
                cabStyle: "rops", cabHeight: 1.42, wheelbase: 2.25, trackWidth: 1.66, steerAngle: -16,
                bodyFinish: "paint.terracotta", rimFinish: "paint.cream", chassisFinish: "metal.black",
            },
        },
        {
            name: "Rusted field relic",
            values: {
                cabStyle: "open", wheelbase: 2.1, trackWidth: 1.56, rearWheelDiameter: 1.44, frontWheelDiameter: 0.78,
                frontWeights: false, headlights: false,
                bodyFinish: "metal.rustRed", rimFinish: "metal.rust", chassisFinish: "metal.rustDark", seatFinish: "leather.brown",
            },
        },
    ],
    nodes: [
        // ================= Rear Wheels (Left & Right, optional Duals) =================
        { id: "rearTireBody", type: "mesh.cylinder", output: false, radius: "=rR - 0.025", height: "=wR", segments: 32, bevel: 0.055, bevelSegments: 3, rotate: [0, 0, -90], at: ["=wR / 2", 0, 0], region: "tires" },
        { id: "rearLug", type: "mesh.box", output: false, size: ["=wR * 0.44", 0.035, 0.075], radius: 0.008, segments: 1, at: ["=wR * 0.22", 0, "=rR - 0.02"], rotate: [0, 22, 0], region: "tires" },
        { id: "rearLugsL", type: "instance.radial", output: false, mesh: "@rearLug", count: 20 },
        { id: "rearLugR", type: "mesh.box", output: false, size: ["=wR * 0.44", 0.035, 0.075], radius: 0.008, segments: 1, at: ["=-wR * 0.22", 0, "=rR - 0.02"], rotate: [0, -22, 0], region: "tires" },
        { id: "rearLugsR", type: "instance.radial", output: false, mesh: "@rearLugR", count: 20 },
        { id: "rearRim", type: "mesh.cylinder", output: false, radius: "=rR * 0.56", height: "=wR * 0.72", segments: 24, bevel: 0.015, bevelSegments: 2, rotate: [0, 0, -90], at: ["=wR * 0.36", 0, 0], region: "rims" },
        { id: "rearHub", type: "mesh.cylinder", output: false, radius: "=rR * 0.16", height: "=wR * 0.92", segments: 16, bevel: 0.012, bevelSegments: 2, rotate: [0, 0, -90], at: ["=wR * 0.46", 0, 0], region: "chassis" },
        { id: "rearWheelProto", type: "geo.join", output: false, meshes: ["@rearTireBody", "@rearLugsL", "@rearLugsR", "@rearRim", "@rearHub"] },
        {
            id: "rearWheels", type: "geo.transform", repeat: 2, mesh: "@rearWheelProto",
            scale: ["=index == 0 ? -1 : 1", 1, 1],
            at: ["=(index == 0 ? -1 : 1) * xR", "=rR", "=zR"],
        },
        {
            id: "rearDualWheels", type: "geo.transform", when: "=dualRear", repeat: 2, mesh: "@rearWheelProto",
            scale: ["=index == 0 ? -1 : 1", 1, 1],
            at: ["=(index == 0 ? -1 : 1) * (xR + wR + 0.06)", "=rR", "=zR"],
        },

        // ================= Front Wheels (Steered Left & Right) =================
        { id: "frontTireBody", type: "mesh.cylinder", output: false, radius: "=rF - 0.018", height: "=wF", segments: 28, bevel: 0.04, bevelSegments: 3, rotate: [0, 0, -90], at: ["=wF / 2", 0, 0], region: "tires" },
        { id: "frontLug", type: "mesh.box", output: false, size: ["=wF * 0.78", 0.024, 0.05], radius: 0.006, segments: 1, at: [0, 0, "=rF - 0.015"], region: "tires" },
        { id: "frontLugs", type: "instance.radial", output: false, mesh: "@frontLug", count: 16 },
        { id: "frontRim", type: "mesh.cylinder", output: false, radius: "=rF * 0.56", height: "=wF * 0.76", segments: 20, bevel: 0.01, bevelSegments: 2, rotate: [0, 0, -90], at: ["=wF * 0.38", 0, 0], region: "rims" },
        { id: "frontHub", type: "mesh.cylinder", output: false, radius: "=rF * 0.18", height: "=wF * 0.95", segments: 14, bevel: 0.01, bevelSegments: 2, rotate: [0, 0, -90], at: ["=wF * 0.475", 0, 0], region: "chassis" },
        { id: "frontWheelProto", type: "geo.join", output: false, meshes: ["@frontTireBody", "@frontLugs", "@frontRim", "@frontHub"] },
        {
            id: "frontWheels", type: "geo.transform", repeat: 2, mesh: "@frontWheelProto",
            scale: ["=index == 0 ? -1 : 1", 1, 1],
            rotate: [0, "=steerAngle", 0],
            at: ["=(index == 0 ? -1 : 1) * xF", "=rF", "=zF"],
        },

        // ================= Chassis, Axles & Engine Block =================
        { id: "rearAxleHousing", type: "mesh.cylinder", radius: 0.12, height: "=trackWidth * (dualRear ? 1.32 : 1.02)", segments: 16, rotate: [0, 0, -90], at: ["=-trackWidth * (dualRear ? 0.66 : 0.51)", "=rR", "=zR"], region: "chassis" },
        { id: "frontAxleBeam", type: "mesh.box", size: ["=xF * 1.92", 0.11, 0.13], radius: 0.015, segments: 2, at: [0, "=rF", "=zF"], region: "chassis" },
        { id: "kingpins", type: "mesh.cylinder", repeat: 2, radius: 0.045, height: 0.24, segments: 12, at: ["=(index == 0 ? -1 : 1) * (xF - 0.1)", "=rF - 0.04", "=zF"], region: "chassis" },
        { id: "backboneFrame", type: "mesh.box", size: ["=hoodW * 0.72", 0.26, "=wheelbase + 0.45"], radius: 0.02, segments: 2, at: [0, "=deckY - 0.12", "=(zR + zF) / 2"], region: "chassis" },
        { id: "engineBlock", type: "mesh.box", size: ["=hoodW * 0.84", "=hoodH * 0.68", "=hoodLen * 0.85"], radius: 0.02, segments: 2, at: [0, "=deckY + hoodH * 0.34", "=(zCowl + zNose) / 2"], region: "chassis" },
        { id: "operatorPlatform", type: "mesh.box", size: ["=cabW", 0.06, "=cabL"], radius: 0.015, segments: 2, at: [0, "=deckY", "=(cabZ0 + cabZ1) / 2"], region: "chassis" },
        { id: "footSteps", type: "mesh.box", repeat: 2, size: [0.34, 0.035, 0.26], radius: 0.006, segments: 1, at: ["=(index == 0 ? -1 : 1) * (cabW / 2 + 0.1)", "=deckY * 0.56", "=zCowl - 0.12"], region: "chassis" },

        // ================= Sculpted Engine Hood, Grille & Headlights =================
        { id: "hoodMain", type: "mesh.box", size: ["=hoodW", "=hoodH * 0.56", "=hoodLen"], radius: 0.09, segments: 4, at: [0, "=hoodTopY - hoodH * 0.28", "=(zCowl + zNose) / 2"], region: "body" },
        { id: "noseGrille", type: "mesh.box", size: ["=hoodW * 0.78", "=hoodH * 0.46", 0.04], radius: 0.02, segments: 2, at: [0, "=hoodTopY - hoodH * 0.28", "=zNose + 0.005"], region: "exhaust" },
        { id: "grilleSlats", type: "mesh.box", repeat: 4, size: ["=hoodW * 0.72", 0.018, 0.02], at: [0, "=hoodTopY - hoodH * 0.42 + index * 0.075", "=zNose + 0.022"], region: "rims" },
        { id: "sideLouvers", type: "mesh.box", repeat: 6, size: [0.02, 0.14, 0.04], at: ["=(index % 2 == 0 ? -1 : 1) * (hoodW / 2 + 0.005)", "=hoodTopY - hoodH * 0.26", "=zCowl + hoodLen * (0.45 + floor(index / 2) * 0.14)"], region: "exhaust" },
        // Headlights.
        { id: "headlightPods", type: "mesh.cylinder", when: "=headlights", repeat: 2, radius: 0.075, height: 0.11, segments: 16, bevel: 0.01, rotate: [90, 0, 0], at: ["=(index == 0 ? -1 : 1) * (hoodW * 0.34)", "=hoodTopY - 0.14", "=zNose - 0.03"], region: "chassis" },
        { id: "headlightLenses", type: "mesh.cylinder", when: "=headlights", repeat: 2, radius: 0.06, height: 0.02, segments: 16, rotate: [90, 0, 0], at: ["=(index == 0 ? -1 : 1) * (hoodW * 0.34)", "=hoodTopY - 0.14", "=zNose + 0.07"], region: "lights" },
        // Vertical exhaust stack.
        { id: "exhaustPipe", type: "mesh.cylinder", when: "=exhaust", radius: 0.038, height: 0.85, segments: 14, at: ["=-hoodW * 0.28", "=hoodTopY - 0.04", "=zCowl + hoodLen * 0.42"], region: "exhaust" },
        { id: "exhaustMuffler", type: "mesh.cylinder", when: "=exhaust", radius: 0.068, height: 0.42, segments: 16, bevel: 0.015, bevelSegments: 2, at: ["=-hoodW * 0.28", "=hoodTopY + 0.22", "=zCowl + hoodLen * 0.42"], region: "exhaust" },
        { id: "exhaustTip", type: "mesh.cylinder", when: "=exhaust", radius: 0.036, height: 0.14, segments: 12, rotate: [35, 0, 0], at: ["=-hoodW * 0.28", "=hoodTopY + 0.78", "=zCowl + hoodLen * 0.42"], region: "exhaust" },

        // ================= Front Suitcase Weights =================
        { id: "weightBracket", type: "mesh.box", when: "=frontWeights", size: ["=hoodW * 0.88", 0.14, 0.22], radius: 0.015, segments: 2, at: [0, "=deckY - 0.04", "=zNose + 0.12"], region: "chassis" },
        { id: "weights", type: "mesh.box", when: "=frontWeights", repeat: 6, size: [0.055, 0.34, 0.26], radius: 0.012, segments: 2, at: ["=(index - 2.5) * 0.072", "=deckY + 0.04", "=zNose + 0.22"], region: "chassis" },

        // ================= Curved Rear Fenders =================
        { id: "fenderProfile", type: "curve.points", output: false, closed: true, points: fenderArc("rR + 0.07", "rR + 0.12", 18, 162) },
        {
            id: "rearFenders", type: "mesh.extrude", repeat: 2, outline: "@fenderProfile",
            height: "=wR * 1.04", rotate: [-90, -90, 0],
            at: ["=index == 0 ? -(xR + wR * 0.52) : xR - wR * 0.52", "=rR", "=zR"],
            region: "body",
        },

        // ================= Operator Controls & Seat =================
        { id: "dashConsole", type: "mesh.box", size: ["=hoodW * 0.76", 0.38, 0.26], radius: 0.03, segments: 2, at: [0, "=deckY + 0.38", "=zCowl - 0.12"], region: "chassis" },
        { id: "steeringCol", type: "mesh.cylinder", radius: 0.026, height: 0.48, segments: 12, rotate: [-32, 0, 0], at: [0, "=deckY + 0.46", "=zCowl - 0.14"], region: "chassis" },
        { id: "steeringWheel", type: "mesh.torus", major: 0.2, minor: 0.018, segments: 24, sides: 10, rotate: [-32, 0, 0], at: [0, "=deckY + 0.87", "=zCowl - 0.39"], region: "chassis" },
        { id: "seatCushion", type: "mesh.box", size: [0.46, 0.11, 0.42], radius: 0.035, segments: 2, at: [0, "=seatY", "=seatZ"], region: "seat" },
        { id: "seatBack", type: "mesh.box", size: [0.44, 0.38, 0.1], radius: 0.035, segments: 2, rotate: [-12, 0, 0], at: [0, "=seatY + 0.22", "=seatZ - 0.19"], region: "seat" },
        { id: "seatPedestal", type: "mesh.cylinder", radius: 0.09, height: 0.28, segments: 14, at: [0, "=deckY + 0.02", "=seatZ"], region: "chassis" },

        // ================= ROPS Canopy & Enclosed Glass Cab =================
        {
            id: "cabPosts", type: "mesh.box", when: "=cabStyle != 'open'", repeat: "=cabStyle == 'cab' ? 4 : 2",
            size: [0.065, "=cabHeight", 0.065], radius: 0.01, segments: 1,
            at: [
                "=(index % 2 == 0 ? -1 : 1) * (cabW / 2 - 0.04)",
                "=deckY + cabHeight / 2",
                "=cabStyle == 'cab' ? (index < 2 ? cabZ0 + 0.05 : cabZ1 - 0.05) : cabZ0 + 0.06",
            ],
            region: "chassis",
        },
        {
            id: "cabRoof", type: "mesh.box", when: "=cabStyle != 'open'",
            size: ["=cabW + 0.14", 0.11, "=cabL + 0.16"], radius: 0.04, segments: 2,
            at: [0, "=cabTopY + 0.04", "=(cabZ0 + cabZ1) / 2"],
            region: "body",
        },
        // Cab glazing (windshield, rear window, side windows).
        { id: "cabWindshield", type: "mesh.box", when: "=cabStyle == 'cab'", size: ["=cabW - 0.12", "=cabHeight - 0.26", 0.018], at: [0, "=deckY + cabHeight * 0.54", "=cabZ1 - 0.04"], region: "glass" },
        { id: "cabRearGlass", type: "mesh.box", when: "=cabStyle == 'cab'", size: ["=cabW - 0.12", "=cabHeight - 0.34", 0.018], at: [0, "=deckY + cabHeight * 0.56", "=cabZ0 + 0.04"], region: "glass" },
        { id: "cabSideGlass", type: "mesh.box", when: "=cabStyle == 'cab'", repeat: 2, size: [0.018, "=cabHeight - 0.26", "=cabL - 0.16"], at: ["=(index == 0 ? -1 : 1) * (cabW / 2 - 0.03)", "=deckY + cabHeight * 0.54", "=(cabZ0 + cabZ1) / 2"], region: "glass" },

        // ================= Rear Three-Point Hitch & Drawbar =================
        { id: "hitchArms", type: "mesh.box", when: "=rearHitch", repeat: 2, size: [0.045, 0.075, 0.72], radius: 0.01, segments: 1, at: ["=(index == 0 ? -1 : 1) * 0.32", "=rR * 0.62", "=zR - 0.42"], rotate: [8, "=(index == 0 ? -1 : 1) * 8", 0], region: "chassis" },
        { id: "hitchTopLink", type: "mesh.cylinder", when: "=rearHitch", radius: 0.025, height: 0.62, segments: 10, rotate: [105, 0, 0], at: [0, "=rR * 0.98", "=zR - 0.12"], region: "chassis" },
        { id: "drawbar", type: "mesh.box", when: "=rearHitch", size: [0.1, 0.04, 0.65], radius: 0.008, segments: 1, at: [0, "=rR * 0.44", "=zR - 0.38"], region: "chassis" },
    ],
    limits: { maxSize: 10, minSize: 1.5, maxTriangles: 120000 },
};

export default tractorDef;
