import "./style.css";
import { Engine, Scene, UniversalCamera, Vector3 } from "@babylonjs/core";
import {
    ROOM_WAYPOINTS,
    SEATED_DESK_POSE,
    STAND_DESK_POSE,
    type RoomWaypoint,
} from "./config";
import { PRESIDENTIAL_CONTACTS, type PresidentialContact } from "./contacts";
import { buildWhiteHouseScene, type WhiteHouseSceneHandles } from "./scene";
import { initWorldMap } from "./worldMap";

const WALK_SPEED = 0.28;
const SPRINT_SPEED = 0.56;
const JUMP_IMPULSE = 0.24;
const INTERACT_DISTANCE = 5.5;

function resolveRoomLabel(pos: Vector3, isSeated: boolean): string {
    if (isSeated) {
        return "Oval Office — Resolute Desk (Seated)";
    }
    for (const room of ROOM_WAYPOINTS) {
        const b = room.bounds;
        if (!b) continue;
        if (
            pos.x >= b.minX && pos.x <= b.maxX &&
            pos.y >= b.minY && pos.y <= b.maxY &&
            pos.z >= b.minZ && pos.z <= b.maxZ
        ) {
            return `${room.name} — ${room.subtitle}`;
        }
    }
    if (pos.y > 3.4 && pos.y < 8.4 && Math.abs(pos.x) < 24 && Math.abs(pos.z) < 16) {
        return "White House — State Floor";
    }
    return "White House Grounds";
}

async function boot(): Promise<void> {
    const canvas = document.getElementById("renderCanvas") as HTMLCanvasElement;
    const enterBtn = document.getElementById("enterBtn") as HTMLButtonElement;
    const pointerOverlay = document.getElementById("pointerOverlay") as HTMLDivElement;
    const locationLabel = document.getElementById("locationLabel") as HTMLDivElement;
    const interactPrompt = document.getElementById("interactPrompt") as HTMLDivElement;
    const loadingBar = document.getElementById("loadingBar") as HTMLDivElement;
    const loadingText = document.getElementById("loadingText") as HTMLSpanElement;
    const loadingPct = document.getElementById("loadingPct") as HTMLSpanElement;
    const loadingFill = document.getElementById("loadingFill") as HTMLDivElement;

    const standToggleBtn = document.getElementById("standToggleBtn") as HTMLButtonElement;
    const notebookToggleBtn = document.getElementById("notebookToggleBtn") as HTMLButtonElement;
    const phoneToggleBtn = document.getElementById("phoneToggleBtn") as HTMLButtonElement;
    const mapMonitorToggleBtn = document.getElementById("mapMonitorToggleBtn") as HTMLButtonElement;
    const mapToggleBtn = document.getElementById("mapToggleBtn") as HTMLButtonElement;

    const roomMenu = document.getElementById("roomMenu") as HTMLDivElement;
    const roomList = document.getElementById("roomList") as HTMLDivElement;
    const closeRoomMenuBtn = document.getElementById("closeRoomMenuBtn") as HTMLButtonElement;

    const notebookModal = document.getElementById("notebookModal") as HTMLDivElement;
    const notebookSearch = document.getElementById("notebookSearch") as HTMLInputElement;
    const notebookList = document.getElementById("notebookList") as HTMLDivElement;
    const closeNotebookBtn = document.getElementById("closeNotebookBtn") as HTMLButtonElement;

    const phoneModal = document.getElementById("phoneModal") as HTMLDivElement;
    const phoneBody = document.getElementById("phoneBody") as HTMLDivElement;
    const closePhoneBtn = document.getElementById("closePhoneBtn") as HTMLButtonElement;

    const worldMapModal = document.getElementById("worldMapModal") as HTMLDivElement;
    const worldMapCanvas = document.getElementById("worldMapCanvas") as HTMLCanvasElement;
    const worldMapCoords = document.getElementById("worldMapCoords") as HTMLSpanElement;
    const worldMapSelected = document.getElementById("worldMapSelected") as HTMLDivElement;
    const worldMapHeadlines = document.getElementById("worldMapHeadlines") as HTMLDivElement;
    const worldMapZoomIn = document.getElementById("worldMapZoomIn") as HTMLButtonElement;
    const worldMapZoomOut = document.getElementById("worldMapZoomOut") as HTMLButtonElement;
    const worldMapReset = document.getElementById("worldMapReset") as HTMLButtonElement;
    const closeWorldMapBtn = document.getElementById("closeWorldMapBtn") as HTMLButtonElement;

    const engine = new Engine(canvas, true, {
        preserveDrawingBuffer: false,
        stencil: true,
        antialias: true,
    });
    const scene = new Scene(engine);

    // Spawn seated at the Resolute Desk in the Oval Office
    let isSeated = true;
    const camera = new UniversalCamera("playerCam", new Vector3(...SEATED_DESK_POSE.position), scene);
    camera.setTarget(new Vector3(...SEATED_DESK_POSE.lookAt));
    camera.attachControl(canvas, true);
    camera.minZ = 0.1;
    camera.maxZ = 450;
    camera.fov = 0.85;
    camera.speed = 0; // Seated initially
    camera.inertia = 0.7;

    // WASD + Arrow keys
    camera.keysUp = [87, 38];
    camera.keysDown = [83, 40];
    camera.keysLeft = [65, 37];
    camera.keysRight = [68, 39];

    // Collisions & gravity (enabled when standing)
    camera.ellipsoid = new Vector3(0.35, 0.85, 0.35);
    camera.ellipsoidOffset = new Vector3(0, 0.25, 0);
    camera.checkCollisions = false;
    camera.applyGravity = false;

    const anyModalOpen = (): boolean =>
        !roomMenu.classList.contains("hidden") ||
        !notebookModal.classList.contains("hidden") ||
        !phoneModal.classList.contains("hidden") ||
        !worldMapModal.classList.contains("hidden");

    const closeAllModals = (): void => {
        roomMenu.classList.add("hidden");
        roomMenu.setAttribute("aria-hidden", "true");
        notebookModal.classList.add("hidden");
        notebookModal.setAttribute("aria-hidden", "true");
        phoneModal.classList.add("hidden");
        phoneModal.setAttribute("aria-hidden", "true");
        worldMapModal.classList.add("hidden");
        worldMapModal.setAttribute("aria-hidden", "true");
    };

    const releasePointerLock = (): void => {
        if (document.pointerLockElement === canvas) {
            document.exitPointerLock?.();
        }
    };

    const updateSitStandButton = (): void => {
        if (isSeated) {
            standToggleBtn.textContent = "Stand Up [F]";
            return;
        }
        const deskDist = Vector3.Distance(
            camera.position,
            new Vector3(...SEATED_DESK_POSE.position),
        );
        standToggleBtn.textContent = deskDist < 3.6 ? "Sit at Desk [F]" : "Go to Desk [F]";
    };

    const setSeated = (sit: boolean): void => {
        isSeated = sit;
        if (sit) {
            camera.applyGravity = false;
            camera.checkCollisions = false;
            camera.speed = 0;
            camera.position.set(...SEATED_DESK_POSE.position);
            camera.setTarget(new Vector3(...SEATED_DESK_POSE.lookAt));
        } else {
            camera.position.set(...STAND_DESK_POSE.position);
            camera.setTarget(new Vector3(...STAND_DESK_POSE.lookAt));
            camera.checkCollisions = true;
            camera.applyGravity = true;
            camera.speed = WALK_SPEED;
        }
        updateSitStandButton();
        locationLabel.textContent = resolveRoomLabel(camera.position, isSeated);
    };

    const teleportTo = (room: RoomWaypoint) => {
        if (room.id === "oval-office") {
            setSeated(true);
            return;
        }
        isSeated = false;
        camera.checkCollisions = true;
        camera.applyGravity = true;
        camera.speed = WALK_SPEED;
        camera.position.set(...room.position);
        camera.setTarget(new Vector3(...room.lookAt));
        updateSitStandButton();
        locationLabel.textContent = `${room.name} — ${room.subtitle}`;
    };

    // -------------------------------------------------------------------------
    // ROOM DIRECTORY MODAL
    // -------------------------------------------------------------------------
    for (const room of ROOM_WAYPOINTS) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "room-btn";
        btn.innerHTML = `<div class="room-btn-name">${room.name}</div><div class="room-btn-sub">${room.subtitle}</div>`;
        btn.addEventListener("click", () => {
            teleportTo(room);
            toggleRoomMenu(false);
            canvas.requestPointerLock?.();
        });
        roomList.appendChild(btn);
    }

    const toggleRoomMenu = (force?: boolean) => {
        const open = force ?? roomMenu.classList.contains("hidden");
        closeAllModals();
        roomMenu.classList.toggle("hidden", !open);
        roomMenu.setAttribute("aria-hidden", String(!open));
        if (open) releasePointerLock();
    };

    mapToggleBtn.addEventListener("click", () => toggleRoomMenu());
    closeRoomMenuBtn.addEventListener("click", () => toggleRoomMenu(false));
    standToggleBtn.addEventListener("click", () => setSeated(!isSeated));

    // -------------------------------------------------------------------------
    // PHONE MODAL & CALL STATE
    // -------------------------------------------------------------------------
    let activeCall: { contact: PresidentialContact; status: "ringing" | "connected" } | null = null;
    let callTimer: number | null = null;

    const renderPhone = () => {
        phoneBody.innerHTML = "";
        if (activeCall) {
            const { contact, status } = activeCall;
            const wrap = document.createElement("div");
            wrap.className = "phone-active-call";
            wrap.innerHTML = `
                <div class="phone-status ${status === "ringing" ? "ringing" : ""}">
                    ${status === "ringing" ? `DIALING ${contact.extension}…` : `CONNECTED — ${contact.extension}`}
                </div>
                <div class="phone-caller-name">${contact.name}</div>
                <div class="phone-caller-title">${contact.title}</div>
                <div class="phone-greeting">
                    ${status === "ringing" ? "Waiting for secure line pickup…" : `"${contact.greeting}"`}
                </div>
            `;
            const endBtn = document.createElement("button");
            endBtn.type = "button";
            endBtn.className = "phone-end-btn";
            endBtn.textContent = "End Call";
            endBtn.addEventListener("click", () => {
                if (callTimer !== null) window.clearTimeout(callTimer);
                callTimer = null;
                activeCall = null;
                renderPhone();
            });
            wrap.appendChild(endBtn);
            phoneBody.appendChild(wrap);
            return;
        }

        const list = document.createElement("div");
        list.className = "phone-quick-list";
        for (const c of PRESIDENTIAL_CONTACTS) {
            const row = document.createElement("div");
            row.className = "phone-quick-item";
            row.innerHTML = `
                <div>
                    <div style="font-size:13px;font-weight:700;">${c.name}</div>
                    <div style="font-size:11px;color:#94a3b8;">${c.title} · ${c.extension}</div>
                </div>
            `;
            const callBtn = document.createElement("button");
            callBtn.type = "button";
            callBtn.textContent = "Call";
            callBtn.addEventListener("click", () => placeCall(c));
            row.appendChild(callBtn);
            list.appendChild(row);
        }
        phoneBody.appendChild(list);
    };

    const togglePhone = (force?: boolean) => {
        const open = force ?? phoneModal.classList.contains("hidden");
        closeAllModals();
        phoneModal.classList.toggle("hidden", !open);
        phoneModal.setAttribute("aria-hidden", String(!open));
        if (open) {
            releasePointerLock();
            renderPhone();
        }
    };

    const placeCall = (contact: PresidentialContact) => {
        if (callTimer !== null) window.clearTimeout(callTimer);
        activeCall = { contact, status: "ringing" };
        togglePhone(true);
        callTimer = window.setTimeout(() => {
            if (activeCall && activeCall.contact.id === contact.id) {
                activeCall.status = "connected";
                renderPhone();
            }
        }, 900);
    };

    phoneToggleBtn.addEventListener("click", () => togglePhone());
    closePhoneBtn.addEventListener("click", () => togglePhone(false));

    // -------------------------------------------------------------------------
    // EXECUTIVE CONTACT NOTEBOOK MODAL
    // -------------------------------------------------------------------------
    const renderNotebook = (filter = "") => {
        const q = filter.trim().toLowerCase();
        notebookList.innerHTML = "";
        const filtered = PRESIDENTIAL_CONTACTS.filter(
            (c) =>
                !q ||
                c.name.toLowerCase().includes(q) ||
                c.title.toLowerCase().includes(q) ||
                c.department.toLowerCase().includes(q),
        );

        let currentDept = "";
        for (const c of filtered) {
            if (c.department !== currentDept) {
                currentDept = c.department;
                const deptEl = document.createElement("div");
                deptEl.className = "notebook-dept";
                deptEl.textContent = currentDept;
                notebookList.appendChild(deptEl);
            }

            const entry = document.createElement("div");
            entry.className = "notebook-entry";
            entry.innerHTML = `
                <div>
                    <div class="notebook-entry-name">${c.name}</div>
                    <div class="notebook-entry-title">${c.title} · Ext. ${c.extension}</div>
                </div>
            `;
            const callBtn = document.createElement("button");
            callBtn.type = "button";
            callBtn.className = "notebook-call-btn";
            callBtn.textContent = `Call (${c.extension})`;
            callBtn.addEventListener("click", () => placeCall(c));
            entry.appendChild(callBtn);
            notebookList.appendChild(entry);
        }

        if (filtered.length === 0) {
            notebookList.innerHTML = `<div style="padding:18px;text-align:center;color:#64748b;font-size:13px;">No matching contacts found.</div>`;
        }
    };

    const toggleNotebook = (force?: boolean) => {
        const open = force ?? notebookModal.classList.contains("hidden");
        closeAllModals();
        notebookModal.classList.toggle("hidden", !open);
        notebookModal.setAttribute("aria-hidden", String(!open));
        if (open) {
            releasePointerLock();
            renderNotebook(notebookSearch.value);
            notebookSearch.focus();
        }
    };

    notebookSearch.addEventListener("input", () => renderNotebook(notebookSearch.value));
    notebookToggleBtn.addEventListener("click", () => toggleNotebook());
    closeNotebookBtn.addEventListener("click", () => toggleNotebook(false));

    // -------------------------------------------------------------------------
    // GLOBAL SITUATION MAP MODAL
    // -------------------------------------------------------------------------
    const worldMap = initWorldMap(
        worldMapCanvas,
        worldMapCoords,
        worldMapHeadlines,
        worldMapSelected,
        worldMapZoomIn,
        worldMapZoomOut,
        worldMapReset,
    );

    const toggleWorldMap = (force?: boolean) => {
        const open = force ?? worldMapModal.classList.contains("hidden");
        closeAllModals();
        worldMapModal.classList.toggle("hidden", !open);
        worldMapModal.setAttribute("aria-hidden", String(!open));
        if (open) {
            releasePointerLock();
            requestAnimationFrame(() => worldMap.resize());
        }
    };

    mapMonitorToggleBtn.addEventListener("click", () => toggleWorldMap());
    closeWorldMapBtn.addEventListener("click", () => toggleWorldMap(false));

    // -------------------------------------------------------------------------
    // POINTER LOCK & FIRST-PERSON MOUSE LOOK
    // -------------------------------------------------------------------------
    let sceneHandles: WhiteHouseSceneHandles | null = null;
    let activeInteractId: "notebook" | "phone" | "worldmap" | "tv" | "go_war_room" | "go_oval_office" | null = null;

    const triggerInteract = (): boolean => {
        if (activeInteractId === "notebook") {
            toggleNotebook(true);
            return true;
        }
        if (activeInteractId === "phone") {
            togglePhone(true);
            return true;
        }
        if (activeInteractId === "worldmap") {
            toggleWorldMap(true);
            return true;
        }
        if (activeInteractId === "tv") {
            sceneHandles?.tvController.nextHeadline();
            return true;
        }
        if (activeInteractId === "go_war_room") {
            const warRoom = ROOM_WAYPOINTS.find((r) => r.id === "war-room");
            if (warRoom) teleportTo(warRoom);
            return true;
        }
        if (activeInteractId === "go_oval_office") {
            setSeated(false);
            return true;
        }
        return false;
    };

    const requestLock = () => {
        if (anyModalOpen()) return;
        canvas.requestPointerLock?.();
    };

    enterBtn.addEventListener("click", () => {
        pointerOverlay.classList.add("hidden");
        requestLock();
    });
    canvas.addEventListener("click", () => {
        if (document.pointerLockElement === canvas) {
            triggerInteract();
            return;
        }
        if (!anyModalOpen()) {
            requestLock();
        }
    });
    document.addEventListener("pointerlockchange", () => {
        const locked = document.pointerLockElement === canvas;
        document.body.classList.toggle("locked", locked);
        if (locked) {
            pointerOverlay.classList.add("hidden");
        }
    });

    // First-person mouse look (right-handed system: yaw = -movementX, pitch = +movementY)
    camera.inputs.remove(camera.inputs.attached.mouse);
    const MOUSE_SENSITIVITY = 0.0011;
    let isDragging = false;

    canvas.addEventListener("pointerdown", () => {
        isDragging = true;
    });
    window.addEventListener("pointerup", () => {
        isDragging = false;
    });
    document.addEventListener("mousemove", (e) => {
        if (anyModalOpen()) return;
        const locked = document.pointerLockElement === canvas;
        if (!locked && !isDragging) return;
        camera.cameraRotation.y -= e.movementX * MOUSE_SENSITIVITY;
        camera.cameraRotation.x += e.movementY * MOUSE_SENSITIVITY;
    });

    // -------------------------------------------------------------------------
    // KEYBOARD SHORTCUTS
    // -------------------------------------------------------------------------
    let lastJumpAt = 0;
    window.addEventListener("keydown", (e) => {
        if (document.activeElement instanceof HTMLInputElement) {
            if (e.code === "Escape") {
                closeAllModals();
            }
            return;
        }

        if (e.code === "Escape") {
            if (anyModalOpen()) {
                closeAllModals();
            }
            return;
        }

        if (e.code === "KeyN") {
            e.preventDefault();
            toggleNotebook();
            return;
        }
        if (e.code === "KeyP") {
            e.preventDefault();
            togglePhone();
            return;
        }
        if (e.code === "KeyG") {
            e.preventDefault();
            toggleWorldMap();
            return;
        }
        if (e.code === "KeyM") {
            e.preventDefault();
            toggleRoomMenu();
            return;
        }
        if (e.code === "KeyE" && !anyModalOpen()) {
            triggerInteract();
            return;
        }
        if (e.code === "KeyF" && !anyModalOpen()) {
            setSeated(!isSeated);
            return;
        }

        if (isSeated || anyModalOpen()) return;

        if (e.code === "Space") {
            const now = performance.now();
            if (now - lastJumpAt > 650) {
                camera.cameraDirection.y += JUMP_IMPULSE;
                lastJumpAt = now;
            }
        } else if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
            camera.speed = SPRINT_SPEED;
        }
    });
    window.addEventListener("keyup", (e) => {
        if (isSeated) return;
        if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
            camera.speed = WALK_SPEED;
        }
    });

    // -------------------------------------------------------------------------
    // RENDER LOOP, INTERACTION RAYCAST & ROOM LABEL
    // -------------------------------------------------------------------------
    let lastLabel = "";
    let frameCounter = 0;
    engine.runRenderLoop(() => {
        scene.render();
        frameCounter++;

        if (frameCounter % 4 === 0) {
            if (!anyModalOpen()) {
                const pick = scene.pick(
                    canvas.width / 2,
                    canvas.height / 2,
                    (m) => Boolean(m.metadata?.interactId),
                );
                if (
                    pick?.hit &&
                    pick.pickedMesh?.metadata?.interactId &&
                    pick.distance <= INTERACT_DISTANCE
                ) {
                    activeInteractId = pick.pickedMesh.metadata.interactId;
                    interactPrompt.textContent = pick.pickedMesh.metadata.interactLabel;
                    interactPrompt.classList.remove("hidden");
                } else {
                    activeInteractId = null;
                    interactPrompt.classList.add("hidden");
                }
            } else {
                activeInteractId = null;
                interactPrompt.classList.add("hidden");
            }
        }

        if (frameCounter % 15 === 0) {
            const label = resolveRoomLabel(camera.position, isSeated);
            if (label !== lastLabel) {
                locationLabel.textContent = label;
                lastLabel = label;
            }
            updateSitStandButton();
        }
    });

    window.addEventListener("resize", () => {
        engine.resize();
        if (!worldMapModal.classList.contains("hidden")) {
            worldMap.resize();
        }
    });

    // Load White House, Oval Office, Furnishings, Paintings & Grounds
    sceneHandles = await buildWhiteHouseScene(scene, (loaded, total, label) => {
        const pct = Math.round((loaded / total) * 100);
        loadingText.textContent = label;
        loadingPct.textContent = `${pct}%`;
        loadingFill.style.width = `${pct}%`;
        if (loaded >= total) {
            setTimeout(() => loadingBar.classList.add("done"), 450);
        }
    });
}

void boot();
