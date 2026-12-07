import type { BgSoundData } from "../compilers";

export class SoundPreviewEngine {
    private ctx: AudioContext | null = null;
    private timer: number | null = null;
    private step = 0;
    public playing = false;
    public currentStep = 0;

    toggle(sound: BgSoundData, masterVolume: number, onStep: () => void): void {
        if (this.playing) {
            this.stop();
            onStep();
            return;
        }
        this.ctx = this.ctx ?? new AudioContext();
        if (this.ctx.state === "suspended") void this.ctx.resume();
        this.playing = true;
        this.step = 0;

        const tick = () => {
            if (!this.playing || !this.ctx) return;
            this.currentStep = this.step % 16;
            const now = this.ctx.currentTime;
            const vol = Math.max(0, Math.min(1, masterVolume)) * 0.22;

            // Play melody notes
            for (const mel of sound.melodies) {
                const midi = mel.steps[this.currentStep];
                if (midi !== null && midi !== undefined) {
                    const freq = 440 * Math.pow(2, (midi - 69) / 12);
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    const wf = (sound.synths[0]?.waveform ?? "triangle").toLowerCase();
                    osc.type = wf.includes("saw") ? "sawtooth" : wf.includes("square") || wf.includes("pulse") ? "square" : wf.includes("sine") ? "sine" : "triangle";
                    osc.frequency.setValueAtTime(freq, now);
                    gain.gain.setValueAtTime(0.001, now);
                    gain.gain.exponentialRampToValueAtTime(Math.max(0.002, vol), now + 0.02);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
                    osc.connect(gain).connect(this.ctx.destination);
                    osc.start(now);
                    osc.stop(now + 0.24);
                }
            }

            // Simple drum synthesis
            if (sound.beats.length > 0) {
                const s = this.currentStep;
                if (s % 4 === 0) {
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.frequency.setValueAtTime(120, now);
                    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
                    gain.gain.setValueAtTime(vol * 1.1, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
                    osc.connect(gain).connect(this.ctx.destination);
                    osc.start(now);
                    osc.stop(now + 0.15);
                }
                if (s % 8 === 4) {
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();
                    osc.type = "triangle";
                    osc.frequency.setValueAtTime(210, now);
                    gain.gain.setValueAtTime(vol * 0.5, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
                    osc.connect(gain).connect(this.ctx.destination);
                    osc.start(now);
                    osc.stop(now + 0.09);
                }
            }

            this.step++;
            onStep();
            const stepMs = (60 / Math.max(40, sound.bpm) / 4) * 1000;
            this.timer = window.setTimeout(tick, stepMs);
        };
        tick();
    }

    stop(): void {
        this.playing = false;
        if (this.timer !== null) {
            clearTimeout(this.timer);
            this.timer = null;
        }
    }
}

export function renderPianoRollCanvas(
    canvas: HTMLCanvasElement,
    sound: BgSoundData,
    playheadStep: number,
    playing: boolean,
    onMutate: () => void,
): void {
    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#101218";
    ctx.fillRect(0, 0, w, h);

    const rows = 12; // 8 melody pitch rows + 3 drum rows + 1 header
    const rowH = h / rows;
    const cols = 16;
    const labelW = 46;
    const colW = (w - labelW) / cols;

    const mel = sound.melodies[0];
    const baseMidi = 60;
    const scaleNotes = [0, 2, 3, 5, 7, 8, 10, 12]; // 8 rows top-to-bottom

    // Grid & labels
    const noteNames = ["C5", "A#4", "G#4", "G4", "F4", "D#4", "D4", "C4", "Kick", "Snare", "Hat"];
    for (let r = 0; r < 11; r++) {
        const y = r * rowH;
        ctx.fillStyle = r >= 8 ? "rgba(255,255,255,0.03)" : r % 2 === 0 ? "rgba(255,255,255,0.02)" : "transparent";
        ctx.fillRect(labelW, y, w - labelW, rowH);
        ctx.strokeStyle = "rgba(255,255,255,0.06)";
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();

        ctx.fillStyle = r >= 8 ? "#9ca3af" : "#6b7280";
        ctx.font = "500 9px monospace";
        ctx.textAlign = "left";
        ctx.fillText(noteNames[r], 4, y + rowH * 0.72);
    }

    for (let c = 0; c <= cols; c++) {
        const x = labelW + c * colW;
        ctx.strokeStyle = c % 4 === 0 ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.05)";
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
    }

    // Active playhead
    if (playing) {
        const px = labelW + (playheadStep % cols) * colW;
        ctx.fillStyle = "rgba(91, 233, 185, 0.16)";
        ctx.fillRect(px, 0, colW, h);
    }

    // Melody notes
    if (mel) {
        for (let c = 0; c < cols; c++) {
            const midi = mel.steps[c];
            if (midi === null || midi === undefined) continue;
            const rel = ((midi - baseMidi) % 12 + 12) % 12;
            let bestRow = 7;
            let bestDiff = 99;
            scaleNotes.forEach((sn, idx) => {
                const d = Math.abs(sn - rel);
                if (d < bestDiff) { bestDiff = d; bestRow = 7 - idx; }
            });
            const x = labelW + c * colW + 2;
            const y = bestRow * rowH + 2;
            ctx.fillStyle = "#5be9b9";
            ctx.beginPath();
            ctx.roundRect(x, y, colW - 4, rowH - 4, 3);
            ctx.fill();
        }
    }

    // Drum pattern preview
    if (sound.beats.length > 0) {
        for (let c = 0; c < cols; c++) {
            if (c % 4 === 0) {
                ctx.fillStyle = "#f5a623";
                ctx.fillRect(labelW + c * colW + 3, 8 * rowH + 3, colW - 6, rowH - 6);
            }
            if (c % 8 === 4) {
                ctx.fillStyle = "#60a5fa";
                ctx.fillRect(labelW + c * colW + 3, 9 * rowH + 3, colW - 6, rowH - 6);
            }
            if (c % 2 === 0) {
                ctx.fillStyle = "#a78bfa";
                ctx.fillRect(labelW + c * colW + 3, 10 * rowH + 3, colW - 6, rowH - 6);
            }
        }
    }

    if (!(canvas as any)._pianoBound) {
        (canvas as any)._pianoBound = true;
        canvas.addEventListener("pointerdown", e => {
            const curSound = (canvas as any)._currentSound as BgSoundData;
            const m = curSound.melodies[0];
            if (!m) return;
            const rect = canvas.getBoundingClientRect();
            const px = ((e.clientX - rect.left) / rect.width) * canvas.width;
            const py = ((e.clientY - rect.top) / rect.height) * canvas.height;
            if (px < labelW) return;
            const col = Math.floor((px - labelW) / colW);
            const row = Math.floor(py / rowH);
            if (col < 0 || col >= cols || row < 0 || row >= 8) return;
            const targetMidi = baseMidi + scaleNotes[7 - row];
            m.steps[col] = m.steps[col] === targetMidi ? null : targetMidi;
            onMutate();
        });
    }
    (canvas as any)._currentSound = sound;
}
