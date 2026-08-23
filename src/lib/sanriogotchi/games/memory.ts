import { MEMORY_MATCH_HAPPINESS } from "../constants";

const FACES = [
  "🍓",
  "⭐",
  "🎾",
  "🍎",
  "🍩",
  "🍬",
  "🌈",
  "☁️",
  "💙",
  "🌸",
  "🍒",
  "🧁",
  "🎀",
  "🫧",
  "🍦",
  "🥞",
  "🌙",
  "☀️",
  "🎈",
  "🍉",
  "🥨",
  "🪁",
  "🧃",
  "💫",
];
const BONUS_FACE = "🐾";

const GRID_OPTIONS = [
  { value: "3x2", columns: 3, rows: 2 },
  { value: "4x4", columns: 4, rows: 4 },
  { value: "5x5", columns: 5, rows: 5 },
  { value: "6x6", columns: 6, rows: 6 },
  { value: "7x7", columns: 7, rows: 7 },
] as const;

type MemoryGrid = (typeof GRID_OPTIONS)[number];
type MemoryCard = { face: string; matched: boolean; bonus: boolean };

export type MemoryUi = {
  status: HTMLElement;
  board: HTMLElement;
  size: HTMLSelectElement;
  again: HTMLButtonElement;
};

export class MemoryGame {
  private cards: MemoryCard[] = [];
  private flipped: number[] = [];
  private grid: MemoryGrid = GRID_OPTIONS[0];
  private locked = false;
  private matches = 0;
  private pairCount = 0;
  private over = false;
  private onMatch: ((gain: number) => void) | null = null;

  constructor(private readonly ui: MemoryUi) {
    this.ui.size.addEventListener("change", () => {
      this.start(this.onMatch ?? undefined);
    });
  }

  start(onMatch?: (gain: number) => void): void {
    this.onMatch = onMatch ?? null;
    this.grid = this.readGrid();
    this.over = false;
    this.matches = 0;
    this.flipped = [];
    this.locked = false;
    this.pairCount = Math.floor((this.grid.columns * this.grid.rows) / 2);
    const faces = FACES.slice(0, this.pairCount);
    const deck = this.shuffle([
      ...faces,
      ...faces,
      ...(this.hasBonusTile() ? [BONUS_FACE] : []),
    ]);
    this.cards = deck.map((face) => ({
      face,
      matched: face === BONUS_FACE,
      bonus: face === BONUS_FACE,
    }));
    this.ui.status.textContent = `Match ${this.pairCount} pairs! +${MEMORY_MATCH_HAPPINESS} each`;
    this.ui.again.hidden = true;
    this.syncBoardGrid();
    this.render();
  }

  stop(): void {
    this.onMatch = null;
    this.over = true;
    this.locked = false;
    this.flipped = [];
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
      if (card.bonus) btn.classList.add("memory-card--bonus");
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
      this.ui.status.textContent =
        this.matches >= this.pairCount
          ? `All matched! Happiness +${this.matches * MEMORY_MATCH_HAPPINESS}`
          : `Nice match! ${this.pairCount - this.matches} left`;
      this.onMatch?.(MEMORY_MATCH_HAPPINESS);
      if (this.matches >= this.pairCount) this.finish();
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
  }

  private hasBonusTile(): boolean {
    return (this.grid.columns * this.grid.rows) % 2 === 1;
  }

  private readGrid(): MemoryGrid {
    return (
      GRID_OPTIONS.find((option) => option.value === this.ui.size.value) ??
      GRID_OPTIONS[0]
    );
  }

  private syncBoardGrid(): void {
    const { columns, rows } = this.grid;
    this.ui.board.style.setProperty("--memory-columns", String(columns));
    this.ui.board.style.setProperty(
      "--memory-gap",
      columns >= 7 ? "0.28rem" : columns >= 5 ? "0.38rem" : "0.55rem",
    );
    this.ui.board.style.setProperty(
      "--memory-card-font",
      columns >= 7 ? "1rem" : columns >= 5 ? "1.12rem" : "1.45rem",
    );
    this.ui.board.setAttribute("aria-label", `${columns} by ${rows} memory board`);
  }

  private shuffle<T>(items: T[]): T[] {
    return [...items].sort(() => Math.random() - 0.5);
  }
}
