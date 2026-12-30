import { translate, applyLanguage as applyTranslatedLanguage } from "./i18n.js";
import { actionCue, getAudioContext, playBellSound } from "./audio.js";
import { createListLoader } from "./lists.js";

"use strict";

  /* ============================================================
     CONFIGURATION
     ------------------------------------------------------------
     On GitHub Pages (https://user.github.io/repo/),
     the repository is detected automatically.
     Locally, fill in owner and repo to use the API,
     or keep lists/index.json as a fallback.
     ============================================================ */
  const CONFIG = {
    owner: "",          // e.g. "myusername"
    repo: "",           // e.g. "guess-the-word"
    branch: "",         // empty = repository default branch
    listsDir: "lists",
  };

  /* ---------- Utilities ---------- */
  const $ = (id) => document.getElementById(id);

  const el = {
    listSelect: $("list-select"),
    listInfo: $("list-info"),
    duration: $("duration"),
    maxSkips: $("max-skips"),
    setupError: $("setup-error"),
    timer: $("timer"),
    skips: $("skips"),
    score: $("score"),
    expression: $("expression"),
    btnFound: $("btn-found"),
    btnSkip: $("btn-skip"),
    btnQuit: $("btn-quit"),
    finalScore: $("final-score"),
    finalSkips: $("final-skips"),
    roundSummary: $("round-summary"),
    modal: $("confirm-modal"),
    settingsModal: $("settings-modal"),
    languageSelect: $("language-select"),
    themeSelect: $("theme-select"),
    muteToggle: $("mute-toggle"),
    timerProgress: $("timer-progress"),
    card: $("card"),
    teamCount: $("team-count"),
    teamNames: $("team-names"),
    teamScores: $("team-scores"),
    readyPlayer: $("ready-player"),
    readyDetails: $("ready-details"),
  };

  const defaultLang = navigator.language && navigator.language.startsWith("fr") ? "fr" : "en";

  const state = {
    lists: [],            // [{ file, name }]
    words: [],            // shuffled expressions
    index: 0,
    score: 0,
    skipsUsed: 0,
    foundWords: [],
    skippedWords: [],
    timeLeft: 0,
    endTime: 0,
    interval: null,
    settings: { lists: [], duration: 60, maxSkips: 3, lang: defaultLang, theme: "auto", muted: false, teams: [] },
    teams: [],
    currentTeam: 0,
  };

  const STORAGE_KEY = "devine-expression-settings";
  const ACTION_COOLDOWN_MS = 250;
  let lastActionTime = 0;
  let wakeLock = null;

  async function requestWakeLock() {
    if (!("wakeLock" in navigator) || wakeLock) return;
    try {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => { wakeLock = null; });
    } catch (_) { /* wake lock unavailable or denied */ }
  }

  function releaseWakeLock() {
    if (!wakeLock) return;
    try { wakeLock.release(); } catch (_) { /* ignore */ }
    wakeLock = null;
  }

  function t(key, ...args) { return translate(state.settings.lang, key, ...args); }

  function applyLanguage(lang) {
    applyTranslatedLanguage(lang, { state, elements: el, updateListInfo, updateHud });
  }

  function updateReadyContext() {
    const team = state.teams[state.currentTeam];
    if (!team) return;
    el.readyPlayer.textContent = team.name || `${state.settings.lang === "fr" ? "Joueur" : "Player"} ${state.currentTeam + 1}`;
    el.readyDetails.textContent = `${t("currentTurn", state.currentTeam + 1, state.teams.length)} · ${t("currentScore")}: ${team.score || 0}`;
  }

  function show(screenId) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
    $(screenId).classList.add("active");
  }

  function shuffle(array) {
    const a = array.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const listLoader = createListLoader(CONFIG, () => state.settings.lang);
  const { loadLists, loadWordsFromFiles } = listLoader;

  /* ---------- Settings ---------- */
  function saveSettings() {
    try {
      state.settings.teams = state.teams;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.settings));
    } catch (_) { /* storage unavailable */ }
  }

  function restoreSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved) {
        // Compatibility with legacy single-list setting
        if (!Array.isArray(saved.lists)) {
          saved.lists = saved.list ? [saved.list] : [];
        }
        delete saved.list;
        Object.assign(state.settings, saved);
        if (!["auto", "light", "dark"].includes(state.settings.theme)) state.settings.theme = "auto";
        state.settings.muted = !!state.settings.muted;
      }
    } catch (_) { /* ignore */ }
  }

  function getSelectedLists() {
    return el.listSelect.value ? [el.listSelect.value] : [];
  }

  function renderTeamEditor() {
    el.teamCount.innerHTML = "";
    for (let count = 3; count <= 6; count++) {
      const button = document.createElement("button");
      button.type = "button"; button.className = `preset${state.teams.length === count ? " active" : ""}`;
      button.textContent = count; button.dataset.count = count;
      button.setAttribute("aria-label", `${t("teamCountChoice", count)}`);
      button.setAttribute("aria-pressed", String(state.teams.length === count));
      el.teamCount.appendChild(button);
    }
    el.teamNames.innerHTML = "";
    state.teams.forEach((team, index) => {
      const input = document.createElement("input");
      input.type = "text"; input.maxLength = 32; input.value = team.name;
      input.placeholder = `${state.settings.lang === "fr" ? "Joueur" : "Player"} ${index + 1}`;
      input.setAttribute("aria-label", input.placeholder);
      input.addEventListener("input", () => { team.name = input.value; saveSettings(); });
      el.teamNames.appendChild(input);
    });
  }

  function setTeamCount(count) {
    const prior = state.teams.slice();
    state.teams = Array.from({ length: count }, (_, i) => prior[i] || ({ name: `${state.settings.lang === "fr" ? "Joueur" : "Player"} ${i + 1}`, score: 0 }));
    renderTeamEditor(); saveSettings();
  }

  function readSettingsFromForm() {
    const rawDuration = parseInt(el.duration.value, 10);
    const duration = Number.isNaN(rawDuration) ? 60 : Math.max(10, Math.min(600, rawDuration));
    const rawSkips = parseInt(el.maxSkips.value, 10);
    const maxSkips = Number.isNaN(rawSkips) ? 3 : Math.max(0, Math.min(99, rawSkips));

    el.duration.value = String(duration);
    el.maxSkips.value = String(maxSkips);

    state.settings = {
      ...state.settings,
      lists: getSelectedLists(),
      duration,
      maxSkips,
      teams: state.teams,
    };
    saveSettings();
  }

  function applySettingsToForm() {
    const allowedDurations = [30, 60, 90, 120];
    const allowedSkips = [0, 3, 5, 10];
    const duration = allowedDurations.includes(Number(state.settings.duration)) ? Number(state.settings.duration) : 60;
    const maxSkips = allowedSkips.includes(Number(state.settings.maxSkips)) ? Number(state.settings.maxSkips) : 3;

    state.settings.duration = duration;
    state.settings.maxSkips = maxSkips;

    el.duration.value = String(duration);
    el.maxSkips.value = String(maxSkips);
    el.languageSelect.value = state.settings.lang || "en";
    el.themeSelect.value = state.settings.theme || "auto";
    el.muteToggle.checked = !!state.settings.muted;
    state.teams = Array.isArray(state.settings.teams) ? state.settings.teams.map((team) => ({ name: team.name, score: Number(team.score) || 0 })) : [];
    if (state.teams.length < 3 || state.teams.length > 6) state.teams = Array.from({ length: 3 }, (_, i) => ({ name: `${state.settings.lang === "fr" ? "Joueur" : "Player"} ${i + 1}`, score: 0 }));
    document.documentElement.dataset.theme = state.settings.theme === "auto" ? "" : state.settings.theme;
    renderTeamEditor();
  }

  async function updateListInfo() {
    const files = getSelectedLists();
    if (!files.length) { el.listInfo.textContent = t("selectAtLeastOne"); return; }
    try {
      const words = await loadWordsFromFiles(files);
      // Avoid displaying stale results if selection changed in the meantime
      if (getSelectedLists().join("|") !== files.join("|")) return;
      el.listInfo.textContent = t("listInfoCount", words.length, files.length);
    } catch (_) {
      el.listInfo.textContent = "";
    }
  }

  /* ---------- Game ---------- */
  async function startGame() {
    el.setupError.textContent = "";
    readSettingsFromForm();
    state.teams.forEach((team, index) => { team.name = el.teamNames.querySelectorAll("input")[index]?.value.trim() || `${state.settings.lang === "fr" ? "Joueur" : "Player"} ${index + 1}`; });
    state.settings.teams = state.teams;
    saveSettings();

    if (!state.lists.length) {
      el.setupError.textContent = t("noListsAvailable");
      return;
    }
    if (!state.settings.lists.length) {
      el.setupError.textContent = t("selectAtLeastOne");
      return;
    }

    try {
      const words = await loadWordsFromFiles(state.settings.lists);
      if (!words.length) {
        el.setupError.textContent = t("selectedListsEmpty");
        return;
      }
      state.words = shuffle(words);
      state.index = 0;
      updateReadyContext();
      show("screen-ready");
    } catch (err) {
      el.setupError.textContent = err.message;
    }
  }

  function currentWord() {
    return state.words[state.index];
  }

  function nextWord() {
    state.index++;
    if (state.index >= state.words.length) {
      // All words have been shown: reshuffle
      state.words = shuffle(state.words);
      state.index = 0;
    }
    el.expression.textContent = currentWord();
  }

  function skipsRemaining() {
    return Math.max(0, state.settings.maxSkips - state.skipsUsed);
  }

  function updateHud() {
    el.timer.textContent = state.timeLeft;
    el.timer.classList.toggle("warning", state.timeLeft <= 10);
    const progress = Math.max(0, Math.min(1, state.timeLeft / Math.max(1, state.settings.duration)));
    el.timerProgress.style.strokeDashoffset = String(263.89 * (1 - progress));
    el.timerProgress.classList.toggle("warning", state.timeLeft <= 10);
    el.score.textContent = `✔ ${state.score}`;

    const left = skipsRemaining();
    el.skips.textContent = t("skipsLeft", left);
    el.btnSkip.disabled = left <= 0;
  }

  function stopTimer() {
    clearInterval(state.interval);
    state.interval = null;
    state.endTime = 0;
  }

  function startRound() {
    getAudioContext();
    state.score = 0;
    state.skipsUsed = 0;
    state.foundWords = [];
    state.skippedWords = [];
    state.timeLeft = state.settings.duration;
    state.endTime = Date.now() + state.settings.duration * 1000;
    lastActionTime = 0;

    el.expression.textContent = currentWord();
    updateHud();
    show("screen-game");
    requestWakeLock();

    clearInterval(state.interval);
    state.interval = setInterval(tick, 250);
  }

  function tick() {
    if (!state.endTime) return;
    const remaining = Math.max(0, Math.ceil((state.endTime - Date.now()) / 1000));
    if (remaining !== state.timeLeft) {
      state.timeLeft = remaining;
      updateHud();
    }
    if (remaining <= 0) endRound();
  }

  function canTriggerAction() {
    const now = Date.now();
    if (now - lastActionTime < ACTION_COOLDOWN_MS) return false;
    lastActionTime = now;
    return true;
  }

  function cardFeedback(kind) {
    el.card.classList.remove("feedback-found", "feedback-skip");
    void el.card.offsetWidth;
    el.card.classList.add(kind === "found" ? "feedback-found" : "feedback-skip");
    setTimeout(() => el.card.classList.remove("feedback-found", "feedback-skip"), 380);
  }

  function found() {
    if (!canTriggerAction()) return;
    cardFeedback("found"); actionCue("found", state.settings.muted);
    state.foundWords.push(currentWord());
    state.score++;
    nextWord();
    updateHud();
  }

  function skip() {
    if (skipsRemaining() <= 0 || !canTriggerAction()) return;
    cardFeedback("skip"); actionCue("skip", state.settings.muted);
    state.skippedWords.push(currentWord());
    state.skipsUsed++;
    nextWord();
    updateHud();
  }

  function renderSummaryGroup(heading, words, tagClass) {
    if (!words.length) return null;
    const group = document.createElement("div");
    group.className = "summary-group";

    const title = document.createElement("h3");
    title.textContent = `${heading} (${words.length})`;
    group.appendChild(title);

    const list = document.createElement("div");
    list.className = "summary-list";
    words.forEach((word) => {
      const tag = document.createElement("button");
      tag.type = "button";
      tag.className = `summary-tag ${tagClass}`;
      tag.textContent = word;
      tag.setAttribute("aria-label", `${word} — ${state.settings.lang === "fr" ? "changer trouvé/passé" : "toggle found/skipped"}`);
      tag.addEventListener("click", () => {
        const from = tag.classList.contains("found") ? state.foundWords : state.skippedWords;
        const to = from === state.foundWords ? state.skippedWords : state.foundWords;
        const index = from.indexOf(word);
        if (index < 0) return;
        from.splice(index, 1); to.push(word);
        state.score = state.foundWords.length;
        el.finalScore.textContent = state.score;
        renderRoundSummary();
      });
      list.appendChild(tag);
    });
    group.appendChild(list);
    return group;
  }

  function renderRoundSummary() {
    el.roundSummary.innerHTML = "";
    const foundGroup = renderSummaryGroup(t("foundWordsHeading"), state.foundWords, "found");
    const skippedGroup = renderSummaryGroup(t("skippedWordsHeading"), state.skippedWords, "skip");
    if (foundGroup) el.roundSummary.appendChild(foundGroup);
    if (skippedGroup) el.roundSummary.appendChild(skippedGroup);
  }

  function renderTeamScores() {
    el.teamScores.innerHTML = "";
    state.teams.forEach((team, index) => {
      const row = document.createElement("div"); row.className = `team-score-row${index === state.currentTeam ? " current" : ""}`;
      const name = document.createElement("span"); name.className = "team-score-name"; name.textContent = team.name || `Player ${index + 1}`;
      const total = document.createElement("span"); total.className = "team-score-total"; total.textContent = String(team.score);
      const button = document.createElement("button"); button.type = "button"; button.className = "team-award"; button.textContent = "+1";
      button.setAttribute("aria-label", `${t("awardPoint")}: ${name.textContent}`);
      button.addEventListener("click", () => { team.score += 1; total.textContent = String(team.score); saveSettings(); });
      row.append(name, total, button); el.teamScores.appendChild(row);
    });
  }

  function endRound() {
    closeConfirm();
    stopTimer();
    releaseWakeLock();

    state.index++; // the word shown at the end won't be replayed immediately
    if (state.index >= state.words.length) {
      state.words = shuffle(state.words);
      state.index = 0;
    }

    el.finalScore.textContent = state.score;
    el.finalSkips.textContent = t("finalSkipsLimited", state.skipsUsed, state.settings.maxSkips);

    renderRoundSummary();
    renderTeamScores();

    show("screen-end");

    if (!state.settings.muted) {
      playBellSound();
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    }
  }

  /* ---------- Quit game ---------- */
  function askQuit() {
    el.modal.classList.remove("hidden");
    $("confirm-no").focus();
  }

  function closeConfirm() {
    el.modal.classList.add("hidden");
  }

  function cancelQuit() {
    closeConfirm();
  }

  function confirmQuit() {
    closeConfirm();
    stopTimer();
    releaseWakeLock();
    show("screen-setup");
  }

  /* ---------- Settings modal ---------- */
  function openSettings() {
    el.settingsModal.classList.remove("hidden");
    el.languageSelect.focus();
  }

  function closeSettings() {
    el.settingsModal.classList.add("hidden");
  }

  /* ---------- Initialization ---------- */
  async function init() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }

    restoreSettings();
    applySettingsToForm();
    applyLanguage(state.settings.lang);

    try {
      state.lists = await loadLists();
    } catch (err) {
      el.setupError.textContent = t("loadListsError");
      console.error(err);
      return;
    }

    // Initial selection: saved settings, otherwise A1 by default, otherwise first list
    const savedValid = state.settings.lists.find((f) => state.lists.some((l) => l.file === f));
    const defaultA1 = state.lists.find((l) => l.file === "A1_level.txt" || l.name === "A1");
    const selected = savedValid || (defaultA1 ? defaultA1.file : state.lists[0]?.file);

    el.listSelect.innerHTML = "";
    state.lists.forEach((l) => {
      const option = document.createElement("option");
      option.value = l.file;
      option.textContent = l.name;
      option.selected = l.file === selected;
      el.listSelect.appendChild(option);
    });
    updateListInfo();
  }

  /* ---------- Events ---------- */
  el.listSelect.addEventListener("change", updateListInfo);
  el.teamCount.addEventListener("click", (event) => { const button = event.target.closest("[data-count]"); if (button) setTeamCount(Number(button.dataset.count)); });

  $("btn-settings").addEventListener("click", openSettings);
  $("settings-close").addEventListener("click", closeSettings);
  el.settingsModal.addEventListener("click", (e) => {
    if (e.target === el.settingsModal) closeSettings();
  });
  el.languageSelect.addEventListener("change", (e) => {
    applyLanguage(e.target.value); renderTeamEditor(); saveSettings();
  });
  el.themeSelect.addEventListener("change", (e) => {
    state.settings.theme = e.target.value;
    if (e.target.value === "auto") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = e.target.value;
    saveSettings();
  });
  el.muteToggle.addEventListener("change", () => { state.settings.muted = el.muteToggle.checked; saveSettings(); });

  $("btn-start").addEventListener("click", startGame);
  $("btn-go").addEventListener("click", startRound);
  el.btnFound.addEventListener("click", found);
  el.btnSkip.addEventListener("click", skip);
  el.btnQuit.addEventListener("click", askQuit);
  $("btn-next-turn").addEventListener("click", () => { state.currentTeam = (state.currentTeam + 1) % state.teams.length; updateReadyContext(); show("screen-ready"); });

  $("confirm-no").addEventListener("click", cancelQuit);
  $("confirm-yes").addEventListener("click", confirmQuit);
  el.modal.addEventListener("click", (e) => {
    if (e.target === el.modal) cancelQuit(); // click outside box
  });

  document.querySelectorAll('[data-action="to-setup"]').forEach((b) =>
    b.addEventListener("click", () => {
      stopTimer();
      releaseWakeLock();
      show("screen-setup");
    })
  );

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && $("screen-game").classList.contains("active")) {
      tick();
      requestWakeLock();
    }
  });

  // Touch gestures: right = found, left = skip. Keep vertical scrolling natural.
  let touchStart = null;
  el.card.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1 || !$("screen-game").classList.contains("active")) return;
    touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }, { passive: true });
  el.card.addEventListener("touchmove", (event) => {
    if (!touchStart || event.touches.length !== 1) return;
    const dx = event.touches[0].clientX - touchStart.x;
    const dy = event.touches[0].clientY - touchStart.y;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8) {
      el.card.classList.add("dragging");
      el.card.style.transform = `translateX(${Math.max(-90, Math.min(90, dx))}px)`;
      el.card.style.backgroundColor = dx > 0 ? "color-mix(in srgb, var(--found) 20%, var(--card))" : "color-mix(in srgb, var(--skip) 20%, var(--card))";
    }
  }, { passive: true });
  function finishSwipe(event) {
    if (!touchStart) return;
    const touch = event.changedTouches[0]; const dx = touch.clientX - touchStart.x; const dy = touch.clientY - touchStart.y;
    touchStart = null; el.card.classList.remove("dragging"); el.card.style.transform = ""; el.card.style.backgroundColor = "";
    if (Math.abs(dx) >= 70 && Math.abs(dx) > Math.abs(dy) * 1.25) { if (dx > 0) found(); else skip(); }
  }
  el.card.addEventListener("touchend", finishSwipe, { passive: true });
  el.card.addEventListener("touchcancel", finishSwipe, { passive: true });

  // Keyboard shortcuts (desktop)
  document.addEventListener("keydown", (e) => {
    const confirmOpen = !el.modal.classList.contains("hidden");
    const settingsOpen = !el.settingsModal.classList.contains("hidden");

    if (settingsOpen) {
      if (e.code === "Escape") closeSettings();
      return;
    }

    if (confirmOpen) {
      if (e.code === "Escape") cancelQuit();
      return; // no game shortcuts during confirmation
    }

    if (!$("screen-game").classList.contains("active")) return;
    if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); found(); }
    if (e.code === "ArrowRight") skip();
    if (e.code === "Escape") askQuit();
  });

  init();
