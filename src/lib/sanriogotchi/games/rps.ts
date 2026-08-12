import { RPS_ROUNDS, RPS_WIN_HAPPINESS } from "../constants";

export type RpsChoice = "rock" | "paper" | "scissors";

export type RpsUi = {
  status: HTMLElement;
  round: HTMLElement;
  you: HTMLElement;
  foe: HTMLElement;
  controls: HTMLElement;
  again: HTMLButtonElement;
};

const CHOICES: RpsChoice[] = ["rock", "paper", "scissors"];
const ICONS: Record<RpsChoice, string> = {
  rock: "✊",
  paper: "✋",
  scissors: "✌️",
};

function beats(a: RpsChoice, b: RpsChoice): boolean {
  return (
    (a === "rock" && b === "scissors") ||
    (a === "paper" && b === "rock") ||
    (a === "scissors" && b === "paper")
  );
}

export class RpsGame {
  private roundIndex = 0;
  private wins = 0;
  private over = false;
  private resolveTimer = 0;
  private onFinished: ((won: boolean, gain: number) => void) | null = null;

  constructor(private readonly ui: RpsUi) {}

  start(onFinished?: (won: boolean, gain: number) => void): void {
    window.clearTimeout(this.resolveTimer);
    this.onFinished = onFinished ?? null;
    this.roundIndex = 0;
    this.wins = 0;
    this.over = false;
    this.ui.again.hidden = true;
    this.ui.controls.hidden = false;
    this.ui.you.textContent = "❔";
    this.ui.foe.textContent = "❔";
    this.setupRound();
  }

  stop(): void {
    window.clearTimeout(this.resolveTimer);
  }

  play(choice: RpsChoice): void {
    if (this.over) return;
    const foe = CHOICES[Math.floor(Math.random() * CHOICES.length)];
    this.ui.you.textContent = ICONS[choice];
    this.ui.foe.textContent = ICONS[foe];

    for (const btn of this.ui.controls.querySelectorAll("button")) {
      (btn as HTMLButtonElement).disabled = true;
    }

    if (choice === foe) {
      this.ui.status.textContent = "Tie — go again!";
      this.resolveTimer = window.setTimeout(() => {
        if (this.over) return;
        this.setupRound();
      }, 900);
      return;
    }

    if (beats(choice, foe)) {
      this.wins += 1;
      this.ui.status.textContent = "You win the round!";
    } else {
      this.ui.status.textContent = "Pochacco wins the round!";
    }

    this.resolveTimer = window.setTimeout(() => {
      this.roundIndex += 1;
      if (this.roundIndex >= RPS_ROUNDS) {
        this.finish();
        return;
      }
      this.setupRound();
    }, 900);
  }

  private setupRound(): void {
    this.ui.round.textContent = `Round ${this.roundIndex + 1} / ${RPS_ROUNDS}`;
    this.ui.status.textContent = "Rock, paper, or scissors?";
    this.ui.you.textContent = "❔";
    this.ui.foe.textContent = "❔";
    for (const btn of this.ui.controls.querySelectorAll("button")) {
      (btn as HTMLButtonElement).disabled = false;
    }
  }

  private finish(): void {
    this.over = true;
    this.ui.controls.hidden = true;
    this.ui.again.hidden = false;
    const gain = this.wins * RPS_WIN_HAPPINESS;
    this.ui.status.textContent =
      this.wins > 0
        ? `Nice! ${this.wins} win${this.wins === 1 ? "" : "s"} — happiness +${gain}!`
        : "No wins this time — try again?";
    this.onFinished?.(this.wins > 0, gain);
  }
}
