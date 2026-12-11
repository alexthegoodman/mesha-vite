import "./style.css";
import { Engine, Scene, UniversalCamera, Vector3 } from "@babylonjs/core";
import {
    ROOM_WAYPOINTS,
    SEATED_DESK_POSE,
    STAND_DESK_POSE,
    type RoomWaypoint,
} from "./config";
import { PRESIDENTIAL_CONTACTS, type PresidentialContact } from "./contacts";
import { DOCTRINE_OPTIONS, TIMING_OPTIONS, type DoctrineOption, type TimingOption } from "./countries";
import {
    ADVISOR_ACTIONS,
    DIFFICULTIES,
    canEndWeek,
    createInitialGameState,
    estimateOperation,
    executeAdvisorAction,
    launchOperation,
    performCountryDiplomacy,
    recordPhoneCall,
    resolveCrisisOption,
    resolveOfficeVisitor,
    tryAdvanceWeek,
    type DifficultyId,
    type GameState,
} from "./gameState";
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

    const briefingToggleBtn = document.getElementById("briefingToggleBtn") as HTMLButtonElement;
    const endWeekBtn = document.getElementById("endWeekBtn") as HTMLButtonElement;
    const vitalsBar = document.getElementById("vitalsBar") as HTMLDivElement;
    const difficultySelector = document.getElementById("difficultySelector") as HTMLDivElement;

    const standToggleBtn = document.getElementById("standToggleBtn") as HTMLButtonElement;
    const notebookToggleBtn = document.getElementById("notebookToggleBtn") as HTMLButtonElement;
    const phoneToggleBtn = document.getElementById("phoneToggleBtn") as HTMLButtonElement;
    const mapMonitorToggleBtn = document.getElementById("mapMonitorToggleBtn") as HTMLButtonElement;
    const mapToggleBtn = document.getElementById("mapToggleBtn") as HTMLButtonElement;

    const briefingModal = document.getElementById("briefingModal") as HTMLDivElement;
    const briefingTitle = document.getElementById("briefingTitle") as HTMLHeadingElement;
    const briefingBody = document.getElementById("briefingBody") as HTMLDivElement;
    const briefingEndWeekBtn = document.getElementById("briefingEndWeekBtn") as HTMLButtonElement;
    const closeBriefingBtn = document.getElementById("closeBriefingBtn") as HTMLButtonElement;

    const gameOverModal = document.getElementById("gameOverModal") as HTMLDivElement;
    const gameOverTitle = document.getElementById("gameOverTitle") as HTMLHeadingElement;
    const gameOverSummary = document.getElementById("gameOverSummary") as HTMLParagraphElement;
    const restartGameBtn = document.getElementById("restartGameBtn") as HTMLButtonElement;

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
    const worldMapCountryDossier = document.getElementById("worldMapCountryDossier") as HTMLDivElement;
    const worldMapSelected = document.getElementById("worldMapSelected") as HTMLDivElement;

    const opPlannerModal = document.getElementById("opPlannerModal") as HTMLDivElement;
    const opPlannerTitle = document.getElementById("opPlannerTitle") as HTMLHeadingElement;
    const opPlannerBody = document.getElementById("opPlannerBody") as HTMLDivElement;
    const closeOpPlannerBtn = document.getElementById("closeOpPlannerBtn") as HTMLButtonElement;

    const visitorModal = document.getElementById("visitorModal") as HTMLDivElement;
    const visitorNameTitle = document.getElementById("visitorNameTitle") as HTMLHeadingElement;
    const visitorBody = document.getElementById("visitorBody") as HTMLDivElement;
    const closeVisitorBtn = document.getElementById("closeVisitorBtn") as HTMLButtonElement;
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
        !worldMapModal.classList.contains("hidden") ||
        !briefingModal.classList.contains("hidden") ||
        !opPlannerModal.classList.contains("hidden") ||
        !visitorModal.classList.contains("hidden") ||
        !gameOverModal.classList.contains("hidden");

    const closeAllModals = (): void => {
        roomMenu.classList.add("hidden");
        roomMenu.setAttribute("aria-hidden", "true");
        notebookModal.classList.add("hidden");
        notebookModal.setAttribute("aria-hidden", "true");
        phoneModal.classList.add("hidden");
        phoneModal.setAttribute("aria-hidden", "true");
        worldMapModal.classList.add("hidden");
        worldMapModal.setAttribute("aria-hidden", "true");
        briefingModal.classList.add("hidden");
        briefingModal.setAttribute("aria-hidden", "true");
        opPlannerModal.classList.add("hidden");
        opPlannerModal.setAttribute("aria-hidden", "true");
        visitorModal.classList.add("hidden");
        visitorModal.setAttribute("aria-hidden", "true");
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
    // GAME STATE, DIFFICULTY & VITALS HUD
    // -------------------------------------------------------------------------
    let selectedDifficulty: DifficultyId = "standard";
    let gameState: GameState = createInitialGameState(selectedDifficulty);
    let sceneHandles: WhiteHouseSceneHandles | null = null;
    let lastPhoneFeedback: string | null = null;

    const renderDifficultySelector = () => {
        difficultySelector.innerHTML = "";
        for (const id of ["sandbox", "standard", "realism"] as DifficultyId[]) {
            const cfg = DIFFICULTIES[id];
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `diff-card${selectedDifficulty === id ? " selected" : ""}`;
            btn.innerHTML = `
                <div class="diff-card-title">${cfg.label}</div>
                <div class="diff-card-sub">${cfg.subtitle}</div>
            `;
            btn.addEventListener("click", () => {
                selectedDifficulty = id;
                gameState = createInitialGameState(selectedDifficulty);
                syncGameUi();
                renderDifficultySelector();
            });
            difficultySelector.appendChild(btn);
        }
    };

    const renderVitalsBar = () => {
        const v = gameState.vitals;
        const cfg = DIFFICULTIES[gameState.difficulty];
        const tone = (val: number) => (val <= 20 ? "danger" : val <= 38 ? "warn" : "");
        const callsTone = gameState.callsMadeThisWeek < 1 ? "warn" : "";
        vitalsBar.innerHTML = `
            <span class="vital-pill"><strong>Week ${gameState.week}</strong> · ${cfg.label}</span>
            <span class="vital-pill">Actions <strong>${gameState.actionsRemaining}/${gameState.maxActionsPerWeek}</strong></span>
            <span class="vital-pill ${callsTone}" title="At least 1 phone call required to end week">Calls <strong>${gameState.callsMadeThisWeek}/1 min</strong></span>
            <span class="vital-pill ${tone(v.approval)}">Approval <strong>${v.approval}%</strong></span>
            <span class="vital-pill ${tone(v.markets)}">Markets <strong>${v.markets}%</strong></span>
            <span class="vital-pill ${tone(v.readiness)}">Readiness <strong>${v.readiness}%</strong></span>
            <span class="vital-pill ${tone(v.congress)}">Congress <strong>${v.congress}%</strong></span>
            <span class="vital-pill authority">Authority <strong>${v.authority}%</strong></span>
            <span class="vital-pill ${tone(v.intelConfidence)}">Intel <strong>${v.intelConfidence}%</strong></span>
        `;
    };

    const syncGameUi = () => {
        renderVitalsBar();
        const endCheck = canEndWeek(gameState);
        endWeekBtn.title = endCheck.allowed
            ? "Advance to Next Week (T)"
            : (endCheck.reason ?? "Cannot end week yet");
        endWeekBtn.style.opacity = endCheck.allowed ? "1" : "0.6";
        briefingEndWeekBtn.style.opacity = endCheck.allowed ? "1" : "0.6";

        worldMap.setHeadlines(gameState.headlines);
        worldMap.setCountries(gameState.countries, (c) => {
            selectedCountryId = c.id;
            lastDossierFeedback = null;
            renderCountryDossier();
        });
        renderCountryDossier();
        sceneHandles?.tvController.setHeadlines(gameState.headlines);
        sceneHandles?.setVisitor(
            gameState.officeVisitor
                ? { name: gameState.officeVisitor.name, title: gameState.officeVisitor.title }
                : null,
        );
        if (gameState.gameOver) {
            closeAllModals();
            releasePointerLock();
            gameOverTitle.textContent = gameState.gameOver.title;
            gameOverSummary.textContent = gameState.gameOver.summary;
            gameOverModal.classList.remove("hidden");
            gameOverModal.setAttribute("aria-hidden", "false");
        }
    };

    const handleEndWeek = () => {
        if (gameState.gameOver) return;
        const res = tryAdvanceWeek(gameState);
        if (!res.ok) {
            lastPhoneFeedback = res.reason ?? "Make at least 1 phone call before ending the week.";
            togglePhone(true);
            return;
        }
        syncGameUi();
        if (!briefingModal.classList.contains("hidden")) {
            renderBriefing();
        }
    };

    // -------------------------------------------------------------------------
    // PHONE MODAL & CALL STATE
    // -------------------------------------------------------------------------
    let activeCall: { contact: PresidentialContact; status: "ringing" | "connected" } | null = null;
    let callTimer: number | null = null;

    const renderPhone = () => {
        phoneBody.innerHTML = "";
        if (activeCall) {
            const { contact, status } = activeCall;
            const loyalty = gameState.advisorLoyalty[contact.id] ?? 65;
            const actions = ADVISOR_ACTIONS.filter((a) => a.contactId === contact.id);
            const wrap = document.createElement("div");
            wrap.className = "phone-active-call";
            wrap.innerHTML = `
                <div class="phone-status ${status === "ringing" ? "ringing" : ""}">
                    ${status === "ringing" ? `DIALING ${contact.extension}…` : `CONNECTED — ${contact.extension} · LOYALTY ${loyalty}%`}
                </div>
                <div class="phone-caller-name">${contact.name}</div>
                <div class="phone-caller-title">${contact.title}</div>
                <div class="phone-greeting">
                    ${status === "ringing" ? "Waiting for secure line pickup…" : `"${contact.greeting}"`}
                </div>
            `;

            if (status === "connected" && actions.length > 0) {
                const actionsWrap = document.createElement("div");
                actionsWrap.className = "phone-actions-wrap";
                for (const act of actions) {
                    const alreadyUsed = gameState.usedAdvisorActionsThisWeek.includes(act.id);
                    const lockedByAuth =
                        act.minAuthority !== undefined && gameState.vitals.authority < act.minAuthority;
                    const noActions = gameState.actionsRemaining < act.cost;
                    const btn = document.createElement("button");
                    btn.type = "button";
                    btn.className = "phone-action-btn";
                    btn.disabled = alreadyUsed || lockedByAuth || noActions || Boolean(gameState.gameOver);
                    btn.innerHTML = `
                        <div style="font-size:13px;font-weight:700;">${act.label} (${act.cost} Action)</div>
                        <div style="font-size:11px;color:#cbd5e1;margin-top:2px;">${act.description}${lockedByAuth ? ` [Requires Authority ${act.minAuthority}+]` : ""}${alreadyUsed ? " [Executed this week]" : ""}</div>
                    `;
                    btn.addEventListener("click", () => {
                        const res = executeAdvisorAction(gameState, act.id);
                        lastPhoneFeedback = res.message;
                        syncGameUi();
                        renderPhone();
                    });
                    actionsWrap.appendChild(btn);
                }
                wrap.appendChild(actionsWrap);
            }

            if (status === "connected" && lastPhoneFeedback) {
                const fb = document.createElement("div");
                fb.className = "phone-feedback";
                fb.textContent = lastPhoneFeedback;
                wrap.appendChild(fb);
            }

            const endBtn = document.createElement("button");
            endBtn.type = "button";
            endBtn.className = "phone-end-btn";
            endBtn.textContent = "End Call";
            endBtn.addEventListener("click", () => {
                if (callTimer !== null) window.clearTimeout(callTimer);
                callTimer = null;
                activeCall = null;
                lastPhoneFeedback = null;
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
        lastPhoneFeedback = null;
        activeCall = { contact, status: "ringing" };
        togglePhone(true);
        callTimer = window.setTimeout(() => {
            if (activeCall && activeCall.contact.id === contact.id) {
                activeCall.status = "connected";
                recordPhoneCall(gameState, contact.id);
                syncGameUi();
                renderPhone();
            }
        }, 700);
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
    // GLOBAL SITUATION MAP MODAL, COUNTRY DOSSIER & OPERATION PLANNER
    // -------------------------------------------------------------------------
    let selectedCountryId = "mexico";
    let lastDossierFeedback: string | null = null;

    const worldMap = initWorldMap(
        worldMapCanvas,
        worldMapCoords,
        worldMapHeadlines,
        worldMapSelected,
        worldMapZoomIn,
        worldMapZoomOut,
        worldMapReset,
    );

    const renderCountryDossier = () => {
        const country = gameState.countries.find((c) => c.id === selectedCountryId) ?? gameState.countries[0];
        if (!country) return;
        selectedCountryId = country.id;

        const activeOp = gameState.activeOperations.find(
            (op) => op.countryId === country.id && op.status === "in_progress",
        );
        const intelPosture =
            gameState.vitals.intelConfidence >= 72
                ? country.hiddenPosture.toUpperCase()
                : "UNCERTAIN (Boost Intel)";

        worldMapCountryDossier.innerHTML = "";
        const select = document.createElement("select");
        select.className = "dossier-select";
        for (const c of gameState.countries) {
            const opt = document.createElement("option");
            opt.value = c.id;
            opt.textContent = `${c.name} (${c.status.toUpperCase()})`;
            if (c.id === country.id) opt.selected = true;
            select.appendChild(opt);
        }
        select.addEventListener("change", () => {
            selectedCountryId = select.value;
            lastDossierFeedback = null;
            const next = gameState.countries.find((c) => c.id === selectedCountryId);
            if (next) worldMap.focusOn(next.lat, next.lon, 3.2);
            renderCountryDossier();
        });
        worldMapCountryDossier.appendChild(select);

        const stats = document.createElement("div");
        stats.className = "dossier-stats";
        stats.innerHTML = `
            <div>Relations: <strong>${country.relations}</strong></div>
            <div>Military: <strong>${country.militaryStrength}</strong></div>
            <div>Stability: <strong>${country.stability}</strong></div>
            <div>Posture: <strong>${intelPosture}</strong></div>
        `;
        worldMapCountryDossier.appendChild(stats);

        const actions = document.createElement("div");
        actions.className = "dossier-actions";
        const noActs = gameState.actionsRemaining <= 0 || Boolean(gameState.gameOver);

        const makeDipBtn = (label: string, kind: "outreach" | "sanctions" | "destabilize") => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "dossier-btn";
            b.disabled = noActs;
            b.textContent = label;
            b.addEventListener("click", () => {
                const res = performCountryDiplomacy(gameState, country.id, kind);
                lastDossierFeedback = res.message;
                syncGameUi();
            });
            return b;
        };

        actions.appendChild(makeDipBtn("Talks", "outreach"));
        actions.appendChild(makeDipBtn("Sanction", "sanctions"));
        actions.appendChild(makeDipBtn("CIA Covert", "destabilize"));

        const planBtn = document.createElement("button");
        planBtn.type = "button";
        planBtn.className = "dossier-btn primary";
        planBtn.disabled = Boolean(activeOp) || Boolean(gameState.gameOver);
        planBtn.textContent = activeOp
            ? `Op Active (${activeOp.weeksElapsed}/${activeOp.durationWeeks}w)`
            : "Plan Operation →";
        planBtn.addEventListener("click", () => openOpPlanner(country.id));
        actions.appendChild(planBtn);

        worldMapCountryDossier.appendChild(actions);

        if (lastDossierFeedback) {
            const fb = document.createElement("div");
            fb.style.cssText = "font-size:11px;color:#bae6fd;line-height:1.35;";
            fb.textContent = lastDossierFeedback;
            worldMapCountryDossier.appendChild(fb);
        }
    };

    const openOpPlanner = (countryId: string) => {
        const country = gameState.countries.find((c) => c.id === countryId);
        if (!country) return;

        let whereId = country.theaters[0].id;
        let howId: DoctrineOption["id"] = "precision";
        let whenId: TimingOption["id"] = "pretext";

        const renderPlanner = () => {
            opPlannerTitle.textContent = `Joint Chiefs Operation Planner — ${country.name}`;
            opPlannerBody.innerHTML = "";

            // 1. WHERE
            const whereTitle = document.createElement("div");
            whereTitle.className = "briefing-section-title";
            whereTitle.textContent = "1. WHERE — Select Target Theater";
            opPlannerBody.appendChild(whereTitle);

            const whereGroup = document.createElement("div");
            whereGroup.className = "op-axis-group";
            for (const t of country.theaters) {
                const b = document.createElement("button");
                b.type = "button";
                b.className = `op-choice-btn${whereId === t.id ? " selected" : ""}`;
                b.innerHTML = `
                    <div style="font-size:13px;font-weight:700;">${t.label}</div>
                    <div style="font-size:11px;color:#cbd5e1;margin-top:2px;">${t.summary}</div>
                `;
                b.addEventListener("click", () => {
                    whereId = t.id;
                    renderPlanner();
                });
                whereGroup.appendChild(b);
            }
            opPlannerBody.appendChild(whereGroup);

            // 2. HOW
            const howTitle = document.createElement("div");
            howTitle.className = "briefing-section-title";
            howTitle.textContent = "2. HOW — Select Force Doctrine";
            opPlannerBody.appendChild(howTitle);

            const howGroup = document.createElement("div");
            howGroup.className = "op-axis-group";
            for (const d of DOCTRINE_OPTIONS) {
                const b = document.createElement("button");
                b.type = "button";
                b.className = `op-choice-btn${howId === d.id ? " selected" : ""}`;
                b.innerHTML = `
                    <div style="font-size:13px;font-weight:700;">${d.label} (${d.durationWeeks} Weeks · -${d.readinessCost} Readiness)</div>
                    <div style="font-size:11px;color:#cbd5e1;margin-top:2px;">${d.summary}</div>
                `;
                b.addEventListener("click", () => {
                    howId = d.id;
                    renderPlanner();
                });
                howGroup.appendChild(b);
            }
            opPlannerBody.appendChild(howGroup);

            // 3. WHEN
            const whenTitle = document.createElement("div");
            whenTitle.className = "briefing-section-title";
            whenTitle.textContent = "3. WHEN / COVER — Timing & Pretext";
            opPlannerBody.appendChild(whenTitle);

            const whenGroup = document.createElement("div");
            whenGroup.className = "op-axis-group";
            for (const wOpt of TIMING_OPTIONS) {
                const b = document.createElement("button");
                b.type = "button";
                b.className = `op-choice-btn${whenId === wOpt.id ? " selected" : ""}`;
                b.innerHTML = `
                    <div style="font-size:13px;font-weight:700;">${wOpt.label}</div>
                    <div style="font-size:11px;color:#cbd5e1;margin-top:2px;">${wOpt.summary}</div>
                `;
                b.addEventListener("click", () => {
                    whenId = wOpt.id;
                    renderPlanner();
                });
                whenGroup.appendChild(b);
            }
            opPlannerBody.appendChild(whenGroup);

            // ESTIMATE & LAUNCH
            const est = estimateOperation(gameState, country.id, whereId, howId, whenId);
            if (est) {
                const estBox = document.createElement("div");
                estBox.className = "op-estimate-box";
                estBox.innerHTML = `
                    <div><strong>Intel Success Estimate:</strong> ${est.displayMin}% – ${est.displayMax}% (Campaign Duration: ${est.durationWeeks} weeks)</div>
                    ${est.warnings.map((w) => `<div style="color:#fbbf24;">⚠ ${w}</div>`).join("")}
                `;
                opPlannerBody.appendChild(estBox);
            }

            const launchBtn = document.createElement("button");
            launchBtn.type = "button";
            launchBtn.className = "op-launch-btn";
            launchBtn.disabled = gameState.actionsRemaining <= 0 || Boolean(gameState.gameOver);
            launchBtn.textContent =
                gameState.actionsRemaining <= 0
                    ? "No Executive Actions Remaining This Week"
                    : `Authorize & Launch Operation (1 Action)`;
            launchBtn.addEventListener("click", () => {
                const res = launchOperation(gameState, { countryId: country.id, whereId, howId, whenId });
                lastDossierFeedback = res.message;
                closeAllModals();
                syncGameUi();
                toggleBriefing(true);
            });
            opPlannerBody.appendChild(launchBtn);
        };

        closeAllModals();
        opPlannerModal.classList.remove("hidden");
        opPlannerModal.setAttribute("aria-hidden", "false");
        releasePointerLock();
        renderPlanner();
    };

    closeOpPlannerBtn.addEventListener("click", () => toggleWorldMap(true));

    const toggleWorldMap = (force?: boolean) => {
        const open = force ?? worldMapModal.classList.contains("hidden");
        closeAllModals();
        worldMapModal.classList.toggle("hidden", !open);
        worldMapModal.setAttribute("aria-hidden", String(!open));
        if (open) {
            releasePointerLock();
            renderCountryDossier();
            requestAnimationFrame(() => worldMap.resize());
        }
    };

    mapMonitorToggleBtn.addEventListener("click", () => toggleWorldMap());
    closeWorldMapBtn.addEventListener("click", () => toggleWorldMap(false));

    // -------------------------------------------------------------------------
    // PRESIDENT'S DAILY BRIEF MODAL
    // -------------------------------------------------------------------------
    const renderBriefing = () => {
        briefingTitle.textContent = `President's Daily Brief — Week ${gameState.week}`;
        briefingBody.innerHTML = "";

        if (gameState.activeOperations.length > 0) {
            const opsHeader = document.createElement("div");
            opsHeader.className = "briefing-section-title";
            opsHeader.textContent = "Active & Recent Military Operations";
            briefingBody.appendChild(opsHeader);

            for (const op of gameState.activeOperations.slice(0, 3)) {
                const opCard = document.createElement("div");
                opCard.className = "crisis-card";
                opCard.innerHTML = `
                    <div class="crisis-meta"><span>${op.status.toUpperCase()}</span> · <span>${op.countryName}</span> · <span>Week ${op.weeksElapsed}/${op.durationWeeks}</span></div>
                    <div class="crisis-title">${op.howLabel} — ${op.whereLabel}</div>
                    <div class="crisis-desc">${op.phaseNotes[op.phaseNotes.length - 1] ?? ""}</div>
                `;
                briefingBody.appendChild(opCard);
            }
        }

        const crisesHeader = document.createElement("div");
        crisesHeader.className = "briefing-section-title";
        crisesHeader.textContent = `Active Crises (${gameState.actionsRemaining} Executive Actions Remaining)`;
        briefingBody.appendChild(crisesHeader);

        for (const crisis of gameState.activeCrises) {
            const card = document.createElement("div");
            card.className = "crisis-card";
            card.innerHTML = `
                <div class="crisis-meta"><span>${crisis.severity}</span> · <span>${crisis.region}</span></div>
                <div class="crisis-title">${crisis.title}</div>
                <div class="crisis-desc">${crisis.briefing}</div>
            `;

            if (crisis.resolvedOptionId) {
                const resBox = document.createElement("div");
                resBox.className = "crisis-resolved";
                resBox.textContent = crisis.resolutionNote ?? "Decision executed.";
                card.appendChild(resBox);
            } else {
                const optsWrap = document.createElement("div");
                optsWrap.className = "crisis-options";
                for (const opt of crisis.options) {
                    const btn = document.createElement("button");
                    btn.type = "button";
                    btn.className = "crisis-opt-btn";
                    btn.disabled = gameState.actionsRemaining <= 0 || Boolean(gameState.gameOver);
                    btn.innerHTML = `
                        <div class="crisis-opt-head">
                            <span>${opt.label}</span>
                            <span class="crisis-opt-tag">${opt.tag}</span>
                        </div>
                        <div class="crisis-opt-sub">${opt.summary}</div>
                    `;
                    btn.addEventListener("click", () => {
                        resolveCrisisOption(gameState, crisis.id, opt.id);
                        syncGameUi();
                        renderBriefing();
                    });
                    optsWrap.appendChild(btn);
                }
                card.appendChild(optsWrap);
            }
            briefingBody.appendChild(card);
        }

        const logHeader = document.createElement("div");
        logHeader.className = "briefing-section-title";
        logHeader.textContent = "Recent Situation Log";
        briefingBody.appendChild(logHeader);

        const logList = document.createElement("div");
        logList.className = "log-list";
        for (const entry of gameState.weeklyLog.slice(0, 6)) {
            const item = document.createElement("div");
            item.className = `log-item ${entry.tone}`;
            item.innerHTML = `
                <div class="log-item-title">Week ${entry.week} · ${entry.title}</div>
                <div class="log-item-detail">${entry.detail}</div>
            `;
            logList.appendChild(item);
        }
        briefingBody.appendChild(logList);
    };

    const toggleBriefing = (force?: boolean) => {
        const open = force ?? briefingModal.classList.contains("hidden");
        closeAllModals();
        briefingModal.classList.toggle("hidden", !open);
        briefingModal.setAttribute("aria-hidden", String(!open));
        if (open) {
            releasePointerLock();
            renderBriefing();
        }
    };

    briefingToggleBtn.addEventListener("click", () => toggleBriefing());
    closeBriefingBtn.addEventListener("click", () => toggleBriefing(false));
    endWeekBtn.addEventListener("click", () => handleEndWeek());
    briefingEndWeekBtn.addEventListener("click", () => handleEndWeek());

    // -------------------------------------------------------------------------
    // OVAL OFFICE VISITOR DIALOGUE MODAL
    // -------------------------------------------------------------------------
    const renderVisitorModal = () => {
        const visitor = gameState.officeVisitor;
        if (!visitor) {
            visitorNameTitle.textContent = "No Visitor Waiting";
            visitorBody.innerHTML = `<div class="crisis-desc">Nobody is currently waiting in the Oval Office.</div>`;
            return;
        }
        visitorNameTitle.textContent = `${visitor.name} — ${visitor.title}`;
        visitorBody.innerHTML = "";

        const card = document.createElement("div");
        card.className = "crisis-card";
        card.innerHTML = `<div class="crisis-desc">"${visitor.prompt}"</div>`;

        if (visitor.resolvedOptionId) {
            const done = document.createElement("div");
            done.className = "crisis-resolved";
            done.textContent = visitor.resolutionNote ?? "Meeting concluded.";
            card.appendChild(done);
        } else {
            const opts = document.createElement("div");
            opts.className = "crisis-options";
            for (const opt of visitor.options) {
                const b = document.createElement("button");
                b.type = "button";
                b.className = "crisis-opt-btn";
                b.innerHTML = `<div class="crisis-opt-head"><span>${opt.label}</span></div>`;
                b.addEventListener("click", () => {
                    resolveOfficeVisitor(gameState, opt.id);
                    syncGameUi();
                    renderVisitorModal();
                });
                opts.appendChild(b);
            }
            card.appendChild(opts);
        }
        visitorBody.appendChild(card);
    };

    const toggleVisitorModal = (force?: boolean) => {
        const open = force ?? visitorModal.classList.contains("hidden");
        closeAllModals();
        visitorModal.classList.toggle("hidden", !open);
        visitorModal.setAttribute("aria-hidden", String(!open));
        if (open) {
            releasePointerLock();
            renderVisitorModal();
        }
    };

    closeVisitorBtn.addEventListener("click", () => toggleVisitorModal(false));

    restartGameBtn.addEventListener("click", () => {
        gameOverModal.classList.add("hidden");
        gameOverModal.setAttribute("aria-hidden", "true");
        gameState = createInitialGameState(selectedDifficulty);
        syncGameUi();
        pointerOverlay.classList.remove("hidden");
    });

    renderDifficultySelector();
    syncGameUi();

    // -------------------------------------------------------------------------
    // POINTER LOCK & FIRST-PERSON MOUSE LOOK
    // -------------------------------------------------------------------------
    let activeInteractId:
        | "notebook"
        | "phone"
        | "worldmap"
        | "tv"
        | "briefing"
        | "visitor"
        | "go_war_room"
        | "go_oval_office"
        | null = null;

    const triggerInteract = (): boolean => {
        if (activeInteractId === "visitor") {
            toggleVisitorModal(true);
            return true;
        }
        if (activeInteractId === "briefing") {
            toggleBriefing(true);
            return true;
        }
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

        if (e.code === "KeyB") {
            e.preventDefault();
            toggleBriefing();
            return;
        }
        if (e.code === "KeyT") {
            e.preventDefault();
            handleEndWeek();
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
    sceneHandles.tvController.setHeadlines(gameState.headlines);
    sceneHandles.setVisitor(
        gameState.officeVisitor
            ? { name: gameState.officeVisitor.name, title: gameState.officeVisitor.title }
            : null,
    );
}

void boot();
