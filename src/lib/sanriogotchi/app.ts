import { foodGreetings } from "../../data/greetings";
import { AudioController } from "./audio";
import {
  setBedtimeToastVisible,
  shouldShowBedtimeNudge,
  snoozeBedtimeToday,
} from "./bedtime";
import {
  applyCleanPoop,
  applyFeed,
  poopAppearDelayMs,
  renamePlayer,
  shouldSchedulePoop,
  toggleLights,
} from "./care";
import {
  markChangelogSeen,
  renderChangelog,
  resolveChangelogSeen,
  updateChangelogBadge,
} from "./changelog-ui";
import {
  FEED_COOLDOWN_MS,
  OFFLINE_SUMMARY_MS,
  POOP_NAG_CHANCE,
  TICK_MS,
} from "./constants";
import { el } from "./dom";
import { CatchGame } from "./games/catch";
import { HighLowGame } from "./games/highlow";
import { JumpGame } from "./games/jump";
import { MemoryGame } from "./games/memory";
import { RpsGame, type RpsChoice } from "./games/rps";
import { SlotsGame } from "./games/slots";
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
import { clamp, formatElapsed } from "./utils";

const GAME_TITLES: Record<GameId, string> = {
  highlow: "High or low?",
  memory: "Memory match",
  timing: "Sparkle tap",
  jump: "Jumping",
  rps: "Rock paper scissors",
  catch: "Catching",
  slots: "Slots",
};

const POOP_NAG_LINES = [
  "Tiny puddle still waiting, {name}…",
  "Could you tidy that up, {name}?",
  "Puddle says hi, {name}. Tap it!",
];

export function bootstrap(): void {
  const nameScreen = el<HTMLElement>("name-screen");
  const playScreen = el<HTMLElement>("play-screen");
  const gameScreen = el<HTMLElement>("game-screen");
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
  const playGameDialog = el<HTMLDialogElement>("play-game-dialog");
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
  const renameInput = el<HTMLInputElement>("rename-input");
  const renameSave = el<HTMLButtonElement>("rename-save");
  const statsClose = el<HTMLButtonElement>("stats-close");
  const playGameClose = el<HTMLButtonElement>("play-game-close");
  const playGameAgain = el<HTMLButtonElement>("play-game-again");
  const playGameBack = el<HTMLButtonElement>("play-game-back");
  const playGameTitle = el<HTMLElement>("play-game-title");
  const gamePicker = el<HTMLElement>("game-picker");
  const gameMenuBack = el<HTMLButtonElement>("game-menu-back");
  const panelHighlow = el<HTMLElement>("panel-highlow");
  const panelMemory = el<HTMLElement>("panel-memory");
  const panelTiming = el<HTMLElement>("panel-timing");
  const panelJump = el<HTMLElement>("panel-jump");
  const panelRps = el<HTMLElement>("panel-rps");
  const panelCatch = el<HTMLElement>("panel-catch");
  const panelSlots = el<HTMLElement>("panel-slots");
  const guessLower = el<HTMLButtonElement>("guess-lower");
  const guessHigher = el<HTMLButtonElement>("guess-higher");
  const memorySize = el<HTMLSelectElement>("memory-size");
  const timingTap = el<HTMLButtonElement>("timing-tap");
  const jumpBtn = el<HTMLButtonElement>("jump-btn");
  const catchLeft = el<HTMLButtonElement>("catch-left");
  const catchRight = el<HTMLButtonElement>("catch-right");
  const slotsSpin = el<HTMLButtonElement>("slots-spin");
  const rpsControls = el<HTMLElement>("rps-controls");

  const gamePanels: Record<GameId, HTMLElement> = {
    highlow: panelHighlow,
    memory: panelMemory,
    timing: panelTiming,
    jump: panelJump,
    rps: panelRps,
    catch: panelCatch,
    slots: panelSlots,
  };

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
    again: playGameAgain,
    lower: guessLower,
    higher: guessHigher,
  });
  const memory = new MemoryGame({
    status: el("memory-status"),
    board: el("memory-board"),
    size: memorySize,
    again: playGameAgain,
  });
  const timing = new TimingGame({
    status: el("timing-status"),
    marker: el("timing-marker"),
    zone: el("timing-zone"),
    tap: timingTap,
    again: playGameAgain,
  });
  const jump = new JumpGame({
    status: el("jump-status"),
    score: el("jump-score"),
    player: el("jump-player"),
    obstacle: el("jump-obstacle"),
    jump: jumpBtn,
    again: playGameAgain,
  });
  const rps = new RpsGame({
    status: el("rps-status"),
    round: el("rps-round"),
    you: el("rps-you"),
    foe: el("rps-foe"),
    controls: rpsControls,
    again: playGameAgain,
  });
  const catchGame = new CatchGame({
    status: el("catch-status"),
    score: el("catch-score"),
    item: el("catch-item"),
    basket: el("catch-basket"),
    left: catchLeft,
    right: catchRight,
    again: playGameAgain,
  });
  const slots = new SlotsGame({
    status: el("slots-status"),
    reels: [el("slots-reel-0"), el("slots-reel-1"), el("slots-reel-2")],
    spin: slotsSpin,
    again: playGameAgain,
  });

  function stopMinigames(): void {
    memory.stop();
    timing.stop();
    jump.stop();
    rps.stop();
    catchGame.stop();
    slots.stop();
  }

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

  function hideBedtimeToast(): void {
    setBedtimeToastVisible(bedtimeToast, false);
  }

  function snoozeBedtime(): void {
    snoozeBedtimeToday();
    hideBedtimeToast();
  }

  function checkBedtimeNudge(): void {
    const show = shouldShowBedtimeNudge(playing, state.lightsOn);
    setBedtimeToastVisible(bedtimeToast, show);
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
    if (document.activeElement !== renameInput) {
      renameInput.value = state.playerName;
    }
    const hunger = Math.round(state.hunger);
    const happiness = Math.round(state.happiness);
    el("stat-hunger-val").textContent = `${hunger}`;
    el("stat-happiness-val").textContent = `${happiness}`;
    el("stat-hunger-bar").style.width = `${hunger}%`;
    el("stat-happiness-bar").style.width = `${happiness}%`;
    el("stat-lights").textContent = state.lightsOn ? "On" : "Off";
    syncSoundUi();
  }

  function maybeNagAboutPoop(): void {
    if (!state.hasPoop || !state.lightsOn) return;
    if (Math.random() > POOP_NAG_CHANCE) return;
    const template =
      POOP_NAG_LINES[Math.floor(Math.random() * POOP_NAG_LINES.length)];
    say(template.replaceAll("{name}", state.playerName), {
      bounce: false,
      persistMs: 3200,
    });
  }

  function tickWorld(): void {
    if (!playing) return;
    applyDecay(state);
    saveState(state);
    sprites.sync(state);
    syncSkyPeriod();
    checkBedtimeNudge();
    syncPoopUi();
    maybeNagAboutPoop();
    if (statsDialog.open) syncStatsUi();
  }

  function enterPlay(options: { summarizeOffline?: boolean } = {}): void {
    playing = true;
    const result = applyDecay(state);
    saveState(state);
    nameScreen.hidden = true;
    gameScreen.hidden = true;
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
    dismissPlayGame("name");
    sprites.clear();
    hideBedtimeToast();
    state = createDefaultState("");
    resolveChangelogSeen(state);
    updateChangelogBadge(changelogBadge, state.changelogSeenVersion);
    playScreen.hidden = true;
    gameScreen.hidden = true;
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
    renderChangelog(changelogList);
    changelogDialog.showModal();
    markChangelogSeen(state, changelogBadge);
  }

  function openStats(): void {
    audio.play("ui");
    applyDecay(state);
    saveState(state);
    syncStatsUi();
    statsDialog.showModal();
  }

  function openGameMenu(): void {
    if (!state.lightsOn) return;
    audio.play("ui");
    const playWasOpen = playGameDialog.open;
    dismissPlayGame("list");
    // If the play modal wasn't open, close didn't run — show the list ourselves.
    if (!playWasOpen) {
      playScreen.hidden = true;
      gameScreen.hidden = false;
    }
  }

  function leaveGameMenu(): void {
    audio.play("ui");
    dismissPlayGame("play");
    // Play modal isn't open on this screen; go straight back to care.
    gameScreen.hidden = true;
    playScreen.hidden = false;
  }

  /** Where to land after the play modal closes. Escape defaults to the list. */
  let playExitIntent: "list" | "play" | "name" = "list";

  function resetPlayGamePanels(): void {
    activeGame = null;
    stopMinigames();
    playGameAgain.hidden = true;
    for (const panel of Object.values(gamePanels)) panel.hidden = true;
  }

  function dismissPlayGame(intent: "list" | "play" | "name" = "list"): void {
    playExitIntent = intent;
    resetPlayGamePanels();
    if (playGameDialog.open) playGameDialog.close();
  }

  function returnToGameList(): void {
    const playWasOpen = playGameDialog.open;
    dismissPlayGame("list");
    if (!playWasOpen) {
      playScreen.hidden = true;
      gameScreen.hidden = false;
    }
  }

  function startSelectedGame(id: GameId): void {
    activeGame = id;
    stopMinigames();
    for (const [key, panel] of Object.entries(gamePanels)) {
      panel.hidden = key !== id;
    }
    playGameAgain.hidden = true;
    playGameTitle.textContent = GAME_TITLES[id];
    playExitIntent = "list";
    if (!playGameDialog.open) playGameDialog.showModal();
    if (id === "highlow") highLow.start();
    if (id === "memory") memory.start((gain) => rewardGame(true, gain));
    if (id === "timing") timing.start();
    if (id === "jump") jump.start((won, gain) => rewardGame(won, gain));
    if (id === "rps") rps.start((won, gain) => rewardGame(won, gain));
    if (id === "catch") catchGame.start((won, gain) => rewardGame(won, gain));
    if (id === "slots") slots.start((won, gain) => rewardGame(won, gain));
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
    if (!shouldSchedulePoop(state)) return;
    window.clearTimeout(poopTimer);
    poopTimer = window.setTimeout(() => {
      if (!playing || !state.lightsOn || state.hasPoop) return;
      state.hasPoop = true;
      saveState(state);
      syncPoopUi();
      say(`Oops… tiny puddle, ${state.playerName}. Tap to tidy!`);
    }, poopAppearDelayMs());
  }

  function onCleanPoop(): void {
    if (!applyCleanPoop(state)) return;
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
    const result = applyFeed(state, now);
    if (!result.ok) return;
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
    toggleLights(state);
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

  function onSaveRename(): void {
    const next = renameInput.value.trim();
    if (!next) {
      renameInput.value = state.playerName;
      renameInput.focus();
      return;
    }
    if (next === state.playerName) {
      renameInput.value = state.playerName;
      return;
    }
    if (!renamePlayer(state, next)) {
      renameInput.focus();
      return;
    }
    saveState(state);
    syncStatsUi();
    audio.play("ui");
    say(`Got it — hello, ${state.playerName}!`);
  }

  document.addEventListener("pointerdown", () => audio.unlock(), {
    once: true,
    passive: true,
  });

  changelogBtn.addEventListener("click", openChangelog);
  changelogDialog.addEventListener("close", () =>
    markChangelogSeen(state, changelogBadge),
  );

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
  renameSave.addEventListener("click", onSaveRename);
  renameInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onSaveRename();
    }
  });
  statsClose.addEventListener("click", () => statsDialog.close());
  playGameClose.addEventListener("click", () => {
    audio.play("ui");
    returnToGameList();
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

  gameMenuBack.addEventListener("click", leaveGameMenu);

  playGameBack.addEventListener("click", () => {
    audio.play("ui");
    returnToGameList();
  });

  playGameAgain.addEventListener("click", () => {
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

  jumpBtn.addEventListener("click", () => {
    audio.play("tap");
    jump.jump();
  });

  rpsControls.querySelectorAll<HTMLButtonElement>("[data-rps]").forEach((btn) => {
    btn.addEventListener("click", () => {
      audio.play("tap");
      rps.play(btn.dataset.rps as RpsChoice);
    });
  });

  catchLeft.addEventListener("click", () => {
    audio.play("tap");
    catchGame.move(-1);
  });
  catchRight.addEventListener("click", () => {
    audio.play("tap");
    catchGame.move(1);
  });

  slotsSpin.addEventListener("click", () => {
    audio.play("ui");
    slots.spin();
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
  playGameDialog.addEventListener("click", (event) => {
    if (event.target === playGameDialog) {
      returnToGameList();
    }
  });
  // Escape closes natively; land on the game list via the close handler.
  playGameDialog.addEventListener("close", () => {
    const intent = playExitIntent;
    playExitIntent = "list";
    resetPlayGamePanels();
    if (intent === "list") {
      playScreen.hidden = true;
      gameScreen.hidden = false;
    } else if (intent === "play") {
      gameScreen.hidden = true;
      playScreen.hidden = false;
    }
    // "name" — exitToName already swapped screens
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
      state.lastTickAt = Date.now();
      saveState(state);
    }
  });

  window.addEventListener("pagehide", () => {
    if (!playing) return;
    state.lastTickAt = Date.now();
    saveState(state);
  });

  renderChangelog(changelogList);
  resolveChangelogSeen(state);
  updateChangelogBadge(changelogBadge, state.changelogSeenVersion);
  syncSoundUi();
  syncSkyPeriod();
  const existing = loadState();
  if (existing) {
    state = existing;
    enterPlay({ summarizeOffline: true });
  }
}
