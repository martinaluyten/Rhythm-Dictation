// ===== TEXTS =====
const TEXTS = {
  fr: {
    settings: "⚙ Réglages", newShort: "↻ Nouveau", listen: "Écouter", tonicShort: "♪ Accord", scaleShort: "♪ Gamme", mineShort: "▶ Ma réponse", instrument: "Son", flute: "Flûte", piano: "Piano", languageName: "Langue",
    keyHint: "Une gamme cochée, ou plusieurs à tirer au hasard", anyKey: "Au hasard (selon le niveau)",
    hideSolution: "Cacher la solution",
    randomKeys: "Gammes au hasard ▾", byLevel: "Selon le niveau", nextExercise: "Pour le prochain exercice",
    level: "Niveau",
    title: "Dictée musicale", navRhythm: "Dictée rythmique", navMelody: "Dictée mélodique",
    beginner: "Débutant", intermediate: "Intermédiaire", advanced: "Avancé", listenAll: "Écouter les 4 mesures", legendRight: "✓ vert = juste", legendWrong: "✗ rouge = erreur", pulses: "Afficher les pulsations", expert: "Expert",
    meter: "Chiffrage", tempo: "Tempo", volume: "Volume du métronome", metronome: "Métronome",
    newExercise: "Nouvel exercice", playAll: "▶ Écouter les 4", playMine: "▶ Écouter ma réponse", stop: "■ Arrêter",
    previous: "Écouter d’abord la mesure précédente",
    check: "Vérifier", solution: "Voir la solution", clear: "Effacer",
    rhythmHint: "Faites glisser une figure sur la ligne (ou cliquez dessus pour l’ajouter à la première place libre). Cliquez sur une figure placée pour l’enlever.",
    key: "Tonalité", tonic: "♪ Écouter l’accord", scale: "♪ Écouter la gamme",
    firstNotes: "Afficher la première note", allMeasures: "Toutes les mesures", measureN: "Mesure {n}",
    keyName: "Nom de la tonalité :", showKey: "Voir le nom", hideKey: "Cacher le nom",
    accidentals: "Altérations accidentelles", close: "✓ Fermer", noteSound: "Son des notes placées", writeWith: "Écrire la note avec :", noAccidental: "Sans altération",
    melodyHint: "Le rythme est écrit au-dessus de chaque portée. Cliquez sur une ligne ou un interligne sous une figure pour placer la note. Cliquez au même endroit pour l’enlever. Sur téléphone, vous pouvez aussi faire glisser la note depuis le rythme jusqu’à la portée. Les lignes supplémentaires permettent d’écrire du Fa grave jusqu’au Do aigu.",
    hear: "▶ Écouter", mine: "▶ Ma version", show: "Solution", hide: "Masquer",
    correct: "✓ Votre réponse est correcte", correctSolution: "Solution",
    startRhythm: "Écoutez les 4 mesures ou une seule à la fois, puis écrivez ce que vous entendez.",
    startMelody: "Écoutez, puis placez les notes.",
    allRight: "Bravo ! Les 4 mesures sont justes.",
    scoreRhythm: "{score} / 4 mesures justes. Réécoutez et corrigez les rouges.",
    scoreMelody: "{score} / 4 mesures justes.",
    mistakesRhythm: "Vos erreurs sont en rouge. La solution se trouve sous chaque mesure.",
    mistakesMelody: "Vos fausses notes sont en rouge. La solution se trouve sous chaque mesure.",
    random: "Aléatoire", major: "Majeur", minor: "Mineur",
    simple: "Simples", compound: "Composées", irregular: "Irrégulières et groupées",
    silences: "Silences", notes: "Notes", figures: "Figures",
    quarterRest: "soupir", eighthRest: "demi-soupir",
  },
  en: {
    settings: "⚙ Settings", newShort: "↻ New", listen: "Play", tonicShort: "♪ Chord", scaleShort: "♪ Scale", mineShort: "▶ My answer", instrument: "Sound", flute: "Flute", piano: "Piano", languageName: "Language",
    keyHint: "Tick one key, or several to draw from", anyKey: "Random (by level)",
    hideSolution: "Hide solution",
    randomKeys: "Random keys ▾", byLevel: "Follow the level", nextExercise: "For the next exercise",
    level: "Level",
    title: "Music Dictation", navRhythm: "Rhythm Dictation", navMelody: "Melodic Dictation",
    beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced", listenAll: "Play all 4 measures", legendRight: "✓ green = right", legendWrong: "✗ red = wrong", pulses: "Show the beats", expert: "Expert",
    meter: "Time signature", tempo: "Tempo", volume: "Metronome volume", metronome: "Metronome",
    newExercise: "New exercise", playAll: "▶ Play all 4", playMine: "▶ Play my answer", stop: "■ Stop",
    previous: "Play previous measure first",
    check: "Check", solution: "Show solution", clear: "Clear",
    rhythmHint: "Drag a figure onto the line (or click it to add it at the first free place). Click a placed figure to remove it.",
    key: "Key", tonic: "♪ Hear the key", scale: "♪ Hear the scale",
    firstNotes: "Show the first note", allMeasures: "All measures", measureN: "Measure {n}",
    keyName: "Key name:", showKey: "Show key name", hideKey: "Hide key name",
    accidentals: "Occasional accidentals", close: "✓ Close", noteSound: "Sound of placed notes", writeWith: "Write the note with:", noAccidental: "No accidental",
    melodyHint: "The rhythm is written above each staff. Click a line or a space under a figure to place the note. Click the same place again to remove it. On a phone, you can also drag the note from the rhythm down onto the staff. Ledger lines let you write from low F up to high C.",
    hear: "▶ Play", mine: "▶ My version", show: "Solution", hide: "Hide",
    correct: "✓ Your answer is correct", correctSolution: "Correct solution",
    startRhythm: "Play all 4 measures or one at a time, and write what you hear.",
    startMelody: "Listen, then place the notes.",
    allRight: "Bravo! All 4 measures are correct.",
    scoreRhythm: "{score} / 4 measures correct. Listen again and fix the red ones.",
    scoreMelody: "{score} / 4 measures correct.",
    mistakesRhythm: "Your mistakes are in red. The correct solution is under each measure.",
    mistakesMelody: "Your wrong notes are in red. The correct solution is under each measure.",
    random: "Random", major: "Major", minor: "Minor",
    simple: "Simple", compound: "Compound", irregular: "Irregular and grouped",
    silences: "Rests", notes: "Notes", figures: "Figures",
    quarterRest: "rest", eighthRest: "8th rest",
  },
};

const NOTE_NAMES = {
  fr: ["Do", "Ré", "Mi", "Fa", "Sol", "La", "Si"],
  en: ["C", "D", "E", "F", "G", "A", "B"],
};

const ENGLISH_FIGURES = {
  "Ronde": "Whole note", "Blanche pointée": "Dotted half", "Blanche": "Half note", "Noire pointée": "Dotted quarter",
  "Noire": "Quarter note", "Croche": "Eighth note", "Double": "Sixteenth note",
  "Pause": "Whole rest", "Demi-pause": "Half rest", "Soupir pointé": "Dotted quarter rest", "Soupir": "Quarter rest",
  "Demi-soupir": "Eighth rest", "Quart de soupir": "Sixteenth rest",
  "2 croches": "2 eighths", "3 croches": "3 eighths", "4 doubles": "4 sixteenths", "6 doubles": "6 sixteenths",
  "Galop": "Gallop", "Galop inversé": "Reverse gallop", "Sauté": "Dotted 8th + 16th", "Lombard": "Scotch snap",
  "Noire pointée croche": "Dotted quarter + 8th", "Syncope": "Syncopation", "Petite syncope": "16th syncopation",
  "Contretemps": "Off-beat", "Triolet": "Triplet", "Triolet de noires": "Quarter triplet", "Triolet de doubles": "16th triplet", "Sextolet": "Sextuplet",
  "Triolet noire-croche": "Swung triplet", "Triolet avec silence": "Triplet with rest", "Doubles et silence": "16ths with rest",
  "Contretemps en doubles": "Off-beat 16ths", "Syncope enchaînée": "Chained syncopation", "Syncope ternaire": "Compound syncopation",
  "Silence + 5 doubles": "16th rest + 5 16ths", "2 croches + 2 doubles": "2 8ths + 2 16ths", "Duolet": "Duplet", "Sicilienne": "Siciliana",
  "Croche demi-soupir": "8th + 8th rest", "Noire demi-soupir": "Quarter + 8th rest",
  "Silence + 3 doubles": "16th rest + 3 16ths", "Noire croche": "Quarter + 8th", "Croche noire": "8th + quarter",
  "2 doubles + 2 croches": "2 16ths + 2 8ths", "Croche + 4 doubles": "8th + 4 16ths",
};

// ===== LANGUAGE =====
let language = "fr";
try {
  if (localStorage.getItem("language") === "en") language = "en";
} catch {}

export const t = (key, vars = {}) => TEXTS[language][key].replace(/\{(\w+)\}/g, (_, name) => vars[name]);
export const noteLetter = (index) => NOTE_NAMES[language][index];
export const figureName = (name) => (language === "en" ? ENGLISH_FIGURES[name] ?? name : name);

export function keyLabel(name) {
  if (language === "fr") return name;
  const code = name.match(/\((.+)\)/)[1];
  return code.endsWith("m") ? `${code.slice(0, -1)} minor` : `${code} major`;
}

export function say(element, key, vars = {}) {
  element.dataset.msg = key;
  element.dataset.vars = JSON.stringify(vars);
  element.textContent = key ? t(key, vars) : "";
}

export function applyLanguage(next = language) {
  language = next;
  try {
    localStorage.setItem("language", language);
  } catch {}
  document.documentElement.lang = language;
  document.title = t("title");
  document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n, el.dataset)));
  document.querySelectorAll("[data-msg]").forEach((el) => say(el, el.dataset.msg, JSON.parse(el.dataset.vars)));
  document.querySelectorAll("[data-language]").forEach((b) => b.classList.toggle("active", b.dataset.language === language));
  dispatchEvent(new Event("language"));
}
