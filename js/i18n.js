const TRANSLATIONS = {
    en: {
      listsLegend: "Difficulty level",
      durationLabel: "Round duration (seconds)",
      maxSkipsLabel: "Allowed skips per round",
      unlimitedSkips: "Unlimited skips",
      playBtn: "Play",
      readyTitle: "Ready?",
      readyFor: "Ready for",
      currentTurn: (current, total) => `Turn ${current} of ${total}`,
      readyHint: "The timer starts when you press the button.",
      startRoundBtn: "Start round",
      setupLink: "Settings",
      quitAria: "Quit game",
      settingsAria: "Settings",
      teamCountAria: "Choose the number of players or teams",
      teamCountChoice: (count) => `${count} players or teams`,
      timerAria: "Time remaining",
      currentScore: "Current team score",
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
      readyFor: "Au tour de",
      currentTurn: (current, total) => `Tour ${current} sur ${total}`,
      readyHint: "Le chrono démarre quand vous appuyez sur le bouton.",
      startRoundBtn: "Lancer la manche",
      setupLink: "Réglages",
      quitAria: "Quitter la partie",
      settingsAria: "Paramètres",
      teamCountAria: "Choisir le nombre de joueurs ou d’équipes",
      teamCountChoice: (count) => `${count} joueurs ou équipes`,
      timerAria: "Temps restant",
      currentScore: "Score de l’équipe actuelle",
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

export function translate(lang, key, ...args) {
  const validLang = TRANSLATIONS[lang] ? lang : "en";
  const entry = TRANSLATIONS[validLang][key] ?? TRANSLATIONS.en[key];
  return typeof entry === "function" ? entry(...args) : entry;
}

export function applyLanguage(lang, { state, elements, updateListInfo, updateHud }) {
  const validLang = TRANSLATIONS[lang] ? lang : "en";
  state.settings.lang = validLang;
  document.documentElement.lang = validLang;
  elements.languageSelect.value = validLang;
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    node.textContent = translate(validLang, node.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((node) => {
    node.setAttribute("aria-label", translate(validLang, node.dataset.i18nAria));
  });
  updateListInfo();
  updateHud();
}
