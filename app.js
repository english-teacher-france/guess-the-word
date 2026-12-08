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
      listsLegend: "Lists (one or more)",
      durationLabel: "Round duration (seconds)",
      maxSkipsLabel: "Allowed skips per round",
      unlimitedSkips: "Unlimited skips",
      playBtn: "Play",
      readyTitle: "Ready?",
      readyHint: "The timer starts when you press the button.",
      startRoundBtn: "Start round",
      setupLink: "Settings",
      pauseAria: "Pause",
      quitAria: "Quit game",
      settingsAria: "Settings",
      pauseOverlay: "⏸ Paused",
      skipBtn: "Skip ⏭",
      foundBtn: "Found ✔",
      shortcutsHint: "Shortcuts: Space = found · → = skip · P = pause · Esc = quit",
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
      closeBtn: "Close",
      selectAtLeastOne: "Select at least one list.",
      listInfoCount: (words, files) => `${words} word(s) in ${files} selected list(s)`,
      noListsAvailable: "No lists available.",
      selectedListsEmpty: "The selected lists are empty.",
      skipsUnlimited: "Skips: ∞",
      skipsLeft: (n) => `Skips: ${n}`,
      finalSkipsUnlimited: (used) => `${used} skip(s) used`,
      finalSkipsLimited: (used, max) => `${used} / ${max} skip(s) used`,
      loadListsError: "Unable to load lists. Check the \"lists\" folder (or set owner/repo in CONFIG).",
    },
    fr: {
      listsLegend: "Listes (une ou plusieurs)",
      durationLabel: "Durée d'une manche (secondes)",
      maxSkipsLabel: "Passes autorisées par manche",
      unlimitedSkips: "Passes illimitées",
      playBtn: "Jouer",
      readyTitle: "Prêt ?",
      readyHint: "Le chrono démarre quand vous appuyez sur le bouton.",
      startRoundBtn: "Lancer la manche",
      setupLink: "Réglages",
      pauseAria: "Pause",
      quitAria: "Quitter la partie",
      settingsAria: "Paramètres",
      pauseOverlay: "⏸ Pause",
      skipBtn: "Passer ⏭",
      foundBtn: "Trouvé ✔",
      shortcutsHint: "Raccourcis : Espace = trouvé · → = passer · P = pause · Échap = quitter",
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
      closeBtn: "Fermer",
      selectAtLeastOne: "Sélectionnez au moins une liste.",
      listInfoCount: (words, files) => `${words} expression(s) dans ${files} liste(s) sélectionnée(s)`,
      noListsAvailable: "Aucune liste disponible.",
      selectedListsEmpty: "Les listes sélectionnées sont vides.",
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
    btnPause: $("btn-pause"),
    btnQuit: $("btn-quit"),
    pauseOverlay: $("pause-overlay"),
    finalScore: $("final-score"),
    finalSkips: $("final-skips"),
    roundSummary: $("round-summary"),
    modal: $("confirm-modal"),
    settingsModal: $("settings-modal"),
    languageSelect: $("language-select"),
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
    paused: false,
    settings: { lists: [], duration: 60, maxSkips: 3, unlimited: false, lang: defaultLang },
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
      const lists = await loadListsFromApi();
      if (lists.length) return lists;
      throw new Error("No .txt file found via API");
    } catch (err) {
      console.warn("GitHub API unavailable, trying index.json:", err.message);
      return loadListsFromIndex();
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
      }
    } catch (_) { /* ignore */ }
  }

  function getSelectedLists() {
    return Array.from(el.listSelect.querySelectorAll('input[type="checkbox"]:checked'))
      .map((cb) => cb.value);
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
    };
    saveSettings();
  }

  function applySettingsToForm() {
    el.duration.value = state.settings.duration;
    el.maxSkips.value = state.settings.maxSkips;
    el.unlimited.checked = state.settings.unlimited;
    el.maxSkips.disabled = state.settings.unlimited;
    el.languageSelect.value = state.settings.lang || "en";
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
    state.paused = false;
    lastActionTime = 0;

    el.pauseOverlay.classList.add("hidden");
    el.btnPause.textContent = "⏸";
    el.expression.textContent = currentWord();
    updateHud();
    show("screen-game");
    requestWakeLock();

    clearInterval(state.interval);
    state.interval = setInterval(tick, 1000);
  }

  function tick() {
    if (state.paused) return;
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

  function found() {
    if (state.paused || !canTriggerAction()) return;
    state.foundWords.push(currentWord());
    state.score++;
    nextWord();
    updateHud();
  }

  function skip() {
    if (state.paused || skipsRemaining() <= 0 || !canTriggerAction()) return;
    state.skippedWords.push(currentWord());
    state.skipsUsed++;
    nextWord();
    updateHud();
  }

  function togglePause() {
    state.paused = !state.paused;
    el.pauseOverlay.classList.toggle("hidden", !state.paused);
    el.btnPause.textContent = state.paused ? "▶" : "⏸";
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
      const tag = document.createElement("span");
      tag.className = `summary-tag ${tagClass}`;
      tag.textContent = word;
      list.appendChild(tag);
    });
    group.appendChild(list);
    return group;
  }

  function endRound() {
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

    el.roundSummary.innerHTML = "";
    const foundGroup = renderSummaryGroup(t("foundWordsHeading"), state.foundWords, "found");
    const skippedGroup = renderSummaryGroup(t("skippedWordsHeading"), state.skippedWords, "skip");
    if (foundGroup) el.roundSummary.appendChild(foundGroup);
    if (skippedGroup) el.roundSummary.appendChild(skippedGroup);

    show("screen-end");

    playBellSound();
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }

  /* ---------- Quit game ---------- */
  let wasPausedBeforeConfirm = false;

  function askQuit() {
    wasPausedBeforeConfirm = state.paused;
    if (!state.paused) togglePause();
    el.modal.classList.remove("hidden");
    $("confirm-no").focus();
  }

  function closeConfirm() {
    el.modal.classList.add("hidden");
  }

  function cancelQuit() {
    closeConfirm();
    if (!wasPausedBeforeConfirm && state.paused) togglePause();
  }

  function confirmQuit() {
    closeConfirm();
    clearInterval(state.interval);
    state.interval = null;
    state.paused = false;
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

    // Initial selection: saved settings, otherwise first list
    let selected = state.settings.lists.filter((f) => state.lists.some((l) => l.file === f));
    if (!selected.length && state.lists.length) selected = [state.lists[0].file];

    el.listSelect.innerHTML = "";
    state.lists.forEach((l) => {
      const label = document.createElement("label");
      label.className = "checkbox";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.value = l.file;
      cb.checked = selected.includes(l.file);
      label.appendChild(cb);
      label.appendChild(document.createTextNode(l.name));
      el.listSelect.appendChild(label);
    });
    updateListInfo();
  }

  /* ---------- Events ---------- */
  el.listSelect.addEventListener("change", updateListInfo);
  el.unlimited.addEventListener("change", () => {
    el.maxSkips.disabled = el.unlimited.checked;
  });

  $("btn-settings").addEventListener("click", openSettings);
  $("settings-close").addEventListener("click", closeSettings);
  el.settingsModal.addEventListener("click", (e) => {
    if (e.target === el.settingsModal) closeSettings();
  });
  el.languageSelect.addEventListener("change", (e) => {
    applyLanguage(e.target.value);
    saveSettings();
  });

  $("btn-start").addEventListener("click", startGame);
  $("btn-go").addEventListener("click", startRound);
  el.btnFound.addEventListener("click", found);
  el.btnSkip.addEventListener("click", skip);
  el.btnPause.addEventListener("click", togglePause);
  el.btnQuit.addEventListener("click", askQuit);
  $("btn-next-turn").addEventListener("click", () => show("screen-ready"));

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
    if (e.code === "KeyP") togglePause();
    if (e.code === "Escape") askQuit();
  });

  init();
})();
