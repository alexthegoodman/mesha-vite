import type { ScaffoldModuleDef } from "../../types";

export const SYSTEM_MODULES: ScaffoldModuleDef[] = [
    {
        id: "inventory",
        category: "Game Systems",
        description: "Slot-based item inventory with stacking, active selection, and add/remove.",
        dependencies: [],
        publicApi: [
            "createInventory(capacity?)",
            "Inventory.add(id, label, count?)",
            "Inventory.remove(id, count?)",
            "Inventory.select(index)",
            "Inventory.slots()",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/inventory.ts",
                content: `export interface InventorySlot {
    id: string;
    label: string;
    count: number;
}

export interface Inventory {
    readonly capacity: number;
    readonly activeIndex: number;
    add(id: string, label: string, count?: number): boolean;
    remove(id: string, count?: number): boolean;
    select(index: number): void;
    activeItem(): InventorySlot | null;
    slots(): Array<InventorySlot | null>;
}

export function createInventory(capacity = 5): Inventory {
    const items: Array<InventorySlot | null> = Array.from({ length: capacity }, () => null);
    let activeIndex = 0;

    return {
        capacity,
        get activeIndex() {
            return activeIndex;
        },
        add(id, label, count = 1) {
            if (count <= 0) return false;
            const existing = items.find(s => s && s.id === id);
            if (existing) {
                existing.count += count;
                return true;
            }
            const emptyIdx = items.findIndex(s => s === null);
            if (emptyIdx === -1) return false;
            items[emptyIdx] = { id, label, count };
            return true;
        },
        remove(id, count = 1) {
            const idx = items.findIndex(s => s && s.id === id);
            if (idx === -1 || !items[idx] || items[idx]!.count < count) return false;
            items[idx]!.count -= count;
            if (items[idx]!.count <= 0) items[idx] = null;
            return true;
        },
        select(index) {
            if (index >= 0 && index < capacity) activeIndex = index;
        },
        activeItem: () => items[activeIndex],
        slots: () => items.map(s => (s ? { ...s } : null)),
    };
}
`,
            },
        ],
        seams: [
            {
                file: "src/game.ts",
                seam: "imports",
                code: `import { createInventory } from "./modules/inventory";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const inventory = createInventory();`,
            },
        ],
    },
    {
        id: "dialogue-system",
        category: "Game Systems",
        description: "Branching dialogue state runner with minimal DOM overlay.",
        dependencies: [],
        publicApi: [
            "createDialogueSystem(nodes)",
            "DialogueSystem.start(nodeId)",
            "DialogueSystem.choose(index)",
            "DialogueSystem.close()",
            "DialogueSystem.isActive()",
        ],
        uniforms: [],
        files: [
            {
                path: "src/modules/dialogue-system.ts",
                content: `export interface DialogueChoice {
    label: string;
    nextId: string | null;
    onSelect?: () => void;
}

export interface DialogueNode {
    id: string;
    speaker: string;
    text: string;
    choices: DialogueChoice[];
}

export interface DialogueSystem {
    start(nodeId: string): void;
    choose(index: number): void;
    close(): void;
    isActive(): boolean;
    dispose(): void;
}

export function createDialogueSystem(nodes: Record<string, DialogueNode>): DialogueSystem {
    let currentId: string | null = null;

    const panel = document.createElement("div");
    panel.style.cssText =
        "position:fixed;left:50%;bottom:130px;transform:translateX(-50%);width:min(520px,90vw);" +
        "padding:14px 16px;background:rgba(12,16,22,0.92);border:1px solid rgba(255,255,255,0.2);" +
        "border-radius:8px;color:#eef3f8;font:14px/1.5 system-ui,sans-serif;display:none;z-index:9500;";

    const speakerEl = document.createElement("div");
    speakerEl.style.cssText = "font-weight:700;color:#7dd3fc;margin-bottom:4px;";
    const textEl = document.createElement("div");
    textEl.style.cssText = "margin-bottom:10px;";
    const choicesEl = document.createElement("div");
    choicesEl.style.cssText = "display:flex;flex-direction:column;gap:4px;font-size:13px;color:#cbd5e1;";

    panel.append(speakerEl, textEl, choicesEl);
    document.body.appendChild(panel);

    const render = () => {
        if (!currentId || !nodes[currentId]) {
            panel.style.display = "none";
            return;
        }
        const node = nodes[currentId];
        speakerEl.textContent = node.speaker;
        textEl.textContent = node.text;
        choicesEl.replaceChildren();
        node.choices.forEach((c, idx) => {
            const row = document.createElement("div");
            row.textContent = \`[\${idx + 1}] \${c.label}\`;
            choicesEl.appendChild(row);
        });
        panel.style.display = "block";
    };

    return {
        start(nodeId) {
            currentId = nodes[nodeId] ? nodeId : null;
            render();
        },
        choose(index) {
            if (!currentId || !nodes[currentId]) return;
            const choice = nodes[currentId].choices[index];
            if (!choice) return;
            choice.onSelect?.();
            currentId = choice.nextId;
            render();
        },
        close() {
            currentId = null;
            render();
        },
        isActive: () => currentId !== null,
        dispose() {
            panel.remove();
        },
    };
}
`,
            },
        ],
        seams: [
            {
                file: "src/game.ts",
                seam: "imports",
                code: `import { createDialogueSystem } from "./modules/dialogue-system";`,
            },
            {
                file: "src/game.ts",
                seam: "init",
                code: `const dialogue = createDialogueSystem({});`,
            },
            {
                file: "src/game.ts",
                seam: "dispose",
                code: `dialogue.dispose();`,
            },
        ],
    },
];
