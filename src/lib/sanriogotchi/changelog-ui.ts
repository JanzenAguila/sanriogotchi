import { changelog, LATEST_VERSION } from "../../data/changelog";
import {
  loadState,
  readStandaloneChangelogSeen,
  saveState,
  writeStandaloneChangelogSeen,
} from "./storage";
import type { SaveState } from "./types";

export function updateChangelogBadge(
  badge: HTMLElement,
  seenVersion: string,
): void {
  badge.hidden = seenVersion === LATEST_VERSION;
}

export function renderChangelog(list: HTMLElement): void {
  list.innerHTML = changelog
    .map(
      (entry) => `
          <article class="change">
            <div class="change__top">
              <h3 class="change__title">${entry.title}</h3>
              <span class="change__ver">v${entry.version}</span>
            </div>
            <p class="change__summary">${entry.summary}</p>
            <ul class="change__list">
              ${entry.highlights.map((item) => `<li>${item}</li>`).join("")}
            </ul>
          </article>
        `,
    )
    .join("");
}

export function markChangelogSeen(state: SaveState, badge: HTMLElement): void {
  state.changelogSeenVersion = LATEST_VERSION;
  if (state.playerName) saveState(state);
  else {
    const draft = loadState();
    if (draft) {
      draft.changelogSeenVersion = LATEST_VERSION;
      saveState(draft);
    } else {
      writeStandaloneChangelogSeen(LATEST_VERSION);
    }
  }
  updateChangelogBadge(badge, state.changelogSeenVersion);
}

export function resolveChangelogSeen(state: SaveState): void {
  const saved = loadState();
  state.changelogSeenVersion =
    saved?.changelogSeenVersion || readStandaloneChangelogSeen();
}
