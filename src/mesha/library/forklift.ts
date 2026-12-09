import type { ObjectDef } from "../mesha_object";

// A counterbalanced industrial forklift facing +Z, centered on X = 0, resting cleanly on y = 0.
// Features cushion or pneumatic tires, rear-wheel steering, sculpted counterweight with cooling
// vents, operator station with hydraulic levers & spinner-knob steering wheel, ROPS overhead
// guard or enclosed glass cab, tilting dual-stage telescoping mast, load backrest, and
// adjustable tapered L-shaped forks.

const CW_ARC_N = 8;
const counterweightOutline = (halfW: string, zFront: string, zRear: string, rRear: string): [string, string][] => [
    [`=-(${halfW})`, `=${zFront}`],
    [`=${halfW}`, `=${zFront}`],
    // Rounded rear corners & curved counterweight back
    ...Array.from({ length: CW_ARC_N + 1 }, (_, k) => {
        const a = (Math.PI * k) / CW_ARC_N; // 0 (right +X) -> PI (left -X)
        const x = `=(${halfW} - ${rRear}) * cos(${a}) + (${rRear}) * cos(${a})`;
        const z = `=(${zRear}) + ${rRear} - (${rRear}) * sin(${a}) - 0.04 * sin(${a})`;
        return [x, z] as [string, string];
    }),
];

export const forkliftDef: ObjectDef = {
    id: "transport.forklift",
    name: "Forklift",
    category: "Transport",
    tags: [
        "forklift", "lift", "warehouse", "industrial", "construction", "vehicle",
        "cargo", "pallet", "logistics", "machinery", "equipment",
    ],
    description: "A counterbalanced industrial forklift with telescoping mast, adjustable tapered forks, tilt cylinders, steered rear wheels, operator station, and overhead guard.",
    featured: [
        "forkHeight", "mastTilt", "forkSpread", "forkLength",
        "tireType", "cabStyle", "steerAngle", "bodyFinish",
    ],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "mast", label: "Mast and forks" },
        { id: "chassis", label: "Chassis and cab" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        // --- Dimensions ---
        { id: "wheelbase", label: "Wheelbase", type: "number", default: 1.52, min: 1.25, max: 1.95, unit: "m", group: "size" },
        { id: "bodyWidth", label: "Body width", type: "number", default: 1.12, min: 0.94, max: 1.44, unit: "m", group: "size" },
        { id: "mastHeight", label: "Mast height", type: "number", default: 2.15, min: 1.75, max: 2.85, unit: "m", group: "size" },
        { id: "forkLength", label: "Fork length", type: "number", default: 1.12, min: 0.85, max: 1.55, unit: "m", group: "size" },

        // --- Mast and forks ---
        { id: "forkHeight", label: "Fork lift height", type: "number", default: 0.22, min: 0.04, max: 2.8, unit: "m", group: "mast" },
        { id: "mastTilt", label: "Mast tilt", type: "number", default: 2, min: -8, max: 10, unit: "deg", group: "mast" },
        { id: "forkSpread", label: "Fork spread", type: "number", default: 0.56, min: 0.28, max: 0.92, unit: "m", group: "mast" },
        { id: "loadBackrest", label: "Load backrest", type: "bool", default: true, group: "mast" },

        // --- Chassis and cab ---
        { id: "tireType", label: "Tire type", type: "enum", default: "pneumatic", options: ["cushion", "pneumatic"], optionLabels: ["Cushion (warehouse)", "Pneumatic (yard)"], group: "chassis" },
        { id: "steerAngle", label: "Rear wheel steer", type: "number", default: 0, min: -32, max: 32, unit: "deg", group: "chassis" },
        { id: "cabStyle", label: "Overhead guard", type: "enum", default: "rops", options: ["rops", "cab", "open"], optionLabels: ["ROPS cage", "Enclosed glass cab", "Open (no guard)"], group: "chassis" },
        { id: "lights", label: "Work lights & beacon", type: "bool", default: true, group: "chassis" },

        // --- Materials ---
        { id: "bodyFinish", label: "Body and counterweight", type: "material", default: "paint.signal", materials: ["paint", "metal", "composite"], group: "materials" },
        { id: "chassisFinish", label: "Chassis and guard", type: "material", default: "metal.black", materials: ["metal", "paint"], group: "materials" },
        { id: "mastFinish", label: "Mast and forks", type: "material", default: "metal.gunmetal", materials: ["metal", "paint"], group: "materials" },
        { id: "rimFinish", label: "Wheel rims", type: "material", default: "paint.black", materials: ["paint", "metal"], group: "materials" },
        { id: "seatFinish", label: "Seat", type: "material", default: "leather.black", materials: ["leather", "fabric", "rubber"], group: "materials" },
        { id: "tireFinish", label: "Tires", type: "material", default: "rubber.black", materials: ["rubber", "metal"], group: "materials" },
        { id: "glassFinish", label: "Cab glass", type: "material", default: "glass.window", materials: ["glass"], group: "materials", visibleIf: "=cabStyle == 'cab'" },
        { id: "beaconFinish", label: "Warning beacon", type: "material", default: "glow.amber", materials: ["glow"], group: "materials", visibleIf: "=lights" },
    ],
    derived: {
        // Tire & axle geometry (front drive wheels larger than rear steer wheels)
        isPneumatic: "=tireType == 'pneumatic'",
        rF: "=isPneumatic ? 0.32 : 0.27",
        rR: "=isPneumatic ? 0.24 : 0.21",
        wF: "=isPneumatic ? 0.19 : 0.16",
        wR: "=isPneumatic ? 0.15 : 0.13",
        zF: "=wheelbase * 0.44",
        zR: "=-wheelbase * 0.56",
        xF: "=bodyWidth / 2 - wF * 0.52",
        xR: "=bodyWidth * 0.36",

        // Chassis & counterweight bounds
        deckY: "=max(rF * 0.78, rR + 0.04)",
        tubW: "=bodyWidth - wF * 1.15",
        zCowl: "=zF - rF * 0.45",
        zRearEnd: "=zR - rR * 1.35",
        zCounterFront: "=zR + 0.12",
        cwHeight: "=clamp(rR * 2.2 + 0.44, 0.78, 0.98)",
        cwTopY: "=deckY * 0.55 + cwHeight",

        // Operator station & overhead guard
        cabW: "=clamp(bodyWidth * 0.84, 0.78, 1.18)",
        cabZ0: "=zCounterFront + 0.04",
        cabZ1: "=zCowl - 0.04",
        guardTopY: "=max(mastHeight - 0.08, deckY + 1.56)",
        seatY: "=deckY + 0.46",
        seatZ: "=zCounterFront + 0.24",

        // Mast & fork kinematics
        zMast: "=zF + rF * 0.92",
        mastPivotY: "=rF * 0.72",
        mastW: "=clamp(bodyWidth * 0.76, 0.68, 1.06)",
        // Prevent fork tips from dipping below y = 0 when tilted forward
        forkFloorClearance: "=mastTilt < 0 ? forkLength * sin(rad(-mastTilt)) + 0.025 : 0.02",
        forkY: "=clamp(forkHeight, forkFloorClearance, mastHeight * 1.55)",
        carriageY: "=forkY - mastPivotY",
        innerStageLift: "=max(0, forkY - mastHeight * 0.52)",
        clampedSpread: "=min(forkSpread, mastW - 0.18)",
        forkW: 0.105,
        forkThick: 0.042,
        carriageW: "=mastW - 0.08",
        carriageH: 0.36,
    },
    rules: [
        { check: "=forkSpread <= mastW - 0.16", message: "Fork spread is wider than the mast carriage." },
        { check: "=bodyWidth >= 0.92", message: "Body width is too narrow for the tires and operator seat." },
    ],
    regions: {
        body: { label: "Body & counterweight", material: "=bodyFinish" },
        chassis: { label: "Chassis & guard", material: "=chassisFinish" },
        mast: { label: "Mast & forks", material: "=mastFinish" },
        chrome: { label: "Hydraulic rods", material: "metal.chrome" },
        rims: { label: "Wheel rims", material: "=rimFinish" },
        tires: { label: "Tires", material: "=tireFinish" },
        seat: { label: "Seat & trim", material: "=seatFinish" },
        glass: { label: "Cab glass", material: "=glassFinish" },
        headlights: { label: "Work lights", material: "glow.warmWhite" },
        beacon: { label: "Warning beacon", material: "=beaconFinish" },
        taillights: { label: "Tail lights", material: "glow.red" },
        dash: { label: "Dash display", material: "glow.green" },
    },
    presets: [
        {
            name: "Warehouse yellow",
            values: {},
        },
        {
            name: "Compact cushion",
            values: {
                tireType: "cushion", wheelbase: 1.34, bodyWidth: 0.98, mastHeight: 1.95,
                forkLength: 1.02, forkHeight: 0.12, mastTilt: 3, forkSpread: 0.48,
                bodyFinish: "paint.crimson", rimFinish: "metal.steel",
            },
        },
        {
            name: "All-terrain enclosed cab",
            values: {
                tireType: "pneumatic", cabStyle: "cab", wheelbase: 1.72, bodyWidth: 1.28,
                mastHeight: 2.45, forkLength: 1.28, forkHeight: 1.35, mastTilt: 4,
                steerAngle: -18, bodyFinish: "composite.orange", chassisFinish: "metal.gunmetal",
                glassFinish: "glass.windowTinted",
            },
        },
        {
            name: "Port heavy-duty",
            values: {
                tireType: "pneumatic", cabStyle: "rops", wheelbase: 1.85, bodyWidth: 1.38,
                mastHeight: 2.65, forkLength: 1.45, forkHeight: 0.85, mastTilt: 0,
                steerAngle: 15, bodyFinish: "paint.teal", rimFinish: "paint.signal",
            },
        },
        {
            name: "Wasteland salvage",
            values: {
                tireType: "pneumatic", cabStyle: "open", lights: false,
                forkHeight: 0.48, mastTilt: -3, steerAngle: 22,
                bodyFinish: "metal.rustYellow", chassisFinish: "metal.rustDark",
                mastFinish: "metal.rust", rimFinish: "metal.rustRed", seatFinish: "leather.tan",
            },
        },
    ],
    nodes: [
        // ================= Front Drive Wheels (Fixed Straight) =================
        { id: "fTireBody", type: "mesh.cylinder", output: false, radius: "=rF - (isPneumatic ? 0.014 : 0)", height: "=wF", segments: 28, bevel: 0.025, bevelSegments: 3, rotate: [0, 0, -90], at: ["=-wF / 2", 0, 0], region: "tires" },
        { id: "fLug", type: "mesh.box", output: false, when: "=isPneumatic", size: ["=wF * 0.78", 0.018, 0.036], radius: 0.004, segments: 1, at: [0, 0, "=rF - 0.01"], region: "tires" },
        { id: "fLugs", type: "instance.radial", output: false, when: "=isPneumatic", mesh: "@fLug", count: 16 },
        { id: "fRim", type: "mesh.cylinder", output: false, radius: "=rF * 0.58", height: "=wF * 0.76", segments: 20, bevel: 0.01, bevelSegments: 2, rotate: [0, 0, -90], at: ["=-wF * 0.38", 0, 0], region: "rims" },
        { id: "fHub", type: "mesh.cylinder", output: false, radius: "=rF * 0.24", height: "=wF * 0.94", segments: 16, bevel: 0.008, bevelSegments: 2, rotate: [0, 0, -90], at: ["=-wF * 0.47", 0, 0], region: "chassis" },
        { id: "fWheelProto", type: "geo.join", output: false, meshes: ["@fTireBody", "@fLugs", "@fRim", "@fHub"] },
        {
            id: "frontWheels", type: "geo.transform", repeat: 2, mesh: "@fWheelProto",
            scale: ["=index == 0 ? -1 : 1", 1, 1],
            at: ["=(index == 0 ? -1 : 1) * xF", "=rF", "=zF"],
        },

        // ================= Rear Steer Wheels =================
        { id: "rTireBody", type: "mesh.cylinder", output: false, radius: "=rR - (isPneumatic ? 0.012 : 0)", height: "=wR", segments: 24, bevel: 0.02, bevelSegments: 3, rotate: [0, 0, -90], at: ["=-wR / 2", 0, 0], region: "tires" },
        { id: "rLug", type: "mesh.box", output: false, when: "=isPneumatic", size: ["=wR * 0.78", 0.014, 0.03], radius: 0.003, segments: 1, at: [0, 0, "=rR - 0.008"], region: "tires" },
        { id: "rLugs", type: "instance.radial", output: false, when: "=isPneumatic", mesh: "@rLug", count: 14 },
        { id: "rRim", type: "mesh.cylinder", output: false, radius: "=rR * 0.56", height: "=wR * 0.76", segments: 18, bevel: 0.008, bevelSegments: 2, rotate: [0, 0, -90], at: ["=-wR * 0.38", 0, 0], region: "rims" },
        { id: "rHub", type: "mesh.cylinder", output: false, radius: "=rR * 0.24", height: "=wR * 0.92", segments: 14, bevel: 0.006, bevelSegments: 2, rotate: [0, 0, -90], at: ["=-wR * 0.46", 0, 0], region: "chassis" },
        { id: "rWheelProto", type: "geo.join", output: false, meshes: ["@rTireBody", "@rLugs", "@rRim", "@rHub"] },
        {
            id: "rearWheels", type: "geo.transform", repeat: 2, mesh: "@rWheelProto",
            scale: ["=index == 0 ? -1 : 1", 1, 1],
            rotate: [0, "=steerAngle", 0],
            at: ["=(index == 0 ? -1 : 1) * xR", "=rR", "=zR"],
        },

        // ================= Axles, Frame & Sculpted Counterweight =================
        { id: "frontAxle", type: "mesh.cylinder", radius: 0.09, height: "=xF * 1.92", segments: 16, rotate: [0, 0, -90], at: ["=-xF * 0.96", "=rF", "=zF"], region: "chassis" },
        { id: "rearAxleBeam", type: "mesh.box", size: ["=xR * 1.85", 0.09, 0.11], radius: 0.014, segments: 2, at: [0, "=rR", "=zR"], region: "chassis" },
        { id: "chassisTub", type: "mesh.box", size: ["=tubW", "=deckY * 0.65", "=wheelbase * 0.92"], radius: 0.025, segments: 2, at: [0, "=deckY * 0.55", "=(zF + zR) / 2"], region: "chassis" },
        { id: "sideSkirts", type: "mesh.box", repeat: 2, size: [0.06, "=deckY * 0.72", "=zCowl - zCounterFront"], radius: 0.015, segments: 2, at: ["=(index == 0 ? -1 : 1) * (bodyWidth / 2 - 0.03)", "=deckY * 0.65", "=(zCowl + zCounterFront) / 2"], region: "body" },
        { id: "frontFenders", type: "mesh.box", repeat: 2, size: ["=wF + 0.04", 0.04, "=rF * 1.65"], radius: 0.012, segments: 2, at: ["=(index == 0 ? -1 : 1) * xF", "=rF * 2 + 0.05", "=zF - 0.04"], region: "chassis" },

        // Sculpted wrap-around counterweight (lofted slightly inward toward top)
        {
            id: "cwBottomOutline", type: "curve.points", output: false, closed: true,
            points: counterweightOutline("bodyWidth / 2", "zCounterFront", "zRearEnd", "0.24"),
        },
        {
            id: "cwTopOutline", type: "curve.points", output: false, closed: true,
            points: counterweightOutline("bodyWidth / 2 - 0.03", "zCounterFront - 0.02", "zRearEnd + 0.04", "0.22"),
        },
        {
            id: "counterweight", type: "mesh.loft",
            bottom: "@cwBottomOutline", top: "@cwTopOutline", height: "=cwHeight",
            at: [0, "=deckY * 0.55", 0],
            region: "body",
        },
        { id: "cwVents", type: "mesh.box", repeat: 4, size: ["=bodyWidth * 0.44", 0.022, 0.03], radius: 0.005, segments: 1, at: [0, "=cwTopY - 0.14 - index * 0.055", "=zRearEnd + 0.02"], region: "chassis" },
        { id: "towPinSlot", type: "mesh.box", size: [0.14, 0.1, 0.08], radius: 0.01, segments: 1, at: [0, "=rR + 0.08", "=zRearEnd + 0.03"], region: "chassis" },
        { id: "towPin", type: "mesh.cylinder", radius: 0.018, height: 0.14, segments: 10, at: [0, "=rR + 0.02", "=zRearEnd + 0.01"], region: "mast" },
        { id: "tailLights", type: "mesh.box", repeat: 2, size: [0.09, 0.045, 0.025], radius: 0.006, segments: 1, at: ["=(index == 0 ? -1 : 1) * (bodyWidth * 0.32)", "=cwTopY - 0.08", "=zRearEnd + 0.03"], region: "taillights" },

        // ================= Engine Hood, Floorboard & Operator Station =================
        { id: "floorPlate", type: "mesh.box", size: ["=bodyWidth - 0.12", 0.03, "=zCowl - zCounterFront"], radius: 0.008, segments: 1, at: [0, "=deckY + 0.01", "=(zCowl + zCounterFront) / 2"], region: "chassis" },
        { id: "engineHood", type: "mesh.box", size: ["=cabW * 0.64", 0.34, 0.52], radius: 0.04, segments: 3, at: [0, "=deckY + 0.18", "=seatZ"], region: "body" },
        { id: "pedals", type: "mesh.box", repeat: 3, size: [0.065, 0.02, 0.11], radius: 0.004, segments: 1, rotate: [28, 0, 0], at: ["=(index - 1) * 0.11", "=deckY + 0.06", "=zCowl - 0.14"], region: "chassis" },

        // Contoured operator seat
        { id: "seatCushion", type: "mesh.box", size: [0.42, 0.09, 0.38], radius: 0.03, segments: 2, at: [0, "=seatY", "=seatZ"], region: "seat" },
        { id: "seatBack", type: "mesh.box", size: [0.4, 0.36, 0.085], radius: 0.03, segments: 2, rotate: [-12, 0, 0], at: [0, "=seatY + 0.2", "=seatZ - 0.17"], region: "seat" },
        { id: "seatArmrests", type: "mesh.box", repeat: 2, size: [0.05, 0.04, 0.24], radius: 0.012, segments: 1, at: ["=(index == 0 ? -1 : 1) * 0.22", "=seatY + 0.14", "=seatZ - 0.02"], region: "seat" },

        // Front cowl, steering column, spinner wheel & hydraulic levers
        { id: "frontCowl", type: "mesh.box", size: ["=cabW * 0.78", 0.44, 0.22], radius: 0.03, segments: 2, at: [0, "=deckY + 0.24", "=zCowl"], region: "body" },
        { id: "dashPod", type: "mesh.box", size: [0.34, 0.14, 0.14], radius: 0.02, segments: 2, rotate: [-28, 0, 0], at: [0, "=deckY + 0.52", "=zCowl - 0.04"], region: "chassis" },
        { id: "dashScreen", type: "mesh.box", size: [0.12, 0.055, 0.01], at: [0, "=deckY + 0.55", "=zCowl - 0.105"], rotate: [-28, 0, 0], region: "dash" },
        { id: "steeringCol", type: "mesh.cylinder", radius: 0.024, height: 0.44, segments: 12, rotate: [-28, 0, 0], at: [0, "=deckY + 0.46", "=zCowl - 0.08"], region: "chassis" },
        { id: "steeringWheel", type: "mesh.torus", major: 0.16, minor: 0.016, segments: 24, sides: 10, rotate: [-28, 0, 0], at: [0, "=deckY + 0.85", "=zCowl - 0.28"], region: "chassis" },
        { id: "spinnerKnob", type: "mesh.cylinder", radius: 0.018, height: 0.045, segments: 10, rotate: [-28, 0, 0], at: [-0.11, "=deckY + 0.82", "=zCowl - 0.21"], region: "seat" },
        // Hydraulic control levers (lift, tilt, side-shift)
        { id: "leverStalks", type: "mesh.cylinder", repeat: 3, radius: 0.008, height: 0.18, segments: 8, rotate: [-14, 0, 0], at: ["=0.14 + index * 0.045", "=deckY + 0.54", "=zCowl - 0.05"], region: "chrome" },
        { id: "leverKnobs", type: "mesh.sphere", repeat: 3, radius: 0.018, segments: 10, at: ["=0.14 + index * 0.045", "=deckY + 0.63", "=zCowl - 0.07"], region: "seat" },

        // ================= Overhead Guard (ROPS) & Optional Glass Cab =================
        {
            id: "guardFrontPosts", type: "mesh.box", when: "=cabStyle != 'open'", repeat: 2,
            size: [0.055, "=guardTopY - deckY + 0.04", 0.055], radius: 0.008, segments: 1,
            rotate: [-8, 0, 0],
            at: ["=(index == 0 ? -1 : 1) * (cabW / 2 - 0.03)", "=(deckY + guardTopY) / 2", "=cabZ1 - 0.06"],
            region: "chassis",
        },
        {
            id: "guardRearPosts", type: "mesh.box", when: "=cabStyle != 'open'", repeat: 2,
            size: [0.055, "=guardTopY - cwTopY + 0.06", 0.055], radius: 0.008, segments: 1,
            rotate: [5, 0, 0],
            at: ["=(index == 0 ? -1 : 1) * (cabW / 2 - 0.03)", "=(cwTopY + guardTopY) / 2", "=cabZ0 - 0.06"],
            region: "chassis",
        },
        {
            id: "guardRoofSides", type: "mesh.box", when: "=cabStyle != 'open'", repeat: 2,
            size: [0.055, 0.055, "=cabZ1 - cabZ0 + 0.18"], radius: 0.008, segments: 1,
            at: ["=(index == 0 ? -1 : 1) * (cabW / 2 - 0.03)", "=guardTopY", "=(cabZ0 + cabZ1) / 2 - 0.02"],
            region: "chassis",
        },
        {
            id: "guardRoofSlats", type: "mesh.box", when: "=cabStyle != 'open'", repeat: 6,
            size: ["=cabW - 0.06", 0.042, 0.035], radius: 0.005, segments: 1,
            at: [0, "=guardTopY", "=cabZ0 + 0.04 + index * ((cabZ1 - cabZ0 - 0.08) / 5)"],
            region: "chassis",
        },
        { id: "grabHandle", type: "mesh.cylinder", when: "=cabStyle != 'open'", radius: 0.012, height: 0.34, segments: 10, rotate: [-8, 0, 0], at: ["=-(cabW / 2 + 0.015)", "=deckY + 0.68", "=cabZ1 - 0.04"], region: "chassis" },

        // Enclosed cab glazing & roof cap
        { id: "cabRoofCap", type: "mesh.box", when: "=cabStyle == 'cab'", size: ["=cabW + 0.04", 0.04, "=cabZ1 - cabZ0 + 0.22"], radius: 0.015, segments: 2, at: [0, "=guardTopY + 0.035", "=(cabZ0 + cabZ1) / 2 - 0.02"], region: "body" },
        { id: "cabWindshield", type: "mesh.box", when: "=cabStyle == 'cab'", size: ["=cabW - 0.11", "=guardTopY - deckY - 0.5", 0.016], rotate: [-8, 0, 0], at: [0, "=(deckY + 0.44 + guardTopY) / 2", "=cabZ1 - 0.05"], region: "glass" },
        { id: "cabRearGlass", type: "mesh.box", when: "=cabStyle == 'cab'", size: ["=cabW - 0.11", "=guardTopY - cwTopY - 0.08", 0.016], rotate: [5, 0, 0], at: [0, "=(cwTopY + guardTopY) / 2", "=cabZ0 - 0.06"], region: "glass" },
        { id: "cabSideGlass", type: "mesh.box", when: "=cabStyle == 'cab'", repeat: 2, size: [0.016, "=guardTopY - deckY - 0.32", "=cabZ1 - cabZ0 - 0.16"], at: ["=(index == 0 ? -1 : 1) * (cabW / 2 - 0.03)", "=(deckY + 0.28 + guardTopY) / 2", "=(cabZ0 + cabZ1) / 2 - 0.02"], region: "glass" },

        // Work lights & warning strobe beacon
        { id: "headlightPods", type: "mesh.box", when: "=lights && cabStyle != 'open'", repeat: 2, size: [0.09, 0.075, 0.08], radius: 0.012, segments: 2, at: ["=(index == 0 ? -1 : 1) * (cabW / 2 - 0.06)", "=guardTopY - 0.08", "=cabZ1 + 0.02"], region: "chassis" },
        { id: "headlightLenses", type: "mesh.box", when: "=lights && cabStyle != 'open'", repeat: 2, size: [0.072, 0.056, 0.015], radius: 0.005, segments: 1, at: ["=(index == 0 ? -1 : 1) * (cabW / 2 - 0.06)", "=guardTopY - 0.08", "=cabZ1 + 0.06"], region: "headlights" },
        { id: "beaconBase", type: "mesh.cylinder", when: "=lights && cabStyle != 'open'", radius: 0.045, height: 0.035, segments: 14, at: [0, "=guardTopY + (cabStyle == 'cab' ? 0.055 : 0.02)", "=cabZ0 + 0.04"], region: "chassis" },
        { id: "beaconDome", type: "mesh.cylinder", when: "=lights && cabStyle != 'open'", radius: 0.036, height: 0.075, segments: 14, bevel: 0.015, bevelSegments: 2, at: [0, "=guardTopY + (cabStyle == 'cab' ? 0.09 : 0.055)", "=cabZ0 + 0.04"], region: "beacon" },

        // ================= Hydraulic Tilt Cylinders (Chassis -> Mast) =================
        { id: "tiltBarrels", type: "mesh.cylinder", repeat: 2, radius: 0.034, height: 0.34, segments: 12, rotate: [90, 0, 0], at: ["=(index == 0 ? -1 : 1) * (mastW * 0.36)", "=deckY + 0.16", "=zCowl - 0.04"], region: "chassis" },
        { id: "tiltRods", type: "mesh.cylinder", repeat: 2, radius: 0.018, height: 0.28, segments: 10, rotate: [90, 0, 0], at: ["=(index == 0 ? -1 : 1) * (mastW * 0.36)", "=deckY + 0.16", "=zCowl + 0.14"], region: "chrome" },

        // ================= Tilting Mast, Carriage & Tapered Forks =================
        // Built in local coordinates around mast pivot (0, 0, 0), then tilted by -mastTilt
        { id: "outerMastRails", type: "mesh.box", output: false, repeat: 2, size: [0.065, "=mastHeight - mastPivotY + 0.06", 0.11], radius: 0.008, segments: 1, at: ["=(index == 0 ? -1 : 1) * (mastW / 2 - 0.032)", "=(mastHeight - mastPivotY) / 2 - 0.03", 0], region: "mast" },
        { id: "outerMastCross", type: "mesh.box", output: false, repeat: 3, size: ["=mastW - 0.08", 0.06, 0.05], radius: 0.006, segments: 1, at: [0, "=0.06 + index * ((mastHeight - mastPivotY - 0.14) / 2)", -0.025], region: "mast" },
        // Inner telescoping mast stage
        { id: "innerMastRails", type: "mesh.box", output: false, repeat: 2, size: [0.048, "=mastHeight - mastPivotY - 0.06", 0.08], radius: 0.006, segments: 1, at: ["=(index == 0 ? -1 : 1) * (mastW / 2 - 0.095)", "=innerStageLift + (mastHeight - mastPivotY - 0.06) / 2", 0.015], region: "mast" },
        { id: "innerMastTop", type: "mesh.box", output: false, size: ["=mastW - 0.18", 0.065, 0.065], radius: 0.008, segments: 1, at: [0, "=innerStageLift + mastHeight - mastPivotY - 0.06", 0.015], region: "mast" },
        // Center hydraulic lift cylinder
        { id: "liftBarrel", type: "mesh.cylinder", output: false, radius: 0.042, height: "=mastHeight * 0.64", segments: 14, at: [0, 0.04, -0.01], region: "chassis" },
        { id: "liftRod", type: "mesh.cylinder", output: false, radius: 0.024, height: "=innerStageLift + mastHeight * 0.45", segments: 12, at: [0, "=mastHeight * 0.35", -0.01], region: "chrome" },
        // Carriage & optional load backrest
        { id: "carriageBars", type: "mesh.box", output: false, repeat: 2, size: ["=carriageW", 0.075, 0.042], radius: 0.006, segments: 1, at: [0, "=carriageY + 0.04 + index * (carriageH - 0.08)", 0.08], region: "mast" },
        { id: "carriageSides", type: "mesh.box", output: false, repeat: 2, size: [0.045, "=carriageH", 0.065], radius: 0.006, segments: 1, at: ["=(index == 0 ? -1 : 1) * (carriageW / 2 - 0.022)", "=carriageY + carriageH / 2", 0.07], region: "mast" },
        { id: "backrestSides", type: "mesh.box", output: false, when: "=loadBackrest", repeat: 2, size: [0.035, 0.56, 0.035], radius: 0.005, segments: 1, at: ["=(index == 0 ? -1 : 1) * (carriageW / 2 - 0.02)", "=carriageY + carriageH + 0.26", 0.08], region: "mast" },
        { id: "backrestTop", type: "mesh.box", output: false, when: "=loadBackrest", size: ["=carriageW", 0.04, 0.035], radius: 0.005, segments: 1, at: [0, "=carriageY + carriageH + 0.54", 0.08], region: "mast" },
        { id: "backrestBars", type: "mesh.box", output: false, when: "=loadBackrest", repeat: 4, size: [0.022, 0.54, 0.022], radius: 0.003, segments: 1, at: ["=(index - 1.5) * (carriageW * 0.22)", "=carriageY + carriageH + 0.27", 0.08], region: "mast" },

        // Seamless tapered L-shaped forks (2D side profile extruded by forkW and rotated into +Z/+Y)
        {
            id: "forkProfile", type: "curve.points", output: false, closed: true,
            points: [
                [0, 0],
                ["=carriageH + 0.04", 0],
                ["=carriageH + 0.04", "=forkThick"],
                ["=forkThick + 0.02", "=forkThick"],
                ["=forkThick", "=forkThick + 0.06"],
                ["=forkThick * 0.28", "=forkLength"],
                [0, "=forkLength"],
            ],
        },
        {
            id: "forkProto", type: "mesh.extrude", output: false,
            outline: "@forkProfile", height: "=forkW", bevel: 0.004, bevelSegments: 2,
            rotate: [0, 0, 90],
            at: ["=forkW / 2", 0, 0],
            region: "mast",
        },
        {
            id: "forks", type: "geo.transform", output: false, repeat: 2, mesh: "@forkProto",
            at: ["=(index == 0 ? -1 : 1) * (clampedSpread / 2)", "=carriageY", 0.105],
        },

        // Join & tilt the entire mast assembly around the front axle pivot
        {
            id: "mastUnit", type: "geo.join", output: false,
            meshes: [
                "@outerMastRails", "@outerMastCross", "@innerMastRails", "@innerMastTop",
                "@liftBarrel", "@liftRod", "@carriageBars", "@carriageSides",
                "@backrestSides", "@backrestTop", "@backrestBars", "@forks",
            ],
        },
        {
            id: "mastAssembly", type: "geo.transform", mesh: "@mastUnit",
            rotate: ["=-mastTilt", 0, 0],
            at: [0, "=mastPivotY", "=zMast"],
        },
    ],
    limits: { maxSize: 8, minSize: 1.2, maxTriangles: 120000 },
};

export default forkliftDef;
