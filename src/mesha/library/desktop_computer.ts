import type { ObjectDef } from "../mesha_object";

/**
 * Desktop computer workstation facing +Z: monitor (modern flat-panel, all-in-one, or retro CRT)
 * with real bezel recess and glass pane, optional PC tower with windowed interior hardware,
 * mechanical keyboard with individual keycaps, mouse, and optional desk mat.
 */
const desktopComputer: ObjectDef = {
    id: "household.desktop_computer",
    name: "Desktop Computer",
    category: "Household",
    tags: ["computer", "desktop", "pc", "monitor", "keyboard", "mouse", "workstation", "electronics", "office"],
    description: "Customizable desktop computer setup with recessed monitor, optional windowed PC tower, mechanical keyboard, and mouse.",
    featured: ["style", "screenWidth", "aspectRatio", "towerLayout", "sideWindow", "deskMat", "bodyFinish", "glowFinish"],
    groups: [
        { id: "size", label: "Dimensions" },
        { id: "layout", label: "Layout" },
        { id: "details", label: "Peripherals & Details" },
        { id: "materials", label: "Materials" },
    ],
    params: [
        { id: "style", label: "Style", type: "enum", default: "modern", options: ["modern", "allInOne", "retro"], optionLabels: ["Modern tower", "All-in-one", "Retro CRT"], group: "layout" },
        { id: "screenWidth", label: "Screen width", type: "number", default: 0.60, min: 0.36, max: 0.92, unit: "m", group: "size" },
        { id: "aspectRatio", label: "Aspect ratio", type: "enum", default: "16:9", options: ["16:9", "21:9", "4:3"], optionLabels: ["16:9 Widescreen", "21:9 Ultrawide", "4:3 Classic"], group: "size" },
        { id: "screenTilt", label: "Screen tilt", type: "number", default: 6, min: -4, max: 16, unit: "°", group: "layout" },
        { id: "towerLayout", label: "Tower placement", type: "enum", default: "right", options: ["right", "left", "none"], optionLabels: ["Right", "Left", "None"], group: "layout", visibleIf: "=style != 'allInOne'" },
        { id: "towerWidth", label: "Tower width", type: "number", default: 0.21, min: 0.15, max: 0.28, unit: "m", group: "size", visibleIf: "=style != 'allInOne' && towerLayout != 'none'" },
        { id: "towerHeight", label: "Tower height", type: "number", default: 0.44, min: 0.34, max: 0.56, unit: "m", group: "size", visibleIf: "=style != 'allInOne' && towerLayout != 'none'" },
        { id: "towerDepth", label: "Tower depth", type: "number", default: 0.43, min: 0.32, max: 0.52, unit: "m", group: "size", visibleIf: "=style != 'allInOne' && towerLayout != 'none'" },
        { id: "keyboardWidth", label: "Keyboard width", type: "number", default: 0.38, min: 0.30, max: 0.46, unit: "m", group: "size" },
        { id: "rounding", label: "Edge rounding", type: "number", default: 0.008, min: 0.002, max: 0.018, unit: "m", group: "size" },
        { id: "sideWindow", label: "Glass side panel", type: "bool", default: true, group: "details", visibleIf: "=style == 'modern' && towerLayout != 'none'" },
        { id: "webcam", label: "Webcam", type: "bool", default: true, group: "details", visibleIf: "=style != 'retro'" },
        { id: "deskMat", label: "Desk mat", type: "bool", default: true, group: "details" },
        { id: "wireless", label: "Wireless peripherals", type: "bool", default: false, group: "details" },
        { id: "bodyFinish", label: "Chassis & stand", type: "material", default: "metal.aluminum", materials: ["metal", "paint", "plastic", "composite"], group: "materials" },
        { id: "bezelFinish", label: "Bezels & trim", type: "material", default: "plastic.black", materials: ["plastic", "paint", "metal", "composite"], group: "materials" },
        { id: "keycapFinish", label: "Keycaps", type: "material", default: "plastic.black", materials: ["plastic", "paint", "composite"], group: "materials" },
        { id: "accentFinish", label: "Accents & hardware", type: "material", default: "metal.gunmetal", materials: ["metal", "paint", "plastic"], group: "materials" },
        { id: "glowFinish", label: "Screen & LEDs", type: "material", default: "glow.cyan", materials: ["glow"], group: "materials" },
        { id: "glassFinish", label: "Display & side glass", type: "material", default: "glass.windowTinted", materials: ["glass.window", "glass.windowTinted", "glass.windowBronze", "glass.windowGreen", "glass.clear"], group: "materials" },
        { id: "matFinish", label: "Desk mat", type: "material", default: "fabric.charcoal", materials: ["fabric", "rubber", "leather"], group: "materials", visibleIf: "=deskMat" },
        { id: "seed", label: "Seed", type: "seed", default: 17, group: "materials", variation: 0 },
    ],
    derived: {
        isRetro: "=style == 'retro'",
        isAllInOne: "=style == 'allInOne'",
        hasTower: "=!isAllInOne && towerLayout != 'none'",
        hasWindow: "=style == 'modern' && hasTower && sideWindow",
        aspect: "=aspectRatio == '4:3' ? 0.75 : (aspectRatio == '21:9' ? 0.428 : 0.5625)",
        monW: "=screenWidth",
        monH: "=monW * aspect",
        bezel: "=isRetro ? 0.036 : 0.011",
        chinH: "=isAllInOne ? 0.048 : (isRetro ? 0.044 : 0.022)",
        bezelD: "=isRetro ? 0.032 : 0.016",
        backD: "=isRetro ? 0.14 : (isAllInOne ? 0.034 : 0.022)",
        standH: "=isRetro ? 0.065 : 0.145",
        monYc: "=standH + monH / 2 + chinH",
        monZ: -0.14,
        tiltRad: "=rad(-screenTilt)",
        sinT: "=sin(tiltRad)",
        cosT: "=cos(tiltRad)",
        baseW: "=clamp(monW * 0.44, 0.22, 0.36)",
        baseD: "=isRetro ? 0.28 : 0.20",
        // Desk mat & peripherals
        matH: "=deskMat ? 0.004 : 0",
        matW: "=max(keyboardWidth + 0.28, 0.72)",
        matD: 0.33,
        matZ: 0.15,
        kbW: "=keyboardWidth",
        kbD: "=isRetro ? 0.155 : 0.132",
        kbH: "=isRetro ? 0.026 : 0.018",
        kbX: -0.055,
        kbZ: 0.145,
        kbTilt: 5,
        kbSin: "=sin(rad(kbTilt))",
        kbCos: "=cos(rad(kbTilt))",
        kbYc: "=matH + 0.008 + kbH / 2",
        keyPitchX: "=(kbW - 0.026) / 14",
        keyPitchZ: "=(kbD - 0.022) / 5",
        keyTopLocalY: "=kbH / 2 + 0.003",
        mouseX: "=kbX + kbW / 2 + 0.09",
        mouseZ: "=kbZ + 0.005",
        // Tower placement & interior
        towerDir: "=towerLayout == 'left' ? -1 : 1",
        towerX: "=towerDir * (max(monW / 2 + bezel, kbW / 2 + 0.165) + towerWidth / 2 + 0.055)",
        towerZ: -0.05,
        tFootH: 0.016,
        tWall: 0.014,
        tBodyYc: "=tFootH + towerHeight / 2",
        tWinW: "=towerDepth - 0.09",
        tWinH: "=towerHeight - 0.09",
        tInX: "=towerX - towerDir * (towerWidth / 2 - tWall / 2)",
    },
    rules: [
        { check: "=monW >= 0.34", message: "Screen width must be at least 34 cm." },
        { check: "=keyboardWidth <= 0.50", message: "Keyboard width cannot exceed 50 cm." },
        { check: "=!hasTower || (towerWidth >= 0.14 && towerHeight >= 0.30)", message: "Tower dimensions are too small." },
    ],
    regions: {
        body: { label: "Chassis & stand", material: "=bodyFinish" },
        bezel: { label: "Bezels & trim", material: "=bezelFinish" },
        keycap: { label: "Keycaps", material: "=keycapFinish" },
        accent: { label: "Accents & hardware", material: "=accentFinish" },
        dark: { label: "Rubber, vents & recesses", material: "rubber.black" },
        metal: { label: "Chrome & ports", material: "metal.chrome" },
        glow: { label: "Screen & LEDs", material: "=glowFinish" },
        glass: { label: "Display & side glass", material: "=glassFinish" },
        mat: { label: "Desk mat", material: "=matFinish" },
    },
    presets: [
        { name: "Modern studio", values: {} },
        {
            name: "Retro 90s beige",
            values: {
                style: "retro", screenWidth: 0.42, aspectRatio: "4:3", screenTilt: 4,
                towerLayout: "right", towerWidth: 0.20, towerHeight: 0.42, towerDepth: 0.42,
                keyboardWidth: 0.42, rounding: 0.010, deskMat: false,
                bodyFinish: "paint.cream", bezelFinish: "paint.cream", keycapFinish: "plastic.grey",
                accentFinish: "plastic.grey", glowFinish: "glow.green", glassFinish: "glass.windowTinted",
            },
        },
        {
            name: "Minimal all-in-one",
            values: {
                style: "allInOne", screenWidth: 0.64, aspectRatio: "16:9", screenTilt: 5,
                keyboardWidth: 0.32, wireless: true, deskMat: true,
                bodyFinish: "metal.aluminum", bezelFinish: "plastic.white", keycapFinish: "plastic.white",
                accentFinish: "metal.chrome", glowFinish: "glow.white", glassFinish: "glass.clear",
                matFinish: "fabric.oatmeal",
            },
        },
        {
            name: "Cyberpunk rig",
            values: {
                style: "modern", screenWidth: 0.82, aspectRatio: "21:9", screenTilt: 7,
                towerLayout: "right", towerWidth: 0.24, towerHeight: 0.50, towerDepth: 0.48,
                sideWindow: true, deskMat: true,
                bodyFinish: "paint.black", bezelFinish: "plastic.black", keycapFinish: "composite.slate",
                accentFinish: "paint.signal", glowFinish: "glow.magenta", glassFinish: "glass.windowBronze",
                matFinish: "rubber.black",
            },
        },
        {
            name: "Compact workstation",
            values: {
                style: "modern", screenWidth: 0.52, aspectRatio: "16:9", screenTilt: 6,
                towerLayout: "left", towerWidth: 0.18, towerHeight: 0.38, towerDepth: 0.38,
                sideWindow: false, deskMat: false,
                bodyFinish: "metal.steel", bezelFinish: "plastic.black", keycapFinish: "plastic.black",
                accentFinish: "paint.navy", glowFinish: "glow.warmWhite", glassFinish: "glass.windowTinted",
            },
        },
    ],
    nodes: [
        // --- Desk mat ---
        { id: "deskMat", type: "mesh.box", when: "=deskMat", size: ["=matW", "=matH", "=matD"], radius: 0.002, at: [0, "=matH / 2", "=matZ"], region: "mat" },

        // --- Monitor stand ---
        { id: "standBase", type: "mesh.box", size: ["=baseW", 0.012, "=baseD"], radius: 0.004, at: [0, 0.006, "=monZ - (isRetro ? 0.06 : 0.02)"], region: "body" },
        { id: "standNeck", type: "mesh.box", size: ["=isRetro ? baseW * 0.58 : 0.058", "=standH + monH * 0.45", "=isRetro ? baseD * 0.52 : 0.024"], radius: 0.006, rotate: [-8, 0, 0], at: [0, "=(standH + monH * 0.45) / 2 + 0.014", "=monZ - (isRetro ? 0.07 : 0.042)"], region: "body" },
        { id: "vesaMount", type: "mesh.box", size: [0.10, 0.10, 0.018], radius: 0.004, rotate: ["=-screenTilt", 0, 0], at: [0, "=monYc", "=monZ - backD - 0.006"], region: "accent" },

        // --- Monitor bezel (4-sided real frame around recessed screen) ---
        { id: "bezelTop", type: "mesh.box", size: ["=monW + bezel * 2", "=bezel", "=bezelD"], radius: 0.003, rotate: ["=-screenTilt", 0, 0], at: [0, "=monYc + (monH / 2 + bezel / 2) * cosT", "=monZ + (monH / 2 + bezel / 2) * sinT"], region: "bezel" },
        { id: "bezelBot", type: "mesh.box", size: ["=monW + bezel * 2", "=chinH", "=bezelD"], radius: 0.003, rotate: ["=-screenTilt", 0, 0], at: [0, "=monYc + (-monH / 2 - chinH / 2) * cosT", "=monZ + (-monH / 2 - chinH / 2) * sinT"], region: "bezel" },
        { id: "bezelSides", type: "mesh.box", repeat: 2, size: ["=bezel", "=monH", "=bezelD"], radius: 0.003, rotate: ["=-screenTilt", 0, 0], at: ["=(index == 0 ? -1 : 1) * (monW / 2 + bezel / 2)", "=monYc", "=monZ"], region: "bezel" },

        // --- Monitor rear housing, recessed screen & glass ---
        { id: "monBack", type: "mesh.box", size: ["=monW + bezel * 2", "=monH + bezel + chinH", "=backD"], radius: "=min(rounding, backD * 0.35)", rotate: ["=-screenTilt", 0, 0], at: [0, "=monYc + (bezel - chinH) / 2 * cosT - (-backD / 2 - bezelD / 2) * sinT", "=monZ + (bezel - chinH) / 2 * sinT + (-backD / 2 - bezelD / 2) * cosT"], region: "body" },
        { id: "crtNeck", type: "mesh.box", when: "=isRetro", size: ["=monW * 0.68", "=monH * 0.68", 0.16], radius: "=rounding", rotate: ["=-screenTilt", 0, 0], at: [0, "=monYc - (-backD - 0.08) * sinT", "=monZ + (-backD - 0.08) * cosT"], region: "body" },
        { id: "crtVents", type: "mesh.box", when: "=isRetro", repeat: 6, size: ["=monW * 0.56", 0.004, 0.010], radius: 0.001, rotate: ["=-screenTilt", 0, 0], at: [0, "=monYc + (monH / 2 + bezel * 0.4) * cosT - (-0.04 - index * 0.018) * sinT", "=monZ + (monH / 2 + bezel * 0.4) * sinT + (-0.04 - index * 0.018) * cosT"], region: "dark" },
        { id: "screenGlow", type: "mesh.box", size: ["=monW", "=monH", 0.004], radius: 0, rotate: ["=-screenTilt", 0, 0], at: [0, "=monYc - (-0.004) * sinT", "=monZ + (-0.004) * cosT"], region: "glow" },
        { id: "screenGlass", type: "mesh.box", size: ["=monW", "=monH", 0.002], radius: 0, rotate: ["=-screenTilt", 0, 0], at: [0, "=monYc - 0.001 * sinT", "=monZ + 0.001 * cosT"], region: "glass" },
        { id: "monLed", type: "mesh.cylinder", radius: 0.003, height: 0.003, rotate: ["=90 - screenTilt", 0, 0], at: ["=monW * 0.44", "=monYc + (-monH / 2 - chinH * 0.5) * cosT - (bezelD / 2 + 0.001) * sinT", "=monZ + (-monH / 2 - chinH * 0.5) * sinT + (bezelD / 2 + 0.001) * cosT"], region: "glow" },
        { id: "webcam", type: "mesh.box", when: "=webcam && !isRetro", size: [0.056, 0.014, 0.018], radius: 0.004, rotate: ["=-screenTilt", 0, 0], at: [0, "=monYc + (monH / 2 + bezel + 0.006) * cosT", "=monZ + (monH / 2 + bezel + 0.006) * sinT"], region: "dark" },
        { id: "webcamLens", type: "mesh.cylinder", when: "=webcam && !isRetro", radius: 0.004, height: 0.004, rotate: ["=90 - screenTilt", 0, 0], at: [0, "=monYc + (monH / 2 + bezel + 0.006) * cosT - 0.009 * sinT", "=monZ + (monH / 2 + bezel + 0.006) * sinT + 0.009 * cosT"], region: "glass" },

        // --- PC Tower (solid or windowed hollow chassis) ---
        { id: "towerFeet", type: "mesh.cylinder", when: "=hasTower", repeat: 4, radius: 0.014, height: "=tFootH", bevel: 0.003, at: ["=towerX + (index % 2 == 0 ? -1 : 1) * (towerWidth / 2 - 0.025)", 0, "=towerZ + (index < 2 ? -1 : 1) * (towerDepth / 2 - 0.035)"], region: "dark" },
        { id: "towerSolid", type: "mesh.box", when: "=hasTower && !hasWindow", size: ["=towerWidth", "=towerHeight", "=towerDepth"], radius: "=rounding", at: ["=towerX", "=tBodyYc", "=towerZ"], region: "body" },
        // Windowed hollow chassis walls
        { id: "tBot", type: "mesh.box", when: "=hasWindow", size: ["=towerWidth", "=tWall", "=towerDepth"], radius: 0.003, at: ["=towerX", "=tFootH + tWall / 2", "=towerZ"], region: "body" },
        { id: "tTop", type: "mesh.box", when: "=hasWindow", size: ["=towerWidth", "=tWall", "=towerDepth"], radius: 0.003, at: ["=towerX", "=tFootH + towerHeight - tWall / 2", "=towerZ"], region: "body" },
        { id: "tOuter", type: "mesh.box", when: "=hasWindow", size: ["=tWall", "=towerHeight", "=towerDepth"], radius: 0.003, at: ["=towerX + towerDir * (towerWidth / 2 - tWall / 2)", "=tBodyYc", "=towerZ"], region: "body" },
        { id: "tBack", type: "mesh.box", when: "=hasWindow", size: ["=towerWidth", "=towerHeight", "=tWall"], radius: 0.003, at: ["=towerX", "=tBodyYc", "=towerZ - towerDepth / 2 + tWall / 2"], region: "body" },
        { id: "tFront", type: "mesh.box", when: "=hasWindow", size: ["=towerWidth", "=towerHeight", "=tWall"], radius: 0.003, at: ["=towerX", "=tBodyYc", "=towerZ + towerDepth / 2 - tWall / 2"], region: "body" },
        // Windowed side frame + tempered glass
        { id: "tWinTopBot", type: "mesh.box", when: "=hasWindow", repeat: 2, size: ["=tWall", 0.045, "=towerDepth"], radius: 0.002, at: ["=tInX", "=tFootH + (index == 0 ? 0.0225 : towerHeight - 0.0225)", "=towerZ"], region: "bezel" },
        { id: "tWinFrontBack", type: "mesh.box", when: "=hasWindow", repeat: 2, size: ["=tWall", "=tWinH", 0.045], radius: 0.002, at: ["=tInX", "=tBodyYc", "=towerZ + (index == 0 ? -1 : 1) * (towerDepth / 2 - 0.0225)"], region: "bezel" },
        { id: "tGlass", type: "mesh.box", when: "=hasWindow", size: [0.004, "=tWinH", "=tWinW"], radius: 0, at: ["=tInX", "=tBodyYc", "=towerZ"], region: "glass" },
        // Interior PC hardware (visible through glass window)
        { id: "psuShroud", type: "mesh.box", when: "=hasWindow", size: ["=towerWidth - tWall * 2.5", 0.075, "=towerDepth - tWall * 2.5"], radius: 0.003, at: ["=towerX + towerDir * 0.004", "=tFootH + tWall + 0.0375", "=towerZ"], region: "dark" },
        { id: "motherboard", type: "mesh.box", when: "=hasWindow", size: [0.012, "=towerHeight * 0.56", "=towerDepth * 0.54"], radius: 0.002, at: ["=towerX + towerDir * (towerWidth / 2 - tWall - 0.014)", "=tBodyYc + 0.04", "=towerZ - 0.04"], region: "dark" },
        { id: "cpuCooler", type: "mesh.cylinder", when: "=hasWindow", radius: 0.036, height: 0.048, bevel: 0.004, rotate: [0, 0, "=towerDir * 90"], at: ["=towerX + towerDir * (towerWidth / 2 - tWall - 0.022)", "=tBodyYc + 0.11", "=towerZ - 0.06"], region: "accent" },
        { id: "cpuRing", type: "mesh.cylinder", when: "=hasWindow", radius: 0.028, height: 0.004, rotate: [0, 0, "=towerDir * 90"], at: ["=towerX + towerDir * (towerWidth / 2 - tWall - 0.072)", "=tBodyYc + 0.11", "=towerZ - 0.06"], region: "glow" },
        { id: "gpuCard", type: "mesh.box", when: "=hasWindow", size: ["=towerWidth * 0.44", 0.032, "=towerDepth * 0.52"], radius: 0.003, at: ["=towerX", "=tBodyYc - 0.01", "=towerZ - 0.01"], region: "accent" },
        { id: "gpuGlow", type: "mesh.box", when: "=hasWindow", size: [0.004, 0.008, "=towerDepth * 0.38"], radius: 0.001, at: ["=towerX - towerDir * (towerWidth * 0.22)", "=tBodyYc - 0.01", "=towerZ - 0.01"], region: "glow" },
        { id: "ramSticks", type: "mesh.box", when: "=hasWindow", repeat: 2, size: [0.024, 0.095, 0.006], radius: 0.001, at: ["=towerX + towerDir * (towerWidth / 2 - tWall - 0.03)", "=tBodyYc + 0.11", "=towerZ + 0.015 + index * 0.016"], region: "glow" },
        // Tower front panel details
        { id: "towerFrontBezel", type: "mesh.box", when: "=hasTower", size: ["=towerWidth * 0.88", "=towerHeight * 0.88", 0.008], radius: 0.003, at: ["=towerX", "=tBodyYc", "=towerZ + towerDepth / 2 + 0.002"], region: "bezel" },
        { id: "towerVents", type: "mesh.box", when: "=hasTower", repeat: 8, size: ["=towerWidth * 0.68", 0.006, 0.008], radius: 0.001, at: ["=towerX", "=tFootH + 0.06 + index * 0.022", "=towerZ + towerDepth / 2 + 0.006"], region: "dark" },
        { id: "towerPowerBtn", type: "mesh.cylinder", when: "=hasTower", radius: 0.009, height: 0.006, rotate: [90, 0, 0], at: ["=towerX", "=tFootH + towerHeight - 0.05", "=towerZ + towerDepth / 2 + 0.005"], region: "glow" },
        { id: "towerUsb", type: "mesh.box", when: "=hasTower", repeat: 2, size: [0.014, 0.006, 0.006], radius: 0.001, at: ["=towerX - 0.032 + index * 0.022", "=tFootH + towerHeight - 0.05", "=towerZ + towerDepth / 2 + 0.006"], region: "metal" },
        { id: "retroDriveBay", type: "mesh.box", when: "=hasTower && isRetro", repeat: 2, size: ["=towerWidth * 0.72", 0.036, 0.008], radius: 0.002, at: ["=towerX", "=tFootH + towerHeight - 0.11 - index * 0.048", "=towerZ + towerDepth / 2 + 0.006"], region: "accent" },

        // --- Mechanical keyboard ---
        { id: "kbFeet", type: "mesh.cylinder", repeat: 4, radius: 0.006, height: 0.008, at: ["=kbX + (index % 2 == 0 ? -1 : 1) * (kbW / 2 - 0.022)", "=matH", "=kbZ + (index < 2 ? -1 : 1) * (kbD / 2 - 0.02)"], region: "dark" },
        { id: "kbBase", type: "mesh.box", size: ["=kbW", "=kbH", "=kbD"], radius: 0.004, rotate: ["=kbTilt", 0, 0], at: ["=kbX", "=kbYc", "=kbZ"], region: "body" },
        {
            id: "keycaps", type: "mesh.box", repeat: 70,
            keep: "=floor(index / 14) != 4 || (index % 14) < 4 || (index % 14) > 8",
            size: ["=keyPitchX * 0.78", 0.008, "=keyPitchZ * 0.76"], radius: 0.0015, rotate: ["=kbTilt", 0, 0],
            at: [
                "=kbX + (index % 14 - 6.5) * keyPitchX",
                "=kbYc + keyTopLocalY * kbCos - (floor(index / 14) - 2) * keyPitchZ * kbSin",
                "=kbZ + keyTopLocalY * kbSin + (floor(index / 14) - 2) * keyPitchZ * kbCos",
            ],
            region: "keycap",
        },
        {
            id: "spacebar", type: "mesh.box",
            size: ["=keyPitchX * 4.8", 0.008, "=keyPitchZ * 0.76"], radius: 0.0015, rotate: ["=kbTilt", 0, 0],
            at: ["=kbX - keyPitchX * 0.5", "=kbYc + keyTopLocalY * kbCos - 2 * keyPitchZ * kbSin", "=kbZ + keyTopLocalY * kbSin + 2 * keyPitchZ * kbCos"],
            region: "accent",
        },

        // --- Mouse ---
        { id: "mouseBody", type: "mesh.box", size: [0.062, 0.030, 0.108], radius: 0.013, at: ["=mouseX", "=matH + 0.015", "=mouseZ"], region: "bezel" },
        { id: "mouseWheel", type: "mesh.cylinder", radius: 0.008, height: 0.006, bevel: 0.001, rotate: [0, 0, 90], at: ["=mouseX - 0.003", "=matH + 0.027", "=mouseZ - 0.024"], region: "accent" },

        // --- Optional wired peripheral cables ---
        { id: "kbCable", type: "mesh.cylinder", when: "=!wireless", radius: 0.0022, height: 0.16, rotate: [90, 0, 0], at: ["=kbX", "=matH + 0.003", "=kbZ - kbD / 2 - 0.07"], region: "dark" },
        { id: "mouseCable", type: "mesh.cylinder", when: "=!wireless", radius: 0.002, height: 0.18, rotate: [90, 0, 0], at: ["=mouseX", "=matH + 0.003", "=mouseZ - 0.13"], region: "dark" },
    ],
    limits: { maxSize: 1.8, minSize: 0.35, maxTriangles: 80000 },
};

export default desktopComputer;
