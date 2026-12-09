import type { ObjectDef } from "../mesha_object";

/**
 * Cast-iron fire hydrant with stepped base flange, traditional/modern/pillar body profiles,
 * bolted bonnet flange, hollow front pumper and side hose nozzles with beveled lug caps,
 * hanging retention chains, and a pentagon operating stem nut.
 * Stands on y = 0 at the origin; front pumper nozzle faces +Z.
 */
const hydrant: ObjectDef = {
    id: "street.hydrant",
    name: "Fire Hydrant",
    category: "Street",
    tags: ["fire hydrant", "hydrant", "fire plug", "street", "urban", "water", "emergency", "municipal", "sidewalk"],
    description: "Cast-iron fire hydrant with nozzles, bolted flanges, and chains.",
    featured: ["style", "height", "barrelRadius", "sideNozzles", "hasPumper", "openCap", "chains", "bodyFinish", "capFinish"],
    groups: [
        { id: "shape", label: "Shape" },
        { id: "nozzles", label: "Nozzles & Chains" },
        { id: "details", label: "Bolts & Bonnet" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "traditional", options: ["traditional", "modern", "pillar"], optionLabels: ["Traditional", "Modern", "Pillar"], group: "shape" },
        { id: "height", label: "Height", type: "number", default: 0.78, min: 0.55, max: 1.1, unit: "m", group: "shape" },
        { id: "barrelRadius", label: "Barrel radius", type: "number", default: 0.11, min: 0.075, max: 0.16, unit: "m", decimals: 3, group: "shape" },
        { id: "sideNozzles", label: "Side nozzles", type: "int", default: 2, min: 0, max: 2, group: "nozzles" },
        { id: "nozzleAngle", label: "Side angle", type: "number", default: 90, min: 60, max: 120, unit: "°", group: "nozzles", visibleIf: "=sideNozzles == 2" },
        { id: "hasPumper", label: "Pumper nozzle", type: "bool", default: true, group: "nozzles" },
        { id: "openCap", label: "Uncapped pumper", type: "bool", default: false, group: "nozzles", visibleIf: "=hasPumper" },
        { id: "chains", label: "Chains", type: "bool", default: true, group: "nozzles", visibleIf: "=hasPumper || sideNozzles > 0" },
        { id: "bolts", label: "Flange bolts", type: "int", default: 8, min: 4, max: 12, group: "details" },
        { id: "stemNut", label: "Operating nut", type: "bool", default: true, group: "details" },
        { id: "bodyFinish", label: "Body", type: "material", default: "paint.crimson", materials: ["paint", "metal"], group: "materials" },
        { id: "capFinish", label: "Caps & nut", type: "material", default: "paint.silver", materials: ["paint", "metal"], group: "materials" },
        { id: "chainFinish", label: "Chains", type: "material", default: "metal.zinc", materials: ["metal"], group: "materials", visibleIf: "=chains && (hasPumper || sideNozzles > 0)" },
        { id: "boltFinish", label: "Bolts", type: "material", default: "metal.steel", materials: ["metal", "paint"], group: "materials" },
        { id: "seed", label: "Seed", type: "seed", default: 14, group: "materials", variation: 0 },
    ],
    derived: {
        r: "=style == 'pillar' ? barrelRadius * 0.82 : barrelRadius",
        nozzleY: "=height * 0.56",
        bonnetY: "=height * 0.76",
        nutH: "=stemNut ? 0.045 : 0",
        bonnetH: "=height - bonnetY - nutH",
        sideR: "=clamp(r * 0.44, 0.032, 0.062)",
        pumperR: "=clamp(r * 0.62, 0.045, 0.088)",
        sideLen: "=r * 0.92",
        pumperLen: "=r * 1.0",
        collarY: "=bonnetY - 0.045",
        baseFlangeR: "=style == 'pillar' ? r * 1.42 : r * 1.48",
        bonnetFlangeR: "=style == 'pillar' ? r * 1.2 : r * 1.24",
    },
    rules: [
        { check: "=height > r * 4.2", message: "Hydrant is too short for its barrel diameter." },
        { check: "=!hasPumper || sideNozzles < 2 || nozzleAngle >= 65", message: "Side nozzles would crowd the front pumper nozzle." },
        { check: "=bonnetH > 0.05", message: "Not enough height above the nozzles for the bonnet." },
    ],
    regions: {
        body: { label: "Body", material: "=bodyFinish" },
        cap: { label: "Caps & nut", material: "=capFinish" },
        chain: { label: "Chains", material: "=chainFinish" },
        bolt: { label: "Bolts", material: "=boltFinish" },
        bore: { label: "Nozzle bore", material: "metal.black" },
    },
    presets: [
        { name: "Classic red", values: { style: "traditional", height: 0.78, barrelRadius: 0.11, sideNozzles: 2, nozzleAngle: 90, hasPumper: true, openCap: false, chains: true, bolts: 8, stemNut: true, bodyFinish: "paint.crimson", capFinish: "paint.silver", chainFinish: "metal.zinc", boltFinish: "metal.steel" } },
        { name: "Municipal yellow", values: { style: "modern", height: 0.82, barrelRadius: 0.115, sideNozzles: 2, nozzleAngle: 90, hasPumper: true, openCap: false, chains: true, bolts: 8, stemNut: true, bodyFinish: "paint.signal", capFinish: "paint.black", chainFinish: "metal.zinc", boltFinish: "metal.black" } },
        { name: "European pillar", values: { style: "pillar", height: 0.92, barrelRadius: 0.1, sideNozzles: 2, nozzleAngle: 90, hasPumper: false, openCap: false, chains: false, bolts: 6, stemNut: true, bodyFinish: "paint.crimson", capFinish: "paint.white", boltFinish: "metal.steel" } },
        { name: "Rusted relic", values: { style: "traditional", height: 0.75, barrelRadius: 0.11, sideNozzles: 2, nozzleAngle: 85, hasPumper: true, openCap: true, chains: true, bolts: 8, stemNut: true, bodyFinish: "metal.rustRed", capFinish: "metal.rust", chainFinish: "metal.rust", boltFinish: "metal.rust" } },
    ],
    nodes: [
        // ===== Main body profiles =================================================================
        {
            id: "traditionalProfile", type: "curve.points", output: false, fillet: 0.004,
            points: [
                [0, 0], ["=baseFlangeR", 0], ["=baseFlangeR", 0.032], ["=r * 1.3", 0.055],
                ["=r * 1.12", 0.09], ["=r", 0.14], ["=r", "=bonnetY - 0.02"],
                ["=bonnetFlangeR", "=bonnetY - 0.01"], ["=bonnetFlangeR", "=bonnetY + 0.022"],
                ["=r * 1.02", "=bonnetY + 0.034"],
                ["=r * 0.95", "=bonnetY + bonnetH * 0.42"],
                ["=r * 0.72", "=bonnetY + bonnetH * 0.76"],
                ["=r * 0.36", "=bonnetY + bonnetH * 0.95"],
                [0, "=bonnetY + bonnetH"],
            ],
        },
        {
            id: "modernProfile", type: "curve.points", output: false, fillet: 0.003,
            points: [
                [0, 0], ["=baseFlangeR", 0], ["=baseFlangeR", 0.03], ["=r * 1.24", 0.055],
                ["=r * 1.04", 0.07], ["=r * 1.04", 0.22], ["=r * 1.12", 0.235], ["=r", 0.25],
                ["=r", "=bonnetY - 0.015"],
                ["=bonnetFlangeR", "=bonnetY"], ["=bonnetFlangeR", "=bonnetY + 0.025"],
                ["=r * 1.0", "=bonnetY + 0.032"],
                ["=r * 0.92", "=bonnetY + bonnetH * 0.65"],
                ["=r * 0.65", "=bonnetY + bonnetH"],
                [0, "=bonnetY + bonnetH"],
            ],
        },
        {
            id: "pillarProfile", type: "curve.points", output: false, fillet: 0.004,
            points: [
                [0, 0], ["=baseFlangeR", 0], ["=baseFlangeR", 0.028], ["=r * 1.18", 0.06],
                ["=r", 0.11], ["=r", "=bonnetY * 0.52"], ["=r * 1.14", "=bonnetY * 0.54"],
                ["=r * 1.14", "=bonnetY * 0.57"], ["=r * 0.96", "=bonnetY * 0.59"],
                ["=r * 0.96", "=bonnetY - 0.015"],
                ["=bonnetFlangeR", "=bonnetY"], ["=bonnetFlangeR", "=bonnetY + 0.022"],
                ["=r * 0.96", "=bonnetY + 0.03"],
                ["=r * 0.88", "=bonnetY + bonnetH * 0.72"],
                ["=r * 0.45", "=bonnetY + bonnetH"],
                [0, "=bonnetY + bonnetH"],
            ],
        },
        {
            id: "bodyMesh", type: "mesh.lathe",
            profile: { switch: "=style", cases: { modern: "@modernProfile", pillar: "@pillarProfile" }, default: "@traditionalProfile" },
            segments: 32, smoothAngle: 40, region: "body",
        },
        // ===== Flange bolts =======================================================================
        {
            id: "baseBolts", type: "mesh.cylinder", repeat: "=bolts",
            radius: "=r * 0.085", height: 0.018, segments: 6, bevel: 0.002,
            at: ["=cos(rad(index * 360 / bolts)) * (baseFlangeR - r * 0.14)", 0.032, "=sin(rad(index * 360 / bolts)) * (baseFlangeR - r * 0.14)"],
            region: "bolt",
        },
        {
            id: "bonnetBolts", type: "mesh.cylinder", repeat: "=bolts",
            radius: "=r * 0.075", height: 0.016, segments: 6, bevel: 0.002,
            at: ["=cos(rad(index * 360 / bolts + 180 / bolts)) * (bonnetFlangeR - r * 0.11)", "=bonnetY + 0.022", "=sin(rad(index * 360 / bolts + 180 / bolts)) * (bonnetFlangeR - r * 0.11)"],
            region: "bolt",
        },
        // ===== Operating stem nut on top of the bonnet ============================================
        {
            id: "stemCollar", type: "mesh.cylinder", when: "=stemNut",
            radius: "=r * 0.34", height: 0.014, segments: 24, bevel: 0.002,
            at: [0, "=bonnetY + bonnetH - 0.002", 0], region: "cap",
        },
        {
            id: "stemPentNut", type: "mesh.cylinder", when: "=stemNut",
            radius: "=r * 0.22", height: "=nutH - 0.008", segments: 5, bevel: 0.003,
            at: [0, "=bonnetY + bonnetH + 0.01", 0], region: "cap",
        },
        // ===== Front pumper nozzle (+Z) — hollow bore via lathe ===================================
        {
            id: "pumperSleeveProfile", type: "curve.points", output: false,
            points: [
                ["=pumperR * 0.78", 0],
                ["=pumperR", 0],
                ["=pumperR", "=pumperLen * 0.72"],
                ["=pumperR * 1.12", "=pumperLen * 0.76"],
                ["=pumperR * 1.12", "=pumperLen * 0.92"],
                ["=pumperR * 0.98", "=pumperLen"],
                ["=pumperR * 0.78", "=pumperLen"],
                ["=pumperR * 0.78", "=pumperLen * 0.15"],
                [0, "=pumperLen * 0.15"],
            ],
        },
        {
            id: "pumperSleeve", type: "mesh.lathe", when: "=hasPumper",
            profile: "@pumperSleeveProfile", segments: 28, smoothAngle: 35,
            rotate: [90, 0, 0], at: [0, "=nozzleY", "=r * 0.72"], region: "body",
        },
        {
            id: "pumperBoreBack", type: "mesh.cylinder", when: "=hasPumper && openCap",
            radius: "=pumperR * 0.78", height: 0.012, segments: 24,
            rotate: [90, 0, 0], at: [0, "=nozzleY", "=r * 0.72 + pumperLen * 0.15"], region: "bore",
        },
        {
            id: "pumperCapDisc", type: "mesh.cylinder", when: "=hasPumper && !openCap",
            radius: "=pumperR * 1.08", height: 0.028, segments: 24, bevel: 0.006,
            rotate: [90, 0, 0], at: [0, "=nozzleY", "=r * 0.72 + pumperLen"], region: "cap",
        },
        {
            id: "pumperCapNut", type: "mesh.cylinder", when: "=hasPumper && !openCap",
            radius: "=pumperR * 0.34", height: 0.02, segments: 5, bevel: 0.002,
            rotate: [90, 0, 0], at: [0, "=nozzleY", "=r * 0.72 + pumperLen + 0.024"], region: "cap",
        },
        // ===== Side hose nozzles ==================================================================
        {
            id: "sideSleeveProfile", type: "curve.points", output: false,
            points: [
                ["=sideR * 0.76", 0],
                ["=sideR", 0],
                ["=sideR", "=sideLen * 0.7"],
                ["=sideR * 1.12", "=sideLen * 0.75"],
                ["=sideR * 1.12", "=sideLen * 0.9"],
                ["=sideR * 0.98", "=sideLen"],
                ["=sideR * 0.76", "=sideLen"],
                ["=sideR * 0.76", "=sideLen * 0.2"],
                [0, "=sideLen * 0.2"],
            ],
        },
        { id: "sideSleeveMesh", type: "mesh.lathe", output: false, profile: "@sideSleeveProfile", segments: 24, smoothAngle: 35, rotate: [90, 0, 0], region: "body" },
        { id: "sideCapDisc", type: "mesh.cylinder", output: false, radius: "=sideR * 1.08", height: 0.024, segments: 24, bevel: 0.005, rotate: [90, 0, 0], at: [0, 0, "=sideLen"], region: "cap" },
        { id: "sideCapNut", type: "mesh.cylinder", output: false, radius: "=sideR * 0.36", height: 0.018, segments: 5, bevel: 0.002, rotate: [90, 0, 0], at: [0, 0, "=sideLen + 0.02"], region: "cap" },
        { id: "sideNozzleUnit", type: "geo.join", output: false, meshes: ["@sideSleeveMesh", "@sideCapDisc", "@sideCapNut"] },
        {
            id: "sideNozzlesGeo", type: "geo.transform", when: "=sideNozzles > 0", repeat: "=sideNozzles",
            mesh: "@sideNozzleUnit",
            rotate: [0, "=(index == 0 ? 1 : -1) * nozzleAngle", 0],
            at: [
                "=sin(rad((index == 0 ? 1 : -1) * nozzleAngle)) * (r * 0.72)",
                "=nozzleY",
                "=cos(rad((index == 0 ? 1 : -1) * nozzleAngle)) * (r * 0.72)",
            ],
        },
        // ===== Retention chains & barrel collar ===================================================
        {
            id: "chainCollar", type: "mesh.torus", when: "=chains && (hasPumper || sideNozzles > 0)",
            major: "=r + 0.004", minor: 0.006, segments: 28, sides: 8,
            at: [0, "=collarY", 0], region: "chain",
        },
        {
            id: "pumperChainPath", type: "path.bezier", output: false,
            p0: ["=r * 0.42", "=collarY", "=r * 0.92"],
            p1: ["=r * 0.55", "=nozzleY - 0.09", "=r * 1.15"],
            p2: ["=pumperR * 0.65", "=nozzleY - 0.11", "=r * 0.72 + pumperLen + 0.01"],
            p3: [0, "=nozzleY - pumperR * 0.75", "=r * 0.72 + pumperLen + 0.01"],
            segments: 16,
        },
        {
            id: "pumperChain", type: "mesh.sweep", when: "=chains && hasPumper && !openCap",
            path: "@pumperChainPath", radius: 0.0045, sides: 8, region: "chain",
        },
        {
            id: "sideChainPath", type: "path.bezier", output: false,
            p0: [0, "=collarY", "=r + 0.004"],
            p1: [0.02, "=nozzleY - 0.08", "=r + sideLen * 0.45"],
            p2: [0.02, "=nozzleY - 0.09", "=r * 0.72 + sideLen + 0.008"],
            p3: [0, "=nozzleY - sideR * 0.72", "=r * 0.72 + sideLen + 0.008"],
            segments: 14,
        },
        {
            id: "sideChainGeo", type: "mesh.sweep", output: false,
            path: "@sideChainPath", radius: 0.004, sides: 8, region: "chain",
        },
        {
            id: "sideChains", type: "geo.transform", when: "=chains && sideNozzles > 0", repeat: "=sideNozzles",
            mesh: "@sideChainGeo",
            rotate: [0, "=(index == 0 ? 1 : -1) * nozzleAngle", 0],
        },
    ],
};

export default hydrant;
