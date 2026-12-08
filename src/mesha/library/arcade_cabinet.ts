import type { ObjectDef } from "../mesha_object";

/**
 * An arcade cabinet facing +Z: leveling feet, profiled side panels with optional T-molding,
 * overhanging illuminated marquee with speaker grilles, recessed tilted CRT/LCD monitor behind
 * protective glass, 1- or 2-player joystick & button deck, and a hinged lower coin door over
 * a hollow service bay.
 */
const arcadeCabinet: ObjectDef = {
    id: "street.arcade_cabinet",
    name: "Arcade Cabinet",
    category: "Street",
    tags: ["arcade", "cabinet", "game", "retro", "cyberpunk", "crt", "kiosk", "street"],
    description: "Classic upright, candy, or bartop arcade cabinet with tilted recessed screen, lit marquee, joysticks, and hinged coin door.",
    featured: ["style", "width", "height", "players", "buttonsPerPlayer", "bodyFinish", "glowFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Cabinet & Controls" },
        { id: "details", label: "Fittings" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "upright", options: ["upright", "candy", "bartop"], optionLabels: ["Classic upright", "Candy cab", "Bartop"], group: "layout" },
        { id: "width", label: "Width", type: "number", default: 0.68, min: 0.52, max: 0.92, unit: "m", group: "size" },
        { id: "height", label: "Height", type: "number", default: 1.78, min: 0.58, max: 2.05, unit: "m", group: "size" },
        { id: "depth", label: "Depth", type: "number", default: 0.74, min: 0.52, max: 0.95, unit: "m", group: "size" },
        { id: "rounding", label: "Edge rounding", type: "number", default: 0.014, min: 0.004, max: 0.035, unit: "m", group: "size" },
        { id: "players", label: "Players", type: "int", default: 2, min: 1, max: 2, group: "layout" },
        { id: "buttonsPerPlayer", label: "Buttons / player", type: "int", default: 6, min: 2, max: 8, group: "layout" },
        { id: "screenTilt", label: "Screen tilt", type: "number", default: 22, min: 10, max: 35, unit: "°", group: "layout" },
        { id: "marqueeGlow", label: "Lit marquee", type: "bool", default: true, group: "details" },
        { id: "tMolding", label: "T-molding trim", type: "bool", default: true, group: "details" },
        { id: "coinDoorOpen", label: "Coin door open", type: "number", default: 0, min: 0, max: 1, group: "details", visibleIf: "=style != 'bartop'", description: "Swings the lower coin & service door open." },
        { id: "bodyFinish", label: "Cabinet", type: "material", default: "paint.black", materials: ["paint", "wood", "composite", "metal", "plastic"], group: "materials" },
        { id: "trimFinish", label: "Trim & sticks", type: "material", default: "paint.signal", materials: ["paint", "plastic", "metal"], group: "materials" },
        { id: "deckFinish", label: "Control deck", type: "material", default: "plastic.black", materials: ["plastic", "paint", "metal", "composite"], group: "materials" },
        { id: "buttonFinish", label: "Buttons", type: "material", default: "plastic.red", materials: ["plastic", "paint", "glow"], group: "materials" },
        { id: "glowFinish", label: "Screen & marquee", type: "material", default: "glow.cyan", materials: ["glow"], group: "materials" },
        { id: "glassFinish", label: "Screen glass", type: "material", default: "glass.windowTinted", materials: ["glass.window", "glass.windowTinted", "glass.windowBronze", "glass.windowGreen", "glass.clear"], group: "materials" },
    ],
    derived: {
        isBartop: "=style == 'bartop'",
        isCandy: "=style == 'candy'",
        W: "=width",
        H: "=isBartop ? min(height, 0.76) : max(height, 1.38)",
        D: "=depth",
        footH: "=isBartop ? 0.02 : 0.03",
        sideW: 0.024,
        wall: 0.022,
        inW: "=W - sideW * 2",
        cabY0: "=footH",
        cabH: "=H - footH",
        frontZ: "=D / 2",
        backZ: "=-D / 2",
        // Vertical zones
        marqH: "=isBartop ? clamp(cabH * 0.19, 0.09, 0.13) : clamp(cabH * 0.115, 0.15, 0.22)",
        marqY0: "=H - marqH",
        deckY: "=isBartop ? cabY0 + 0.105 : cabY0 + cabH * (isCandy ? 0.43 : 0.49)",
        deckT: 0.032,
        // Front Z planes
        deckFrontZ: "=frontZ",
        lowerFrontZ: "=isBartop ? frontZ - 0.035 : frontZ - 0.11",
        screenBotZ: "=frontZ - 0.15",
        bayH: "=marqY0 - deckY - 0.04",
        tiltRad: "=rad(screenTilt)",
        screenH: "=clamp(bayH * 0.84, 0.24, 0.54)",
        screenW: "=clamp(inW * 0.84, 0.34, 0.68)",
        screenTopZ: "=screenBotZ - screenH * sin(tiltRad)",
        screenYc: "=deckY + 0.03 + (screenH * cos(tiltRad)) / 2",
        screenZc: "=(screenBotZ + screenTopZ) / 2",
        // Control deck geometry
        deckD: "=deckFrontZ - screenBotZ + 0.02",
        deckZc: "=(deckFrontZ + screenBotZ) / 2",
        // Coin door & service bay (upright & candy)
        coinBayH: "=clamp((deckY - cabY0) * 0.64, 0.34, 0.56)",
        coinBayW: "=clamp(inW * 0.64, 0.30, 0.44)",
        coinDoorY0: "=cabY0 + (deckY - cabY0 - coinBayH) * 0.42",
        coinDoorT: 0.018,
        // Button grid layout
        btnCols: "=ceil(buttonsPerPlayer / 2)",
        btnRowCount: "=buttonsPerPlayer > 1 ? 2 : 1",
        playerSpan: "=players == 2 ? inW * 0.44 : inW * 0.5",
    },
    rules: [
        { check: "=inW > 0.44", message: "Cabinet is too narrow for the control deck and screen." },
        { check: "=bayH > 0.28", message: "Cabinet is too short for the monitor bay." },
        { check: "=screenTopZ > backZ + 0.12", message: "Cabinet is too shallow for the tilted screen." },
    ],
    regions: {
        body: { label: "Cabinet", material: "=bodyFinish" },
        trim: { label: "Trim & joysticks", material: "=trimFinish" },
        deck: { label: "Control deck", material: "=deckFinish" },
        button: { label: "Action buttons", material: "=buttonFinish" },
        dark: { label: "Bezel & recesses", material: "rubber.black" },
        metal: { label: "Hardware & shafts", material: "metal.chrome" },
        glow: { label: "Screen & marquee", material: "=glowFinish" },
        glass: { label: "Screen glass", material: "=glassFinish" },
    },
    presets: [
        { name: "Retro 80s upright", values: { style: "upright", bodyFinish: "paint.black", trimFinish: "paint.signal", deckFinish: "plastic.black", buttonFinish: "plastic.red", glowFinish: "glow.cyan", glassFinish: "glass.windowTinted", tMolding: true } },
        { name: "Japanese candy cab", values: { style: "candy", width: 0.74, height: 1.52, depth: 0.78, rounding: 0.026, bodyFinish: "composite.white", trimFinish: "paint.crimson", deckFinish: "plastic.grey", buttonFinish: "plastic.red", glowFinish: "glow.white", glassFinish: "glass.window", tMolding: true } },
        { name: "Cyberpunk terminal", values: { style: "upright", width: 0.66, height: 1.88, bodyFinish: "paint.navy", trimFinish: "metal.steel", deckFinish: "metal.black", buttonFinish: "glow.magenta", glowFinish: "glow.magenta", glassFinish: "glass.windowTinted", marqueeGlow: true } },
        { name: "Bartop mini", values: { style: "bartop", width: 0.56, height: 0.66, depth: 0.54, players: 1, buttonsPerPlayer: 6, bodyFinish: "wood.walnut", trimFinish: "metal.brass", deckFinish: "plastic.black", buttonFinish: "paint.ochre", glowFinish: "glow.amber", glassFinish: "glass.windowBronze" } },
        { name: "Wasteland salvage", values: { style: "upright", bodyFinish: "metal.rustRed", trimFinish: "metal.rust", deckFinish: "metal.black", buttonFinish: "paint.faded", glowFinish: "glow.amber", glassFinish: "glass.windowBronze", marqueeGlow: false, coinDoorOpen: 0.65, tMolding: false } },
    ],
    nodes: [
        // 4 leveling feet
        {
            id: "feet", type: "mesh.cylinder", repeat: 4, region: "dark",
            radius: "=isBartop ? 0.018 : 0.026", height: "=footH", bevel: 0.004,
            at: ["=(index % 2 == 0 ? -1 : 1) * (W / 2 - 0.06)", 0, "=(index < 2 ? backZ + 0.06 : lowerFrontZ - 0.05)"],
        },

        // --- Profiled left & right side panels ---
        {
            id: "sidePanels", type: "mesh.extrude", repeat: 2, region: "body",
            outline: [
                ["=backZ", "=cabY0"],
                ["=backZ", "=H"],
                ["=frontZ - 0.01", "=H"],
                ["=frontZ - 0.01", "=marqY0"],
                ["=screenTopZ - 0.02", "=marqY0 - 0.035"],
                ["=screenBotZ", "=deckY"],
                ["=deckFrontZ", "=deckY"],
                ["=deckFrontZ - 0.02", "=deckY - 0.065"],
                ["=lowerFrontZ", "=deckY - 0.11"],
                ["=lowerFrontZ", "=cabY0"],
            ],
            height: "=sideW", bevel: "=min(rounding * 0.35, 0.006)", bevelSegments: 2,
            rotate: [-90, -90, 0],
            at: ["=index == 0 ? -W / 2 : W / 2 - sideW", 0, 0],
        },

        // --- T-molding edge trim along front edges of side panels ---
        {
            id: "tMoldLower", type: "mesh.box", when: "=tMolding && !isBartop", repeat: 2, region: "trim",
            size: [0.009, "=max(0.05, deckY - 0.11 - cabY0)", 0.009], radius: 0.003,
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - sideW / 2)", "=(cabY0 + deckY - 0.11) / 2", "=lowerFrontZ + 0.002"],
        },
        {
            id: "tMoldDeck", type: "mesh.box", when: "=tMolding", repeat: 2, region: "trim",
            size: [0.009, "=deckT + 0.02", 0.01], radius: 0.003,
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - sideW / 2)", "=deckY - 0.01", "=deckFrontZ + 0.002"],
        },
        {
            id: "tMoldMarquee", type: "mesh.box", when: "=tMolding", repeat: 2, region: "trim",
            size: [0.009, "=marqH + 0.004", 0.01], radius: 0.003,
            at: ["=(index == 0 ? -1 : 1) * (W / 2 - sideW / 2)", "=marqY0 + marqH / 2", "=frontZ - 0.008"],
        },

        // --- Cabinet core structure (back wall, top cap, floor, marquee soffit) ---
        {
            id: "backWall", type: "mesh.box", region: "body",
            size: ["=inW", "=cabH", "=wall"], radius: "=rounding * 0.3",
            at: [0, "=cabY0 + cabH / 2", "=backZ + wall / 2"],
        },
        {
            id: "topCap", type: "mesh.box", region: "body",
            size: ["=inW", "=wall", "=D - 0.01"], radius: "=rounding * 0.3",
            at: [0, "=H - wall / 2", "=-0.005"],
        },
        {
            id: "bottomFloor", type: "mesh.box", region: "body",
            size: ["=inW", "=wall", "=lowerFrontZ - backZ"], radius: "=rounding * 0.3",
            at: [0, "=cabY0 + wall / 2", "=(backZ + lowerFrontZ) / 2"],
        },
        // Marquee box & speaker soffit
        {
            id: "marqueeSoffit", type: "mesh.box", region: "body",
            size: ["=inW", "=wall", "=frontZ - screenTopZ + 0.02"], radius: "=rounding * 0.25",
            at: [0, "=marqY0 + wall / 2", "=(frontZ + screenTopZ - 0.02) / 2"],
        },
        {
            id: "marqueePanel", type: "mesh.box", region: "=marqueeGlow ? 'glow' : 'glass'",
            size: ["=inW - 0.008", "=marqH - wall * 1.8", 0.012], radius: 0.003,
            at: [0, "=marqY0 + marqH / 2", "=frontZ - 0.016"],
        },
        {
            id: "marqueeRails", type: "mesh.box", repeat: 2, region: "trim",
            size: ["=inW", 0.012, 0.016], radius: 0.003,
            at: [0, "=index == 0 ? marqY0 + wall + 0.004 : H - wall - 0.004", "=frontZ - 0.012"],
        },
        // Speaker grille slots under the marquee soffit
        {
            id: "speakerGrilles", type: "mesh.box", repeat: 6, region: "dark",
            size: ["=inW * 0.24", 0.006, 0.008], radius: 0.002,
            at: [
                "=(index < 3 ? -1 : 1) * inW * 0.26",
                "=marqY0 - 0.002",
                "=frontZ - 0.055 - (index % 3) * 0.016",
            ],
        },

        // --- Recessed monitor bay & tilted screen assembly ---
        {
            id: "monitorBackBaffle", type: "mesh.box", region: "dark",
            size: ["=inW", "=bayH + 0.06", 0.016],
            at: [0, "=screenYc", "=screenTopZ - 0.08"],
        },
        {
            id: "screenGlowUnit", type: "mesh.box", output: false, region: "glow",
            size: ["=screenW", "=screenH", 0.012], radius: 0.006,
            at: [0, 0, -0.022],
        },
        {
            id: "screenGlassUnit", type: "mesh.box", output: false, region: "glass",
            size: ["=screenW + 0.01", "=screenH + 0.01", 0.006],
            at: [0, 0, -0.004],
        },
        {
            id: "screenBezelH", type: "mesh.box", output: false, repeat: 2, region: "dark",
            size: ["=inW - 0.004", 0.038, 0.028], radius: 0.004,
            at: [0, "=(index == 0 ? -1 : 1) * (screenH / 2 + 0.016)", -0.008],
        },
        {
            id: "screenBezelV", type: "mesh.box", output: false, repeat: 2, region: "dark",
            size: ["=(inW - screenW) / 2 + 0.006", "=screenH + 0.07", 0.028], radius: 0.004,
            at: ["=(index == 0 ? -1 : 1) * (screenW / 2 + (inW - screenW) / 4)", 0, -0.008],
        },
        {
            id: "monitorUnit", type: "geo.join", output: false,
            meshes: ["@screenGlowUnit", "@screenGlassUnit", "@screenBezelH", "@screenBezelV"],
        },
        {
            id: "monitorAssembly", type: "geo.transform", mesh: "@monitorUnit",
            rotate: ["=-screenTilt", 0, 0],
            at: [0, "=screenYc", "=screenZc"],
        },

        // --- Control deck, joysticks & buttons ---
        {
            id: "controlDeck", type: "mesh.box", region: "deck",
            size: ["=inW", "=deckT", "=deckD"], radius: "=min(rounding * 0.4, 0.008)",
            at: [0, "=deckY - deckT / 2", "=deckZc"],
        },
        {
            id: "deckWristLip", type: "mesh.box", region: "trim",
            size: ["=inW", 0.016, 0.014], radius: 0.005,
            at: [0, "=deckY - deckT * 0.45", "=deckFrontZ + 0.004"],
        },
        {
            id: "deckApron", type: "mesh.box", region: "body",
            size: ["=inW", "=isBartop ? deckY - cabY0 - deckT : 0.09", "=wall"], radius: "=rounding * 0.2",
            at: [0, "=isBartop ? (cabY0 + deckY - deckT) / 2 : deckY - deckT - 0.045", "=isBartop ? lowerFrontZ + wall / 2 : deckFrontZ - 0.055"],
        },
        // Joysticks (1 or 2 players)
        {
            id: "joyWashers", type: "mesh.cylinder", repeat: "=players", region: "dark",
            radius: 0.024, height: 0.004, bevel: 0.001,
            at: ["=players == 1 ? -0.11 : (index == 0 ? -inW * 0.34 : inW * 0.10)", "=deckY", "=deckZc + 0.005"],
        },
        {
            id: "joyShafts", type: "mesh.cylinder", repeat: "=players", region: "metal",
            radius: 0.005, height: 0.046, bevel: 0.001,
            at: ["=players == 1 ? -0.11 : (index == 0 ? -inW * 0.34 : inW * 0.10)", "=deckY + 0.002", "=deckZc + 0.005"],
        },
        {
            id: "joyBalltops", type: "mesh.sphere", repeat: "=players", region: "trim",
            radius: 0.018,
            at: ["=players == 1 ? -0.11 : (index == 0 ? -inW * 0.34 : inW * 0.10)", "=deckY + 0.054", "=deckZc + 0.005"],
        },
        // Action buttons (2 ergonomic rows per player)
        {
            id: "actionButtons", type: "mesh.cylinder", repeat: "=players * buttonsPerPlayer", region: "button",
            radius: 0.013, height: 0.009, bevel: 0.0025,
            at: [
                "=(players == 1 ? 0.01 : (floor(index / buttonsPerPlayer) == 0 ? -inW * 0.21 : inW * 0.23)) + ((index % buttonsPerPlayer) % btnCols) * 0.032",
                "=deckY",
                "=deckZc - 0.01 + floor((index % buttonsPerPlayer) / btnCols) * 0.032",
            ],
        },
        // Start buttons
        {
            id: "startButtons", type: "mesh.cylinder", repeat: "=players", region: "glow",
            radius: 0.011, height: 0.008, bevel: 0.002,
            at: ["=players == 1 ? -0.14 : (index == 0 ? -inW * 0.36 : inW * 0.08)", "=deckY", "=deckZc - 0.042"],
        },

        // --- Lower front skirt & hollow coin/service bay (upright & candy) ---
        {
            id: "lowerSkirtLeft", type: "mesh.box", when: "=!isBartop", region: "body",
            size: ["=(inW - coinBayW) / 2", "=deckY - 0.11 - cabY0", "=wall"],
            at: ["=-(coinBayW + (inW - coinBayW) / 2) / 2", "=(cabY0 + deckY - 0.11) / 2", "=lowerFrontZ - wall / 2"],
        },
        {
            id: "lowerSkirtRight", type: "mesh.box", when: "=!isBartop", region: "body",
            size: ["=(inW - coinBayW) / 2", "=deckY - 0.11 - cabY0", "=wall"],
            at: ["=(coinBayW + (inW - coinBayW) / 2) / 2", "=(cabY0 + deckY - 0.11) / 2", "=lowerFrontZ - wall / 2"],
        },
        {
            id: "lowerSkirtTop", type: "mesh.box", when: "=!isBartop", region: "body",
            size: ["=coinBayW", "=max(0.02, deckY - 0.11 - (coinDoorY0 + coinBayH))", "=wall"],
            at: [0, "=(deckY - 0.11 + coinDoorY0 + coinBayH) / 2", "=lowerFrontZ - wall / 2"],
        },
        {
            id: "lowerSkirtBottom", type: "mesh.box", when: "=!isBartop", region: "body",
            size: ["=coinBayW", "=max(0.02, coinDoorY0 - cabY0)", "=wall"],
            at: [0, "=(cabY0 + coinDoorY0) / 2", "=lowerFrontZ - wall / 2"],
        },
        // Hollow interior coin box cavity behind the coin door
        {
            id: "coinBayFloor", type: "mesh.box", when: "=!isBartop", region: "dark",
            size: ["=coinBayW + 0.04", 0.014, 0.24],
            at: [0, "=coinDoorY0 + 0.007", "=lowerFrontZ - 0.12"],
        },
        {
            id: "coinBayBack", type: "mesh.box", when: "=!isBartop", region: "dark",
            size: ["=coinBayW + 0.04", "=coinBayH + 0.02", 0.014],
            at: [0, "=coinDoorY0 + coinBayH / 2", "=lowerFrontZ - 0.24"],
        },
        {
            id: "coinBaySides", type: "mesh.box", when: "=!isBartop", repeat: 2, region: "dark",
            size: [0.012, "=coinBayH + 0.02", 0.24],
            at: ["=(index == 0 ? -1 : 1) * (coinBayW / 2 + 0.012)", "=coinDoorY0 + coinBayH / 2", "=lowerFrontZ - 0.12"],
        },
        {
            id: "coinBucket", type: "mesh.box", when: "=!isBartop", region: "metal",
            size: ["=coinBayW * 0.56", "=coinBayH * 0.36", 0.14], radius: 0.005,
            at: [0, "=coinDoorY0 + coinBayH * 0.22", "=lowerFrontZ - 0.13"],
        },
        // Coin door frame
        {
            id: "coinFrameV", type: "mesh.box", when: "=!isBartop", repeat: 2, region: "trim",
            size: [0.014, "=coinBayH + 0.02", 0.016], radius: 0.003,
            at: ["=(index == 0 ? -1 : 1) * (coinBayW / 2 + 0.004)", "=coinDoorY0 + coinBayH / 2", "=lowerFrontZ + 0.002"],
        },
        {
            id: "coinFrameH", type: "mesh.box", when: "=!isBartop", repeat: 2, region: "trim",
            size: ["=coinBayW + 0.022", 0.014, 0.016], radius: 0.003,
            at: [0, "=index == 0 ? coinDoorY0 - 0.004 : coinDoorY0 + coinBayH + 0.004", "=lowerFrontZ + 0.002"],
        },
        // Hinged coin door assembly (pivots at left edge x = 0)
        {
            id: "coinDoorSlab", type: "mesh.box", output: false, when: "=!isBartop", region: "dark",
            size: ["=coinBayW - 0.006", "=coinBayH - 0.006", "=coinDoorT"], radius: 0.003,
            at: ["=coinBayW / 2", "=coinBayH / 2", "=-coinDoorT / 2"],
        },
        {
            id: "coinRejectBtns", type: "mesh.box", output: false, when: "=!isBartop", repeat: 2, region: "glow",
            size: [0.036, 0.042, 0.012], radius: 0.003,
            at: ["=coinBayW * (index == 0 ? 0.34 : 0.66)", "=coinBayH * 0.66", 0.004],
        },
        {
            id: "coinReturnPocket", type: "mesh.box", output: false, when: "=!isBartop", repeat: 2, region: "trim",
            size: [0.04, 0.044, 0.01], radius: 0.003,
            at: ["=coinBayW * (index == 0 ? 0.34 : 0.66)", "=coinBayH * 0.32", 0.003],
        },
        {
            id: "coinLock", type: "mesh.cylinder", output: false, when: "=!isBartop", region: "metal",
            radius: 0.01, height: 0.012, bevel: 0.002, rotate: [90, 0, 0],
            at: ["=coinBayW * 0.86", "=coinBayH * 0.5", 0.004],
        },
        {
            id: "coinDoorUnit", type: "geo.join", output: false, when: "=!isBartop",
            meshes: ["@coinDoorSlab", "@coinRejectBtns", "@coinReturnPocket", "@coinLock"],
        },
        {
            id: "coinDoor", type: "geo.transform", when: "=!isBartop", mesh: "@coinDoorUnit",
            rotate: [0, "=-coinDoorOpen * 85", 0],
            at: ["=-coinBayW / 2", "=coinDoorY0", "=lowerFrontZ"],
        },
    ],
};

export default arcadeCabinet;
