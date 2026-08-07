import { MEMORY_WIN_HAPPINESS } from "../constants";

const FACES = ["🍓", "⭐", "🎾", "🍪"];

export type MemoryUi = {
  status: HTMLElement;
  board: HTMLElement;
  again: HTMLButtonElement;
};

export class MemoryGame {
  private cards: { face: string; matched: boolean }[] = [];
  private flipped: number[] = [];
  private locked = false;
  private matches = 0;
  private over = false;
  private onWin: ((gain: number) => void) | null = null;

  constructor(private readonly ui: MemoryUi) {}

  start(onWin?: (gain: number) => void): void {
    this.onWin = onWin ?? null;
    this.over = false;
    this.matches = 0;
    this.flipped = [];
    this.locked = false;
    const pairFaces = FACES.slice(0, 3);
    const deck = [...pairFaces, ...pairFaces].sort(() => Math.random() - 0.5);
    this.cards = deck.map((face) => ({ face, matched: false }));
    this.ui.status.textContent = "Match the pairs!";
    this.ui.again.hidden = true;
    this.render();
  }

  private render(): void {
    this.ui.board.innerHTML = "";
    this.cards.forEach((card, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "memory-card";
      const show = card.matched || this.flipped.includes(index);
      btn.textContent = show ? card.face : "?";
      btn.disabled = card.matched || this.locked;
      if (show) btn.classList.add("memory-card--up");
      if (card.matched) btn.classList.add("memory-card--matched");
      btn.addEventListener("click", () => this.flip(index));
      this.ui.board.append(btn);
    });
  }

  private flip(index: number): void {
    if (this.over || this.locked || this.cards[index].matched) return;
    if (this.flipped.includes(index)) return;
    this.flipped.push(index);
    this.render();

    if (this.flipped.length < 2) return;

    const [a, b] = this.flipped;
    if (this.cards[a].face === this.cards[b].face) {
      this.cards[a].matched = true;
      this.cards[b].matched = true;
      this.flipped = [];
      this.matches += 1;
      this.render();
      if (this.matches >= 3) this.finish();
      return;
    }

    this.locked = true;
    window.setTimeout(() => {
      this.flipped = [];
      this.locked = false;
      this.render();
    }, 650);
  }

  private finish(): void {
    this.over = true;
    this.ui.again.hidden = false;
    this.ui.status.textContent = `Matched! Happiness +${MEMORY_WIN_HAPPINESS}`;
    this.onWin?.(MEMORY_WIN_HAPPINESS);
  }
}
