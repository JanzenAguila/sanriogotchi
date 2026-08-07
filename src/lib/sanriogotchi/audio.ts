import { SOUND_MUTE_KEY } from "./constants";
import type { SoundKind } from "./types";

export class AudioController {
  muted = localStorage.getItem(SOUND_MUTE_KEY) === "1";
  private ctx: AudioContext | null = null;
  private unlocked = false;

  unlock(): void {
    if (this.unlocked) return;
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return;
    this.ctx = this.ctx || new AC();
    if (this.ctx.state === "suspended") void this.ctx.resume();
    this.unlocked = true;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    localStorage.setItem(SOUND_MUTE_KEY, muted ? "1" : "0");
  }

  toggle(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.unlock();
      this.play("ui");
    }
    return this.muted;
  }

  private tone(
    freq: number,
    duration = 0.08,
    type: OscillatorType = "sine",
    gain = 0.045,
  ): void {
    if (this.muted || !this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  play(kind: SoundKind): void {
    if (this.muted) return;
    this.unlock();
    if (kind === "feed") {
      this.tone(520, 0.07, "triangle", 0.05);
      window.setTimeout(() => this.tone(720, 0.09, "triangle", 0.04), 70);
    } else if (kind === "win") {
      this.tone(440, 0.08, "sine", 0.05);
      window.setTimeout(() => this.tone(660, 0.1, "sine", 0.05), 90);
      window.setTimeout(() => this.tone(880, 0.12, "sine", 0.04), 180);
    } else if (kind === "lights") {
      this.tone(300, 0.1, "sine", 0.035);
    } else if (kind === "tap") {
      this.tone(640, 0.05, "sine", 0.03);
    } else if (kind === "ui") {
      this.tone(480, 0.04, "sine", 0.025);
    }
  }
}
