import {
    Color3,
    DynamicTexture,
    Mesh,
    MeshBuilder,
    PBRMaterial,
    PointLight,
    Scene,
    StandardMaterial,
    TransformNode,
    Vector3,
} from "@babylonjs/core";
import { WORLD_HEADLINES, type TvController } from "./headlines";

const DEG = Math.PI / 180;

function angDist(a: number, b: number): number {
    const d = Math.abs(a - b) % 360;
    return Math.min(d, 360 - d);
}

/**
 * Adds neoclassical wall paneling, pilasters, window drapes, brass wall sconces,
 * and fireplace embers inside the Oval Office (`oval_office.glb`).
 */
export function buildOvalOfficeDetails(scene: Scene, origin: [number, number, number]): void {
    const root = new TransformNode("oval_office_details", scene);
    root.position.set(...origin);

    const rxi = 4.02;
    const rzi = 5.07;
    const y0 = 0.2;

    const trimMat = new PBRMaterial("ovalDetailTrimMat", scene);
    trimMat.albedoColor = new Color3(0.95, 0.94, 0.91);
    trimMat.roughness = 0.52;
    trimMat.metallic = 0.04;

    const wainscotMat = new PBRMaterial("ovalWainscotMat", scene);
    wainscotMat.albedoColor = new Color3(0.90, 0.88, 0.82);
    wainscotMat.roughness = 0.58;
    wainscotMat.metallic = 0.02;

    const goldMat = new PBRMaterial("ovalDetailGoldMat", scene);
    goldMat.albedoColor = new Color3(0.82, 0.66, 0.24);
    goldMat.roughness = 0.28;
    goldMat.metallic = 0.88;

    const drapeMat = new PBRMaterial("ovalDrapeMat", scene);
    drapeMat.albedoColor = new Color3(0.72, 0.58, 0.26);
    drapeMat.roughness = 0.82;
    drapeMat.metallic = 0.05;

    const sconceGlowMat = new StandardMaterial("ovalSconceGlowMat", scene);
    sconceGlowMat.diffuseColor = new Color3(1.0, 0.92, 0.72);
    sconceGlowMat.emissiveColor = new Color3(1.0, 0.85, 0.52);

    // 1. Wainscot dado panels & upper picture-frame molding on solid wall segments
    const panelAngles = [20, 34, 64, 78, 102, 114, 140, 220, 246, 258, 282, 296, 326, 340];
    for (const deg of panelAngles) {
        const rad = deg * DEG;
        const x = (rxi - 0.02) * Math.sin(rad);
        const z = (rzi - 0.02) * Math.cos(rad);

        // Lower wainscot recessed frame
        const lower = MeshBuilder.CreateBox(`oval_wainscot_lo_${deg}`, { width: 0.52, height: 0.68, depth: 0.03 }, scene);
        lower.position.set(x, y0 + 0.52, z);
        lower.rotation.y = rad;
        lower.parent = root;
        lower.material = wainscotMat;

        // Upper picture-frame molding border
        const upper = MeshBuilder.CreateBox(`oval_wainscot_hi_${deg}`, { width: 0.56, height: 2.35, depth: 0.024 }, scene);
        upper.position.set(x, y0 + 2.45, z);
        upper.rotation.y = rad;
        upper.parent = root;
        upper.material = trimMat;
    }

    // 2. Fluted pilasters flanking doors and windows
    const pilasterAngles = [40, 56, 120, 136, 146, 162, 172, 188, 198, 214, 224, 240, 304, 320];
    for (const deg of pilasterAngles) {
        const rad = deg * DEG;
        const x = (rxi - 0.03) * Math.sin(rad);
        const z = (rzi - 0.03) * Math.cos(rad);

        const pilaster = MeshBuilder.CreateBox(`oval_pilaster_${deg}`, { width: 0.14, height: 4.9, depth: 0.06 }, scene);
        pilaster.position.set(x, y0 + 2.55, z);
        pilaster.rotation.y = rad;
        pilaster.parent = root;
        pilaster.material = trimMat;
    }

    // 3. Drapes & gold valances on the 3 South Rose Garden windows (154, 180, 206 deg)
    for (const deg of [154, 180, 206]) {
        const rad = deg * DEG;
        const wx = (rxi - 0.08) * Math.sin(rad);
        const wz = (rzi - 0.08) * Math.cos(rad);

        const valance = MeshBuilder.CreateBox(`oval_valance_${deg}`, { width: 1.55, height: 0.24, depth: 0.16 }, scene);
        valance.position.set(wx, y0 + 4.18, wz);
        valance.rotation.y = rad;
        valance.parent = root;
        valance.material = drapeMat;

        for (const side of [-0.66, 0.66]) {
            const tx = wx + side * Math.cos(rad);
            const tz = wz - side * Math.sin(rad);
            const curtain = MeshBuilder.CreateCylinder(
                `oval_curtain_${deg}_${side}`,
                { diameter: 0.2, height: 3.9, tessellation: 12 },
                scene,
            );
            curtain.position.set(tx, y0 + 2.15, tz);
            curtain.parent = root;
            curtain.material = drapeMat;
        }
    }

    // 4. Brass wall sconces with warm glow
    const sconceAngles = [22, 74, 106, 254, 286, 338];
    for (const deg of sconceAngles) {
        const rad = deg * DEG;
        const sx = (rxi - 0.06) * Math.sin(rad);
        const sz = (rzi - 0.06) * Math.cos(rad);

        const backplate = MeshBuilder.CreateCylinder(
            `oval_sconce_bp_${deg}`,
            { diameter: 0.12, height: 0.025, tessellation: 12 },
            scene,
        );
        backplate.position.set(sx, y0 + 2.15, sz);
        backplate.rotation.x = Math.PI / 2;
        backplate.rotation.z = -rad;
        backplate.parent = root;
        backplate.material = goldMat;

        const shade = MeshBuilder.CreateCylinder(
            `oval_sconce_shade_${deg}`,
            { diameterTop: 0.08, diameterBottom: 0.13, height: 0.16, tessellation: 12 },
            scene,
        );
        shade.position.set(
            (rxi - 0.18) * Math.sin(rad),
            y0 + 2.26,
            (rzi - 0.18) * Math.cos(rad),
        );
        shade.parent = root;
        shade.material = sconceGlowMat;
    }

    // 5. Warm fireplace embers & hearth glow at North wall (+Z)
    const emberMat = new StandardMaterial("ovalEmberMat", scene);
    emberMat.diffuseColor = new Color3(0.3, 0.1, 0.04);
    emberMat.emissiveColor = new Color3(1.0, 0.42, 0.08);

    const embers = MeshBuilder.CreateBox("oval_fire_embers", { width: 0.72, height: 0.14, depth: 0.24 }, scene);
    embers.position.set(0, y0 + 0.14, rzi - 0.22);
    embers.parent = root;
    embers.material = emberMat;

    const fireLight = new PointLight("ovalFireLight", new Vector3(origin[0], y0 + 0.55, origin[2] + rzi - 0.5), scene);
    fireLight.diffuse = new Color3(1.0, 0.58, 0.22);
    fireLight.intensity = 6;
    fireLight.range = 6;
}

/**
 * Builds the White House Situation Room (War Room) west of the Oval Office,
 * with acoustic/metallic wall paneling, conference table, overhead light ring,
 * and a 3-screen tactical briefing wall.
 */
export function buildWarRoom(
    scene: Scene,
    origin: [number, number, number],
    tvController: TvController,
    onOpenWorldMap?: () => void,
): { interactTargets: string[] } {
    const root = new TransformNode("war_room", scene);
    root.position.set(...origin);

    const W = 12.0;
    const D = 9.4;
    const H = 3.8;
    const wallT = 0.28;

    const wallMat = new PBRMaterial("warWallMat", scene);
    wallMat.albedoColor = new Color3(0.11, 0.13, 0.17);
    wallMat.roughness = 0.72;
    wallMat.metallic = 0.18;

    const panelMat = new PBRMaterial("warAcousticPanelMat", scene);
    panelMat.albedoColor = new Color3(0.16, 0.19, 0.25);
    panelMat.roughness = 0.65;
    panelMat.metallic = 0.25;

    const woodMat = new PBRMaterial("warWalnutMat", scene);
    woodMat.albedoColor = new Color3(0.22, 0.13, 0.08);
    woodMat.roughness = 0.42;
    woodMat.metallic = 0.05;

    const floorMat = new PBRMaterial("warFloorMat", scene);
    floorMat.albedoColor = new Color3(0.08, 0.10, 0.15);
    floorMat.roughness = 0.85;
    floorMat.metallic = 0.05;

    const ledMat = new StandardMaterial("warLedMat", scene);
    ledMat.diffuseColor = new Color3(0.15, 0.55, 0.95);
    ledMat.emissiveColor = new Color3(0.15, 0.55, 0.95);

    // Floor & Ceiling
    const floor = MeshBuilder.CreateBox("war_floor", { width: W, height: 0.2, depth: D }, scene);
    floor.position.set(0, 0.1, 0);
    floor.checkCollisions = true;
    floor.receiveShadows = true;
    floor.parent = root;
    floor.material = floorMat;

    const ceiling = MeshBuilder.CreateBox("war_ceiling", { width: W, height: 0.2, depth: D }, scene);
    ceiling.position.set(0, H + 0.1, 0);
    ceiling.parent = root;
    ceiling.material = wallMat;

    // 4 Perimeter Walls (East wall has doorway opening toward Oval Office)
    const addWall = (name: string, w: number, h: number, d: number, x: number, y: number, z: number) => {
        const m = MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
        m.position.set(x, y, z);
        m.checkCollisions = true;
        m.receiveShadows = true;
        m.parent = root;
        m.material = wallMat;
    };

    addWall("war_wall_n", W, H, wallT, 0, H / 2 + 0.2, D / 2);
    addWall("war_wall_s", W, H, wallT, 0, H / 2 + 0.2, -D / 2);
    addWall("war_wall_w", wallT, H, D, -W / 2, H / 2 + 0.2, 0);
    // East wall split for 1.8m doorway at z = 0
    addWall("war_wall_e_n", wallT, H, (D - 1.8) / 2, W / 2, H / 2 + 0.2, (D + 1.8) / 4);
    addWall("war_wall_e_s", wallT, H, (D - 1.8) / 2, W / 2, H / 2 + 0.2, -(D + 1.8) / 4);
    addWall("war_wall_e_top", wallT, H - 2.5, 1.8, W / 2, 2.5 + (H - 2.5) / 2 + 0.2, 0);

    // Acoustic wall panels & LED accent strips along North, South, and West walls
    for (let x = -4.5; x <= 4.5; x += 1.5) {
        for (const [side, zPos] of [["n", D / 2 - 0.18], ["s", -D / 2 + 0.18]] as const) {
            if (side === "n" && Math.abs(x) <= 3.2) continue; // Reserve center North wall for giant screens
            const p = MeshBuilder.CreateBox(`war_panel_${side}_${x}`, { width: 1.25, height: 2.3, depth: 0.06 }, scene);
            p.position.set(x, 1.85, zPos);
            p.parent = root;
            p.material = panelMat;

            const rib = MeshBuilder.CreateBox(`war_rib_${side}_${x}`, { width: 1.25, height: 0.04, depth: 0.08 }, scene);
            rib.position.set(x, 3.05, zPos);
            rib.parent = root;
            rib.material = ledMat;
        }
    }
    for (let z = -3.0; z <= 3.0; z += 1.5) {
        const p = MeshBuilder.CreateBox(`war_panel_w_${z}`, { width: 0.06, height: 2.3, depth: 1.25 }, scene);
        p.position.set(-W / 2 + 0.18, 1.85, z);
        p.parent = root;
        p.material = panelMat;
    }

    // Giant 3-Screen Situation Wall on North Wall (+Z)
    const screenFrameMat = new PBRMaterial("warScreenFrameMat", scene);
    screenFrameMat.albedoColor = new Color3(0.05, 0.05, 0.07);
    screenFrameMat.roughness = 0.3;
    screenFrameMat.metallic = 0.4;

    // Center Main Screen: Thermal Situation Map
    const mapTex = new DynamicTexture("warCenterMapTex", { width: 1024, height: 512 }, scene, true);
    const mctx = mapTex.getContext() as CanvasRenderingContext2D;
    mctx.fillStyle = "#030816";
    mctx.fillRect(0, 0, 1024, 512);
    mctx.strokeStyle = "rgba(56, 189, 248, 0.2)";
    for (let x = 0; x <= 1024; x += 64) {
        mctx.beginPath(); mctx.moveTo(x, 0); mctx.lineTo(x, 512); mctx.stroke();
    }
    for (let y = 0; y <= 512; y += 64) {
        mctx.beginPath(); mctx.moveTo(0, y); mctx.lineTo(1024, y); mctx.stroke();
    }
    for (const hl of WORLD_HEADLINES) {
        const px = ((hl.lon + 180) / 360) * 1024;
        const py = ((90 - hl.lat) / 180) * 512;
        const grad = mctx.createRadialGradient(px, py, 2, px, py, 44);
        grad.addColorStop(0, "rgba(254, 240, 138, 0.95)");
        grad.addColorStop(0.45, "rgba(239, 68, 68, 0.55)");
        grad.addColorStop(1, "rgba(15, 23, 42, 0)");
        mctx.fillStyle = grad;
        mctx.beginPath();
        mctx.arc(px, py, 44, 0, Math.PI * 2);
        mctx.fill();
        mctx.fillStyle = "#fde047";
        mctx.font = "bold 16px sans-serif";
        mctx.fillText(hl.region, px + 10, py + 5);
    }
    mctx.fillStyle = "#38bdf8";
    mctx.font = "bold 24px monospace";
    mctx.fillText("SITUATION ROOM — GLOBAL THERMAL TELEMETRY [E] TO ZOOM", 28, 40);
    mapTex.update();

    const centerScreenMat = new StandardMaterial("warCenterScreenMat", scene);
    centerScreenMat.diffuseTexture = mapTex;
    centerScreenMat.emissiveTexture = mapTex;
    centerScreenMat.disableLighting = true;
    centerScreenMat.backFaceCulling = false;

    const centerBezel = MeshBuilder.CreateBox("war_center_bezel", { width: 3.4, height: 1.75, depth: 0.06 }, scene);
    centerBezel.position.set(0, 2.05, D / 2 - 0.18);
    centerBezel.parent = root;
    centerBezel.material = screenFrameMat;

    const centerScreen = MeshBuilder.CreatePlane(
        "war_center_screen",
        { width: 3.24, height: 1.62, sideOrientation: Mesh.DOUBLESIDE },
        scene,
    );
    centerScreen.parent = centerBezel;
    centerScreen.position.set(0, 0, -0.036);
    centerScreen.material = centerScreenMat;
    centerScreen.isPickable = true;
    centerScreen.metadata = {
        interactId: "worldmap",
        interactLabel: "[E] Open Global Situation Map",
    };

    // Left Screen: DEFCON & Readiness Telemetry
    const defconTex = new DynamicTexture("warDefconTex", { width: 512, height: 512 }, scene, true);
    const dctx = defconTex.getContext() as CanvasRenderingContext2D;
    dctx.fillStyle = "#060d1b";
    dctx.fillRect(0, 0, 512, 512);
    dctx.fillStyle = "#0ea5e9";
    dctx.font = "bold 26px monospace";
    dctx.fillText("STRATEGIC READINESS", 28, 52);
    dctx.fillStyle = "#1e293b";
    dctx.fillRect(28, 78, 456, 92);
    dctx.fillStyle = "#22c55e";
    dctx.font = "bold 46px monospace";
    dctx.fillText("DEFCON 4", 46, 138);
    const cmds = [
        ["NORTHCOM", "NOMINAL"],
        ["EUCOM", "ELEVATED"],
        ["INDOPACOM", "WATCH"],
        ["CENTCOM", "ELEVATED"],
        ["CYBERCOM", "ACTIVE"],
    ];
    cmds.forEach(([cmd, st], idx) => {
        const y = 225 + idx * 52;
        dctx.fillStyle = "#cbd5e1";
        dctx.font = "bold 22px monospace";
        dctx.fillText(cmd, 32, y);
        dctx.fillStyle = st === "NOMINAL" ? "#4ade80" : st === "WATCH" ? "#facc15" : "#fb923c";
        dctx.fillText(st, 300, y);
    });
    defconTex.update();

    const defconMat = new StandardMaterial("warDefconMat", scene);
    defconMat.diffuseTexture = defconTex;
    defconMat.emissiveTexture = defconTex;
    defconMat.disableLighting = true;
    defconMat.backFaceCulling = false;

    const leftBezel = MeshBuilder.CreateBox("war_left_bezel", { width: 1.7, height: 1.7, depth: 0.06 }, scene);
    leftBezel.position.set(-2.75, 2.05, D / 2 - 0.28);
    leftBezel.rotation.y = 0.16;
    leftBezel.parent = root;
    leftBezel.material = screenFrameMat;

    const leftScreen = MeshBuilder.CreatePlane(
        "war_left_screen",
        { width: 1.56, height: 1.56, sideOrientation: Mesh.DOUBLESIDE },
        scene,
    );
    leftScreen.parent = leftBezel;
    leftScreen.position.set(0, 0, -0.036);
    leftScreen.material = defconMat;

    // Right Screen: Live World Headlines Feed
    const rightMat = new StandardMaterial("warRightScreenMat", scene);
    rightMat.diffuseTexture = tvController.texture;
    rightMat.emissiveTexture = tvController.texture;
    rightMat.disableLighting = true;
    rightMat.backFaceCulling = false;

    const rightBezel = MeshBuilder.CreateBox("war_right_bezel", { width: 1.7, height: 1.7, depth: 0.06 }, scene);
    rightBezel.position.set(2.75, 2.05, D / 2 - 0.28);
    rightBezel.rotation.y = -0.16;
    rightBezel.parent = root;
    rightBezel.material = screenFrameMat;

    const rightScreen = MeshBuilder.CreatePlane(
        "war_right_screen",
        { width: 1.56, height: 1.56, sideOrientation: Mesh.DOUBLESIDE },
        scene,
    );
    rightScreen.parent = rightBezel;
    rightScreen.position.set(0, 0, -0.036);
    rightScreen.material = rightMat;
    rightScreen.isPickable = true;
    rightScreen.metadata = {
        interactId: "tv",
        interactLabel: "[E] Next World Headline",
    };

    // Conference Table + Walnut Pedestal + Overhead Light Ring
    const tableTop = MeshBuilder.CreateBox("war_table_top", { width: 5.4, height: 0.1, depth: 2.2 }, scene);
    tableTop.position.set(0, 0.92, -0.2);
    tableTop.checkCollisions = true;
    tableTop.parent = root;
    tableTop.material = woodMat;

    const tablePedestal = MeshBuilder.CreateBox("war_table_pedestal", { width: 3.6, height: 0.68, depth: 1.1 }, scene);
    tablePedestal.position.set(0, 0.54, -0.2);
    tablePedestal.checkCollisions = true;
    tablePedestal.parent = root;
    tablePedestal.material = panelMat;

    const lightRing = MeshBuilder.CreateTorus("war_light_ring", { diameter: 3.2, thickness: 0.08, tessellation: 32 }, scene);
    lightRing.position.set(0, 3.35, -0.2);
    lightRing.parent = root;
    lightRing.material = ledMat;

    const warLight = new PointLight("warRoomLight", new Vector3(origin[0], 3.1, origin[2]), scene);
    warLight.diffuse = new Color3(0.85, 0.92, 1.0);
    warLight.intensity = 34;
    warLight.range = 16;

    // Walkway corridor strictly outside Oval Office, plus interactive Return to Oval Office door
    const corridorFloor = MeshBuilder.CreateBox("war_corridor_floor", { width: 2.4, height: 0.16, depth: 2.2 }, scene);
    corridorFloor.position.set(W / 2 + 1.2, 0.08, 0);
    corridorFloor.checkCollisions = true;
    corridorFloor.parent = root;
    corridorFloor.material = floorMat;

    const returnDoor = MeshBuilder.CreateBox("war_return_oval_door", { width: 0.14, height: 2.5, depth: 1.75 }, scene);
    returnDoor.position.set(W / 2, 1.45, 0);
    returnDoor.checkCollisions = true;
    returnDoor.parent = root;
    returnDoor.material = woodMat;
    returnDoor.isPickable = true;
    returnDoor.metadata = {
        interactId: "go_oval_office",
        interactLabel: "[E / Click] Return to Oval Office",
    };

    void angDist;
    void onOpenWorldMap;

    return { interactTargets: ["war_center_screen", "war_right_screen"] };
}
