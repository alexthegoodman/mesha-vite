import type { Game3dData, GameLogicNode } from "../compilers";
import type { DotRef } from "../project";

export interface LogicViewState {
    selectedRuleId: string | null;
}

const W = Entropy.UI.Widget;
const DIM: [number, number, number, number] = [0.66, 0.68, 0.72, 1];
const GREEN: [number, number, number, number] = [0.36, 0.91, 0.73, 1];
const ACCENT: [number, number, number, number] = [0.96, 0.66, 0.38, 1];
const BLUE: [number, number, number, number] = [0.38, 0.65, 0.98, 1];

const KIND_LABEL: Record<GameLogicNode["kind"], string> = {
    ai: "AI",
    mechanic: "Mechanic",
    system: "System",
};

const KIND_COLOR: Record<GameLogicNode["kind"], [number, number, number, number]> = {
    ai: BLUE,
    mechanic: ACCENT,
    system: GREEN,
};

/**
 * Renders 3D Game Logic as structured Actor definitions and When/Then behavior rule cards
 * (replacing the node graph with a scannable, sidebar-friendly rule list).
 */
export function renderLogicRulesView(
    winId: string,
    data: Game3dData,
    state: LogicViewState,
    pendingDot: DotRef | null,
    onSelectDot: (dot: DotRef) => void,
): void {
    if (data.actors.length) {
        W.label(winId, { text: `Actors (${data.actors.length})`, bold: true });
        for (const actor of data.actors) {
            W.card(winId, { id: `logic-actor-${actor.name}`, padding: 8, radius: 8 }, () => {
                W.horizontal(winId, () => {
                    W.label(winId, { text: actor.name, bold: true });
                    W.label(winId, { text: actor.statProfile, color: ACCENT });
                });
                W.label(winId, {
                    text: `Senses: ${actor.senseRange} ${actor.senseType} · Starts in: ${actor.initialState}`,
                    color: DIM,
                    wrap: true,
                });
            });
        }
    }

    W.label(winId, { text: `Behavior Rules (${data.nodes.length})`, bold: true });
    if (!data.nodes.length) {
        W.card(winId, { id: "logic-empty-rules", padding: 10, radius: 8 }, () => {
            W.label(winId, {
                text: "No behavior rules yet. Describe AI, combat, or stealth logic above to generate rules.",
                color: DIM,
                wrap: true,
            });
        });
        return;
    }

    for (const rule of data.nodes) {
        const isPending = pendingDot?.domain === "game_3d" && pendingDot.itemId === rule.id;
        const isSelected = state.selectedRuleId === rule.id;
        const ev = rule.systemUpdates[0]?.eventName;
        const dotLabel = ev ? `${rule.title} (${ev})` : rule.title;

        W.card(winId, { id: `logic-rule-${rule.id}`, padding: 8, radius: 8 }, () => {
            W.horizontal(winId, () => {
                W.label(winId, { text: `[${KIND_LABEL[rule.kind]}]`, bold: true, color: KIND_COLOR[rule.kind] });
                W.label(winId, { text: rule.title, bold: true, wrap: true });
            });

            if (rule.conditions.length) {
                W.label(winId, { text: `Given: ${rule.conditions.join(" · ")}`, color: DIM, wrap: true });
            }
            if (rule.trigger) {
                W.label(winId, { text: `When: ${rule.trigger}`, wrap: true });
            }
            for (const mv of rule.moves) {
                W.label(winId, { text: `Then: ${mv}`, color: DIM, wrap: true });
            }
            for (const act of rule.actions) {
                W.label(winId, { text: `Then: ${act}`, color: DIM, wrap: true });
            }
            if (rule.nextStates.length) {
                W.label(winId, { text: `State → ${rule.nextStates.join(", ")}`, color: ACCENT, wrap: true });
            }
            for (const sys of rule.systemUpdates) {
                W.label(winId, { text: `Emit: ${sys.eventName} (${sys.systemVar})`, color: GREEN, wrap: true });
            }

            W.horizontal(winId, () => {
                W.button(winId, {
                    id: `logic-rule-sel-${rule.id}`,
                    text: isSelected ? "Selected" : "Inspect",
                    selected: isSelected,
                    onClick: () => {
                        state.selectedRuleId = isSelected ? null : rule.id;
                    },
                });
                W.button(winId, {
                    id: `logic-rule-dot-${rule.id}`,
                    text: isPending ? "Wiring…" : "Out Dot →",
                    selected: isPending,
                    accent: isPending ? GREEN : undefined,
                    onClick: () => onSelectDot({
                        domain: "game_3d",
                        itemId: rule.id,
                        label: dotLabel,
                    }),
                });
            });
        });
    }
}
