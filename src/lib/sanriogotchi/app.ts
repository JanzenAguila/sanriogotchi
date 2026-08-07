import { changelog, LATEST_VERSION } from "../../data/changelog";
import { foodGreetings } from "../../data/greetings";
import { AudioController } from "./audio";
import {
  BEDTIME_SNOOZE_KEY,
  CLEAN_HAPPINESS,
  FEED_AMOUNT,
  FEED_COOLDOWN_MS,
  NIGHT_END_HOUR,
  NIGHT_START_HOUR,
  OFFLINE_SUMMARY_MS,
  POOP_CHANCE_AFTER_FEED,
  TICK_MS,
} from "./constants";
import { HighLowGame } from "./games/highlow";
import { MemoryGame } from "./games/memory";
import { TimingGame } from "./games/timing";
import { currentMood, LinePicker, linesForMood } from "./mood";
import { burst } from "./reactions";
import { syncSkyPeriod } from "./sky";
import { SpriteController } from "./sprites";
import {
  ageDays,
  applyDecay,
  clearState,
  createDefaultState,
  loadState,
  readStandaloneChangelogSeen,
  saveState,
  writeStandaloneChangelogSeen,
} from "./storage";
import type { DecayResult, GameId, SaveState } from "./types";
import { clamp, formatElapsed, isNightHours, todayKey } from "./utils";

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing #${id}`);
  return node as T;
}

const GAME_TITLES: Record<GameId, string> = {
  highlow: "High or low?",
  memory: "Memory match",
  timing: "Sparkle tap",
};

export function bootstrap(): void {
  const nameScreen = el<HTMLElement>("name-screen");
  const playScreen = el<HTMLElement>("play-screen");
  const nameForm = el<HTMLFormElement>("name-form");
  const nameInput = el<HTMLInputElement>("player-name");
  const pochacco = el<HTMLButtonElement>("pochacco");
  const pochaccoImg = el<HTMLImageElement>("pochacco-img");
  const speech = el<HTMLElement>("speech");
  const speechText = el<HTMLElement>("speech-text");
  const reactions = el<HTMLElement>("reactions");
  const poopBtn = el<HTMLButtonElement>("poop-btn");
  const bedtimeToast = el<HTMLElement>("bedtime-toast");
  const bedtimeYes = el<HTMLButtonElement>("bedtime-yes");
  const bedtimeSnoozeBtn = el<HTMLButtonElement>("bedtime-snooze");
  const changelogBtn = el<HTMLButtonElement>("changelog-btn");
  const changelogBadge = el<HTMLElement>("changelog-badge");
  const changelogDialog = el<HTMLDialogElement>("changelog-dialog");
  const changelogList = el<HTMLElement>("changelog-list");
  const statsDialog = el<HTMLDialogElement>("stats-dialog");
  const gameDialog = el<HTMLDialogElement>("game-dialog");
  const welcomeDialog = el<HTMLDialogElement>("welcome-dialog");
  const welcomeText = el<HTMLElement>("welcome-text");
  const welcomeOk = el<HTMLButtonElement>("welcome-ok");
  const welcomeClose = el<HTMLButtonElement>("welcome-close");
  const btnFeed = el<HTMLButtonElement>("btn-feed");
  const btnLights = el<HTMLButtonElement>("btn-lights");
  const btnGame = el<HTMLButtonElement>("btn-game");
  const btnStats = el<HTMLButtonElement>("btn-stats");
  const btnSound = el<HTMLButtonElement>("btn-sound");
  const lightsLabel = el<HTMLElement>("lights-label");
  const lightsEmoji = el<HTMLElement>("lights-emoji");
  const btnReset = el<HTMLButtonElement>("btn-reset");
  const statsClose = el<HTMLButtonElement>("stats-close");
  const gameClose = el<HTMLButtonElement>("game-close");
  const gameAgain = el<HTMLButtonElement>("game-again");
  const gameBack = el<HTMLButtonElement>("game-back");
  const gameTitle = el<HTMLElement>("game-title");
  const gamePicker = el<HTMLElement>("game-picker");
  const panelHighlow = el<HTMLElement>("panel-highlow");
  const panelMemory = el<HTMLElement>("panel-memory");
  const panelTiming = el<HTMLElement>("panel-timing");
  const guessLower = el<HTMLButtonElement>("guess-lower");
  const guessHigher = el<HTMLButtonElement>("guess-higher");
  const timingTap = el<HTMLButtonElement>("timing-tap");

  let state: SaveState = createDefaultState("");
  let playing = false;
  let hideTimer = 0;
  let tickTimer = 0;
  let zzzTimer = 0;
  let poopTimer = 0;
  let activeGame: GameId | null = null;

  const audio = new AudioController();
  const lines = new LinePicker();
  const sprites = new SpriteController(pochaccoImg);
  const highLow = new HighLowGame({
    status: el("game-status"),
    round: el("game-round"),
    card: el("game-card"),
    controls: el("game-controls"),
    again: gameAgain,
    lower: guessLower,
    higher: guessHigher,
  });
  const memory = new MemoryGame({
    status: el("memory-status"),
    board: el("memory-board"),
    again: gameAgain,
  });
  const timing = new TimingGame({
    status: el("timing-status"),
    track: el("timing-track"),
    marker: el("timing-marker"),
    zone: el("timing-zone"),
    tap: timingTap,
    again: gameAgain,
  });

  function say(
    line: string,
    { bounce = true, persistMs = 4200 }: { bounce?: boolean; persistMs?: number } = {},
  ): void {
    speechText.textContent = line;
    speech.hidden = false;
    speech.classList.remove("speech--pop");
    void speech.offsetWidth;
    speech.classList.add("speech--pop");
    if (bounce) {
      pochacco.classList.remove("pochacco--bounce");
      void pochacco.offsetWidth;
      pochacco.classList.add("pochacco--bounce");
    }
    window.clearTimeout(hideTimer);
    if (persistMs > 0) {
      hideTimer = window.setTimeout(() => {
        speech.hidden = true;
      }, persistMs);
    }
  }

  function showZzz(persist = false): void {
    const line =
      lines.pick(linesForMood("sleepy"), "greet", state.playerName) || "zzz…";
    say(line, { bounce: false, persistMs: persist ? 0 : 2800 });
  }

  function syncSoundUi(): void {
    const label = document.getElementById("stat-sound");
    if (label) label.textContent = audio.muted ? "Off" : "On";
  }

  function syncPoopUi(): void {
    poopBtn.hidden = !state.hasPoop || !state.lightsOn;
  }

  function updateChangelogBadge(): void {
    changelogBadge.hidden = state.changelogSeenVersion === LATEST_VERSION;
  }

  function renderChangelog(): void {
    changelogList.innerHTML = changelog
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

  function markChangelogSeen(): void {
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
    updateChangelogBadge();
  }

  function bootstrapChangelogSeen(): void {
    const saved = loadState();
    state.changelogSeenVersion =
      saved?.changelogSeenVersion || readStandaloneChangelogSeen();
    updateChangelogBadge();
  }

  function hideBedtimeToast(): void {
    bedtimeToast.hidden = true;
  }

  function snoozeBedtime(): void {
    localStorage.setItem(BEDTIME_SNOOZE_KEY, todayKey());
    hideBedtimeToast();
  }

  function checkBedtimeNudge(): void {
    if (
      !playing ||
      !state.lightsOn ||
      !isNightHours(new Date(), NIGHT_START_HOUR, NIGHT_END_HOUR)
    ) {
      hideBedtimeToast();
      return;
    }
    if (localStorage.getItem(BEDTIME_SNOOZE_KEY) === todayKey()) {
      hideBedtimeToast();
      return;
    }
    bedtimeToast.hidden = false;
  }

  function showWelcomeSummary(result: DecayResult): void {
    if (result.elapsedMs < OFFLINE_SUMMARY_MS) return;
    const away = formatElapsed(result.elapsedMs);
    const hungerBit =
      result.hungerLost >= 1
        ? `Hunger dipped about ${Math.round(result.hungerLost)}.`
        : "Hunger held steady.";
    const happyBit =
      result.happinessLost >= 1
        ? `Happiness eased about ${Math.round(result.happinessLost)}.`
        : "Happiness stayed cozy.";
    welcomeText.textContent = `You were gone about ${away}. ${hungerBit} ${happyBit} Pochacco is glad you're back, ${state.playerName}!`;
    welcomeDialog.showModal();
  }

  function syncLightsUi(): void {
    document.body.classList.toggle("is-asleep", !state.lightsOn);
    lightsLabel.textContent = state.lightsOn ? "Lights off" : "Lights on";
    lightsEmoji.textContent = state.lightsOn ? "💡" : "🌙";
    btnFeed.disabled = !state.lightsOn;
    btnGame.disabled = !state.lightsOn;
    sprites.sync(state);
    syncPoopUi();
    window.clearInterval(zzzTimer);
    if (!state.lightsOn) {
      hideBedtimeToast();
      showZzz(true);
      zzzTimer = window.setInterval(() => {
        if (!state.lightsOn && playing) showZzz(true);
      }, 5000);
    } else if (speechText.textContent?.includes("zzz")) {
      speech.hidden = true;
      checkBedtimeNudge();
    }
  }

  function syncStatsUi(): void {
    el("stat-name").textContent = state.playerName;
    el("stat-age").textContent = String(ageDays(state));
    const hunger = Math.round(state.hunger);
    const happiness = Math.round(state.happiness);
    el("stat-hunger-val").textContent = `${hunger}`;
    el("stat-happiness-val").textContent = `${happiness}`;
    el("stat-hunger-bar").style.width = `${hunger}%`;
    el("stat-happiness-bar").style.width = `${happiness}%`;
    el("stat-lights").textContent = state.lightsOn ? "On" : "Off";
    syncSoundUi();
  }

  function tickWorld(): void {
    if (!playing) return;
    applyDecay(state);
    saveState(state);
    sprites.sync(state);
    syncSkyPeriod();
    checkBedtimeNudge();
    syncPoopUi();
    if (statsDialog.open) syncStatsUi();
  }

  function enterPlay(options: { summarizeOffline?: boolean } = {}): void {
    playing = true;
    const result = applyDecay(state);
    saveState(state);
    nameScreen.hidden = true;
    playScreen.hidden = false;
    document.body.classList.add("is-playing");
    syncSkyPeriod();
    syncLightsUi();
    checkBedtimeNudge();
    if (options.summarizeOffline) showWelcomeSummary(result);
    window.clearInterval(tickTimer);
    tickTimer = window.setInterval(() => {
      tickWorld();
    }, TICK_MS);
  }

  function exitToName(): void {
    playing = false;
    window.clearInterval(tickTimer);
    window.clearInterval(zzzTimer);
    window.clearTimeout(poopTimer);
    timing.stop();
    sprites.clear();
    hideBedtimeToast();
    state = createDefaultState("");
    bootstrapChangelogSeen();
    playScreen.hidden = true;
    nameScreen.hidden = false;
    document.body.classList.remove(
      "is-playing",
      "is-asleep",
      "sky--day",
      "sky--noon",
      "sky--night",
    );
    nameInput.value = "";
    nameInput.focus();
  }

  function openChangelog(): void {
    audio.play("ui");
    renderChangelog();
    changelogDialog.showModal();
    markChangelogSeen();
  }

  function openStats(): void {
    audio.play("ui");
    applyDecay(state);
    saveState(state);
    syncStatsUi();
    statsDialog.showModal();
  }

  function showGamePicker(): void {
    activeGame = null;
    timing.stop();
    gameTitle.textContent = "Pick a game";
    gamePicker.hidden = false;
    panelHighlow.hidden = true;
    panelMemory.hidden = true;
    panelTiming.hidden = true;
    gameAgain.hidden = true;
    gameBack.hidden = true;
  }

  function openGameMenu(): void {
    if (!state.lightsOn) return;
    audio.play("ui");
    showGamePicker();
    gameDialog.showModal();
  }

  function startSelectedGame(id: GameId): void {
    activeGame = id;
    gamePicker.hidden = true;
    panelHighlow.hidden = id !== "highlow";
    panelMemory.hidden = id !== "memory";
    panelTiming.hidden = id !== "timing";
    gameBack.hidden = false;
    gameAgain.hidden = true;
    gameTitle.textContent = GAME_TITLES[id];
    if (id === "highlow") highLow.start();
    if (id === "memory")
      memory.start((gain) => rewardGame(true, gain));
    if (id === "timing") timing.start();
  }

  function rewardGame(wins: boolean, happinessGain: number): void {
    applyDecay(state);
    state.happiness = clamp(state.happiness + happinessGain, 0, 100);
    saveState(state);
    if (wins && happinessGain > 0) {
      sprites.flashHappy(state);
      burst(reactions, "hearts");
      audio.play("win");
      say(`That was fun, ${state.playerName}! Happiness up!`);
    } else {
      sprites.sync(state);
    }
  }

  function schedulePoopMaybe(): void {
    if (state.hasPoop || !state.lightsOn) return;
    if (Math.random() > POOP_CHANCE_AFTER_FEED) return;
    window.clearTimeout(poopTimer);
    poopTimer = window.setTimeout(() => {
      if (!playing || !state.lightsOn || state.hasPoop) return;
      state.hasPoop = true;
      saveState(state);
      syncPoopUi();
      say(`Oops… tiny puddle, ${state.playerName}. Tap to tidy!`);
    }, 6000 + Math.random() * 10000);
  }

  function onCleanPoop(): void {
    if (!state.hasPoop) return;
    state.hasPoop = false;
    state.happiness = clamp(state.happiness + CLEAN_HAPPINESS, 0, 100);
    saveState(state);
    syncPoopUi();
    burst(reactions, "sparkle");
    audio.play("ui");
    sprites.flashHappy(state);
    say(`All tidy! Thanks, ${state.playerName}!`);
  }

  function onFeed(): void {
    if (!state.lightsOn || btnFeed.disabled) return;
    const now = Date.now();
    if (now - state.lastFeedAt < FEED_COOLDOWN_MS) {
      say(`Still chewing, ${state.playerName}…`);
      return;
    }
    applyDecay(state, now);
    state.hunger = clamp(state.hunger + FEED_AMOUNT, 0, 100);
    state.lastFeedAt = now;
    saveState(state);
    sprites.flashHappy(state);
    burst(reactions, "crumbs");
    audio.play("feed");
    say(
      lines.pick(foodGreetings, "food", state.playerName) ||
        `Yum! Thanks, ${state.playerName}!`,
    );
    schedulePoopMaybe();
  }

  function onToggleLights(): void {
    applyDecay(state);
    state.lightsOn = !state.lightsOn;
    saveState(state);
    audio.play("lights");
    syncLightsUi();
    if (state.lightsOn) {
      burst(reactions, "wake");
      say(`Good morning, ${state.playerName}!`);
    }
  }

  function onTapPochacco(): void {
    audio.play("tap");
    if (!state.lightsOn) {
      showZzz(true);
      return;
    }
    const mood = currentMood(state);
    sprites.sync(state);
    say(
      lines.pick(linesForMood(mood), "greet", state.playerName) ||
        `Hi ${state.playerName}!`,
    );
  }

  document.addEventListener("pointerdown", () => audio.unlock(), {
    once: true,
    passive: true,
  });

  changelogBtn.addEventListener("click", openChangelog);
  changelogDialog.addEventListener("close", () => markChangelogSeen());

  nameForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = nameInput.value.trim();
    if (!value) {
      nameInput.focus();
      return;
    }
    const seen = state.changelogSeenVersion || readStandaloneChangelogSeen();
    state = createDefaultState(value);
    state.changelogSeenVersion = seen;
    audio.unlock();
    audio.play("ui");
    enterPlay({ summarizeOffline: false });
  });

  pochacco.addEventListener("click", onTapPochacco);
  poopBtn.addEventListener("click", onCleanPoop);
  btnFeed.addEventListener("click", onFeed);
  btnLights.addEventListener("click", onToggleLights);
  btnGame.addEventListener("click", openGameMenu);
  btnStats.addEventListener("click", openStats);
  btnSound.addEventListener("click", () => {
    audio.toggle();
    syncSoundUi();
  });
  statsClose.addEventListener("click", () => statsDialog.close());
  gameClose.addEventListener("click", () => {
    timing.stop();
    gameDialog.close();
  });
  welcomeOk.addEventListener("click", () => welcomeDialog.close());
  welcomeClose.addEventListener("click", () => welcomeDialog.close());
  welcomeDialog.addEventListener("click", (event) => {
    if (event.target === welcomeDialog) welcomeDialog.close();
  });

  gamePicker.querySelectorAll<HTMLButtonElement>("[data-game]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.play("ui");
      startSelectedGame(btn.dataset.game as GameId);
    });
  });

  gameBack.addEventListener("click", () => {
    audio.play("ui");
    showGamePicker();
  });

  gameAgain.addEventListener("click", () => {
    if (!activeGame) return;
    audio.play("ui");
    startSelectedGame(activeGame);
  });

  guessLower.addEventListener("click", () => {
    audio.play("tap");
    highLow.guess(false, (wins, gain) => rewardGame(wins > 0, gain));
  });
  guessHigher.addEventListener("click", () => {
    audio.play("tap");
    highLow.guess(true, (wins, gain) => rewardGame(wins > 0, gain));
  });

  timingTap.addEventListener("click", () => {
    audio.play("tap");
    timing.tap((won, gain) => rewardGame(won, gain));
  });

  bedtimeYes.addEventListener("click", () => {
    hideBedtimeToast();
    if (state.lightsOn) onToggleLights();
    else snoozeBedtime();
  });
  bedtimeSnoozeBtn.addEventListener("click", () => {
    audio.play("ui");
    snoozeBedtime();
  });

  btnReset.addEventListener("click", () => {
    const ok = window.confirm(
      "Start fresh with a new friend? Your current save will be cleared.",
    );
    if (!ok) return;
    const seen = state.changelogSeenVersion;
    clearState();
    if (seen) writeStandaloneChangelogSeen(seen);
    statsDialog.close();
    exitToName();
  });

  statsDialog.addEventListener("click", (event) => {
    if (event.target === statsDialog) statsDialog.close();
  });
  gameDialog.addEventListener("click", (event) => {
    if (event.target === gameDialog) {
      timing.stop();
      gameDialog.close();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && playing) {
      const result = applyDecay(state);
      saveState(state);
      sprites.sync(state);
      syncSkyPeriod();
      checkBedtimeNudge();
      syncPoopUi();
      showWelcomeSummary(result);
    } else if (document.visibilityState === "hidden" && playing) {
      // Persist exact leave time so offline catch-up is accurate
      state.lastTickAt = Date.now();
      saveState(state);
    }
  });

  window.addEventListener("pagehide", () => {
    if (!playing) return;
    state.lastTickAt = Date.now();
    saveState(state);
  });

  renderChangelog();
  bootstrapChangelogSeen();
  syncSoundUi();
  syncSkyPeriod();
  const existing = loadState();
  if (existing) {
    state = existing;
    enterPlay({ summarizeOffline: true });
  }
}
