(() => {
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

  /* ---------- Translations ---------- */
  const TRANSLATIONS = {
    en: {
      listsLegend: "Difficulty level",
      durationLabel: "Round duration (seconds)",
      maxSkipsLabel: "Allowed skips per round",
      unlimitedSkips: "Unlimited skips",
      playBtn: "Play",
      readyTitle: "Ready?",
      readyHint: "The timer starts when you press the button.",
      startRoundBtn: "Start round",
      setupLink: "Settings",
      quitAria: "Quit game",
      settingsAria: "Settings",
      skipBtn: "Skip ⏭",
      foundBtn: "Found ✔",
      shortcutsHint: "Shortcuts: Space = found · → = skip · Esc = quit",
      timeUpTitle: "⏱ Time's up!",
      wordsFound: "word(s) found",
      foundWordsHeading: "Found",
      skippedWordsHeading: "Skipped",
      nextPlayerBtn: "Next player",
      mainMenuLink: "Main menu",
      quitTitle: "End game?",
      quitMessage: "The current round will be abandoned and you will return to the main menu.",
      keepPlayingBtn: "Keep playing",
      quitBtn: "Quit",
      settingsTitle: "⚙️ Settings",
      languageLabel: "Language",
      themeLabel: "Appearance",
      themeAuto: "System",
      themeLight: "Light",
      themeDark: "Dark",
      muteLabel: "Mute sounds and haptics",
      playersLegend: "Players / teams (3–6)",
      awardPoint: "Award one point",
      closeBtn: "Close",
      selectAtLeastOne: "Select a difficulty level.",
      listInfoCount: (words) => `${words} word(s) in this level`,
      noListsAvailable: "No lists available.",
      selectedListsEmpty: "The selected list is empty.",
      skipsUnlimited: "Skips: ∞",
      skipsLeft: (n) => `Skips: ${n}`,
      finalSkipsUnlimited: (used) => `${used} skip(s) used`,
      finalSkipsLimited: (used, max) => `${used} / ${max} skip(s) used`,
      loadListsError: "Unable to load lists. Check the \"lists\" folder (or set owner/repo in CONFIG).",
    },
    fr: {
      listsLegend: "Niveau de difficulté",
      durationLabel: "Durée d'une manche (secondes)",
      maxSkipsLabel: "Passes autorisées par manche",
      unlimitedSkips: "Passes illimitées",
      playBtn: "Jouer",
      readyTitle: "Prêt ?",
      readyHint: "Le chrono démarre quand vous appuyez sur le bouton.",
      startRoundBtn: "Lancer la manche",
      setupLink: "Réglages",
      quitAria: "Quitter la partie",
      settingsAria: "Paramètres",
      skipBtn: "Passer ⏭",
      foundBtn: "Trouvé ✔",
      shortcutsHint: "Raccourcis : Espace = trouvé · → = passer · Échap = quitter",
      timeUpTitle: "⏱ Temps écoulé !",
      wordsFound: "expression(s) trouvée(s)",
      foundWordsHeading: "Trouvé",
      skippedWordsHeading: "Passé",
      nextPlayerBtn: "Joueur suivant",
      mainMenuLink: "Menu principal",
      quitTitle: "Arrêter la partie ?",
      quitMessage: "La manche en cours sera abandonnée et vous reviendrez au menu principal.",
      keepPlayingBtn: "Continuer à jouer",
      quitBtn: "Quitter",
      settingsTitle: "⚙️ Paramètres",
      languageLabel: "Langue",
      themeLabel: "Apparence",
      themeAuto: "Système",
      themeLight: "Clair",
      themeDark: "Sombre",
      muteLabel: "Couper sons et vibrations",
      playersLegend: "Joueurs / équipes (3–6)",
      awardPoint: "Attribuer un point",
      closeBtn: "Fermer",
      selectAtLeastOne: "Sélectionnez un niveau de difficulté.",
      listInfoCount: (words) => `${words} expression(s) dans ce niveau`,
      noListsAvailable: "Aucune liste disponible.",
      selectedListsEmpty: "La liste sélectionnée est vide.",
      skipsUnlimited: "Passes : ∞",
      skipsLeft: (n) => `Passes : ${n}`,
      finalSkipsUnlimited: (used) => `${used} passe(s) utilisée(s)`,
      finalSkipsLimited: (used, max) => `${used} / ${max} passe(s) utilisée(s)`,
      loadListsError: "Impossible de charger les listes. Vérifiez le dossier « lists » (ou renseignez owner/repo dans CONFIG).",
    },
  };

  /* ---------- Utilities ---------- */
  const $ = (id) => document.getElementById(id);

  const el = {
    listSelect: $("list-select"),
    listInfo: $("list-info"),
    duration: $("duration"),
    maxSkips: $("max-skips"),
    unlimited: $("unlimited-skips"),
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
    durationDisplay: $("duration-display"),
    skipsDisplay: $("skips-display"),
    teamCount: $("team-count"),
    teamNames: $("team-names"),
    teamScores: $("team-scores"),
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
    interval: null,
    settings: { lists: [], duration: 60, maxSkips: 3, unlimited: false, lang: defaultLang, theme: "auto", muted: false, teams: [] },
    teams: [],
    currentTeam: 0,
  };

  const STORAGE_KEY = "devine-expression-settings";
  const ACTION_COOLDOWN_MS = 250;
  let lastActionTime = 0;
  let wakeLock = null;
  let audioCtx = null;
  const wordCache = new Map();

  function getAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) audioCtx = new AudioContextClass();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playBellSound() {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const partials = [
        { freq: 880, gain: 0.35, decay: 1.4 },
        { freq: 1760, gain: 0.18, decay: 1.0 },
        { freq: 2640, gain: 0.08, decay: 0.7 },
      ];
      [0, 0.45].forEach((offset) => {
        const start = now + offset;
        partials.forEach(({ freq, gain, decay }) => {
          const osc = ctx.createOscillator();
          const amp = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, start);
          amp.gain.setValueAtTime(0.001, start);
          amp.gain.exponentialRampToValueAtTime(gain, start + 0.01);
          amp.gain.exponentialRampToValueAtTime(0.0001, start + decay);
          osc.connect(amp);
          amp.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + decay);
        });
      });
    } catch (_) { /* audio playback unavailable */ }
  }

  function t(key, ...args) {
    const lang = TRANSLATIONS[state.settings.lang] ? state.settings.lang : "en";
    const entry = TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key];
    return typeof entry === "function" ? entry(...args) : entry;
  }

  function applyLanguage(lang) {
    const validLang = TRANSLATIONS[lang] ? lang : "en";
    state.settings.lang = validLang;
    document.documentElement.lang = validLang;
    el.languageSelect.value = validLang;

    document.querySelectorAll("[data-i18n]").forEach((node) => {
      node.textContent = t(node.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((node) => {
      node.setAttribute("aria-label", t(node.dataset.i18nAria));
    });

    updateListInfo();
    updateHud();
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

  // "A1-B2.txt" -> "A1-B2" ; "films_cultes.txt" -> "Films cultes"
  function prettifyName(file) {
    const base = file.replace(/\.txt$/i, "").replace(/_+/g, " ").trim();
    return base.charAt(0).toUpperCase() + base.slice(1);
  }

  /* ---------- Wake Lock ---------- */
  async function requestWakeLock() {
    if (!("wakeLock" in navigator) || wakeLock) return;
    try {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => {
        wakeLock = null;
      });
    } catch (_) { /* wake lock unavailable or denied */ }
  }

  function releaseWakeLock() {
    if (!wakeLock) return;
    wakeLock.release().catch(() => {});
    wakeLock = null;
  }

  /* ---------- GitHub repo detection ---------- */
  function detectRepo() {
    if (CONFIG.owner && CONFIG.repo) {
      return { owner: CONFIG.owner, repo: CONFIG.repo };
    }
    const host = location.hostname;
    if (host.endsWith(".github.io")) {
      const owner = host.split(".")[0];
      const repo = location.pathname.split("/").filter(Boolean)[0] || `${owner}.github.io`;
      return { owner, repo };
    }
    return null;
  }

  /* ---------- Loading lists ---------- */
  async function loadListsFromApi() {
    const info = detectRepo();
    if (!info) throw new Error("GitHub repository not detected");

    let url = `https://api.github.com/repos/${info.owner}/${info.repo}/contents/${CONFIG.listsDir}`;
    if (CONFIG.branch) url += `?ref=${encodeURIComponent(CONFIG.branch)}`;

    const res = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
    if (!res.ok) throw new Error(`GitHub API: ${res.status}`);

    const items = await res.json();
    return items
      .filter((i) => i.type === "file" && /\.txt$/i.test(i.name))
      .sort((a, b) => a.name.localeCompare(b.name, state.settings.lang, { numeric: true }))
      .map((i) => ({ file: i.name, name: prettifyName(i.name) }));
  }

  async function loadListsFromIndex() {
    const res = await fetch(`${CONFIG.listsDir}/index.json`, { cache: "no-cache" });
    if (!res.ok) throw new Error("index.json not found");
    const data = await res.json();
    return data.map((e) =>
      typeof e === "string"
        ? { file: e, name: prettifyName(e) }
        : { file: e.file, name: e.name || prettifyName(e.file) }
    );
  }

  async function loadLists() {
    try {
      const lists = await loadListsFromIndex();
      if (lists.length) return lists;
      throw new Error("No list found in index.json");
    } catch (err) {
      console.warn("index.json unavailable, trying GitHub API:", err.message);
      return loadListsFromApi();
    }
  }

  async function loadWords(file) {
    if (wordCache.has(file)) return wordCache.get(file);
    const res = await fetch(`${CONFIG.listsDir}/${encodeURIComponent(file)}`, { cache: "no-cache" });
    if (!res.ok) throw new Error(`Unable to load ${file}`);
    const text = await res.text();
    const words = [
      ...new Set(
        text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l && !l.startsWith("#"))
      ),
    ];
    wordCache.set(file, words);
    return words;
  }

  // Load and merge multiple lists (without duplicates)
  async function loadWordsFromFiles(files) {
    const results = await Promise.all(files.map(loadWords));
    return [...new Set(results.flat())];
  }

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
    return Array.from(el.listSelect.querySelectorAll('input[type="radio"]:checked'))
      .map((rb) => rb.value);
  }

  function syncPresetControls() {
    el.durationDisplay.textContent = `${el.duration.value}s`;
    el.skipsDisplay.textContent = el.unlimited.checked ? "∞" : el.maxSkips.value;
    document.querySelectorAll("#duration-presets .preset").forEach((button) => button.classList.toggle("active", button.dataset.value === el.duration.value));
    document.querySelectorAll("#skip-presets .preset").forEach((button) => button.classList.toggle("active", button.dataset.value === (el.unlimited.checked ? "infinity" : el.maxSkips.value)));
  }

  function renderTeamEditor() {
    el.teamCount.innerHTML = "";
    for (let count = 3; count <= 6; count++) {
      const button = document.createElement("button");
      button.type = "button"; button.className = `preset${state.teams.length === count ? " active" : ""}`;
      button.textContent = count; button.dataset.count = count;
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

    el.duration.value = duration;
    el.maxSkips.value = maxSkips;

    state.settings = {
      ...state.settings,
      lists: getSelectedLists(),
      duration,
      maxSkips,
      unlimited: el.unlimited.checked,
      teams: state.teams,
    };
    saveSettings();
  }

  function applySettingsToForm() {
    el.duration.value = state.settings.duration;
    el.maxSkips.value = state.settings.maxSkips;
    el.unlimited.checked = state.settings.unlimited;
    el.maxSkips.disabled = state.settings.unlimited;
    el.languageSelect.value = state.settings.lang || "en";
    el.themeSelect.value = state.settings.theme || "auto";
    el.muteToggle.checked = !!state.settings.muted;
    state.teams = Array.isArray(state.settings.teams) ? state.settings.teams.map((team) => ({ name: team.name, score: Number(team.score) || 0 })) : [];
    if (state.teams.length < 3 || state.teams.length > 6) state.teams = Array.from({ length: 3 }, (_, i) => ({ name: `${state.settings.lang === "fr" ? "Joueur" : "Player"} ${i + 1}`, score: 0 }));
    document.documentElement.dataset.theme = state.settings.theme === "auto" ? "" : state.settings.theme;
    renderTeamEditor();
    syncPresetControls();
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
    return state.settings.unlimited
      ? Infinity
      : Math.max(0, state.settings.maxSkips - state.skipsUsed);
  }

  function updateHud() {
    el.timer.textContent = state.timeLeft;
    el.timer.classList.toggle("warning", state.timeLeft <= 10);
    const progress = Math.max(0, Math.min(1, state.timeLeft / Math.max(1, state.settings.duration)));
    el.timerProgress.style.strokeDashoffset = String(263.89 * (1 - progress));
    el.timerProgress.classList.toggle("warning", state.timeLeft <= 10);
    el.score.textContent = `✔ ${state.score}`;

    if (state.settings.unlimited) {
      el.skips.textContent = t("skipsUnlimited");
      el.btnSkip.disabled = false;
    } else {
      const left = skipsRemaining();
      el.skips.textContent = t("skipsLeft", left);
      el.btnSkip.disabled = left <= 0;
    }
  }

  function startRound() {
    getAudioContext();
    state.score = 0;
    state.skipsUsed = 0;
    state.foundWords = [];
    state.skippedWords = [];
    state.timeLeft = state.settings.duration;
    lastActionTime = 0;

    el.expression.textContent = currentWord();
    updateHud();
    show("screen-game");
    requestWakeLock();

    clearInterval(state.interval);
    state.interval = setInterval(tick, 1000);
  }

  function tick() {
    state.timeLeft--;
    updateHud();
    if (state.timeLeft <= 0) endRound();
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

  function actionCue(kind) {
    if (state.settings.muted) return;
    try {
      const ctx = getAudioContext();
      if (ctx) {
        const osc = ctx.createOscillator(); const gain = ctx.createGain();
        osc.type = "sine"; osc.frequency.value = kind === "found" ? 740 : 330;
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.16);
        osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.17);
      }
      if (navigator.vibrate) navigator.vibrate(kind === "found" ? 24 : [12, 24, 12]);
    } catch (_) { /* audio or haptics unavailable */ }
  }

  function found() {
    if (!canTriggerAction()) return;
    cardFeedback("found"); actionCue("found");
    state.foundWords.push(currentWord());
    state.score++;
    nextWord();
    updateHud();
  }

  function skip() {
    if (skipsRemaining() <= 0 || !canTriggerAction()) return;
    cardFeedback("skip"); actionCue("skip");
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
    clearInterval(state.interval);
    state.interval = null;
    releaseWakeLock();

    state.index++; // the word shown at the end won't be replayed immediately
    if (state.index >= state.words.length) {
      state.words = shuffle(state.words);
      state.index = 0;
    }

    el.finalScore.textContent = state.score;
    el.finalSkips.textContent = state.settings.unlimited
      ? t("finalSkipsUnlimited", state.skipsUsed)
      : t("finalSkipsLimited", state.skipsUsed, state.settings.maxSkips);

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
    clearInterval(state.interval);
    state.interval = null;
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
      const label = document.createElement("label");
      label.className = "checkbox";
      const rb = document.createElement("input");
      rb.type = "radio";
      rb.name = "difficulty-level";
      rb.value = l.file;
      rb.checked = l.file === selected;
      label.appendChild(rb);
      label.appendChild(document.createTextNode(l.name));
      el.listSelect.appendChild(label);
    });
    updateListInfo();
  }

  /* ---------- Events ---------- */
  el.listSelect.addEventListener("change", updateListInfo);
  document.querySelectorAll("#duration-presets .preset").forEach((button) => button.addEventListener("click", () => { el.duration.value = button.dataset.value; syncPresetControls(); }));
  document.querySelectorAll("#skip-presets .preset").forEach((button) => button.addEventListener("click", () => { el.unlimited.checked = button.dataset.value === "infinity"; if (!el.unlimited.checked) el.maxSkips.value = button.dataset.value; syncPresetControls(); }));
  document.querySelectorAll(".setting-stepper").forEach((stepper) => stepper.addEventListener("click", (event) => {
    const button = event.target.closest("[data-step]"); if (!button) return;
    if (stepper.dataset.control === "duration") el.duration.value = Math.max(10, Math.min(600, Number(el.duration.value) + Number(button.dataset.step)));
    else { el.unlimited.checked = false; el.maxSkips.value = Math.max(0, Math.min(99, Number(el.maxSkips.value) + Number(button.dataset.step))); }
    syncPresetControls();
  }));
  el.teamCount.addEventListener("click", (event) => { const button = event.target.closest("[data-count]"); if (button) setTeamCount(Number(button.dataset.count)); });
  el.unlimited.addEventListener("change", () => {
    el.maxSkips.disabled = el.unlimited.checked;
  });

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
  $("btn-next-turn").addEventListener("click", () => { state.currentTeam = (state.currentTeam + 1) % state.teams.length; show("screen-ready"); });

  $("confirm-no").addEventListener("click", cancelQuit);
  $("confirm-yes").addEventListener("click", confirmQuit);
  el.modal.addEventListener("click", (e) => {
    if (e.target === el.modal) cancelQuit(); // click outside box
  });

  document.querySelectorAll('[data-action="to-setup"]').forEach((b) =>
    b.addEventListener("click", () => {
      clearInterval(state.interval);
      state.interval = null;
      releaseWakeLock();
      show("screen-setup");
    })
  );

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && $("screen-game").classList.contains("active")) {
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
})();
