// ===== COMPOSER =====
// Writes a 4-measure "question and answer" melody over a chord progression.
// Pitches are diatonic steps (Do4 = 28), durations are ticks (quarter = 12).
import { segmentStarts } from "./meters.js";

// ===== CHORD PROGRESSIONS (two chords per measure, 0 = I, 3 = IV, 4 = V) =====
const PROGRESSIONS = [
  [[0, 0], [3, 4], [0, 0], [4, 0]],
  [[0, 5], [1, 4], [0, 3], [4, 0]],
  [[0, 3], [0, 4], [0, 5], [3, 0]],
  [[0, 0], [5, 4], [0, 3], [4, 0]],
];

// ===== RHYTHM CELLS (negative = rest) =====
const CELLS = {
  simple: { base: [[12], [6, 6]], extra: [[[24]], [[24], [18, 6], [-12]], [[18, 6], [3, 3, 3, 3], [6, 3, 3], [9, 3], [6, 12, 6]], [[4, 4, 4], [3, 6, 3], [3, 9], [3, 3, 6], [-6, 6], [9, 3]]] },
  compound: { base: [[18], [6, 6, 6], [12, 6]], extra: [[[36]], [[36], [6, 12], [-6, 6, 6]], [[9, 3, 6], [6, 3, 3, 6]], [[3, 3, 3, 3, 6], [3, 3, 6, 6], [3, 6, 3, 6], [6, 3, 3, 3, 3]]] },
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const shuffle = (list) => [...list].sort(() => Math.random() - 0.5);
const size = (cell) => cell.reduce((sum, n) => sum + Math.abs(n), 0);

function weightedPick(items, weight) {
  const weights = items.map(weight);
  let target = Math.random() * weights.reduce((a, b) => a + b, 0);
  return items.find((_, i) => (target -= weights[i]) <= 0) ?? items.at(-1);
}

// ===== RHYTHM =====
// A few cells are reused during the whole exercise, so the melody has a recognisable motif
function makeVocabulary(level) {
  const choose = ({ base, extra }) => [...base, ...shuffle(extra[level - 1]).slice(0, level === 4 ? 4 : 2)];
  return { simple: choose(CELLS.simple), compound: choose(CELLS.compound) };
}

function makeRhythm(meter, vocabulary, cadence) {
  const notes = [];
  const add = (start, n) => notes.push({ start, d: Math.abs(n), rest: n < 0 });
  const segments = segmentStarts(meter);

  segments.forEach((segment, index) => {
    let start = segment.start;
    let end = segment.start + segment.len;
    let last = 0;
    if (cadence && index === segments.length - 1) {
      last = segment.family === "compound" ? (meter.ticks === 18 ? 12 : 18) : Math.min(24, segment.len);
      end -= last;
    }
    while (start < end) {
      const rested = notes.some((n) => n.rest);
      const fits = vocabulary[segment.family].filter((c) => start + size(c) <= end && (c[0] > 0 || (start > 0 && !rested)) && (c[0] !== 4 || start % 12 === 0));
      const cell = fits.length ? pick(fits) : [end - start];
      cell.forEach((n) => {
        add(start, n);
        start += Math.abs(n);
      });
    }
    if (last) add(start, last);
  });
  return notes;
}

// ===== PITCHES =====
// How often each interval appears, per level (unison, 2nd, 3rd, 4th ... octave)
const INTERVAL_WEIGHTS = [
  [0.6, 8, 2, 0.5],
  [0.6, 6, 3.5, 1.6, 1],
  [0.4, 3.5, 3.5, 2.8, 2.4, 1.8],
  [0.3, 2.5, 3, 3, 3, 2.6, 2, 2],
];

export function compose({ meter, level, tonic, minor, range, pitch }) {
  const { low, high, leap, swing, spread } = range;
  const all = Array.from({ length: high - low + 1 }, (_, i) => low + i);
  const degree = (step) => (step - tonic + 70) % 7;
  const vocabulary = makeVocabulary(level);
  const progression = pick(PROGRESSIONS).map((bar) => bar.map((chord) => (minor && chord === 1 ? 3 : chord)));
  const inChord = (step, chord) => [0, 2, 4].includes((degree(step) - chord + 7) % 7);

  const bars = [0, 1, 2, 3].map((b) => makeRhythm(meter, vocabulary, b % 2 === 1));
  bars[2] = bars[0].map((n) => ({ ...n }));

  let previous = null;
  let move = 0;
  let passing = false;
  let repeats = 0;

  const remember = (step, chord) => {
    move = previous === null ? 0 : step - previous;
    repeats = move === 0 ? repeats + 1 : 0;
    passing = !inChord(step, chord);
    previous = step;
  };

  const choose = (bar, note, height, wanted) => {
    const chord = progression[bar][note.start < meter.ticks / 2 ? 0 : 1];
    const strong = note.start === 0 || note.start === meter.ticks / 2 || note.d >= 24;
    const onBeat = meter.beats.includes(note.start);

    const step = weightedPick(all, (s) => {
      const chordTone = inChord(s, chord);
      let weight = strong ? (chordTone ? 8 : 0.1) : onBeat ? (chordTone ? 3 : 0.7) : 1;
      weight *= Math.exp(-(((s - height) / spread) ** 2));
      if (wanted) weight *= wanted.includes(degree(s)) ? 12 : 0.05;
      if (previous === null) return weight;

      const interval = s - previous;
      const distance = Math.abs(interval);
      if (distance > leap) return 0;
      if (distance && Math.abs(pitch(s) - pitch(previous)) === 6) return 0;
      weight *= INTERVAL_WEIGHTS[level - 1][distance] ?? 0;
      if (distance === 0 && repeats > 0) weight *= 0.05;
      if (Math.abs(move) >= 3) weight *= distance === 1 && interval * move < 0 ? 8 : 0.15;
      if (passing && distance !== 1) weight *= 0.05;
      if (distance === 1 && distance && interval * move > 0) weight *= 1.5;
      return weight;
    });

    note.step = step ?? previous;
    remember(note.step, chord);
  };

  const sounding = (bar) => bar.filter((n) => !n.rest);
  const centre = low + Math.round((high - low) * 0.5);

  bars.forEach((bar, b) => {
    const notes = sounding(bar);

    // Measure 3 brings back the idea of measure 1, sometimes one step higher
    if (b === 2) {
      const motif = sounding(bars[0]);
      const shift = Math.random() < 0.3 && motif.every((n) => n.step + 1 <= high) ? 1 : 0;
      notes.forEach((note, i) => {
        note.step = motif[i].step + shift;
        remember(note.step, progression[b][note.start < meter.ticks / 2 ? 0 : 1]);
      });
      return;
    }

    notes.forEach((note, i) => {
      // Each half of the melody rises, then falls
      const position = ((b % 2) + note.start / meter.ticks) / 2;
      const height = centre - swing / 2 + swing * Math.sin(Math.PI * position);
      const last = i === notes.length - 1;
      let wanted = null;
      if (b === 0 && i === 0) wanted = [0, 2, 4];
      if (b === 1 && last) wanted = [4, 1];
      if (b === 3 && i === notes.length - 2) wanted = [1, 6];
      if (b === 3 && last) {
        // The answer always lands on the nearest tonic
        const tonics = all.filter((s) => degree(s) === 0);
        note.step = tonics.reduce((x, y) => (Math.abs(y - previous) < Math.abs(x - previous) ? y : x));
        return;
      }
      choose(b, note, height, wanted);
    });
  });

  return bars;
}
