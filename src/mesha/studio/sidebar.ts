import { Icons } from "../../shim/ui";
import {
    parseBgSoundGherkin,
    parseGame3dGherkin,
    parseHudMenuGherkin,
    parseMapPlanGherkin,
    parseStoryboardGherkin,
} from "./compilers";
import {
    type DotDomain,
    type DotRef,
    type GameProject,
    type GeneratedSceneEntry,
    type SidebarTabId,
    autoConnectDots,
    saveProject,
} from "./project";
import { type StudioSpecialistId, runStudioStream } from "./stream";
import { HudKonvaPreview } from "./views/hud_view";
import { type LogicGraphState, renderLogicGraphCanvas } from "./views/logic_view";
import { type MapCanvasState, renderMapCanvas } from "./views/map_view";
import { SoundPreviewEngine, renderPianoRollCanvas } from "./views/sound_view";
import { type StoryboardViewState, renderStoryboardGrid } from "./views/storyboard_view";

const W = Entropy.UI.Widget;
const ACCENT: [number, number, number, number] = [0.96, 0.66, 0.38, 1];
const DIM: [number, number, number, number] = [0.66, 0.68, 0.72, 1];
const GREEN: [number, number, number, number] = [0.36, 0.91, 0.73, 1];

const TEMP_PRESETS = [0, 0.3, 0.7];

const TABS: { id: SidebarTabId; label: string }[] = [
    { id: "scene_gen", label: "Scene Gen" },
    { id: "map_plan", label: "Map Plan" },
    { id: "bg_sound", label: "BG Sound" },
    { id: "game_3d", label: "Game Logic" },
    { id: "hud_menu", label: "HUD & Menu" },
    { id: "storyboard", label: "Storyboard" },
    { id: "properties", label: "Properties" },
    { id: "settings", label: "Game Settings" },
];

const BIOMES = ["temperate forest", "arid badlands", "alpine tundra", "volcanic ash", "coastal marsh", "overgrown ruins", "neon metro", "crystalline cavern"];
const LAYOUTS = ["valley", "island", "basin", "plateau", "corridor", "ring", "archipelago", "grid"];
const RELIEFS = ["flat", "rolling", "terraced", "rugged", "mountainous", "sunken"];
const SLOPES = ["gentle", "moderate", "steep", "sheer"];
const WATERS = ["absent", "shallow river", "winding creek", "coastal sea", "flooded basin", "lava fissure"];
const CAMERAS = ["third-person orbit", "first-person", "over-the-shoulder", "isometric 3D", "lock-on chase"];

export interface SidebarCallbacks {
    hasSelectedObject: () => boolean;
    renderSelectedProperties: (winId: string) => void;
    applyGeneratedScene: (gherkin: string, opts: { append: boolean; inFrontOfCamera: boolean; onTerrain: boolean }) => number;
    onTerrainChanged: () => void;
    onExportGlb: () => void;
}

export class StudioSidebar {
    public project: GameProject;
    private cb: SidebarCallbacks;
    private aborts = new Map<DotDomain, AbortController>();
    private pendingDot: DotRef | null = null;

    private mapState: MapCanvasState = { selectedPoiId: null, selectedRegionId: null, draggingPoiId: null };
    private logicState: LogicGraphState = { selectedNodeId: null, draggingNodeId: null, dragOffX: 0, dragOffY: 0 };
    private storyState: StoryboardViewState = { selectedBeatId: null };
    private showMenuInHud = false;

    private soundEngine = new SoundPreviewEngine();
    private hudKonva = new HudKonvaPreview();
    private lastStorySig = "";

    constructor(project: GameProject, cb: SidebarCallbacks) {
        this.project = project;
        this.cb = cb;
    }

    private specialistFor(domain: DotDomain): StudioSpecialistId {
        return domain === "scene_gen" ? "mesha_3d" : domain;
    }

    private buildOpening(domain: DotDomain, raw: string): string {
        const trimmed = raw.trim();
        if (/^feature:/i.test(trimmed)) return trimmed;
        const cleanTitle = trimmed.replace(/[^a-zA-Z0-9 ]+/g, " ").trim().split(/\s+/).slice(0, 4).join(" ") || "Generated";
        switch (domain) {
            case "scene_gen":
                return `Feature: ${cleanTitle}\nA 3D scene of ${trimmed}\n\nBackground:\n`;
            case "map_plan":
                return `Feature: ${cleanTitle}\nA 3D map plan for ${trimmed}\n\nBackground:\n`;
            case "bg_sound":
                return `Feature: ${cleanTitle}\nA procedural background soundtrack for ${trimmed}\n\nBackground:\n`;
            case "game_3d":
                return `Feature: ${cleanTitle}\nA 3D game logic system for ${trimmed}\n\nBackground:\n`;
            case "hud_menu":
                return `Feature: ${cleanTitle}\nA HUD and menu layout for ${trimmed}\n\nBackground:\n`;
            case "storyboard":
                return `Feature: ${cleanTitle}\nA 3D game storyboard for ${trimmed}\n\nBackground:\n`;
        }
    }

    private applyDomainGherkin(domain: DotDomain, full: string, promptText: string): void {
        if (domain === "scene_gen") {
            const count = this.cb.applyGeneratedScene(full, {
                append: false,
                inFrontOfCamera: this.project.settings.placeInFrontOfCamera,
                onTerrain: this.project.settings.snapToTerrain,
            });
            const title = (/^feature:\s*(.+)$/im.exec(full)?.[1] ?? promptText) || "Generated Scene";
            const entry: GeneratedSceneEntry = {
                id: `sc_${Date.now()}`,
                title: title.trim(),
                prompt: promptText,
                gherkin: full,
                objectCount: count,
                createdAt: Date.now(),
            };
            this.project.generatedScenes = [entry, ...this.project.generatedScenes.slice(0, 19)];
        } else if (domain === "map_plan") {
            this.project.mapPlan = parseMapPlanGherkin(full);
            this.cb.onTerrainChanged();
        } else if (domain === "bg_sound") {
            this.project.bgSound = parseBgSoundGherkin(full);
        } else if (domain === "game_3d") {
            this.project.game3d = parseGame3dGherkin(full);
        } else if (domain === "hud_menu") {
            this.project.hudMenu = parseHudMenuGherkin(full);
        } else if (domain === "storyboard") {
            this.project.storyboard = parseStoryboardGherkin(full);
        }
        autoConnectDots(this.project);
        saveProject(this.project);
    }

    private async runDomainPrompt(domain: DotDomain): Promise<void> {
        const st = this.project.prompts[domain];
        if (st.generating) {
            this.aborts.get(domain)?.abort();
            this.aborts.delete(domain);
            st.generating = false;
            st.status = "Cancelled.";
            Entropy.setFrameThrottle?.(0);
            return;
        }
        const raw = st.prompt.trim();
        if (!raw) {
            st.status = "Enter a prompt first.";
            return;
        }
        const opening = this.buildOpening(domain, raw);
        const ctrl = new AbortController();
        this.aborts.set(domain, ctrl);
        st.generating = true;
        st.status = "Generating with Yumon AI…";
        st.gherkin = opening;
        Entropy.setFrameThrottle?.(100);

        try {
            const res = await runStudioStream({
                specialist: this.specialistFor(domain),
                text: opening,
                maxTokens: 450,
                temperature: TEMP_PRESETS[st.tempIndex] ?? 0,
                signal: ctrl.signal,
                onTokenText: (gen) => { st.gherkin = opening + gen; },
            });
            const full = opening + res.text;
            st.gherkin = full;
            this.applyDomainGherkin(domain, full, raw);
            st.status = `Done (${res.tokens ?? "?"} tokens, ${Math.round(res.msPerToken ?? 0)} ms/tok)`;
        } catch (e: any) {
            if (e?.name !== "AbortError") {
                st.status = `Error: ${e?.message ?? String(e)}`;
            }
        } finally {
            if (this.aborts.get(domain) === ctrl) this.aborts.delete(domain);
            st.generating = false;
            Entropy.setFrameThrottle?.(0);
        }
    }

    private handleDotClick(dot: DotRef, role: "from" | "to"): void {
        if (role === "from") {
            if (this.pendingDot && this.pendingDot.domain === dot.domain && this.pendingDot.itemId === dot.itemId) {
                this.pendingDot = null;
            } else {
                this.pendingDot = dot;
            }
            return;
        }
        if (!this.pendingDot) return;
        if (this.pendingDot.domain === dot.domain && this.pendingDot.itemId === dot.itemId) return;
        const exists = this.project.connections.some(
            c => c.from.domain === this.pendingDot!.domain && c.from.itemId === this.pendingDot!.itemId &&
                 c.to.domain === dot.domain && c.to.itemId === dot.itemId,
        );
        if (!exists) {
            this.project.connections.push({
                id: `conn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                from: this.pendingDot,
                to: dot,
                auto: false,
            });
            saveProject(this.project);
        }
        this.pendingDot = null;
    }

    private renderPromptSection(winId: string, domain: DotDomain, placeholder: string, btnLabel: string): void {
        const st = this.project.prompts[domain];
        W.horizontal(winId, () => {
            W.textInput(winId, {
                id: `prompt-inp-${domain}`,
                label: Icons.get("sparkle"),
                value: st.prompt,
                placeholder,
                onChange: v => { st.prompt = v; },
                onSubmit: () => { void this.runDomainPrompt(domain); },
            });
            W.button(winId, {
                id: `prompt-go-${domain}`,
                text: Icons.label("sparkle", st.generating ? "Stop" : btnLabel),
                accent: ACCENT,
                onClick: () => { void this.runDomainPrompt(domain); },
            });
        });
        W.horizontal(winId, () => {
            W.label(winId, { text: "Temp", color: DIM });
            W.segmented(winId, {
                id: `prompt-temp-${domain}`,
                options: TEMP_PRESETS.map(t => `${t}`),
                selectedIndex: st.tempIndex,
                onChange: v => { st.tempIndex = Number(v); },
            });
            if (st.gherkin && !st.generating) {
                W.button(winId, {
                    id: `prompt-reapply-${domain}`,
                    text: "Re-apply",
                    onClick: () => this.applyDomainGherkin(domain, st.gherkin, st.prompt),
                });
            }
        });
        if (st.status) W.label(winId, { text: st.status, color: DIM, wrap: true });
        if (st.gherkin) {
            W.collapsingHeader(winId, "Gherkin Spec", () => {
                W.label(winId, { text: st.gherkin, monospace: true, wrap: true, color: DIM });
            }, `gherkin-spec-${domain}`, false);
        }
    }

    private renderConnectionsBar(winId: string, filterDomain?: DotDomain): void {
        if (this.pendingDot) {
            W.card(winId, { id: "pending-dot-banner", padding: 8, radius: 8 }, () => {
                W.horizontal(winId, () => {
                    W.label(winId, { text: `Wiring from: ${this.pendingDot!.label} → click an "In" dot`, color: GREEN, wrap: true });
                    W.button(winId, { id: "cancel-dot-wire", text: "Cancel", onClick: () => { this.pendingDot = null; } });
                });
            });
        }
        const conns = filterDomain
            ? this.project.connections.filter(c => c.from.domain === filterDomain || c.to.domain === filterDomain)
            : this.project.connections;
        W.collapsingHeader(winId, `Connected Dots (${conns.length})`, () => {
            if (!conns.length) {
                W.label(winId, { text: "No connections yet. Click an Out dot, then an In dot.", color: DIM, wrap: true });
            } else {
                for (const c of conns) {
                    W.horizontal(winId, () => {
                        W.label(winId, { text: `${c.from.label} → ${c.to.label}`, wrap: true, color: c.auto ? DIM : GREEN });
                        W.button(winId, {
                            id: `del-conn-${c.id}`,
                            text: "×",
                            frame: false,
                            onClick: () => {
                                this.project.connections = this.project.connections.filter(x => x.id !== c.id);
                                saveProject(this.project);
                            },
                        });
                    });
                }
            }
            W.button(winId, {
                id: `rewire-auto-${filterDomain ?? "all"}`,
                text: "Auto-Wire Matching Gherkin Dots",
                onClick: () => { autoConnectDots(this.project); saveProject(this.project); },
            });
        }, `conn-list-${filterDomain ?? "all"}`, false);
    }

    // --- Tab Renderers ---------------------------------------------------------------------------

    render(winId: string): void {
        // Tab bar at top of docked sidebar
        W.customDiv(winId, {
            id: "sidebar-tab-bar",
            className: "m-tab-bar",
            render: (el) => {
                for (const t of TABS) {
                    let btn = el.querySelector(`[data-tab="${t.id}"]`) as HTMLButtonElement | null;
                    if (!btn) {
                        btn = document.createElement("button");
                        btn.type = "button";
                        btn.dataset.tab = t.id;
                        btn.className = "m-tab-btn";
                        btn.textContent = t.label;
                        btn.onclick = () => {
                            this.project.activeTab = t.id;
                            saveProject(this.project);
                        };
                        el.appendChild(btn);
                    }
                    btn.classList.toggle("active", this.project.activeTab === t.id);
                }
            },
        });

        switch (this.project.activeTab) {
            case "scene_gen":
                this.renderSceneGenTab(winId);
                break;
            case "map_plan":
                this.renderMapPlanTab(winId);
                break;
            case "bg_sound":
                this.renderBgSoundTab(winId);
                break;
            case "game_3d":
                this.renderGameLogicTab(winId);
                break;
            case "hud_menu":
                this.renderHudMenuTab(winId);
                break;
            case "storyboard":
                this.renderStoryboardTab(winId);
                break;
            case "properties":
                this.renderPropertiesTab(winId);
                break;
            case "settings":
                this.renderSettingsTab(winId);
                break;
        }
    }

    private renderSceneGenTab(winId: string): void {
        W.label(winId, { text: "Scene Generation", bold: true, fontSize: 14 });
        this.renderPromptSection(winId, "scene_gen", "Describe a 3D scene (e.g. a cozy sidewalk cafe)…", "Generate");

        W.card(winId, { id: "scene-gen-placement", padding: 8, radius: 8 }, () => {
            W.label(winId, { text: "World Placement", bold: true });
            W.checkbox(winId, {
                id: "sg-in-front",
                label: "Place in front of camera",
                value: this.project.settings.placeInFrontOfCamera,
                onChange: v => { this.project.settings.placeInFrontOfCamera = v; saveProject(this.project); },
            });
            W.checkbox(winId, {
                id: "sg-on-terrain",
                label: "Place on top of terrain heights",
                value: this.project.settings.snapToTerrain,
                onChange: v => { this.project.settings.snapToTerrain = v; saveProject(this.project); },
            });
        });

        W.separator(winId);
        W.label(winId, { text: `Generated Scenes (${this.project.generatedScenes.length})`, bold: true });
        if (!this.project.generatedScenes.length) {
            W.label(winId, { text: "No generated scenes yet. Prompt one above or from a Map Plan POI.", color: DIM, wrap: true });
            return;
        }
        for (const sc of this.project.generatedScenes) {
            W.card(winId, { id: `sg-card-${sc.id}`, padding: 8, radius: 8 }, () => {
                W.label(winId, { text: sc.title, bold: true });
                W.label(winId, { text: `${sc.objectCount} objects · "${sc.prompt}"`, color: DIM, wrap: true });
                W.horizontal(winId, () => {
                    W.button(winId, {
                        id: `sg-add-${sc.id}`,
                        text: Icons.label("plus", "Add to World"),
                        accent: ACCENT,
                        onClick: () => this.cb.applyGeneratedScene(sc.gherkin, {
                            append: true,
                            inFrontOfCamera: this.project.settings.placeInFrontOfCamera,
                            onTerrain: this.project.settings.snapToTerrain,
                        }),
                    });
                    W.button(winId, {
                        id: `sg-replace-${sc.id}`,
                        text: "Replace",
                        onClick: () => this.cb.applyGeneratedScene(sc.gherkin, {
                            append: false,
                            inFrontOfCamera: this.project.settings.placeInFrontOfCamera,
                            onTerrain: this.project.settings.snapToTerrain,
                        }),
                    });
                });
            });
        }
    }

    private renderMapPlanTab(winId: string): void {
        const map = this.project.mapPlan;
        W.label(winId, { text: `Map Plan — ${map.title}`, bold: true, fontSize: 14 });
        this.renderPromptSection(winId, "map_plan", "Describe a world map (e.g. volcanic archipelago)…", "Plan Map");

        W.customCanvas(winId, {
            id: "map-plan-canvas",
            width: 356,
            height: 230,
            draw: (canvas) => renderMapCanvas(canvas, map, this.mapState, () => {
                this.cb.onTerrainChanged();
                saveProject(this.project);
            }),
        });

        W.collapsingHeader(winId, "Terrain & Atmosphere", () => {
            W.dropdown(winId, {
                id: "map-biome",
                label: "Biome",
                options: BIOMES,
                selectedIndex: Math.max(0, BIOMES.indexOf(map.biome.toLowerCase())),
                onChange: i => { map.biome = BIOMES[i]; this.cb.onTerrainChanged(); saveProject(this.project); },
            });
            W.dropdown(winId, {
                id: "map-layout",
                label: "Layout",
                options: LAYOUTS,
                selectedIndex: Math.max(0, LAYOUTS.indexOf(map.layout.toLowerCase())),
                onChange: i => { map.layout = LAYOUTS[i]; this.cb.onTerrainChanged(); saveProject(this.project); },
            });
            W.dropdown(winId, {
                id: "map-relief",
                label: "Relief",
                options: RELIEFS,
                selectedIndex: Math.max(0, RELIEFS.indexOf(map.relief.toLowerCase())),
                onChange: i => { map.relief = RELIEFS[i]; this.cb.onTerrainChanged(); saveProject(this.project); },
            });
            W.dropdown(winId, {
                id: "map-slope",
                label: "Slope",
                options: SLOPES,
                selectedIndex: Math.max(0, SLOPES.indexOf(map.slope.toLowerCase())),
                onChange: i => { map.slope = SLOPES[i]; this.cb.onTerrainChanged(); saveProject(this.project); },
            });
            W.dropdown(winId, {
                id: "map-water",
                label: "Water",
                options: WATERS,
                selectedIndex: Math.max(0, WATERS.indexOf(map.waterType.toLowerCase())),
                onChange: i => { map.waterType = WATERS[i]; this.cb.onTerrainChanged(); saveProject(this.project); },
            });
        }, "map-terrain-hdr", true);

        const selPoi = map.pois.find(p => p.id === this.mapState.selectedPoiId);
        if (selPoi) {
            W.card(winId, { id: "map-poi-inspector", padding: 8, radius: 8 }, () => {
                W.label(winId, { text: `POI: ${selPoi.name}`, bold: true });
                W.label(winId, { text: `${selPoi.poiType} · ${selPoi.region} · ${selPoi.visibility}`, color: DIM, wrap: true });
                W.horizontal(winId, () => {
                    W.button(winId, {
                        id: "map-poi-gen-scene",
                        text: Icons.label("sparkle", `Generate "${selPoi.sceneArchetype}"`),
                        accent: ACCENT,
                        onClick: () => {
                            this.project.prompts.scene_gen.prompt = `${selPoi.sceneArchetype} at ${selPoi.name}`;
                            this.project.activeTab = "scene_gen";
                            saveProject(this.project);
                        },
                    });
                    W.button(winId, {
                        id: "map-poi-dot",
                        text: "Out Dot",
                        onClick: () => this.handleDotClick({ domain: "map_plan", itemId: selPoi.id, label: `POI: ${selPoi.name}` }, "from"),
                    });
                });
            });
        }

        const selReg = map.regions.find(r => r.id === this.mapState.selectedRegionId);
        if (selReg) {
            W.card(winId, { id: "map-reg-inspector", padding: 8, radius: 8 }, () => {
                W.label(winId, { text: `Region: ${selReg.name}`, bold: true });
                W.label(winId, { text: `${selReg.regionType} · ${selReg.elevation} · ${selReg.cover}`, color: DIM, wrap: true });
            });
        }
    }

    private renderBgSoundTab(winId: string): void {
        const snd = this.project.bgSound;
        W.label(winId, { text: `BG Sound — ${snd.title}`, bold: true, fontSize: 14 });
        this.renderPromptSection(winId, "bg_sound", "Describe soundtrack (e.g. brooding stealth synth)…", "Compose");

        W.horizontal(winId, () => {
            W.button(winId, {
                id: "sound-play-btn",
                text: this.soundEngine.playing ? "Stop Preview" : "Play Preview",
                accent: ACCENT,
                onClick: () => this.soundEngine.toggle(snd, this.project.settings.masterVolume, () => {}),
            });
            W.label(winId, { text: `${snd.bpm} BPM · ${snd.root.toUpperCase()} ${snd.scale} · ${snd.meter}`, color: DIM });
        });

        W.customCanvas(winId, {
            id: "sound-piano-roll",
            width: 356,
            height: 180,
            draw: (canvas) => renderPianoRollCanvas(
                canvas,
                snd,
                this.soundEngine.currentStep,
                this.soundEngine.playing,
                () => saveProject(this.project),
            ),
        });

        if (snd.synths[0]) {
            const syn = snd.synths[0];
            W.card(winId, { id: "sound-synth-card", padding: 8, radius: 8 }, () => {
                W.label(winId, { text: `Synth: ${syn.name}`, bold: true });
                W.label(winId, { text: `${syn.waveform} (${syn.detune}) · ${syn.filterType} ${syn.cutoff} · LFO ${syn.lfoRate}`, color: DIM, wrap: true });
            });
        }

        W.label(winId, { text: "Adaptive Mix Rules", bold: true });
        for (const r of snd.adaptive) {
            W.card(winId, { id: `sound-adapt-${r.id}`, padding: 7, radius: 8 }, () => {
                W.horizontal(winId, () => {
                    W.label(winId, { text: `On "${r.gameState}": ${r.action} ${r.layerName}`, wrap: true });
                    W.button(winId, {
                        id: `sound-in-${r.id}`,
                        text: this.pendingDot ? "Connect In" : "In",
                        onClick: () => this.handleDotClick({ domain: "bg_sound", itemId: r.id, label: `Adapt: ${r.gameState}` }, "to"),
                    });
                });
            });
        }
        this.renderConnectionsBar(winId, "bg_sound");
    }

    private renderGameLogicTab(winId: string): void {
        const g = this.project.game3d;
        W.label(winId, { text: `3D Game Logic — ${g.title}`, bold: true, fontSize: 14 });
        this.renderPromptSection(winId, "game_3d", "Describe 3D AI / combat / stealth logic…", "Generate Logic");

        W.label(winId, { text: `${g.cameraMode} · ${g.navMode} · ${g.actors.length} actors`, color: DIM });

        W.customCanvas(winId, {
            id: "logic-node-graph",
            width: 420,
            height: 290,
            draw: (canvas) => renderLogicGraphCanvas(
                canvas,
                g,
                this.logicState,
                (dot) => this.handleDotClick(dot, "from"),
                () => saveProject(this.project),
            ),
        });

        const sel = g.nodes.find(n => n.id === this.logicState.selectedNodeId);
        if (sel) {
            W.card(winId, { id: "logic-node-inspector", padding: 8, radius: 8 }, () => {
                W.label(winId, { text: sel.title, bold: true });
                if (sel.trigger) W.label(winId, { text: `When: ${sel.trigger}`, color: DIM, wrap: true });
                for (const a of sel.actions) W.label(winId, { text: `• ${a}`, wrap: true });
                for (const s of sel.systemUpdates) {
                    W.label(winId, { text: `Emit: ${s.eventName} (${s.systemVar})`, color: GREEN });
                }
                W.button(winId, {
                    id: "logic-node-wire-out",
                    text: "Wire Out Dot → HUD / Sound / Storyboard",
                    accent: ACCENT,
                    onClick: () => this.handleDotClick({
                        domain: "game_3d",
                        itemId: sel.id,
                        label: sel.systemUpdates[0]?.eventName ? `${sel.title} (${sel.systemUpdates[0].eventName})` : sel.title,
                    }, "from"),
                });
            });
        }
        this.renderConnectionsBar(winId, "game_3d");
    }

    private renderHudMenuTab(winId: string): void {
        const hud = this.project.hudMenu;
        W.label(winId, { text: `HUD & Menu — ${hud.title}`, bold: true, fontSize: 14 });
        this.renderPromptSection(winId, "hud_menu", "Describe HUD widgets & menus…", "Design HUD");

        W.horizontal(winId, () => {
            W.checkbox(winId, {
                id: "hud-show-menu",
                label: "Preview Menu Overlay",
                value: this.showMenuInHud,
                onChange: v => { this.showMenuInHud = v; },
            });
            W.label(winId, { text: `${hud.uiStyle}`, color: DIM });
        });

        W.customDiv(winId, {
            id: "hud-konva-stage",
            className: "m-konva-wrap",
            render: (el) => this.hudKonva.render(el, hud, this.showMenuInHud),
        });

        W.label(winId, { text: `Widgets (${hud.widgets.length})`, bold: true });
        for (const w of hud.widgets) {
            W.card(winId, { id: `hud-w-${w.id}`, padding: 6, radius: 8 }, () => {
                W.horizontal(winId, () => {
                    W.label(winId, { text: `${w.name} (${w.anchor})`, wrap: true });
                    W.button(winId, {
                        id: `hud-w-in-${w.id}`,
                        text: this.pendingDot ? "Connect In" : "In",
                        onClick: () => this.handleDotClick({ domain: "hud_menu", itemId: w.id, label: w.name }, "to"),
                    });
                });
            });
        }
        this.renderConnectionsBar(winId, "hud_menu");
    }

    private renderStoryboardTab(winId: string): void {
        const sb = this.project.storyboard;
        W.label(winId, { text: `Storyboard — ${sb.title}`, bold: true, fontSize: 14 });
        this.renderPromptSection(winId, "storyboard", "Describe mission beats or cutscene…", "Storyboard");

        W.label(winId, { text: `${sb.tone} · ${sb.setting} · ${sb.cameraStyle}`, color: DIM, wrap: true });

        W.customDiv(winId, {
            id: "storyboard-beat-grid-wrap",
            render: (el) => {
                const sig = JSON.stringify({ beats: sb.beats, conns: this.project.connections, pending: this.pendingDot, sel: this.storyState.selectedBeatId });
                if (sig === this.lastStorySig) return;
                this.lastStorySig = sig;
                renderStoryboardGrid(
                    el,
                    sb,
                    this.project.connections,
                    this.pendingDot,
                    this.storyState,
                    (dot, role) => this.handleDotClick(dot, role),
                    (beat) => { this.storyState.selectedBeatId = beat.id; },
                );
            },
        });

        const sel = sb.beats.find(b => b.id === this.storyState.selectedBeatId);
        if (sel) {
            W.card(winId, { id: "story-beat-inspector", padding: 8, radius: 8 }, () => {
                W.label(winId, { text: `Beat ${sel.indexLabel}: ${sel.title}`, bold: true });
                if (sel.focus) W.label(winId, { text: `Focus: ${sel.focus}`, wrap: true });
                if (sel.vfx || sel.audioCue) W.label(winId, { text: `FX: ${sel.vfx} + ${sel.audioCue}`, color: DIM, wrap: true });
                if (sel.promptType) W.label(winId, { text: `Display: ${sel.promptType} (${sel.objective})`, color: GREEN, wrap: true });
            });
        }

        this.renderConnectionsBar(winId, "storyboard");
    }

    private renderPropertiesTab(winId: string): void {
        if (!this.cb.hasSelectedObject()) {
            W.card(winId, { id: "props-empty-state", padding: 14, radius: 10 }, () => {
                W.label(winId, { text: "No Object Selected", bold: true });
                W.label(winId, {
                    text: "Select an object in the 3D viewport or the Scene list on the left to inspect and edit its transform, material, and procedural parameters.",
                    color: DIM,
                    wrap: true,
                });
            });
            return;
        }
        this.cb.renderSelectedProperties(winId);
    }

    private renderSettingsTab(winId: string): void {
        const s = this.project.settings;
        W.label(winId, { text: "Game Settings", bold: true, fontSize: 14 });
        W.card(winId, { id: "settings-meta-card", padding: 10, radius: 10 }, () => {
            W.label(winId, { text: "Title" });
            W.textInput(winId, {
                id: "gs-title",
                value: s.title,
                placeholder: "Game title…",
                onChange: v => { s.title = v; saveProject(this.project); },
            });
            W.label(winId, { text: "Subtitle / Pitch" });
            W.textInput(winId, {
                id: "gs-subtitle",
                value: s.subtitle,
                placeholder: "Short pitch…",
                onChange: v => { s.subtitle = v; saveProject(this.project); },
            });
            W.label(winId, { text: "Author" });
            W.textInput(winId, {
                id: "gs-author",
                value: s.author,
                placeholder: "Author…",
                onChange: v => { s.author = v; saveProject(this.project); },
            });
            W.label(winId, { text: "Version" });
            W.textInput(winId, {
                id: "gs-version",
                value: s.version,
                placeholder: "0.1.0",
                onChange: v => { s.version = v; saveProject(this.project); },
            });
        });

        W.card(winId, { id: "settings-world-card", padding: 10, radius: 10 }, () => {
            W.label(winId, { text: "World & Audio", bold: true });
            W.slider(winId, {
                id: "gs-master-vol",
                label: "Master Volume",
                value: s.masterVolume,
                min: 0,
                max: 1,
                step: 0.05,
                onChange: v => { s.masterVolume = v; saveProject(this.project); },
            });
            W.dropdown(winId, {
                id: "gs-cam-mode",
                label: "Default Camera",
                options: CAMERAS,
                selectedIndex: Math.max(0, CAMERAS.indexOf(s.defaultCamera)),
                onChange: i => { s.defaultCamera = CAMERAS[i]; saveProject(this.project); },
            });
            W.checkbox(winId, {
                id: "gs-in-front",
                label: "Place generated scenes in front of camera",
                value: s.placeInFrontOfCamera,
                onChange: v => { s.placeInFrontOfCamera = v; saveProject(this.project); },
            });
            W.checkbox(winId, {
                id: "gs-snap-terrain",
                label: "Snap placed scenes to terrain height",
                value: s.snapToTerrain,
                onChange: v => { s.snapToTerrain = v; saveProject(this.project); },
            });
        });

        W.horizontal(winId, () => {
            W.button(winId, {
                id: "gs-export-json",
                text: Icons.label("export", "Export Project JSON"),
                accent: ACCENT,
                onClick: () => {
                    const blob = new Blob([JSON.stringify(this.project, null, 2)], { type: "application/json" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `${(s.title || "mesha-game").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                },
            });
            W.button(winId, {
                id: "gs-export-glb",
                text: "Export GLB",
                onClick: () => this.cb.onExportGlb(),
            });
        });
    }
}
