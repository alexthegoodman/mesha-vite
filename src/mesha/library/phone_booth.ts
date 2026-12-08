import type { ObjectDef } from "../mesha_object";

/**
 * A street payphone / phone booth facing +Z: classic enclosed British-style booth, open-air
 * street payphone kiosk, or cyberpunk vid-booth with hollow interior, mulled glass panels,
 * wall-mounted payphone with handset and coin box, illuminated header sign, and articulated door.
 */
const phoneBooth: ObjectDef = {
    id: "street.phone_booth",
    name: "Phone Booth",
    category: "Street",
    tags: ["phone", "payphone", "booth", "kiosk", "telephone", "street", "urban", "retro", "cyberpunk"],
    description: "Classic enclosed phone booth, open street payphone kiosk, or cyberpunk vid-booth with glass panels, payphone unit, and articulated door.",
    featured: ["style", "width", "height", "doorOpen", "signLight", "handsetOffHook", "bodyFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Style & Booth" },
        { id: "details", label: "Door & Phone Details" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "classic", options: ["classic", "kiosk", "cyber"], optionLabels: ["Classic booth", "Open kiosk", "Cyber vid-booth"], group: "layout" },
        { id: "width", label: "Width", type: "number", default: 0.94, min: 0.76, max: 1.24, unit: "m", group: "size" },
        { id: "height", label: "Height", type: "number", default: 2.32, min: 2.00, max: 2.68, unit: "m", group: "size" },
        { id: "depth", label: "Depth", type: "number", default: 0.94, min: 0.76, max: 1.24, unit: "m", group: "size" },
        { id: "rounding", label: "Edge rounding", type: "number", default: 0.012, min: 0.004, max: 0.040, unit: "m", group: "size" },
        { id: "doorOpen", label: "Door open", type: "number", default: 0, min: 0, max: 1, group: "details", visibleIf: "=style != 'kiosk'", description: "Swings the booth door open on its left hinge." },
        { id: "signLight", label: "Illuminated sign", type: "bool", default: true, group: "details" },
        { id: "handsetOffHook", label: "Handset off hook", type: "bool", default: false, group: "details" },
        { id: "bodyFinish", label: "Frame & panels", type: "material", default: "paint.crimson", materials: ["paint", "metal"], group: "materials" },
        { id: "trimFinish", label: "Phone, hardware & trim", type: "material", default: "metal.black", materials: ["metal", "paint", "plastic"], group: "materials" },
        { id: "interiorFinish", label: "Interior & backplate", type: "material", default: "metal.aluminum", materials: ["metal", "paint", "plastic"], group: "materials" },
        { id: "glassFinish", label: "Booth glass", type: "material", default: "glass.window", materials: ["glass.window", "glass.windowTinted", "glass.windowBronze", "glass.windowGreen", "glass.clear"], group: "materials" },
        { id: "glowFinish", label: "Sign & screen glow", type: "material", default: "glow.candle", materials: ["glow"], group: "materials" },
    ],
    derived: {
        isClassic: "=style == 'classic'",
        isKiosk: "=style == 'kiosk'",
        isCyber: "=style == 'cyber'",
        W: "=width",
        H: "=height",
        D: "=depth",
        baseH: "=isKiosk ? 0.04 : 0.06",
        roofH: "=isClassic ? 0.24 : (isCyber ? 0.22 : 0.18)",
        postW: "=isClassic ? 0.068 : 0.056",
        wallT: 0.042,
        doorT: 0.042,
        frontZ: "=D / 2",
        backZ: "=-D / 2",
        inW: "=W - postW * 2",
        inD: "=D - postW * 2",
        cabY0: "=baseH",
        cabY1: "=H - roofH",
        cabH: "=cabY1 - cabY0",
        // Lower wainscot vs upper glazed bay
        lowerH: "=isKiosk ? 0 : clamp(cabH * 0.26, 0.36, 0.54)",
        winY0: "=cabY0 + lowerH",
        winH: "=cabH - lowerH - 0.06",
        winYc: "=winY0 + winH / 2",
        // Door opening & swing
        doorW: "=inW - 0.008",
        doorH: "=cabH - 0.012",
        doorSwing: "=doorOpen * 95",
        doorWinW: "=doorW - 0.12",
        doorWinH: "=winH - 0.08",
        // Interior phone unit position
        phoneZ: "=backZ + wallT + 0.03",
        phoneYc: "=cabY0 + clamp(cabH * 0.62, 1.05, 1.32)",
    },
    rules: [
        { check: "=inW > 0.50", message: "Phone booth is too narrow for entry." },
        { check: "=inD > 0.50", message: "Phone booth is too shallow." },
        { check: "=cabH > 1.55", message: "Phone booth headroom is too low." },
    ],
    regions: {
        body: { label: "Frame & panels", material: "=bodyFinish" },
        trim: { label: "Phone, hardware & trim", material: "=trimFinish" },
        interior: { label: "Interior & backplate", material: "=interiorFinish" },
        dark: { label: "Rubber seals & cord", material: "rubber.black" },
        glass: { label: "Booth glass", material: "=glassFinish" },
        glow: { label: "Sign & screen glow", material: "=glowFinish" },
    },
    presets: [
        { name: "Classic red box", values: { style: "classic", bodyFinish: "paint.crimson", trimFinish: "metal.black", interiorFinish: "metal.aluminum", glassFinish: "glass.window", glowFinish: "glow.candle" } },
        { name: "90s street payphone", values: { style: "kiosk", width: 0.84, height: 2.18, depth: 0.80, bodyFinish: "metal.aluminum", trimFinish: "paint.navy", interiorFinish: "metal.steel", glassFinish: "glass.windowTinted", glowFinish: "glow.white" } },
        { name: "Cyberpunk vid-booth", values: { style: "cyber", width: 1.02, height: 2.38, bodyFinish: "paint.black", trimFinish: "metal.black", interiorFinish: "metal.steel", glassFinish: "glass.windowTinted", glowFinish: "glow.cyan" } },
        { name: "Vintage brass & sage", values: { style: "classic", bodyFinish: "paint.sage", trimFinish: "metal.brass", interiorFinish: "paint.cream", glassFinish: "glass.windowGreen", glowFinish: "glow.amber" } },
        { name: "Wasteland derelict", values: { style: "classic", bodyFinish: "metal.rustRed", trimFinish: "metal.rust", interiorFinish: "metal.rust", glassFinish: "glass.windowBronze", glowFinish: "glow.amber", signLight: false, doorOpen: 0.45, handsetOffHook: true } },
    ],
    nodes: [
        // --- Base plinth / floor plate (rests at y = 0) ---
        {
            id: "basePlinth", type: "mesh.box", region: "trim",
            size: ["=W + 0.04", "=baseH", "=D + 0.04"], radius: "=rounding * 0.5",
            at: [0, "=baseH / 2", 0],
        },
        // Open kiosk central pedestal post
        {
            id: "kioskPost", type: "mesh.box", when: "=isKiosk", region: "trim",
            size: [0.16, "=cabH * 0.55", 0.14], radius: "=rounding * 0.5",
            at: [0, "=baseH + cabH * 0.275", "=backZ + 0.14"],
        },

        // --- 4 Corner Posts (for enclosed classic & cyber styles) ---
        {
            id: "cornerPosts", type: "mesh.box", repeat: 4, when: "=!isKiosk", region: "body",
            size: ["=postW", "=cabH", "=postW"], radius: "=rounding * 0.5",
            at: [
                "=(index % 2 == 0 ? -1 : 1) * (W / 2 - postW / 2)",
                "=cabY0 + cabH / 2",
                "=(index < 2 ? backZ + postW / 2 : frontZ - postW / 2)",
            ],
        },
        // Rear posts for open kiosk
        {
            id: "kioskRearPosts", type: "mesh.box", repeat: 2, when: "=isKiosk", region: "body",
            size: ["=postW", "=cabH", "=postW"], radius: "=rounding * 0.5",
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - postW / 2)", "=cabY0 + cabH / 2", "=backZ + postW / 2"],
        },

        // --- Back wall (solid lower + upper glazed or solid panel) ---
        {
            id: "backLower", type: "mesh.box", when: "=!isKiosk", region: "body",
            size: ["=inW", "=lowerH", "=wallT"], radius: "=rounding * 0.3",
            at: [0, "=cabY0 + lowerH / 2", "=backZ + wallT / 2"],
        },
        {
            id: "backUpperFrameTop", type: "mesh.box", when: "=!isKiosk", region: "body",
            size: ["=inW", 0.06, "=wallT"],
            at: [0, "=cabY1 - 0.03", "=backZ + wallT / 2"],
        },
        {
            id: "backPanel", type: "mesh.box", when: "=!isClassic", region: "interior",
            size: ["=inW", "=isKiosk ? cabH * 0.55 : winH", "=wallT * 0.8"], radius: "=rounding * 0.3",
            at: [0, "=isKiosk ? cabY0 + cabH * 0.68 : winYc", "=backZ + wallT / 2"],
        },
        {
            id: "backGlass", type: "mesh.box", when: "=isClassic", region: "glass",
            size: ["=inW", "=winH", 0.010],
            at: [0, "=winYc", "=backZ + wallT / 2"],
        },
        // Interior phone mounting backboard
        {
            id: "phoneBackboard", type: "mesh.box", region: "interior",
            size: ["=inW * 0.62", 0.64, 0.024], radius: 0.006,
            at: [0, "=phoneYc - 0.04", "=backZ + wallT + 0.012"],
        },

        // --- Side walls (left & right): lower wainscot + upper glass + mullions ---
        {
            id: "sideLower", type: "mesh.box", repeat: 2, when: "=!isKiosk", region: "body",
            size: ["=wallT", "=lowerH", "=inD"], radius: "=rounding * 0.3",
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - wallT / 2)", "=cabY0 + lowerH / 2", 0],
        },
        {
            id: "sideTopRail", type: "mesh.box", repeat: 2, when: "=!isKiosk", region: "body",
            size: ["=wallT", 0.06, "=inD"],
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - wallT / 2)", "=cabY1 - 0.03", 0],
        },
        {
            id: "sideGlass", type: "mesh.box", repeat: 2, when: "=!isKiosk", region: "glass",
            size: [0.010, "=winH", "=inD"],
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - wallT / 2)", "=winYc", 0],
        },
        // Classic vertical & horizontal window mullions on sides
        {
            id: "sideMullionV", type: "mesh.box", repeat: 2, when: "=isClassic", region: "body",
            size: [0.022, "=winH", 0.022],
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - wallT / 2)", "=winYc", 0],
        },
        {
            id: "sideMullionH1", type: "mesh.box", repeat: 2, when: "=isClassic", region: "body",
            size: [0.022, 0.020, "=inD"],
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - wallT / 2)", "=winY0 + winH * 0.33", 0],
        },
        {
            id: "sideMullionH2", type: "mesh.box", repeat: 2, when: "=isClassic", region: "body",
            size: [0.022, 0.020, "=inD"],
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - wallT / 2)", "=winY0 + winH * 0.67", 0],
        },
        // Open kiosk side privacy wings
        {
            id: "kioskWings", type: "mesh.box", repeat: 2, when: "=isKiosk", region: "glass",
            size: [0.014, "=cabH * 0.52", "=D * 0.56"], radius: 0.004,
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - 0.02)", "=cabY0 + cabH * 0.68", "=backZ + D * 0.28 + 0.02"],
        },
        {
            id: "kioskWingFrames", type: "mesh.box", repeat: 2, when: "=isKiosk", region: "body",
            size: [0.028, 0.028, "=D * 0.58"], radius: 0.004,
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - 0.02)", "=cabY0 + cabH * 0.94", "=backZ + D * 0.29 + 0.02"],
        },

        // --- Cyber vertical neon strips ---
        {
            id: "cyberNeonStrips", type: "mesh.box", repeat: 2, when: "=isCyber && signLight", region: "glow",
            size: [0.012, "=cabH - 0.12", 0.012], radius: 0.003,
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - 0.004)", "=cabY0 + cabH / 2", "=frontZ - 0.006"],
        },

        // --- Roof, Crown & Illuminated Sign Header ---
        {
            id: "roofDeck", type: "mesh.box", region: "body",
            size: ["=W + 0.04", "=roofH * 0.45", "=D + 0.04"], radius: "=rounding * 0.6",
            at: [0, "=cabY1 + roofH * 0.225", 0],
        },
        {
            id: "signBox", type: "mesh.box", region: "trim",
            size: ["=W - 0.06", "=roofH * 0.48", "=D - 0.06"], radius: "=rounding * 0.4",
            at: [0, "=cabY1 + roofH * 0.64", 0],
        },
        {
            id: "signGlowFront", type: "mesh.box", when: "=signLight", region: "glow",
            size: ["=W - 0.14", "=roofH * 0.30", 0.012], radius: 0.003,
            at: [0, "=cabY1 + roofH * 0.64", "=D / 2 - 0.026"],
        },
        {
            id: "signGlowSides", type: "mesh.box", repeat: 2, when: "=signLight && !isKiosk", region: "glow",
            size: [0.012, "=roofH * 0.30", "=D - 0.14"], radius: 0.003,
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - 0.026)", "=cabY1 + roofH * 0.64", 0],
        },
        {
            id: "roofCrown", type: "mesh.box", when: "=isClassic", region: "body",
            size: ["=W * 0.86", "=roofH * 0.22", "=D * 0.86"], radius: 0.024,
            at: [0, "=H - roofH * 0.11", 0],
        },

        // --- Interior Shelf & Payphone / Vid-Unit ---
        {
            id: "interiorShelf", type: "mesh.box", region: "trim",
            size: ["=inW * 0.64", 0.024, 0.20], radius: 0.006,
            at: [0, "=phoneYc - 0.32", "=phoneZ + 0.08"],
        },
        {
            id: "phoneChassis", type: "mesh.box", region: "trim",
            size: [0.24, 0.38, 0.12], radius: 0.014,
            at: [0, "=phoneYc", "=phoneZ + 0.06"],
        },
        // Coin slot / keypad / vid-screen
        {
            id: "phoneKeypad", type: "mesh.box", region: "interior",
            size: [0.11, 0.12, 0.016], radius: 0.003,
            at: [0.03, "=phoneYc + 0.03", "=phoneZ + 0.122"],
        },
        {
            id: "cyberVidScreen", type: "mesh.box", when: "=isCyber && signLight", region: "glow",
            size: [0.16, 0.12, 0.010], radius: 0.003,
            at: [0.02, "=phoneYc + 0.10", "=phoneZ + 0.122"],
        },
        {
            id: "coinReturn", type: "mesh.box", when: "=!isCyber", region: "dark",
            size: [0.07, 0.06, 0.018], radius: 0.003,
            at: [0.03, "=phoneYc - 0.11", "=phoneZ + 0.122"],
        },
        // Handset cradle & handset (on-hook vs dangling off-hook)
        {
            id: "handsetCradle", type: "mesh.box", region: "dark",
            size: [0.036, 0.05, 0.032], radius: 0.004,
            at: [-0.075, "=phoneYc + 0.09", "=phoneZ + 0.128"],
        },
        {
            id: "handsetGrip", type: "mesh.box", region: "dark",
            size: [0.028, 0.18, 0.024], radius: 0.008,
            rotate: ["=handsetOffHook ? 22 : 0", 0, "=handsetOffHook ? 18 : 0"],
            at: ["=handsetOffHook ? -0.10 : -0.075", "=handsetOffHook ? phoneYc - 0.14 : phoneYc + 0.03", "=handsetOffHook ? phoneZ + 0.16 : phoneZ + 0.142"],
        },
        {
            id: "handsetEar", type: "mesh.cylinder", region: "dark",
            radius: 0.022, height: 0.022, segments: 16, bevel: 0.004, rotate: [90, 0, 0],
            at: ["=handsetOffHook ? -0.12 : -0.075", "=handsetOffHook ? phoneYc - 0.07 : phoneYc + 0.10", "=handsetOffHook ? phoneZ + 0.15 : phoneZ + 0.132"],
        },
        {
            id: "handsetMic", type: "mesh.cylinder", region: "dark",
            radius: 0.020, height: 0.022, segments: 16, bevel: 0.004, rotate: [90, 0, 0],
            at: ["=handsetOffHook ? -0.08 : -0.075", "=handsetOffHook ? phoneYc - 0.21 : phoneYc - 0.04", "=handsetOffHook ? phoneZ + 0.17 : phoneZ + 0.132"],
        },
        // Armored cord
        {
            id: "phoneCord", type: "mesh.cylinder", region: "dark",
            radius: 0.006, height: 0.24, segments: 10,
            at: [-0.075, "=phoneYc - 0.16", "=phoneZ + 0.125"],
        },
        // Ceiling dome light inside enclosed booths
        {
            id: "ceilingLight", type: "mesh.cylinder", when: "=!isKiosk && signLight", region: "glow",
            radius: 0.09, height: 0.024, segments: 18, bevel: 0.006,
            at: [0, "=cabY1 - 0.02", 0],
        },

        // --- Articulated Front Door (Classic & Cyber styles; hinged at left post -W/2 + postW) ---
        {
            id: "doorLeftStile", type: "mesh.box", output: false, when: "=!isKiosk", region: "body",
            size: [0.06, "=doorH", "=doorT"], radius: "=rounding * 0.3",
            at: [0.03, "=doorH / 2", "=doorT / 2"],
        },
        {
            id: "doorRightStile", type: "mesh.box", output: false, when: "=!isKiosk", region: "body",
            size: [0.06, "=doorH", "=doorT"], radius: "=rounding * 0.3",
            at: ["=doorW - 0.03", "=doorH / 2", "=doorT / 2"],
        },
        {
            id: "doorBottomPanel", type: "mesh.box", output: false, when: "=!isKiosk", region: "body",
            size: ["=doorWinW", "=max(0.06, lowerH)", "=doorT - 0.006"], radius: "=rounding * 0.3",
            at: ["=doorW / 2", "=max(0.06, lowerH) / 2", "=doorT / 2"],
        },
        {
            id: "doorTopRail", type: "mesh.box", output: false, when: "=!isKiosk", region: "body",
            size: ["=doorWinW", 0.07, "=doorT"], radius: "=rounding * 0.3",
            at: ["=doorW / 2", "=doorH - 0.035", "=doorT / 2"],
        },
        {
            id: "doorGlass", type: "mesh.box", output: false, when: "=!isKiosk", region: "glass",
            size: ["=doorWinW", "=doorWinH", 0.010],
            at: ["=doorW / 2", "=max(0.06, lowerH) + doorWinH / 2", "=doorT / 2"],
        },
        {
            id: "doorHandle", type: "object", object: "component.handle", output: false, when: "=!isKiosk", region: "trim",
            params: { style: "bar", length: 0.24, thickness: 0.016, projection: 0.042 },
            rotate: [0, 0, 90],
            at: ["=doorW - 0.04", "=doorH * 0.46", "=doorT - 0.002"],
        },
        {
            id: "boothDoorUnit", type: "geo.join", output: false, when: "=!isKiosk",
            meshes: [
                "@doorLeftStile", "@doorRightStile", "@doorBottomPanel",
                "@doorTopRail", "@doorGlass", "@doorHandle",
            ],
        },
        {
            id: "boothDoor", type: "geo.transform", when: "=!isKiosk", mesh: "@boothDoorUnit",
            rotate: [0, "=-doorSwing", 0],
            at: ["=-W / 2 + postW + 0.004", "=cabY0 + 0.006", "=frontZ - doorT"],
        },
    ],
};

export default phoneBooth;
