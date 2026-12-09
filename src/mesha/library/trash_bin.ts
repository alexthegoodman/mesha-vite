import type { ObjectDef } from "../mesha_object";

/**
 * Street and park litter receptacle in three styles: slatted park bin, cylindrical
 * municipal drum, or wheeled curbside bin. Features a real hollow body and inner liner,
 * plus dome push-flap, rain hood, hinged flat lid, or open-top funnel configurations.
 * Rests on y = 0 at the origin; front opening / push-flap faces +Z.
 */
const trashBin: ObjectDef = {
    id: "street.trash_bin",
    name: "Trash Bin",
    category: "Street",
    tags: ["trash bin", "trash can", "garbage", "litter bin", "waste bin", "rubbish", "wheelie bin", "recycling", "street", "park", "urban"],
    description: "Street and park trash bin with slatted, drum, or wheeled styles and hinged lid or flap.",
    featured: ["style", "height", "radius", "lidStyle", "open", "slats", "hasLiner", "bodyFinish", "trimFinish"],
    groups: [
        { id: "shape", label: "Shape & Size" },
        { id: "lid", label: "Lid & Liner" },
        { id: "details", label: "Slats & Hardware" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "slatted", options: ["slatted", "cylindrical", "wheeled"], optionLabels: ["Park slatted", "Municipal drum", "Wheeled bin"], group: "shape" },
        { id: "height", label: "Height", type: "number", default: 0.92, min: 0.65, max: 1.3, unit: "m", group: "shape" },
        { id: "radius", label: "Radius / half-width", type: "number", default: 0.23, min: 0.16, max: 0.35, unit: "m", decimals: 3, group: "shape" },
        { id: "lidStyle", label: "Lid", type: "enum", default: "hood", options: ["hood", "dome", "flat", "open"], optionLabels: ["Rain hood", "Domed push-flap", "Hinged flat lid", "Open top"], group: "lid" },
        { id: "open", label: "Open", type: "number", default: 0, min: 0, max: 1, group: "lid", visibleIf: "=lidStyle == 'dome' || lidStyle == 'flat'", description: "Swings the push-flap inward or lifts the hinged lid." },
        { id: "slats", label: "Slats", type: "int", default: 16, min: 10, max: 24, group: "details", visibleIf: "=style == 'slatted'" },
        { id: "hasLiner", label: "Inner liner", type: "bool", default: true, group: "lid" },
        { id: "bodyFinish", label: "Body / slats", type: "material", default: "wood.oak", materials: ["wood", "paint", "metal"], group: "materials" },
        { id: "trimFinish", label: "Frame & lid", type: "material", default: "metal.black", materials: ["metal", "paint"], group: "materials" },
        { id: "linerFinish", label: "Liner", type: "material", default: "metal.zinc", materials: ["metal", "paint"], group: "materials", visibleIf: "=hasLiner" },
        { id: "seed", label: "Seed", type: "seed", default: 7, group: "materials", variation: 0 },
    ],
    derived: {
        isRound: "=style != 'wheeled'",
        lidH: "=lidStyle == 'hood' ? 0.2 : lidStyle == 'dome' ? radius * 0.72 : lidStyle == 'flat' ? 0.045 : 0.03",
        bodyH: "=height - lidH",
        baseH: 0.045,
        linerR: "=radius - 0.042",
        linerH: "=bodyH - baseH - 0.03",
        // Wheeled bin geometry
        wheelR: "=clamp(radius * 0.34, 0.06, 0.1)",
        wallT: 0.014,
        binFloorY: "=wheelR * 0.75",
        binBodyH: "=bodyH - binFloorY",
        wBot: "=radius * 0.84",
        wTop: "=radius * 1.0",
        flapAngle: "=open * 75",
        lidAngle: "=-open * 100",
    },
    rules: [
        { check: "=bodyH > 0.4", message: "Bin height is too short for the selected lid." },
        { check: "=linerR > 0.09", message: "Radius is too narrow to fit an inner liner." },
    ],
    regions: {
        body: { label: "Body / slats", material: "=bodyFinish" },
        trim: { label: "Frame & lid", material: "=trimFinish" },
        liner: { label: "Inner liner", material: "=linerFinish" },
        dark: { label: "Interior shadow", material: "metal.black" },
    },
    presets: [
        { name: "Park cedar & iron", values: { style: "slatted", height: 0.94, radius: 0.23, lidStyle: "hood", slats: 16, hasLiner: true, bodyFinish: "wood.oak", trimFinish: "metal.black", linerFinish: "metal.zinc" } },
        { name: "Stainless dome", values: { style: "cylindrical", height: 0.96, radius: 0.22, lidStyle: "dome", open: 0, hasLiner: true, bodyFinish: "metal.steel", trimFinish: "metal.chrome", linerFinish: "metal.black" } },
        { name: "Municipal green", values: { style: "slatted", height: 0.9, radius: 0.24, lidStyle: "open", slats: 18, hasLiner: true, bodyFinish: "paint.brunswick", trimFinish: "metal.black", linerFinish: "metal.zinc" } },
        { name: "Curbside wheelie", values: { style: "wheeled", height: 0.98, radius: 0.25, lidStyle: "flat", open: 0.15, hasLiner: true, bodyFinish: "paint.navy", trimFinish: "paint.black", linerFinish: "metal.black" } },
    ],
    nodes: [
        // ===== 1. Park slatted body (hollow ring of slats + structural bands) =================
        {
            id: "slattedBase", type: "mesh.cylinder", when: "=style == 'slatted'",
            radius: "=radius * 0.96", height: "=baseH", segments: 32, bevel: 0.005,
            region: "trim",
        },
        {
            id: "slattedSlat", type: "mesh.box", when: "=style == 'slatted'", repeat: "=slats",
            size: ["=clamp(2 * 3.14159 * radius / slats * 0.72, 0.025, 0.075)", "=bodyH - baseH - 0.02", 0.018],
            radius: 0.003,
            rotate: [0, "=index * 360 / slats", 0],
            at: ["=sin(rad(index * 360 / slats)) * (radius - 0.012)", "=baseH + (bodyH - baseH - 0.02) / 2", "=cos(rad(index * 360 / slats)) * (radius - 0.012)"],
            region: "body",
        },
        {
            id: "slattedBottomBand", type: "mesh.torus", when: "=style == 'slatted'",
            major: "=radius", minor: 0.01, segments: 32, sides: 8,
            at: [0, "=baseH + 0.06", 0], region: "trim",
        },
        {
            id: "slattedTopBand", type: "mesh.torus", when: "=style == 'slatted'",
            major: "=radius", minor: 0.012, segments: 32, sides: 8,
            at: [0, "=bodyH - 0.04", 0], region: "trim",
        },
        // ===== 2. Cylindrical drum body (hollow lathed shell) =====================================
        {
            id: "drumProfile", type: "curve.points", output: false,
            points: [
                [0, 0], ["=radius * 1.04", 0], ["=radius * 1.04", 0.025],
                ["=radius", 0.04], ["=radius", "=bodyH - 0.02"],
                ["=radius * 1.04", "=bodyH - 0.01"], ["=radius * 1.04", "=bodyH"],
                ["=radius - 0.018", "=bodyH"], ["=radius - 0.018", "=baseH"], [0, "=baseH"],
            ],
        },
        {
            id: "drumBody", type: "mesh.lathe", when: "=style == 'cylindrical'",
            profile: "@drumProfile", segments: 36, smoothAngle: 35, region: "body",
        },
        {
            id: "drumTrimRing", type: "mesh.torus", when: "=style == 'cylindrical'",
            major: "=radius + 0.003", minor: 0.007, segments: 36, sides: 8,
            at: [0, "=bodyH - 0.006", 0], region: "trim",
        },
        // ===== 3. Wheeled bin body (hollow rectangular bin + wheels + handle) =====================
        {
            id: "wheeledFloor", type: "mesh.box", when: "=style == 'wheeled'",
            size: ["=wBot * 2", 0.024, "=wBot * 2"], radius: 0.004,
            at: [0, "=binFloorY + 0.012", 0], region: "body",
        },
        {
            id: "wheeledFeet", type: "mesh.box", when: "=style == 'wheeled'", repeat: 2,
            size: [0.045, "=binFloorY", 0.045], radius: 0.004,
            at: ["=(index * 2 - 1) * (wBot - 0.03)", "=binFloorY / 2", "=wBot - 0.03"], region: "trim",
        },
        // Four walls around the floor, slightly flared outward toward the top rim.
        {
            id: "wheeledWallFB", type: "mesh.box", when: "=style == 'wheeled'", repeat: 2,
            size: ["=wTop * 2", "=binBodyH", "=wallT"], radius: 0.003,
            rotate: ["=(index * 2 - 1) * -4", 0, 0],
            at: [0, "=binFloorY + binBodyH / 2", "=(index * 2 - 1) * ((wBot + wTop) / 2 - wallT / 2)"],
            region: "body",
        },
        {
            id: "wheeledWallLR", type: "mesh.box", when: "=style == 'wheeled'", repeat: 2,
            size: ["=wallT", "=binBodyH", "=wTop * 2"], radius: 0.003,
            rotate: [0, 0, "=(index * 2 - 1) * 4"],
            at: ["=(index * 2 - 1) * ((wBot + wTop) / 2 - wallT / 2)", "=binFloorY + binBodyH / 2", 0],
            region: "body",
        },
        {
            id: "wheeledRim", type: "mesh.box", when: "=style == 'wheeled'", repeat: 4,
            size: ["=index < 2 ? wTop * 2 + 0.04 : 0.032", 0.03, "=index >= 2 ? wTop * 2 + 0.04 : 0.032"],
            radius: 0.005,
            at: [
                "=index >= 2 ? (index == 2 ? -wTop - 0.004 : wTop + 0.004) : 0",
                "=bodyH - 0.015",
                "=index < 2 ? (index == 0 ? -wTop - 0.004 : wTop + 0.004) : 0",
            ],
            region: "body",
        },
        {
            id: "wheeledAxle", type: "mesh.cylinder", when: "=style == 'wheeled'",
            radius: 0.012, height: "=wBot * 2 + 0.08", segments: 12,
            rotate: [0, 0, 90], at: [0, "=wheelR", "=-wBot - 0.02"], region: "trim",
        },
        {
            id: "wheeledWheels", type: "mesh.cylinder", when: "=style == 'wheeled'", repeat: 2,
            radius: "=wheelR", height: 0.036, segments: 24, bevel: 0.006,
            rotate: [0, 0, 90], at: ["=(index * 2 - 1) * (wBot + 0.035)", "=wheelR", "=-wBot - 0.02"], region: "trim",
        },
        {
            id: "wheeledHandleBar", type: "mesh.cylinder", when: "=style == 'wheeled'",
            radius: 0.012, height: "=wTop * 1.5", segments: 12,
            rotate: [0, 0, 90], at: [0, "=bodyH - 0.01", "=-wTop - 0.055"], region: "trim",
        },
        {
            id: "wheeledHandleMounts", type: "mesh.box", when: "=style == 'wheeled'", repeat: 2,
            size: [0.024, 0.024, 0.06], radius: 0.004,
            at: ["=(index * 2 - 1) * (wTop * 0.65)", "=bodyH - 0.01", "=-wTop - 0.028"], region: "trim",
        },
        // ===== Inner hollow liner =================================================================
        {
            id: "linerProfile", type: "curve.points", output: false,
            points: [
                [0, 0], ["=linerR * 0.92", 0], ["=linerR", "=linerH - 0.02"],
                ["=linerR + 0.012", "=linerH"], ["=linerR - 0.008", "=linerH"],
                ["=linerR - 0.008", 0.012], [0, 0.012],
            ],
        },
        {
            id: "innerLiner", type: "mesh.lathe", when: "=hasLiner",
            profile: "@linerProfile", segments: 28, smoothAngle: 35,
            at: [0, "=style == 'wheeled' ? binFloorY + 0.025 : baseH + 0.005", 0], region: "liner",
        },
        // ===== Lids & openings ====================================================================
        // A) Open top funnel collar
        {
            id: "openCollarProfile", type: "curve.points", output: false,
            points: [
                ["=radius * 0.72", "=bodyH"], ["=radius + 0.01", "=bodyH"],
                ["=radius + 0.01", "=bodyH + 0.022"], ["=radius * 0.76", "=bodyH + 0.03"],
                ["=radius * 0.72", "=bodyH + 0.022"],
            ],
        },
        {
            id: "openCollar", type: "mesh.lathe", when: "=lidStyle == 'open' && isRound",
            profile: "@openCollarProfile", segments: 32, smoothAngle: 35, region: "trim",
        },
        // B) Rain hood on 4 struts
        {
            id: "hoodStruts", type: "mesh.cylinder", when: "=lidStyle == 'hood'", repeat: 4,
            radius: 0.012, height: "=lidH * 0.72", segments: 12,
            at: ["=cos(rad(index * 90 + 45)) * (radius * 0.88)", "=bodyH + lidH * 0.34", "=sin(rad(index * 90 + 45)) * (radius * 0.88)"],
            region: "trim",
        },
        {
            id: "hoodCapProfile", type: "curve.points", output: false,
            points: [
                [0, "=bodyH + lidH * 0.65"], ["=radius * 0.96", "=bodyH + lidH * 0.65"],
                ["=radius * 1.06", "=bodyH + lidH * 0.68"], ["=radius * 1.06", "=bodyH + lidH * 0.75"],
                ["=radius * 0.55", "=bodyH + lidH * 0.94"], [0, "=bodyH + lidH"],
            ],
        },
        {
            id: "hoodCap", type: "mesh.lathe", when: "=lidStyle == 'hood'",
            profile: "@hoodCapProfile", segments: 32, smoothAngle: 35, region: "trim",
        },
        // C) Domed push-flap (C-shaped extruded skirt + lathed crown + pivoting front flap)
        {
            id: "domeSkirtOutline", type: "curve.points", output: false, closed: true,
            points: [
                ["=sin(rad(45)) * radius", "=cos(rad(45)) * radius"],
                ["=sin(rad(90)) * radius", "=cos(rad(90)) * radius"],
                ["=sin(rad(135)) * radius", "=cos(rad(135)) * radius"],
                ["=sin(rad(180)) * radius", "=cos(rad(180)) * radius"],
                ["=sin(rad(225)) * radius", "=cos(rad(225)) * radius"],
                ["=sin(rad(270)) * radius", "=cos(rad(270)) * radius"],
                ["=sin(rad(315)) * radius", "=cos(rad(315)) * radius"],
                ["=sin(rad(315)) * (radius - 0.018)", "=cos(rad(315)) * (radius - 0.018)"],
                ["=sin(rad(270)) * (radius - 0.018)", "=cos(rad(270)) * (radius - 0.018)"],
                ["=sin(rad(225)) * (radius - 0.018)", "=cos(rad(225)) * (radius - 0.018)"],
                ["=sin(rad(180)) * (radius - 0.018)", "=cos(rad(180)) * (radius - 0.018)"],
                ["=sin(rad(135)) * (radius - 0.018)", "=cos(rad(135)) * (radius - 0.018)"],
                ["=sin(rad(90)) * (radius - 0.018)", "=cos(rad(90)) * (radius - 0.018)"],
                ["=sin(rad(45)) * (radius - 0.018)", "=cos(rad(45)) * (radius - 0.018)"],
            ],
        },
        {
            id: "domeSkirt", type: "mesh.extrude", when: "=lidStyle == 'dome'",
            outline: "@domeSkirtOutline", height: "=lidH * 0.62",
            at: [0, "=bodyH", 0], region: "trim",
        },
        {
            id: "domeCrownProfile", type: "curve.points", output: false,
            points: [
                [0, "=bodyH + lidH"],
                ["=radius * 0.62", "=bodyH + lidH * 0.92"],
                ["=radius * 0.98", "=bodyH + lidH * 0.68"],
                ["=radius", "=bodyH + lidH * 0.62"],
                ["=radius - 0.018", "=bodyH + lidH * 0.62"],
                ["=radius * 0.6", "=bodyH + lidH * 0.85"],
                [0, "=bodyH + lidH - 0.018"],
            ],
        },
        {
            id: "domeCrown", type: "mesh.lathe", when: "=lidStyle == 'dome'",
            profile: "@domeCrownProfile", segments: 32, smoothAngle: 35, region: "trim",
        },
        {
            id: "domeRim", type: "mesh.torus", when: "=lidStyle == 'dome'",
            major: "=radius", minor: 0.012, segments: 32, sides: 8,
            at: [0, "=bodyH", 0], region: "trim",
        },
        {
            id: "pushFlapPanel", type: "mesh.box", output: false,
            size: ["=radius * 1.25", "=lidH * 0.58", 0.012], radius: 0.004,
            at: [0, "=-lidH * 0.3", 0], region: "trim",
        },
        {
            id: "pushFlap", type: "geo.transform", when: "=lidStyle == 'dome'",
            mesh: "@pushFlapPanel",
            rotate: ["=-flapAngle", 0, 0],
            at: [0, "=bodyH + lidH * 0.62", "=radius * 0.72"],
        },
        // D) Hinged flat lid (pivots from -Z rear hinge)
        {
            id: "flatLidRound", type: "mesh.cylinder", output: false, when: "=isRound",
            radius: "=radius + 0.016", height: "=lidH", segments: 32, bevel: 0.006,
            at: [0, "=lidH / 2", "=radius + 0.016"], region: "trim",
        },
        {
            id: "flatLidBox", type: "mesh.box", output: false, when: "=!isRound",
            size: ["=wTop * 2 + 0.05", "=lidH", "=wTop * 2 + 0.05"], radius: 0.008,
            at: [0, "=lidH / 2", "=wTop + 0.025"], region: "trim",
        },
        {
            id: "flatLidHandle", type: "mesh.box", output: false,
            size: [0.09, 0.018, 0.025], radius: 0.004,
            at: [0, "=lidH + 0.008", "=isRound ? radius * 1.75 : wTop * 1.85"], region: "trim",
        },
        {
            id: "flatLidUnit", type: "geo.join", output: false,
            meshes: ["@flatLidRound", "@flatLidBox", "@flatLidHandle"],
        },
        {
            id: "flatLid", type: "geo.transform", when: "=lidStyle == 'flat'",
            mesh: "@flatLidUnit",
            rotate: ["=lidAngle", 0, 0],
            at: [0, "=bodyH", "=isRound ? -radius - 0.016 : -wTop - 0.025"],
        },
    ],
};

export default trashBin;
