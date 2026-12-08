import { Icons } from "../../shim/ui";
import {
    MATERIALS,
    MATERIAL_BY_ID,
    PATTERN_OPTIONS,
    type MaterialPreset,
    deleteCustomMaterial,
    isBuiltInMaterial,
    resetMaterial,
    upsertMaterial,
} from "../mesha_materials";
import {
    MAX_POINT_LIGHTS,
    STUDIO_PRESETS,
    type PointLightDef,
} from "../mesha_shader";
import {
    parseBgSoundGherkin,
    parseGame3dGherkin,
    parseHudMenuGherkin,
    parseMapPlanGherkin,
    parseStoryboardGherkin,
} from "./compilers";
import { resolveTerrainMaterial } from "./terrain_materials";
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
import { type LogicViewState, renderLogicRulesView } from "./views/logic_view";
import { type MapCanvasState, renderMapCanvas } from "./views/map_view";
import {
    MATERIAL_CATEGORIES,
    type MaterialsViewState,
    categoryOfMaterial,
    hexToRgb,
    renderMaterialPreviewCanvas,
    rgbToHex,
} from "./views/materials_view";
import { SoundPreviewEngine, renderPianoRollCanvas } from "./views/sound_view";
import { type StoryboardViewState, renderStoryboardGrid } from "./views/storyboard_view";

const W = Entropy.UI.Widget;
const ACCENT: [number, number, number, number] = [0.96, 0.66, 0.38, 1];
const DIM: [number, number, number, number] = [0.66, 0.68, 0.72, 1];
const GREEN: [number, number, number, number] = [0.36, 0.91, 0.73, 1];

const TEMP_PRESETS = [0, 0.3, 0.7];

const TABS: { id: SidebarTabId; label: string }[] = [
    { id: "properties", label: "Properties" },
    { id: "scene_gen", label: "Scene Gen" },
    { id: "map_plan", label: "Map Plan" },
    { id: "materials", label: "Materials" },
    { id: "lighting", label: "Lighting" },
    { id: "bg_sound", label: "BG Sound" },
    { id: "game_3d", label: "Game Logic" },
    { id: "hud_menu", label: "HUD & Menu" },
    { id: "storyboard", label: "Storyboard" },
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
    onMaterialChanged: () => void;
    onLightingChanged: () => void;
    getSelectedMaterialTargets: () => { label: string; currentId: string; assign: (matId: string) => void }[];
    onExportGlb: () => void;
}

export class StudioSidebar {
    public project: GameProject;
    private cb: SidebarCallbacks;
    private aborts = new Map<DotDomain, AbortController>();
    private pendingDot: DotRef | null = null;

    private mapState: MapCanvasState = { selectedPoiId: null, selectedRegionId: null, draggingPoiId: null };
    private logicState: LogicViewState = { selectedRuleId: null };
    private matState: MaterialsViewState = { selectedId: MATERIALS[0]?.id ?? "wood.oak", category: "All", search: "" };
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
            case "materials":
                this.renderMaterialsTab(winId);
                break;
            case "lighting":
                this.renderLightingTab(winId);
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
        const resolved = resolveTerrainMaterial(map);
        W.label(winId, { text: `Map Plan — ${map.title}`, bold: true, fontSize: 14 });
        W.checkbox(winId, {
            id: "map-no-landscape",
            label: "No Landscape",
            value: this.project.settings.noLandscape,
            onChange: v => { this.project.settings.noLandscape = v; this.cb.onTerrainChanged(); saveProject(this.project); },
        });
        W.label(winId, {
            text: `Terrain Material: ${resolved.preset.label} (${resolved.source === "gherkin" ? `from "${map.groundSurface}"` : `${resolved.source} fallback`})`,
            color: GREEN,
            wrap: true,
        });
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

    private renderColorRow(
        winId: string,
        id: string,
        label: string,
        color: [number, number, number],
        onChange: (rgb: [number, number, number]) => void,
    ): void {
        W.customDiv(winId, {
            id,
            className: "m-color-row",
            render: (el) => {
                if (!el.dataset.init) {
                    el.dataset.init = "1";
                    const lbl = document.createElement("span");
                    lbl.className = "m-field-lbl";
                    const right = document.createElement("div");
                    right.className = "m-color-controls";
                    const picker = document.createElement("input");
                    picker.type = "color";
                    picker.className = "m-color-input";
                    const hexLbl = document.createElement("span");
                    hexLbl.className = "m-color-hex";
                    right.append(picker, hexLbl);
                    el.append(lbl, right);
                }
                const lbl = el.firstElementChild as HTMLSpanElement;
                const picker = el.querySelector("input[type='color']") as HTMLInputElement;
                const hexLbl = el.querySelector(".m-color-hex") as HTMLSpanElement;
                lbl.textContent = label;
                const hex = rgbToHex(color);
                if (picker.value.toLowerCase() !== hex.toLowerCase()) picker.value = hex;
                hexLbl.textContent = hex.toUpperCase();
                picker.oninput = () => onChange(hexToRgb(picker.value));
            },
        });
    }

    private saveMaterialPreset(updated: MaterialPreset): void {
        const saved = upsertMaterial(updated);
        const idx = this.project.customMaterials.findIndex(m => m.id === saved.id);
        if (idx >= 0) this.project.customMaterials[idx] = saved;
        else this.project.customMaterials.push(saved);
        saveProject(this.project);
        this.cb.onMaterialChanged();
    }

    private renderMaterialsTab(winId: string): void {
        W.label(winId, { text: "Procedural Materials", bold: true, fontSize: 14 });

        const q = this.matState.search.trim().toLowerCase();
        const filtered = MATERIALS.filter(m => {
            if (this.matState.category !== "All" && categoryOfMaterial(m.id) !== this.matState.category) return false;
            if (q && !m.label.toLowerCase().includes(q) && !m.id.toLowerCase().includes(q)) return false;
            return true;
        });
        const list = filtered.length ? filtered : MATERIALS;
        if (!MATERIAL_BY_ID.has(this.matState.selectedId) && list[0]) {
            this.matState.selectedId = list[0].id;
        }
        const active = MATERIAL_BY_ID.get(this.matState.selectedId) ?? list[0];
        if (!active) return;

        W.horizontal(winId, () => {
            W.dropdown(winId, {
                id: "mat-cat-dd",
                label: "Category",
                options: [...MATERIAL_CATEGORIES],
                selectedIndex: Math.max(0, MATERIAL_CATEGORIES.indexOf(this.matState.category as (typeof MATERIAL_CATEGORIES)[number])),
                onChange: i => {
                    this.matState.category = MATERIAL_CATEGORIES[i] ?? "All";
                    const next = MATERIALS.find(m => this.matState.category === "All" || categoryOfMaterial(m.id) === this.matState.category);
                    if (next) this.matState.selectedId = next.id;
                },
            });
            W.textInput(winId, {
                id: "mat-search",
                label: Icons.get("magnifying-glass"),
                value: this.matState.search,
                placeholder: "Filter materials…",
                onChange: v => { this.matState.search = v; },
            });
        });

        const selectedIdx = Math.max(0, list.findIndex(m => m.id === active.id));
        W.dropdown(winId, {
            id: "mat-preset-dd",
            label: `Material (${list.length})`,
            options: list.map(m => `${m.label} (${m.id})`),
            selectedIndex: selectedIdx,
            onChange: i => {
                const picked = list[i];
                if (picked) this.matState.selectedId = picked.id;
            },
        });

        W.horizontal(winId, () => {
            W.button(winId, {
                id: "mat-new-btn",
                text: Icons.label("plus", "New Custom"),
                accent: ACCENT,
                onClick: () => {
                    const id = `custom.mat_${Date.now().toString(36)}`;
                    const created: MaterialPreset = {
                        ...active,
                        id,
                        label: `${active.label} Custom`,
                        color: [...active.color],
                        ...(active.tint ? { tint: [...active.tint] } : {}),
                    };
                    this.matState.category = "All";
                    this.matState.search = "";
                    this.matState.selectedId = id;
                    this.saveMaterialPreset(created);
                },
            });
            if (isBuiltInMaterial(active.id)) {
                W.button(winId, {
                    id: "mat-reset-btn",
                    text: Icons.label("arrow-counter-clockwise", "Reset"),
                    onClick: () => {
                        const restored = resetMaterial(active.id);
                        if (restored) {
                            this.project.customMaterials = this.project.customMaterials.filter(m => m.id !== active.id);
                            saveProject(this.project);
                            this.cb.onMaterialChanged();
                        }
                    },
                });
            } else {
                W.button(winId, {
                    id: "mat-del-btn",
                    text: Icons.label("trash", "Delete"),
                    onClick: () => {
                        deleteCustomMaterial(active.id);
                        this.project.customMaterials = this.project.customMaterials.filter(m => m.id !== active.id);
                        this.matState.selectedId = MATERIALS[0]?.id ?? "wood.oak";
                        saveProject(this.project);
                        this.cb.onMaterialChanged();
                    },
                });
            }
        });

        W.card(winId, { id: "mat-preview-card", padding: 8, radius: 10 }, () => {
            W.horizontal(winId, () => {
                W.customCanvas(winId, {
                    id: "mat-preview-sphere",
                    width: 132,
                    height: 132,
                    className: "m-mat-canvas",
                    draw: (canvas) => renderMaterialPreviewCanvas(canvas, active),
                });
                W.vertical(winId, () => {
                    W.label(winId, { text: active.label, bold: true });
                    W.label(winId, { text: active.id, monospace: true, color: DIM });
                    W.label(winId, { text: `Pattern: ${active.pattern}`, color: DIM });
                    W.label(winId, { text: `Rough ${active.roughness.toFixed(2)} · Metal ${active.metallic.toFixed(2)}`, color: DIM });
                });
            });
        });

        W.card(winId, { id: "mat-editor-card", padding: 10, radius: 10 }, () => {
            W.textInput(winId, {
                id: "mat-name-inp",
                label: "Name",
                value: active.label,
                placeholder: "Material name…",
                onChange: v => this.saveMaterialPreset({ ...active, label: v }),
            });

            this.renderColorRow(winId, "mat-base-color-row", "Base Color", active.color, rgb => {
                const cur = MATERIAL_BY_ID.get(active.id) ?? active;
                this.saveMaterialPreset({ ...cur, color: rgb });
            });

            const patIdx = Math.max(0, PATTERN_OPTIONS.findIndex(p => p.id === active.pattern));
            W.dropdown(winId, {
                id: "mat-pattern-dd",
                label: "Pattern",
                options: PATTERN_OPTIONS.map(p => p.label),
                selectedIndex: patIdx,
                onChange: i => {
                    const pat = PATTERN_OPTIONS[i]?.id ?? "none";
                    const needsTint = pat === "foliage" || pat === "skin" || pat === "hair";
                    this.saveMaterialPreset({
                        ...active,
                        pattern: pat,
                        ...(needsTint && !active.tint ? { tint: [...active.color] } : {}),
                    });
                },
            });

            W.slider(winId, {
                id: "mat-roughness-sld",
                label: "Roughness",
                value: active.roughness,
                min: 0.02,
                max: 1,
                step: 0.01,
                decimals: 2,
                onChange: v => this.saveMaterialPreset({ ...active, roughness: v }),
            });

            W.slider(winId, {
                id: "mat-metallic-sld",
                label: "Metallic",
                value: active.metallic,
                min: 0,
                max: 1,
                step: 0.01,
                decimals: 2,
                onChange: v => this.saveMaterialPreset({ ...active, metallic: v }),
            });

            const showTint = active.pattern === "foliage" || active.pattern === "skin" || active.pattern === "hair" || Boolean(active.tint);
            if (showTint) {
                this.renderColorRow(winId, "mat-tint-color-row", "Secondary Tint", active.tint ?? active.color, rgb => {
                    const cur = MATERIAL_BY_ID.get(active.id) ?? active;
                    this.saveMaterialPreset({ ...cur, tint: rgb });
                });
            }
        });

        W.collapsingHeader(winId, "Glass & Transparency", () => {
            W.slider(winId, {
                id: "mat-trans-sld",
                label: "Transmission",
                value: active.transmission ?? 0,
                min: 0,
                max: 1,
                step: 0.01,
                decimals: 2,
                onChange: v => this.saveMaterialPreset({ ...active, transmission: v > 0 ? v : undefined }),
            });
            W.slider(winId, {
                id: "mat-clear-sld",
                label: "See-Through (Clear)",
                value: active.clear ?? 0,
                min: 0,
                max: 0.95,
                step: 0.01,
                decimals: 2,
                onChange: v => this.saveMaterialPreset({ ...active, clear: v > 0 ? v : undefined }),
            });
        }, "mat-glass-hdr", Boolean(active.transmission || active.clear));

        const targets = this.cb.getSelectedMaterialTargets();
        if (targets.length) {
            W.card(winId, { id: "mat-apply-card", padding: 8, radius: 8 }, () => {
                W.label(winId, { text: "Apply to Selected Object", bold: true });
                for (const t of targets) {
                    const isSame = t.currentId === active.id;
                    W.horizontal(winId, () => {
                        W.label(winId, { text: `${t.label}: ${MATERIAL_BY_ID.get(t.currentId)?.label ?? t.currentId}`, color: DIM, wrap: true });
                        W.button(winId, {
                            id: `mat-apply-${t.label}`,
                            text: isSame ? "Assigned" : "Apply",
                            selected: isSame,
                            accent: isSame ? undefined : ACCENT,
                            onClick: () => t.assign(active.id),
                        });
                    });
                }
            });
        }
    }

    private applyLighting(): void {
        saveProject(this.project);
        this.cb.onLightingChanged();
    }

    private renderLightingTab(winId: string): void {
        const lt = this.project.lighting;
        const st = lt.studio;
        W.label(winId, { text: "Scene Lighting & Point Lights", bold: true, fontSize: 14 });

        W.card(winId, { id: "light-preset-card", padding: 8, radius: 10 }, () => {
            const pIdx = Math.max(0, STUDIO_PRESETS.findIndex(p => p.id === lt.presetId));
            W.horizontal(winId, () => {
                W.dropdown(winId, {
                    id: "light-preset-dd",
                    label: "Preset",
                    options: STUDIO_PRESETS.map(p => p.label),
                    selectedIndex: pIdx,
                    onChange: i => {
                        const preset = STUDIO_PRESETS[i];
                        if (!preset) return;
                        lt.presetId = preset.id;
                        lt.studio = {
                            ...preset,
                            keyDir: [...preset.keyDir],
                            keyColor: [...preset.keyColor],
                            fillDir: [...preset.fillDir],
                            skyTop: [...preset.skyTop],
                            skyHorizon: [...preset.skyHorizon],
                            ground: [...preset.ground],
                        };
                        this.applyLighting();
                    },
                });
                W.button(winId, {
                    id: "light-preset-reset",
                    text: Icons.label("arrow-counter-clockwise", "Reset"),
                    onClick: () => {
                        const preset = STUDIO_PRESETS.find(p => p.id === lt.presetId) ?? STUDIO_PRESETS[0];
                        lt.studio = {
                            ...preset,
                            keyDir: [...preset.keyDir],
                            keyColor: [...preset.keyColor],
                            fillDir: [...preset.fillDir],
                            skyTop: [...preset.skyTop],
                            skyHorizon: [...preset.skyHorizon],
                            ground: [...preset.ground],
                        };
                        this.applyLighting();
                    },
                });
            });
        });

        W.collapsingHeader(winId, "Key Light & Atmosphere", () => {
            const kLen = Math.hypot(st.keyDir[0], st.keyDir[1], st.keyDir[2]) || 1;
            const kx = st.keyDir[0] / kLen, ky = st.keyDir[1] / kLen, kz = st.keyDir[2] / kLen;
            const azDeg = Math.round((Math.atan2(kx, kz) * 180) / Math.PI);
            const elDeg = Math.round((Math.asin(Math.max(-1, Math.min(1, ky))) * 180) / Math.PI);
            const setAngles = (az: number, el: number) => {
                const ar = (az * Math.PI) / 180;
                const er = (el * Math.PI) / 180;
                const ce = Math.cos(er);
                st.keyDir = [Math.sin(ar) * ce, Math.sin(er), Math.cos(ar) * ce];
                this.applyLighting();
            };

            W.slider(winId, {
                id: "light-key-az",
                label: "Sun Azimuth",
                value: azDeg,
                min: -180,
                max: 180,
                step: 1,
                decimals: 0,
                unit: "°",
                onChange: v => setAngles(v, elDeg),
            });
            W.slider(winId, {
                id: "light-key-el",
                label: "Sun Elevation",
                value: Math.max(5, Math.min(89, elDeg)),
                min: 5,
                max: 89,
                step: 1,
                decimals: 0,
                unit: "°",
                onChange: v => setAngles(azDeg, v),
            });
            this.renderColorRow(winId, "light-key-col", "Key Color", st.keyColor, rgb => {
                st.keyColor = rgb;
                this.applyLighting();
            });
            W.slider(winId, {
                id: "light-key-int",
                label: "Key Intensity",
                value: st.keyIntensity,
                min: 0,
                max: 5,
                step: 0.05,
                onChange: v => { st.keyIntensity = v; this.applyLighting(); },
            });
            W.slider(winId, {
                id: "light-fill-int",
                label: "Fill Intensity",
                value: st.fillIntensity,
                min: 0,
                max: 2,
                step: 0.05,
                onChange: v => { st.fillIntensity = v; this.applyLighting(); },
            });
            W.slider(winId, {
                id: "light-exposure",
                label: "Exposure",
                value: st.exposure,
                min: 0.3,
                max: 2.5,
                step: 0.05,
                onChange: v => { st.exposure = v; this.applyLighting(); },
            });
            this.renderColorRow(winId, "light-sky-top", "Sky Zenith", st.skyTop, rgb => {
                st.skyTop = rgb;
                this.applyLighting();
            });
            this.renderColorRow(winId, "light-sky-hor", "Sky Horizon", st.skyHorizon, rgb => {
                st.skyHorizon = rgb;
                this.applyLighting();
            });
            this.renderColorRow(winId, "light-ground-col", "Ground Bounce", st.ground, rgb => {
                st.ground = rgb;
                this.applyLighting();
            });
        }, "light-atmo-hdr", true);

        W.horizontal(winId, () => {
            W.label(winId, { text: `Point Lights (${lt.pointLights.length}/${MAX_POINT_LIGHTS})`, bold: true });
            W.button(winId, {
                id: "light-add-point",
                text: Icons.label("plus", "Add Point Light"),
                accent: ACCENT,
                disabled: lt.pointLights.length >= MAX_POINT_LIGHTS,
                onClick: () => {
                    if (lt.pointLights.length >= MAX_POINT_LIGHTS) return;
                    const idx = lt.pointLights.length + 1;
                    const pl: PointLightDef = {
                        id: `pl_${Date.now().toString(36)}`,
                        name: `Point Light ${idx}`,
                        enabled: true,
                        position: [idx % 2 === 0 ? -2.2 : 2.2, 2.2, 1.5],
                        color: idx === 1 ? [1, 0.78, 0.48] : idx === 2 ? [0.42, 0.85, 1] : [1, 0.55, 0.8],
                        intensity: 4.5,
                        range: 14,
                    };
                    lt.pointLights.push(pl);
                    this.applyLighting();
                },
            });
        });

        if (!lt.pointLights.length) {
            W.card(winId, { id: "light-points-empty", padding: 10, radius: 8 }, () => {
                W.label(winId, {
                    text: "No point lights yet. Add up to 4 real-time point lights to illuminate objects and terrain.",
                    color: DIM,
                    wrap: true,
                });
            });
            return;
        }

        for (const pl of lt.pointLights) {
            W.card(winId, { id: `light-pl-${pl.id}`, padding: 8, radius: 10 }, () => {
                W.horizontal(winId, () => {
                    W.checkbox(winId, {
                        id: `pl-en-${pl.id}`,
                        label: pl.name,
                        value: pl.enabled,
                        onChange: v => { pl.enabled = v; this.applyLighting(); },
                    });
                    W.button(winId, {
                        id: `pl-del-${pl.id}`,
                        text: "×",
                        frame: false,
                        onClick: () => {
                            lt.pointLights = lt.pointLights.filter(x => x.id !== pl.id);
                            this.applyLighting();
                        },
                    });
                });
                this.renderColorRow(winId, `pl-col-${pl.id}`, "Color", pl.color, rgb => {
                    pl.color = rgb;
                    this.applyLighting();
                });
                W.slider(winId, {
                    id: `pl-int-${pl.id}`,
                    label: "Intensity",
                    value: pl.intensity,
                    min: 0,
                    max: 15,
                    step: 0.1,
                    onChange: v => { pl.intensity = v; this.applyLighting(); },
                });
                W.slider(winId, {
                    id: `pl-rng-${pl.id}`,
                    label: "Range",
                    value: pl.range,
                    min: 1,
                    max: 40,
                    step: 0.5,
                    unit: "m",
                    onChange: v => { pl.range = v; this.applyLighting(); },
                });
                W.slider(winId, {
                    id: `pl-x-${pl.id}`,
                    label: "Pos X",
                    value: pl.position[0],
                    min: -30,
                    max: 30,
                    step: 0.2,
                    unit: "m",
                    onChange: v => { pl.position[0] = v; this.applyLighting(); },
                });
                W.slider(winId, {
                    id: `pl-y-${pl.id}`,
                    label: "Pos Y",
                    value: pl.position[1],
                    min: -5,
                    max: 25,
                    step: 0.2,
                    unit: "m",
                    onChange: v => { pl.position[1] = v; this.applyLighting(); },
                });
                W.slider(winId, {
                    id: `pl-z-${pl.id}`,
                    label: "Pos Z",
                    value: pl.position[2],
                    min: -30,
                    max: 30,
                    step: 0.2,
                    unit: "m",
                    onChange: v => { pl.position[2] = v; this.applyLighting(); },
                });
            });
        }
    }

    private renderGameLogicTab(winId: string): void {
        const g = this.project.game3d;
        W.label(winId, { text: `3D Game Logic — ${g.title}`, bold: true, fontSize: 14 });
        this.renderPromptSection(winId, "game_3d", "Describe 3D AI / combat / stealth logic…", "Generate Logic");

        W.label(winId, { text: `${g.cameraMode} · ${g.navMode} · ${g.actors.length} actors`, color: DIM });

        renderLogicRulesView(
            winId,
            g,
            this.logicState,
            this.pendingDot,
            (dot) => this.handleDotClick(dot, "from"),
        );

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
            W.checkbox(winId, {
                id: "gs-no-landscape",
                label: "No Landscape",
                value: s.noLandscape,
                onChange: v => { s.noLandscape = v; this.cb.onTerrainChanged(); saveProject(this.project); },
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
