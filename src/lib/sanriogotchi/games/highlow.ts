import { GAME_ROUNDS, GAME_WIN_HAPPINESS } from "../constants";

function rollNumber(exclude: number): number {
  let n = 1 + Math.floor(Math.random() * 10);
  while (n === exclude) n = 1 + Math.floor(Math.random() * 10);
  return n;
}

export type HighLowUi = {
  status: HTMLElement;
  round: HTMLElement;
  card: HTMLElement;
  controls: HTMLElement;
  again: HTMLButtonElement;
  lower: HTMLButtonElement;
  higher: HTMLButtonElement;
};

export class HighLowGame {
  shown = 5;
  secret = 6;
  roundIndex = 0;
  wins = 0;
  over = false;
  private resolveTimer = 0;

  constructor(private readonly ui: HighLowUi) {}

  start(): void {
    window.clearTimeout(this.resolveTimer);
    this.roundIndex = 0;
    this.wins = 0;
    this.over = false;
    this.shown = 1 + Math.floor(Math.random() * 10);
    this.setupRound();
  }

  private setupRound(): void {
    this.secret = rollNumber(this.shown);
    this.ui.card.textContent = String(this.shown);
    this.ui.round.textContent = `Round ${this.roundIndex + 1} / ${GAME_ROUNDS}`;
    this.ui.status.textContent = "Is the next number higher or lower?";
    this.ui.controls.hidden = false;
    this.ui.again.hidden = true;
    this.ui.lower.disabled = false;
    this.ui.higher.disabled = false;
  }

  guess(
    higher: boolean,
    onFinished: (wins: number, happinessGain: number) => void,
  ): void {
    if (this.over) return;
    const correct = higher ? this.secret > this.shown : this.secret < this.shown;
    this.ui.card.textContent = String(this.secret);
    this.ui.lower.disabled = true;
    this.ui.higher.disabled = true;
    this.ui.status.textContent = correct
      ? `Yes! It was ${this.secret}.`
      : `Oops — it was ${this.secret}.`;
    if (correct) this.wins += 1;

    this.resolveTimer = window.setTimeout(() => {
      this.roundIndex += 1;
      if (this.roundIndex >= GAME_ROUNDS) {
        this.finish(onFinished);
        return;
      }
      this.shown = this.secret;
      this.setupRound();
    }, 900);
  }

  private finish(onFinished: (wins: number, happinessGain: number) => void): void {
    this.over = true;
    this.ui.controls.hidden = true;
    this.ui.again.hidden = false;
    const gain = this.wins * GAME_WIN_HAPPINESS;
    this.ui.status.textContent =
      this.wins > 0
        ? `Nice! ${this.wins} win${this.wins === 1 ? "" : "s"} — happiness +${gain}!`
        : "No wins this time — want to try again?";
    onFinished(this.wins, gain);
  }
}
