import type { Game3dData, GameLogicNode } from "../compilers";
import type { DotRef } from "../project";

export interface LogicGraphState {
    selectedNodeId: string | null;
    draggingNodeId: string | null;
    dragOffX: number;
    dragOffY: number;
}

const KIND_COLOR: Record<GameLogicNode["kind"], string> = {
    ai: "#60a5fa",
    mechanic: "#f5a623",
    system: "#5be9b9",
};

export function renderLogicGraphCanvas(
    canvas: HTMLCanvasElement,
    data: Game3dData,
    state: LogicGraphState,
    onSelectDot: (dot: DotRef) => void,
    onMutate: () => void,
): void {
    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#0f1117";
    ctx.fillRect(0, 0, w, h);

    // Dot grid
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    for (let y = 16; y < h; y += 20) {
        for (let x = 16; x < w; x += 20) {
            ctx.fillRect(x, y, 1.5, 1.5);
        }
    }

    const nodeW = 168;
    const nodeH = 108;

    // Draw links between nodes where nextState matches another node's condition
    for (const src of data.nodes) {
        for (const dst of data.nodes) {
            if (src.id === dst.id) continue;
            const linked = src.nextStates.some(ns => dst.conditions.some(c => c.toLowerCase().includes(ns.toLowerCase())));
            if (!linked) continue;
            const x1 = src.x + nodeW;
            const y1 = src.y + nodeH * 0.5;
            const x2 = dst.x;
            const y2 = dst.y + nodeH * 0.5;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.bezierCurveTo(x1 + 40, y1, x2 - 40, y2, x2, y2);
            ctx.strokeStyle = "rgba(91, 233, 185, 0.55)";
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    }

    // Draw nodes
    for (const node of data.nodes) {
        const selected = state.selectedNodeId === node.id;
        const accent = KIND_COLOR[node.kind];

        ctx.fillStyle = "#191d28";
        ctx.strokeStyle = selected ? "#ffffff" : "rgba(255,255,255,0.14)";
        ctx.lineWidth = selected ? 2 : 1;
        ctx.beginPath();
        ctx.roundRect(node.x, node.y, nodeW, nodeH, 8);
        ctx.fill();
        ctx.stroke();

        // Header strip
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.roundRect(node.x, node.y, nodeW, 22, [8, 8, 0, 0]);
        ctx.fill();

        ctx.fillStyle = "#0b0d12";
        ctx.font = "700 10px Inter, system-ui, sans-serif";
        ctx.textAlign = "left";
        const title = node.title.length > 22 ? node.title.slice(0, 21) + "…" : node.title;
        ctx.fillText(title, node.x + 8, node.y + 14);

        // Body summary
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "500 9px monospace";
        const trig = node.trigger ? `W: ${node.trigger.slice(0, 24)}` : "W: (always)";
        ctx.fillText(trig, node.x + 8, node.y + 38);

        const act = node.actions[0] ?? node.moves[0] ?? "idle";
        ctx.fillStyle = "#94a3b8";
        ctx.fillText(`T: ${act.slice(0, 24)}`, node.x + 8, node.y + 54);

        const stateOut = node.nextStates[0] ? `-> ${node.nextStates[0]}` : "";
        const evOut = node.systemUpdates[0]?.eventName ?? "";
        ctx.fillStyle = "#5be9b9";
        ctx.fillText((evOut || stateOut || "ready").slice(0, 24), node.x + 8, node.y + 72);

        // Input dot (left) & Output dot (right)
        ctx.beginPath();
        ctx.arc(node.x, node.y + nodeH * 0.5, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#64748b";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(node.x + nodeW, node.y + nodeH * 0.5, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.strokeStyle = "#0f1117";
        ctx.lineWidth = 1.5;
        ctx.stroke();
    }

    if (!(canvas as any)._logicBound) {
        (canvas as any)._logicBound = true;
        const coords = (e: PointerEvent): [number, number] => {
            const rect = canvas.getBoundingClientRect();
            return [
                ((e.clientX - rect.left) / rect.width) * canvas.width,
                ((e.clientY - rect.top) / rect.height) * canvas.height,
            ];
        };

        canvas.addEventListener("pointerdown", e => {
            const cur = (canvas as any)._currentLogic as Game3dData;
            const [px, py] = coords(e);
            for (let i = cur.nodes.length - 1; i >= 0; i--) {
                const n = cur.nodes[i];
                // Check output dot click first
                if (Math.hypot(px - (n.x + nodeW), py - (n.y + nodeH * 0.5)) <= 10) {
                    const ev = n.systemUpdates[0]?.eventName;
                    onSelectDot({
                        domain: "game_3d",
                        itemId: n.id,
                        label: ev ? `${n.title} (${ev})` : n.title,
                    });
                    onMutate();
                    return;
                }
                if (px >= n.x && px <= n.x + nodeW && py >= n.y && py <= n.y + nodeH) {
                    state.selectedNodeId = n.id;
                    state.draggingNodeId = n.id;
                    state.dragOffX = px - n.x;
                    state.dragOffY = py - n.y;
                    canvas.setPointerCapture(e.pointerId);
                    onMutate();
                    return;
                }
            }
            state.selectedNodeId = null;
            onMutate();
        });

        canvas.addEventListener("pointermove", e => {
            if (!state.draggingNodeId) return;
            const cur = (canvas as any)._currentLogic as Game3dData;
            const n = cur.nodes.find(x => x.id === state.draggingNodeId);
            if (!n) return;
            const [px, py] = coords(e);
            n.x = Math.max(8, Math.min(canvas.width - nodeW - 8, px - state.dragOffX));
            n.y = Math.max(8, Math.min(canvas.height - nodeH - 8, py - state.dragOffY));
            onMutate();
        });

        canvas.addEventListener("pointerup", () => {
            state.draggingNodeId = null;
        });
    }
    (canvas as any)._currentLogic = data;
}
