export type StudioSpecialistId =
    | "mesha_3d"
    | "map_plan"
    | "bg_sound"
    | "game_3d"
    | "hud_menu"
    | "storyboard";

export interface StreamRunResult {
    text: string;
    tokens?: number;
    msPerToken?: number;
}

export async function runStudioStream(opts: {
    specialist: StudioSpecialistId;
    text: string;
    maxTokens?: number;
    temperature?: number;
    signal?: AbortSignal;
    onTokenText?: (generatedSoFar: string) => void;
}): Promise<StreamRunResult> {
    const res = await fetch("/api/studio/run/stream", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
            specialist: opts.specialist,
            text: opts.text,
            maxTokens: opts.maxTokens ?? 450,
            temperature: opts.temperature ?? 0,
        }),
        signal: opts.signal,
    });
    if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
        throw new Error(err.error ?? `HTTP ${res.status}`);
    }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    let eventName = "";
    let generated = "";
    let tokens: number | undefined;
    let msPerToken: number | undefined;

    while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
            if (line.startsWith("event:")) {
                eventName = line.slice(6).trim();
            } else if (line.startsWith("data:")) {
                const data = JSON.parse(line.slice(5).trim());
                if (eventName === "text") {
                    generated = data.text ?? "";
                    opts.onTokenText?.(generated);
                } else if (eventName === "error") {
                    throw new Error(data.error ?? "Generation failed");
                } else if (eventName === "done") {
                    generated = data.text ?? generated;
                    tokens = data.tokens;
                    msPerToken = data.msPerToken;
                }
            }
        }
    }
    return { text: generated, tokens, msPerToken };
}
