import { JUMP_CLEAR_GOAL, JUMP_WIN_HAPPINESS } from "../constants";

export type JumpUi = {
  status: HTMLElement;
  score: HTMLElement;
  player: HTMLElement;
  obstacle: HTMLElement;
  jump: HTMLButtonElement;
  again: HTMLButtonElement;
};

export class JumpGame {
  private raf = 0;
  private over = false;
  private cleared = 0;
  private obstacleX = 1.15;
  private speed = 0.55;
  private jumping = false;
  private jumpUntil = 0;
  private waiting = false;
  private onFinished: ((won: boolean, gain: number) => void) | null = null;

  constructor(private readonly ui: JumpUi) {}

  start(onFinished?: (won: boolean, gain: number) => void): void {
    this.stop();
    this.onFinished = onFinished ?? null;
    this.over = false;
    this.cleared = 0;
    this.speed = 0.55;
    this.jumping = false;
    this.waiting = false;
    this.ui.again.hidden = true;
    this.ui.jump.hidden = false;
    this.ui.jump.disabled = false;
    this.ui.player.classList.remove("mini-actor--up");
    this.ui.status.textContent = "Tap Jump to clear the rocks!";
    this.spawnObstacle();
    this.syncScore();
    this.raf = requestAnimationFrame((now) => this.tick(now));
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  jump(): void {
    if (this.over || this.waiting || this.jumping) return;
    this.jumping = true;
    this.jumpUntil = performance.now() + 420;
    this.ui.player.classList.add("mini-actor--up");
  }

  private spawnObstacle(): void {
    this.obstacleX = 1.15;
    this.ui.obstacle.style.left = `${this.obstacleX * 100}%`;
    this.ui.obstacle.hidden = false;
  }

  private syncScore(): void {
    this.ui.score.textContent = `Cleared ${this.cleared} / ${JUMP_CLEAR_GOAL}`;
  }

  private tick(now: number): void {
    if (this.over) return;

    if (this.jumping && now >= this.jumpUntil) {
      this.jumping = false;
      this.ui.player.classList.remove("mini-actor--up");
    }

    if (!this.waiting) {
      this.obstacleX -= this.speed * (1 / 60);
      this.ui.obstacle.style.left = `${this.obstacleX * 100}%`;

      // Collision zone near the player (~18–32% of track)
      if (this.obstacleX < 0.32 && this.obstacleX > 0.14 && !this.jumping) {
        this.fail();
        return;
      }

      if (this.obstacleX < -0.1) {
        this.cleared += 1;
        this.syncScore();
        if (this.cleared >= JUMP_CLEAR_GOAL) {
          this.win();
          return;
        }
        this.speed = Math.min(0.95, this.speed + 0.06);
        this.waiting = true;
        this.ui.obstacle.hidden = true;
        window.setTimeout(() => {
          if (this.over) return;
          this.waiting = false;
          this.spawnObstacle();
        }, 350);
      }
    }

    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  private fail(): void {
    this.over = true;
    this.stop();
    this.ui.jump.disabled = true;
    this.ui.jump.hidden = true;
    this.ui.again.hidden = false;
    this.ui.status.textContent = "Bonk! Try again?";
    this.onFinished?.(false, 0);
  }

  private win(): void {
    this.over = true;
    this.stop();
    this.ui.jump.disabled = true;
    this.ui.jump.hidden = true;
    this.ui.again.hidden = false;
    this.ui.obstacle.hidden = true;
    this.ui.status.textContent = `Clear! Happiness +${JUMP_WIN_HAPPINESS}`;
    this.onFinished?.(true, JUMP_WIN_HAPPINESS);
  }
}
