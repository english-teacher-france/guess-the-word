# Guess the word

[English](#english) | [Français](#français)

---

## English

A classroom group game designed for a shared phone. In each timed turn, one player or team gives clues so the group can guess the displayed word. Do not say the word itself or another word from the same family.

### Features
- **One word list per game**: Choose a single difficulty list from the dropdown before play. The source lists are based on the [Oxford 3000 and 5000](https://www.oxfordlearnersdictionaries.com/wordlists/oxford3000-5000) (nouns, verbs, and adjectives only).
- **Customizable rounds**: Choose the round duration and the number of allowed skips.
- **Players and teams**: Set up 3–6 players or teams and enter their names. The ready screen shows whose turn it is and their current score before you pass the phone.
- **Quick score correction**: On the end-of-round summary, tap a word to toggle whether it counts as found or skipped. Team totals can also be adjusted there.
- **Bilingual interface**: Switch between English and French in Settings.
- **Offline support**: The app shell and word-list files available in the deployment are cached after an online visit; an initial online load is needed to populate the cache.

During play, use the on-screen buttons, swipe right to mark a word found and swipe left to skip. On desktop, `Space` or `Enter` = found, `→` = skip, and `Esc` = quit. There is no pause control.

### Adding custom lists
Place new `.txt` word-list files in `/lists` and add each file and display name to `/lists/index.json`.

---

## Français

Un jeu de groupe pour la classe, conçu pour être joué avec un téléphone partagé. À chaque manche chronométrée, un joueur ou une équipe donne des indices pour faire deviner le mot affiché. Il ne faut pas prononcer le mot ni un autre mot de la même famille.

### Fonctionnalités
- **Une liste par partie** : Choisissez une seule liste de difficulté dans le menu déroulant. Les listes d'origine sont basées sur l'[Oxford 3000 and 5000](https://www.oxfordlearnersdictionaries.com/wordlists/oxford3000-5000) (noms, verbes et adjectifs uniquement).
- **Manches personnalisables** : Réglez la durée de la manche et le nombre de mots qu'il est possible de passer.
- **Joueurs et équipes** : Configurez 3 à 6 joueurs ou équipes et indiquez leurs noms. L'écran de préparation affiche la personne qui joue et son score avant de passer le téléphone.
- **Correction rapide du score** : Dans le résumé de fin de manche, touchez un mot pour modifier son statut « trouvé » ou « passé ». Les scores des équipes peuvent également être ajustés.
- **Interface bilingue** : Basculez entre l'anglais et le français dans les paramètres.
- **Mode hors ligne** : L'interface et les fichiers de listes présents dans le déploiement sont mis en cache après une première visite en ligne ; une première connexion est nécessaire pour remplir le cache.

Pendant la partie, utilisez les boutons à l'écran, balayez vers la droite pour valider un mot et vers la gauche pour le passer. Sur ordinateur : `Espace` ou `Entrée` = trouvé, `→` = passer, `Échap` = quitter. Il n'y a pas de bouton pause.

### Ajouter des listes personnalisées
Ajoutez vos fichiers de mots `.txt` dans `/lists` et indiquez chaque fichier et son nom d'affichage dans `/lists/index.json`.
