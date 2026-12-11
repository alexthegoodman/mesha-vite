import {
    AbstractMesh,
    AssetContainer,
    Color3,
    Color4,
    DirectionalLight,
    DynamicTexture,
    HemisphericLight,
    Mesh,
    MeshBuilder,
    PBRMaterial,
    PointLight,
    Scene,
    SceneLoader,
    ShadowGenerator,
    StandardMaterial,
    TransformNode,
    Vector3,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import {
    OVAL_OFFICE_ORIGIN,
    PAINTING_PLACEMENTS,
    WAR_ROOM_ORIGIN,
    modelUrl,
} from "./config";
import { createTvHeadlineController, WORLD_HEADLINES, type TvController } from "./headlines";
import { applyPaintingArtwork } from "./paintings";
import { buildOvalOfficeDetails, buildWarRoom } from "./rooms";

export type LoadProgressCallback = (loaded: number, total: number, label: string) => void;

export interface WhiteHouseSceneHandles {
    tvController: TvController;
    setVisitor: (visitor: { name: string; title: string } | null) => void;
}

interface InstanceOptions {
    position: [number, number, number];
    rotationY?: number;
    scale?: number;
    collisions?: boolean;
    shadows?: boolean;
}

export async function buildWhiteHouseScene(
    scene: Scene,
    onProgress?: LoadProgressCallback,
): Promise<WhiteHouseSceneHandles> {
    // Match Mesha's right-handed coordinate convention (+X East, +Y Up, +Z North)
    scene.useRightHandedSystem = true;
    scene.collisionsEnabled = true;
    scene.gravity = new Vector3(0, -0.35, 0);
    scene.clearColor = new Color4(0.56, 0.75, 0.93, 1.0);

    // -------------------------------------------------------------------------
    // 1. LIGHTING & ATMOSPHERE
    // -------------------------------------------------------------------------
    const hemi = new HemisphericLight("skyHemi", new Vector3(0, 1, 0), scene);
    hemi.intensity = 0.72;
    hemi.diffuse = new Color3(0.98, 0.97, 0.95);
    hemi.groundColor = new Color3(0.28, 0.34, 0.26);

    const sun = new DirectionalLight("sunLight", new Vector3(-0.48, -0.78, -0.40).normalize(), scene);
    sun.position = new Vector3(42, 65, 38);
    sun.intensity = 2.1;
    sun.diffuse = new Color3(1.0, 0.96, 0.89);

    const shadows = new ShadowGenerator(2048, sun);
    shadows.usePercentageCloserFiltering = true;
    shadows.bias = 0.0006;

    // Warm interior point light for the Oval Office
    const ovalLight = new PointLight("interiorLight_oval", new Vector3(-31.0, 4.6, -4.0), scene);
    ovalLight.diffuse = new Color3(1.0, 0.93, 0.80);
    ovalLight.intensity = 28;
    ovalLight.range = 14;

    // -------------------------------------------------------------------------
    // 2. GROUNDS & ROSE GARDEN VIEW
    // -------------------------------------------------------------------------
    buildGrounds(scene);

    // -------------------------------------------------------------------------
    // 3. LOAD & INSTANTIATE MESHA GLB MODELS
    // -------------------------------------------------------------------------
    const containerCache = new Map<string, AssetContainer>();
    const uniqueModels = [
        "oval_office.glb",
        "resolute_desk.glb",
        "office_chair.glb",
        "sofa_oval.glb",
        "chair_formal.glb",
        "coffee_table.glb",
        "side_table.glb",
        "bookcase.glb",
        "table_lamp.glb",
        "potted_plant.glb",
        "book.glb",
        "mug.glb",
        "notebook.glb",
        "pen.glb",
        "painting_portrait.glb",
        "painting_arched.glb",
        "painting_landscape.glb",
        "tree_oak.glb",
        "shrub.glb",
        "flowers.glb",
    ];

    let loadedCount = 0;
    const totalCount = uniqueModels.length;

    const loadContainer = async (filename: string): Promise<AssetContainer> => {
        const existing = containerCache.get(filename);
        if (existing) return existing;

        const container = await SceneLoader.LoadAssetContainerAsync(
            "",
            modelUrl(filename),
            scene,
        );
        containerCache.set(filename, container);
        loadedCount++;
        onProgress?.(loadedCount, totalCount, `Loaded ${filename}`);
        return container;
    };

    // Load Oval Office first, then furnishings & grounds in parallel
    await loadContainer("oval_office.glb");
    await Promise.all(uniqueModels.slice(1).map((f) => loadContainer(f)));

    const spawn = (
        filename: string,
        name: string,
        opts: InstanceOptions,
    ): AbstractMesh[] => {
        const container = containerCache.get(filename);
        if (!container) return [];

        const inst = container.instantiateModelsToScene((srcName) => `${name}_${srcName}`);
        const root = new TransformNode(name, scene);
        for (const node of inst.rootNodes) {
            node.parent = root;
        }
        root.position.set(...opts.position);
        if (opts.rotationY !== undefined) {
            root.rotation.y = opts.rotationY;
        }
        if (opts.scale !== undefined) {
            root.scaling.setAll(opts.scale);
        }

        const meshes: AbstractMesh[] = [];
        const enableCollisions = opts.collisions ?? true;
        const enableShadows = opts.shadows ?? true;

        for (const node of inst.rootNodes) {
            const childMeshes = node.getChildMeshes(false);
            if (node instanceof AbstractMesh) childMeshes.unshift(node);
            for (const m of childMeshes) {
                meshes.push(m);
                if (enableCollisions && !m.name.includes("glass")) {
                    m.checkCollisions = true;
                }
                if (enableShadows && m.getTotalVertices() > 0) {
                    m.receiveShadows = true;
                    shadows.addShadowCaster(m, false);
                }
            }
        }
        return meshes;
    };

    // Oval Office
    spawn("oval_office.glb", "oval_office", { position: OVAL_OFFICE_ORIGIN, collisions: true });

    // -------------------------------------------------------------------------
    // 4. FURNISH THE OVAL OFFICE (floor y = 0.2, centered at OVAL_OFFICE_ORIGIN)
    // -------------------------------------------------------------------------
    const [ox, , oz] = OVAL_OFFICE_ORIGIN;
    const oy = 0.2;

    // Resolute Desk facing North (+Z) toward the fireplace
    spawn("resolute_desk.glb", "resolute_desk", { position: [ox, oy, oz - 2.1], rotationY: 0 });
    spawn("office_chair.glb", "presidential_chair", { position: [ox, oy, oz - 3.05], rotationY: 0 });

    // Desk props (desktop height ~0.79m above floor = 0.99)
    const notebookMeshes = spawn("notebook.glb", "desk_notebook", {
        position: [ox - 0.14, oy + 0.79, oz - 2.05],
        rotationY: 0.12,
        collisions: false,
    });
    for (const m of notebookMeshes) {
        m.isPickable = true;
        m.metadata = {
            interactId: "notebook",
            interactLabel: "[E] Open Contact Notebook",
        };
    }

    buildDeskPhone(scene, new Vector3(ox - 0.55, oy + 0.79, oz - 2.18));
    buildDeskMonitor(scene, new Vector3(ox + 0.56, oy + 0.79, oz - 1.92));
    buildDeskBriefingFolder(scene, new Vector3(ox - 0.06, oy + 0.79, oz - 2.12));

    const tvController = createTvHeadlineController(scene);
    buildOvalTv(scene, new Vector3(ox + 1.95, oy, oz + 3.45), tvController);
    const visitorHandle = buildOfficeVisitor(scene, new Vector3(ox + 0.95, oy + 0.2, oz - 0.55));
    buildOvalOfficeDetails(scene, OVAL_OFFICE_ORIGIN);
    buildWarRoomDoorTrigger(scene, OVAL_OFFICE_ORIGIN);
    buildWarRoom(scene, WAR_ROOM_ORIGIN, tvController);

    // Furnish War Room conference table with executive chairs
    const [wx, , wz] = WAR_ROOM_ORIGIN;
    for (const dx of [-1.8, 0, 1.8]) {
        spawn("office_chair.glb", `war_chair_s_${dx}`, { position: [wx + dx, 0.2, wz - 1.65], rotationY: 0 });
        spawn("office_chair.glb", `war_chair_n_${dx}`, { position: [wx + dx, 0.2, wz + 1.25], rotationY: Math.PI });
    }
    spawn("office_chair.glb", "war_chair_head_w", { position: [wx - 3.1, 0.2, wz - 0.2], rotationY: Math.PI / 2 });
    spawn("office_chair.glb", "war_chair_head_e", { position: [wx + 3.1, 0.2, wz - 0.2], rotationY: -Math.PI / 2 });
    spawn("notebook.glb", "war_notebook_1", { position: [wx, 0.97, wz - 0.9], rotationY: 0.1, collisions: false });
    spawn("mug.glb", "war_mug_1", { position: [wx + 0.45, 0.97, wz - 0.95], collisions: false });

    spawn("pen.glb", "desk_pen", { position: [ox + 0.16, oy + 0.79, oz - 2.02], rotationY: 0.4, collisions: false });
    spawn("mug.glb", "desk_mug", { position: [ox + 0.36, oy + 0.79, oz - 2.26], rotationY: -0.5, collisions: false });
    spawn("table_lamp.glb", "desk_lamp", { position: [ox - 0.65, oy + 0.79, oz - 1.82], rotationY: 0.2, collisions: false });

    // Twin sofas & coffee table in front of the North fireplace
    spawn("coffee_table.glb", "oval_coffee_table", { position: [ox, oy, oz + 1.65], rotationY: Math.PI / 2 });
    spawn("sofa_oval.glb", "oval_sofa_east", { position: [ox + 1.7, oy, oz + 1.65], rotationY: -Math.PI / 2 });
    spawn("sofa_oval.glb", "oval_sofa_west", { position: [ox - 1.7, oy, oz + 1.65], rotationY: Math.PI / 2 });

    // Fireplace armchairs & side tables
    spawn("chair_formal.glb", "oval_chair_nw", { position: [ox - 1.35, oy, oz + 3.25], rotationY: Math.PI * 0.75 });
    spawn("chair_formal.glb", "oval_chair_ne", { position: [ox + 1.35, oy, oz + 3.25], rotationY: -Math.PI * 0.75 });
    spawn("side_table.glb", "oval_side_e", { position: [ox + 1.7, oy, oz + 0.25] });
    spawn("table_lamp.glb", "oval_lamp_e", { position: [ox + 1.7, oy + 0.64, oz + 0.25], collisions: false });
    spawn("side_table.glb", "oval_side_w", { position: [ox - 1.7, oy, oz + 0.25] });
    spawn("table_lamp.glb", "oval_lamp_w", { position: [ox - 1.7, oy + 0.64, oz + 0.25], collisions: false });

    // Bookcases & plants
    spawn("bookcase.glb", "oval_bookcase_e", { position: [ox + 3.3, oy, oz + 1.8], rotationY: -Math.PI * 0.65 });
    spawn("book.glb", "oval_books_1", { position: [ox + 3.25, oy + 0.85, oz + 1.8], rotationY: 0.4, collisions: false });
    spawn("potted_plant.glb", "oval_plant_se", { position: [ox + 2.6, oy, oz - 3.3] });
    spawn("potted_plant.glb", "oval_plant_sw", { position: [ox - 2.6, oy, oz - 3.3] });

    // -------------------------------------------------------------------------
    // 5. HISTORICAL PAINTINGS (Public Domain Artwork on `canvas` Region)
    // -------------------------------------------------------------------------
    for (const p of PAINTING_PLACEMENTS) {
        const meshes = spawn(p.model, `painting_${p.id}`, {
            position: p.position,
            rotationY: p.rotationY,
            scale: p.scale ?? 1,
            collisions: false,
            shadows: false,
        });
        applyPaintingArtwork(meshes, p.texture, p.id, scene);
    }

    // -------------------------------------------------------------------------
    // 6. ROSE GARDEN VIEW (Outside Oval Office South Windows)
    // -------------------------------------------------------------------------
    const treePositions: Array<[number, number, number, number]> = [
        [-22, 0, -18, 1.05],
        [-38, 0, -20, 1.1],
        [-28, 0, -28, 1.0],
    ];
    treePositions.forEach(([tx, ty, tz, s], i) => {
        spawn("tree_oak.glb", `ground_tree_${i}`, {
            position: [tx, ty, tz],
            rotationY: i * 1.3,
            scale: s,
            collisions: false,
        });
    });

    for (let i = 0; i < 6; i++) {
        const x = ox - 5 + i * 2.0;
        spawn("shrub.glb", `rose_shrub_${i}`, { position: [x, 0, oz - 8.2], rotationY: i * 0.8, scale: 0.85, collisions: false });
        spawn("flowers.glb", `rose_flowers_${i}`, { position: [x + 0.4, 0, oz - 9.4], rotationY: i * 0.5, scale: 1.2, collisions: false });
    }

    return { tvController, setVisitor: visitorHandle.setVisitor };
}

function buildGrounds(scene: Scene): void {
    const lawn = MeshBuilder.CreateGround("rose_garden_lawn", { width: 120, height: 100 }, scene);
    lawn.position.set(-34, 0, -10);
    lawn.checkCollisions = true;
    lawn.receiveShadows = true;

    const lawnMat = new PBRMaterial("lawnMat", scene);
    lawnMat.albedoColor = new Color3(0.18, 0.34, 0.16);
    lawnMat.roughness = 0.92;
    lawnMat.metallic = 0.0;
    lawn.material = lawnMat;
}

function buildDeskPhone(scene: Scene, pos: Vector3): void {
    const root = new TransformNode("desk_phone", scene);
    root.position.copyFrom(pos);
    root.rotation.y = 0.28;

    const bodyMat = new PBRMaterial("deskPhoneBodyMat", scene);
    bodyMat.albedoColor = new Color3(0.08, 0.09, 0.11);
    bodyMat.roughness = 0.38;
    bodyMat.metallic = 0.12;

    const accentMat = new PBRMaterial("deskPhoneAccentMat", scene);
    accentMat.albedoColor = new Color3(0.75, 0.62, 0.25);
    accentMat.roughness = 0.3;
    accentMat.metallic = 0.85;

    const screenMat = new StandardMaterial("deskPhoneScreenMat", scene);
    screenMat.diffuseColor = new Color3(0.1, 0.22, 0.35);
    screenMat.emissiveColor = new Color3(0.08, 0.24, 0.38);

    const base = MeshBuilder.CreateBox("desk_phone_base", { width: 0.20, height: 0.045, depth: 0.22 }, scene);
    base.position.set(0, 0.0225, 0);
    base.parent = root;
    base.material = bodyMat;

    const screen = MeshBuilder.CreateBox("desk_phone_screen", { width: 0.10, height: 0.01, depth: 0.055 }, scene);
    screen.position.set(0.03, 0.048, 0.045);
    screen.rotation.x = -0.22;
    screen.parent = root;
    screen.material = screenMat;

    const keypad = MeshBuilder.CreateBox("desk_phone_keypad", { width: 0.095, height: 0.01, depth: 0.09 }, scene);
    keypad.position.set(0.03, 0.046, -0.04);
    keypad.rotation.x = -0.14;
    keypad.parent = root;
    keypad.material = accentMat;

    const handset = MeshBuilder.CreateBox("desk_phone_handset", { width: 0.048, height: 0.036, depth: 0.20 }, scene);
    handset.position.set(-0.055, 0.062, 0);
    handset.parent = root;
    handset.material = bodyMat;

    for (const m of [base, screen, keypad, handset]) {
        m.isPickable = true;
        m.metadata = {
            interactId: "phone",
            interactLabel: "[E] Use White House Phone",
        };
    }
}

function buildDeskBriefingFolder(scene: Scene, pos: Vector3): void {
    const root = new TransformNode("desk_briefing_folder", scene);
    root.position.copyFrom(pos);
    root.rotation.y = -0.1;

    const folderMat = new PBRMaterial("deskBriefingMat", scene);
    folderMat.albedoColor = new Color3(0.11, 0.17, 0.30);
    folderMat.roughness = 0.55;
    folderMat.metallic = 0.08;

    const sealMat = new PBRMaterial("deskBriefingSealMat", scene);
    sealMat.albedoColor = new Color3(0.84, 0.68, 0.24);
    sealMat.roughness = 0.25;
    sealMat.metallic = 0.85;

    const paperMat = new PBRMaterial("deskBriefingPaperMat", scene);
    paperMat.albedoColor = new Color3(0.95, 0.94, 0.90);
    paperMat.roughness = 0.85;
    paperMat.metallic = 0.0;

    const cover = MeshBuilder.CreateBox("desk_brief_cover", { width: 0.26, height: 0.016, depth: 0.34 }, scene);
    cover.position.set(0, 0.008, 0);
    cover.parent = root;
    cover.material = folderMat;

    const pages = MeshBuilder.CreateBox("desk_brief_pages", { width: 0.24, height: 0.012, depth: 0.32 }, scene);
    pages.position.set(0.005, 0.009, 0);
    pages.parent = root;
    pages.material = paperMat;

    const seal = MeshBuilder.CreateCylinder("desk_brief_seal", { diameter: 0.055, height: 0.004, tessellation: 20 }, scene);
    seal.position.set(0, 0.018, -0.05);
    seal.parent = root;
    seal.material = sealMat;

    for (const m of [cover, pages, seal]) {
        m.isPickable = true;
        m.metadata = {
            interactId: "briefing",
            interactLabel: "[E] Open President's Daily Brief [B]",
        };
    }
}

function buildDeskMonitor(scene: Scene, pos: Vector3): void {
    const root = new TransformNode("desk_monitor", scene);
    root.position.copyFrom(pos);
    root.rotation.y = Math.PI + 0.34;

    const frameMat = new PBRMaterial("deskMonitorFrameMat", scene);
    frameMat.albedoColor = new Color3(0.08, 0.09, 0.11);
    frameMat.roughness = 0.35;
    frameMat.metallic = 0.3;

    const standBase = MeshBuilder.CreateBox("desk_mon_base", { width: 0.20, height: 0.015, depth: 0.15 }, scene);
    standBase.position.set(0, 0.0075, 0);
    standBase.parent = root;
    standBase.material = frameMat;

    const standNeck = MeshBuilder.CreateBox("desk_mon_neck", { width: 0.04, height: 0.14, depth: 0.03 }, scene);
    standNeck.position.set(0, 0.08, -0.03);
    standNeck.parent = root;
    standNeck.material = frameMat;

    const bezel = MeshBuilder.CreateBox("desk_mon_bezel", { width: 0.52, height: 0.31, depth: 0.022 }, scene);
    bezel.position.set(0, 0.25, 0);
    bezel.rotation.x = -0.1;
    bezel.parent = root;
    bezel.material = frameMat;

    // Stylized live thermal heat-vision map preview on the 3D monitor screen
    const tex = new DynamicTexture("deskMonitorMapTex", { width: 512, height: 288 }, scene, true);
    const ctx = tex.getContext() as CanvasRenderingContext2D;
    ctx.fillStyle = "#040814";
    ctx.fillRect(0, 0, 512, 288);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.2)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= 512; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 288);
        ctx.stroke();
    }
    for (let y = 0; y <= 288; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
    }
    // Simplified landmass silhouettes with thermal cyan border
    ctx.fillStyle = "#0b1d36";
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1.5;
    const blobs: Array<[number, number, number, number]> = [
        [95, 92, 65, 42],   // N. America
        [145, 185, 36, 52], // S. America
        [255, 84, 34, 26],  // Europe
        [262, 152, 42, 54], // Africa
        [355, 102, 78, 48], // Asia
        [418, 204, 34, 24], // Australia
    ];
    for (const [bx, by, rx, ry] of blobs) {
        ctx.beginPath();
        ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }
    // Thermal heat-vision hotspot glows for headlines
    for (const hl of WORLD_HEADLINES) {
        const px = ((hl.lon + 180) / 360) * 512;
        const py = ((90 - hl.lat) / 180) * 288;
        const grad = ctx.createRadialGradient(px, py, 1, px, py, 22);
        grad.addColorStop(0, hl.severity === "FLASH" ? "rgba(254, 240, 138, 0.95)" : "rgba(251, 146, 60, 0.9)");
        grad.addColorStop(0.45, "rgba(239, 68, 68, 0.55)");
        grad.addColorStop(1, "rgba(126, 34, 206, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, 22, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 14px sans-serif";
    ctx.fillText("THERMAL SITUATION MAP — [E] TO INSPECT", 14, 24);
    tex.update();

    const screenMat = new StandardMaterial("deskMonitorScreenMat", scene);
    screenMat.diffuseTexture = tex;
    screenMat.emissiveTexture = tex;
    screenMat.disableLighting = true;
    screenMat.backFaceCulling = false;

    const screen = MeshBuilder.CreatePlane(
        "desk_mon_screen",
        { width: 0.48, height: 0.27, sideOrientation: Mesh.DOUBLESIDE },
        scene,
    );
    screen.parent = bezel;
    screen.position.set(0, 0, 0.012);
    screen.material = screenMat;

    for (const m of [standBase, standNeck, bezel, screen]) {
        m.isPickable = true;
        m.metadata = {
            interactId: "worldmap",
            interactLabel: "[E] Open Global Situation Map",
        };
    }
}

function buildOvalTv(scene: Scene, pos: Vector3, tvController: TvController): void {
    const root = new TransformNode("oval_tv", scene);
    root.position.copyFrom(pos);
    root.rotation.y = Math.PI + 0.38;

    const darkMat = new PBRMaterial("ovalTvFrameMat", scene);
    darkMat.albedoColor = new Color3(0.06, 0.06, 0.08);
    darkMat.roughness = 0.35;
    darkMat.metallic = 0.35;

    const credenzaMat = new PBRMaterial("ovalTvCredenzaMat", scene);
    credenzaMat.albedoColor = new Color3(0.24, 0.14, 0.08);
    credenzaMat.roughness = 0.45;
    credenzaMat.metallic = 0.05;

    const credenza = MeshBuilder.CreateBox("oval_tv_credenza", { width: 1.55, height: 0.72, depth: 0.46 }, scene);
    credenza.position.set(0, 0.36, 0);
    credenza.checkCollisions = true;
    credenza.parent = root;
    credenza.material = credenzaMat;

    const stand = MeshBuilder.CreateBox("oval_tv_stand", { width: 0.14, height: 0.28, depth: 0.08 }, scene);
    stand.position.set(0, 0.86, 0);
    stand.parent = root;
    stand.material = darkMat;

    const bezel = MeshBuilder.CreateBox("oval_tv_bezel", { width: 1.46, height: 0.84, depth: 0.04 }, scene);
    bezel.position.set(0, 1.38, 0);
    bezel.parent = root;
    bezel.material = darkMat;

    const screenMat = new StandardMaterial("ovalTvScreenMat", scene);
    screenMat.diffuseTexture = tvController.texture;
    screenMat.emissiveTexture = tvController.texture;
    screenMat.disableLighting = true;
    screenMat.backFaceCulling = false;

    const screen = MeshBuilder.CreatePlane(
        "oval_tv_screen",
        { width: 1.38, height: 0.77, sideOrientation: Mesh.DOUBLESIDE },
        scene,
    );
    screen.parent = bezel;
    screen.position.set(0, 0, 0.022);
    screen.material = screenMat;

    for (const m of [bezel, screen]) {
        m.isPickable = true;
        m.metadata = {
            interactId: "tv",
            interactLabel: "[E] Next World Headline",
        };
    }
}

function buildOfficeVisitor(
    scene: Scene,
    pos: Vector3,
): { setVisitor: (visitor: { name: string; title: string } | null) => void } {
    const root = new TransformNode("oval_office_visitor", scene);
    root.position.copyFrom(pos);
    // Face the President seated behind the Resolute Desk (-Z, slight angle)
    root.rotation.y = Math.PI + 0.35;

    const suitMat = new PBRMaterial("visitorSuitMat", scene);
    suitMat.albedoColor = new Color3(0.09, 0.11, 0.16);
    suitMat.roughness = 0.72;
    suitMat.metallic = 0.05;

    const shirtMat = new PBRMaterial("visitorShirtMat", scene);
    shirtMat.albedoColor = new Color3(0.94, 0.95, 0.97);
    shirtMat.roughness = 0.65;
    shirtMat.metallic = 0.0;

    const tieMat = new PBRMaterial("visitorTieMat", scene);
    tieMat.albedoColor = new Color3(0.55, 0.1, 0.14);
    tieMat.roughness = 0.45;
    tieMat.metallic = 0.05;

    const skinMat = new PBRMaterial("visitorSkinMat", scene);
    skinMat.albedoColor = new Color3(0.84, 0.67, 0.54);
    skinMat.roughness = 0.62;
    skinMat.metallic = 0.0;

    const hairMat = new PBRMaterial("visitorHairMat", scene);
    hairMat.albedoColor = new Color3(0.16, 0.13, 0.11);
    hairMat.roughness = 0.78;
    hairMat.metallic = 0.02;

    const legL = MeshBuilder.CreateCylinder("vis_leg_l", { diameter: 0.14, height: 0.86 }, scene);
    legL.position.set(-0.1, 0.43, 0);
    legL.parent = root;
    legL.material = suitMat;

    const legR = MeshBuilder.CreateCylinder("vis_leg_r", { diameter: 0.14, height: 0.86 }, scene);
    legR.position.set(0.1, 0.43, 0);
    legR.parent = root;
    legR.material = suitMat;

    const torso = MeshBuilder.CreateBox("vis_torso", { width: 0.4, height: 0.56, depth: 0.22 }, scene);
    torso.position.set(0, 1.14, 0);
    torso.parent = root;
    torso.material = suitMat;

    const shirt = MeshBuilder.CreateBox("vis_shirt", { width: 0.14, height: 0.36, depth: 0.226 }, scene);
    shirt.position.set(0, 1.22, 0.005);
    shirt.parent = root;
    shirt.material = shirtMat;

    const tie = MeshBuilder.CreateBox("vis_tie", { width: 0.045, height: 0.3, depth: 0.232 }, scene);
    tie.position.set(0, 1.2, 0.007);
    tie.parent = root;
    tie.material = tieMat;

    const armL = MeshBuilder.CreateCylinder("vis_arm_l", { diameter: 0.1, height: 0.54 }, scene);
    armL.position.set(-0.26, 1.12, 0);
    armL.rotation.z = 0.08;
    armL.parent = root;
    armL.material = suitMat;

    const armR = MeshBuilder.CreateCylinder("vis_arm_r", { diameter: 0.1, height: 0.54 }, scene);
    armR.position.set(0.26, 1.12, 0);
    armR.rotation.z = -0.08;
    armR.parent = root;
    armR.material = suitMat;

    const head = MeshBuilder.CreateSphere("vis_head", { diameter: 0.23, segments: 14 }, scene);
    head.position.set(0, 1.56, 0);
    head.parent = root;
    head.material = skinMat;

    const hair = MeshBuilder.CreateSphere("vis_hair", { diameter: 0.24, segments: 12 }, scene);
    hair.position.set(0, 1.59, -0.015);
    hair.scaling.set(1.0, 0.85, 1.0);
    hair.parent = root;
    hair.material = hairMat;

    const parts = [legL, legR, torso, shirt, tie, armL, armR, head, hair];
    for (const m of parts) {
        m.isPickable = true;
        m.metadata = {
            interactId: "visitor",
            interactLabel: "[E] Speak with Visitor",
        };
    }

    let t = 0;
    scene.registerBeforeRender(() => {
        if (!root.isEnabled()) return;
        t += scene.getEngine().getDeltaTime() * 0.0015;
        head.rotation.y = Math.sin(t) * 0.08;
        torso.position.y = 1.14 + Math.sin(t * 1.4) * 0.006;
    });

    const setVisitor = (visitor: { name: string; title: string } | null) => {
        root.setEnabled(Boolean(visitor));
        const label = visitor ? `[E] Speak with ${visitor.name} (${visitor.title})` : "";
        for (const m of parts) {
            m.isPickable = Boolean(visitor);
            m.metadata = visitor
                ? {
                      interactId: "visitor",
                      interactLabel: label,
                  }
                : null;
        }
    };

    setVisitor(null);
    return { setVisitor };
}

function buildWarRoomDoorTrigger(scene: Scene, ovalOrigin: [number, number, number]): void {
    // North-Right door (theta = 312 deg, -X/+Z relative to player starting direction)
    const rad = (312 * Math.PI) / 180;
    const dx = 4.02 * Math.sin(rad);
    const dz = 5.07 * Math.cos(rad);

    const doorBox = MeshBuilder.CreateBox("oval_war_room_door_trigger", { width: 1.15, height: 2.5, depth: 0.22 }, scene);
    doorBox.position.set(ovalOrigin[0] + dx, 1.45, ovalOrigin[2] + dz);
    doorBox.rotation.y = rad;
    doorBox.isVisible = false;
    doorBox.isPickable = true;
    doorBox.metadata = {
        interactId: "go_war_room",
        interactLabel: "[E / Click] Go to War Room",
    };

    const plaqueMat = new PBRMaterial("warDoorPlaqueMat", scene);
    plaqueMat.albedoColor = new Color3(0.82, 0.66, 0.24);
    plaqueMat.roughness = 0.28;
    plaqueMat.metallic = 0.88;

    const plaque = MeshBuilder.CreateBox("oval_war_room_plaque", { width: 0.34, height: 0.08, depth: 0.02 }, scene);
    plaque.position.set(
        ovalOrigin[0] + 3.92 * Math.sin(rad),
        1.68,
        ovalOrigin[2] + 4.97 * Math.cos(rad),
    );
    plaque.rotation.y = rad;
    plaque.material = plaqueMat;
    plaque.isPickable = true;
    plaque.metadata = {
        interactId: "go_war_room",
        interactLabel: "[E / Click] Go to War Room",
    };
}
