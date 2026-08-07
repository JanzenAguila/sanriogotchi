import type { ReactionKind } from "./types";

const BITS: Record<ReactionKind, string[]> = {
  crumbs: ["🍎", "✨", "🍪", "✨"],
  wake: ["☀️", "✨", "💛"],
  hearts: ["💖", "✨", "⭐", "✨"],
  sparkle: ["✨", "🌟", "✨"],
};

export function burst(container: HTMLElement | null, kind: ReactionKind): void {
  if (!container) return;
  container.innerHTML = "";
  BITS[kind].forEach((char, index) => {
    const span = document.createElement("span");
    span.className = `reaction reaction--${index}`;
    span.textContent = char;
    container.append(span);
  });
  container.classList.remove("reactions--pop");
  void container.offsetWidth;
  container.classList.add("reactions--pop");
  window.setTimeout(() => {
    container.classList.remove("reactions--pop");
    container.innerHTML = "";
  }, 700);
}
