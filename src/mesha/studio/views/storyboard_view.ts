import type { StoryboardBeat, StoryboardData } from "../compilers";
import type { DotConnection, DotRef } from "../project";

export interface StoryboardViewState {
    selectedBeatId: string | null;
}

export function renderStoryboardGrid(
    container: HTMLDivElement,
    data: StoryboardData,
    connections: DotConnection[],
    pendingDot: DotRef | null,
    state: StoryboardViewState,
    onDotClick: (dot: DotRef, role: "from" | "to") => void,
    onSelectBeat: (beat: StoryboardBeat) => void,
): void {
    container.innerHTML = "";
    const grid = document.createElement("div");
    grid.className = "m-beat-grid";

    for (const beat of data.beats) {
        const card = document.createElement("div");
        card.className = `m-beat-card${state.selectedBeatId === beat.id ? " selected" : ""}`;
        card.onclick = () => onSelectBeat(beat);

        const hdr = document.createElement("div");
        hdr.className = "m-beat-hdr";
        const idxSpan = document.createElement("span");
        idxSpan.textContent = `BEAT ${beat.indexLabel.toUpperCase()}`;
        const shotSpan = document.createElement("span");
        shotSpan.textContent = beat.shotType.split(" ")[0];
        hdr.append(idxSpan, shotSpan);

        const title = document.createElement("div");
        title.className = "m-beat-title";
        title.textContent = beat.title;

        const meta = document.createElement("div");
        meta.className = "m-beat-meta";
        const lines: string[] = [];
        if (beat.cue) lines.push(`Cue: ${beat.cue}`);
        if (beat.camMove) lines.push(`Cam: ${beat.camMove}`);
        if (beat.audioCue) lines.push(`SFX: ${beat.audioCue}`);
        if (beat.promptType) lines.push(`HUD: ${beat.promptType}`);
        if (beat.transition) lines.push(`Next: ${beat.transition}`);
        meta.textContent = lines.slice(0, 4).join(" · ");

        const dotRow = document.createElement("div");
        dotRow.className = "m-dot-row";

        const inCount = connections.filter(c => c.to.domain === "storyboard" && c.to.itemId === beat.id).length;
        const outCount = connections.filter(c => c.from.domain === "storyboard" && c.from.itemId === beat.id).length;

        const inBtn = document.createElement("button");
        inBtn.type = "button";
        inBtn.className = `m-dot-btn${pendingDot ? " pending" : ""}`;
        inBtn.innerHTML = `<span class="m-dot-circle in"></span>In${inCount ? ` (${inCount})` : ""}`;
        inBtn.title = pendingDot ? `Connect "${pendingDot.label}" -> Beat ${beat.indexLabel}` : "Target input dot (select a source Out dot first)";
        inBtn.onclick = (e) => {
            e.stopPropagation();
            onDotClick({ domain: "storyboard", itemId: beat.id, label: `Beat ${beat.indexLabel}: ${beat.title}` }, "to");
        };

        const outBtn = document.createElement("button");
        outBtn.type = "button";
        outBtn.className = `m-dot-btn${pendingDot?.domain === "storyboard" && pendingDot.itemId === beat.id ? " pending" : ""}`;
        outBtn.innerHTML = `Out${outCount ? ` (${outCount})` : ""}<span class="m-dot-circle"></span>`;
        outBtn.title = "Start connection from this beat";
        outBtn.onclick = (e) => {
            e.stopPropagation();
            onDotClick({ domain: "storyboard", itemId: beat.id, label: `Beat ${beat.indexLabel}: ${beat.title}` }, "from");
        };

        dotRow.append(inBtn, outBtn);
        card.append(hdr, title, meta, dotRow);
        grid.appendChild(card);
    }

    container.appendChild(grid);
}
