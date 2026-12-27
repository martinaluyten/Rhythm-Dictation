import { playBars, stop, toggle, showPlaying } from "./player.js";
import { t, say, figureName } from "./i18n.js";
import { EYE, EYE_OFF } from "./icons.js";
import { history } from "./history.js";
import { METERS, fillMeterMenu, segmentStarts } from "./meters.js";


// ===== DURATIONS (quarter note = 12 ticks) =====
const BARS = 4;
const GRID = 1;
// ===== RHYTHM FIGURES (negative number = rest) =====
const fig = (family, level, name, notes, single = false) => ({ family, level, name, notes, single });
const FIGURES = [
  fig("simple", 1, "Ronde", [48]),
  fig("simple", 1, "Blanche pointée", [36]),
  fig("simple", 1, "Blanche", [24]),
  fig("simple", 1, "Noire", [12]),
  fig("simple", 1, "2 croches", [6, 6]),
  fig("simple", 1, "Demi-pause", [-24]),
  fig("simple", 1, "Soupir", [-12]),
  fig("simple", 1, "Demi-soupir", [-6], true),
  fig("simple", 2, "Croche demi-soupir", [6, -6]),
  fig("simple", 3, "Quart de soupir", [-3], true),
  fig("simple", 2, "4 doubles", [3, 3, 3, 3]),
  fig("simple", 2, "Galop", [6, 3, 3]),
  fig("simple", 2, "Galop inversé", [3, 3, 6]),
  fig("simple", 2, "Sauté", [9, 3]),
  fig("simple", 2, "Noire pointée", [18], true),
  fig("simple", 2, "Noire pointée croche", [18, 6]),
  fig("simple", 2, "Syncope", [6, 12, 6]),
  fig("simple", 2, "Contretemps", [-6, 6]),
  fig("simple", 2, "Croche", [6], true),
  fig("simple", 3, "Lombard", [3, 9]),
  fig("simple", 3, "Petite syncope", [3, 6, 3]),
  fig("simple", 3, "Triolet", [4, 4, 4]),
  fig("simple", 3, "Silence + 3 doubles", [-3, 3, 3, 3]),
  fig("simple", 3, "Double", [3], true),

  fig("simple", 4, "Triolet de noires", [8, 8, 8]),
  fig("simple", 4, "Triolet de doubles", [2, 2, 2]),
  fig("simple", 4, "Sextolet", [2, 2, 2, 2, 2, 2]),
  fig("simple", 4, "Triolet noire-croche", [8, 4]),
  fig("simple", 4, "Triolet avec silence", [4, -4, 4]),
  fig("simple", 4, "Doubles et silence", [3, -3, 3, 3]),
  fig("simple", 4, "Contretemps en doubles", [-3, 3, -3, 3]),
  fig("simple", 4, "Syncope enchaînée", [6, 12, 12, 6]),

  fig("compound", 1, "Blanche pointée", [36]),
  fig("compound", 1, "Noire pointée", [18]),
  fig("compound", 1, "3 croches", [6, 6, 6]),
  fig("compound", 1, "Noire croche", [12, 6]),
  fig("compound", 1, "Soupir pointé", [-18]),
  fig("compound", 1, "Soupir", [-12], true),
  fig("compound", 1, "Demi-soupir", [-6], true),
  fig("compound", 2, "Noire demi-soupir", [12, -6]),
  fig("compound", 3, "Quart de soupir", [-3], true),
  fig("compound", 2, "Croche noire", [6, 12]),
  fig("compound", 2, "Sicilienne", [9, 3, 6]),
  fig("compound", 2, "Contretemps", [-6, 6, 6]),
  fig("compound", 2, "Noire", [12], true),
  fig("compound", 2, "Croche", [6], true),
  fig("compound", 3, "6 doubles", [3, 3, 3, 3, 3, 3]),
  fig("compound", 3, "2 doubles + 2 croches", [3, 3, 6, 6]),
  fig("compound", 3, "Croche + 4 doubles", [6, 3, 3, 3, 3]),
  fig("compound", 3, "Duolet", [9, 9]),
  fig("compound", 3, "Double", [3], true),
  fig("compound", 4, "Syncope ternaire", [3, 6, 3, 6]),
  fig("compound", 4, "Silence + 5 doubles", [-3, 3, 3, 3, 3, 3]),
  fig("compound", 4, "Contretemps en doubles", [-3, 3, -3, 3, -3, 3]),
  fig("compound", 4, "2 croches + 2 doubles", [6, 6, 3, 3]),
];

// ===== STATE =====
const $ = (id) => document.getElementById(id);
let level = 1;
let target = [];
let answer = [];
let revealed = [];

const meter = () => METERS[$("meter").value];
const length = (figure) => figure.notes.reduce((sum, n) => sum + Math.abs(n), 0);
const fullRest = () => fig("any", 1, "Pause", [-meter().ticks], true);
const figuresFor = (family, max) =>
  FIGURES.filter((f) => f.family === family && f.level <= level && length(f) <= max && !(f.name === "Soupir pointé" && meter().ticks === 18));

function available() {
  const list = meter().segments.flatMap((s) => figuresFor(s.family, s.len).filter((f) => f.name !== "Demi-pause" || s.len > 24));
  const unique = new Map(list.map((f) => [f.name + f.notes.join(), f]));
  return [fullRest(), ...unique.values()];
}

// ===== EXERCISE GENERATOR =====
function makeBar() {
  const bar = [];
  segmentStarts(meter()).forEach((segment) => {
    let position = 0;
    while (position < segment.len) {
      const halfRestAllowed = segment.len > 24 && (segment.len % 24 === 0 ? position % 24 === 0 : position <= 12);
      const fits = figuresFor(segment.family, segment.len - position).filter((f) => !f.single && (f.name !== "Demi-pause" || halfRestAllowed));
      // Expert mostly picks the two hardest groups
      const weight = (f) => level === 4 ? [1, 1, 3, 6][f.level - 1] : f.level === level ? 3 : f.notes[0] < 0 || length(f) >= 36 ? 1 : 2;
      const weighted = fits.flatMap((f) => Array(weight(f)).fill(f));
      const figure = weighted[Math.floor(Math.random() * weighted.length)];
      bar.push({ figure, start: segment.start + position });
      position += length(figure);
    }
  });
  return bar;
}

const past = history($("back"));
let settings;

function newExercise() {
  stop();
  if (target.length) past.keep({ settings, target, answer, revealed });
  settings = { level, meter: $("meter").value };
  target = Array.from({ length: BARS }, makeBar);
  if (Math.random() < 0.1) target[Math.floor(Math.random() * BARS)] = [{ figure: fullRest(), start: 0 }];
  answer = Array.from({ length: BARS }, () => []);
  revealed = Array(BARS).fill(false);
  say($("message"), "startRhythm");
  drawPalette();
  drawStaff();
}

// ===== NOTATION DRAWING =====
function drawFigure(figure, width) {
  const total = length(figure);
  let time = 0;
  const notes = figure.notes.map((n) => {
    const d = Math.abs(n);
    const note = { d, rest: n < 0, x: 12 + (time / total) * (width - 12) };
    time += d;
    return note;
  });

  const beamed = [];
  let group = [];
  for (const note of [...notes, { d: 99 }]) {
    if (!note.rest && note.d < 8) group.push(note);
    else { if (group.length > 1) beamed.push(group); group = []; }
  }
  const inBeam = new Set(beamed.flat());
  const line = (x1, y1, x2, y2, w = 1.6) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1f2f6b" stroke-width="${w}"/>`;
  let out = "";

  for (const note of notes) {
    const { x, d, rest } = note;
    const dotted = figure.name !== "Pause" && [36, 18, 9].includes(d);
    if (rest) {
      if (figure.name === "Pause") {
        const middle = width / 2;
        out += line(middle - 11, 30, middle + 11, 30) + `<rect x="${middle - 7}" y="30" width="14" height="7" fill="#1f2f6b"/>`;
      } else if (d === 24) out += line(x - 5, 38, x + 17, 38) + `<rect x="${x - 1}" y="31" width="14" height="7" fill="#1f2f6b"/>`;
      else if (d >= 12) out += `<path d="M${x - 3} 18 l8 9 l-5 6 l6 8 q-9 -3 -6 6" fill="none" stroke="#1f2f6b" stroke-width="2.6"/>`;
      else {
        out += line(x + 6, 26, x, 44) + `<circle cx="${x - 1}" cy="28" r="3"/><path d="M${x - 1} 30 q4 2 7 -4" fill="none" stroke="#1f2f6b"/>`;
        if (d <= 3) out += `<circle cx="${x - 3}" cy="35" r="3"/><path d="M${x - 3} 37 q4 2 7 -4" fill="none" stroke="#1f2f6b"/>`;
      }
    } else {
      const hollow = d >= 24;
      out += `<ellipse cx="${x}" cy="44" rx="6" ry="4.5" transform="rotate(-20 ${x} 44)" fill="${hollow ? "none" : "#1f2f6b"}" stroke="#1f2f6b" stroke-width="${hollow ? 2 : 1}"/>`;
      if (d < 48) out += line(x + 5.4, 43, x + 5.4, 10);
      if (d < 8 && !inBeam.has(note)) {
        out += `<path d="M${x + 5.4} 10 q10 8 5 19" fill="none" stroke="#1f2f6b" stroke-width="2.2"/>`;
        if (d <= 3) out += `<path d="M${x + 5.4} 17 q10 8 5 17" fill="none" stroke="#1f2f6b" stroke-width="2.2"/>`;
      }
    }
    if (dotted) out += `<circle cx="${x + 11}" cy="${rest ? 32 : 42}" r="2.2"/>`;
  }

  for (const g of beamed) {
    out += line(g[0].x + 5.4, 11.5, g.at(-1).x + 5.4, 11.5, 4);
    g.forEach((note, i) => {
      if (note.d > 3) return;
      const x = note.x + 5.4;
      if (g[i + 1]?.d <= 3) out += line(x, 18, g[i + 1].x + 5.4, 18, 4);
      else if (!(g[i - 1]?.d <= 3)) out += line(x, 18, x + (i === 0 ? 9 : -9), 18, 4);
    });
  }

  const tuplet = figure.name === "Sextolet" ? 6 : figure.name.startsWith("Triolet") ? 3 : figure.name === "Duolet" ? 2 : 0;
  if (tuplet) out += `<text x="${(notes[0].x + notes.at(-1).x) / 2 + 5}" y="5" font-size="13" font-style="italic" text-anchor="middle">${tuplet}</text>`;

  return `<svg viewBox="0 0 ${width} 56" preserveAspectRatio="xMinYMid meet">${out}</svg>`;
}

// ===== STAFF AND PALETTE =====
// Each kind of figure has its own colour
const kind = (f) => (f.notes.every((n) => n < 0) ? "silences" : f.notes.length === 1 ? "notes" : "figures");

function drawStaff() {
  const { ticks, beats, sub } = meter();
  $("staff").classList.toggle("long", ticks > 48);
  const percent = (t) => (t / ticks) * 100 + "%";
  $("staff").style.minHeight = $("staff").offsetHeight + "px";
  $("staff").innerHTML = "";

  const grid = (b) => {
    let html = `<span class="number">${b + 1}</span>`;
    for (let t = 0; t < ticks; t += sub) {
      const index = beats.indexOf(t);
      html += `<div class="${index < 0 ? "sub" : "beat"}" style="left:${percent(t)}">${index < 0 ? "" : index + 1}</div>`;
    }
    return html;
  };

  const addFigure = (parent, item) => {
    const el = document.createElement("div");
    el.className = "placed " + kind(item.figure);
    el.title = figureName(item.figure.name);
    el.style.left = percent(item.start);
    el.style.width = percent(length(item.figure));
    el.innerHTML = drawFigure(item.figure, Math.round((length(item.figure) / ticks) * parent.clientWidth));
    parent.append(el);
    return el;
  };

  answer.forEach((bar, b) => {
    const slot = document.createElement("div");
    slot.className = "slot";
    slot.innerHTML = `<div class="solo" data-n="${t("measureN", { n: b + 1 })}">
      <button>${t("hear", { n: b + 1 })}</button>
      <button>${t("mine", { n: b + 1 })}</button>
      <button>${revealed[b] ? EYE_OFF : EYE} ${t(revealed[b] ? "hide" : "show")}</button>
    </div>`;
    const [hear, mine, reveal] = slot.querySelectorAll("button");
    hear.dataset.play = "r-hear-" + b;
    mine.dataset.play = "r-mine-" + b;
    hear.onclick = () => toggle(hear, hear.dataset.play, () => play(target, $("previous").checked && b > 0 ? [b - 1, b] : [b]));
    mine.onclick = () => toggle(mine, mine.dataset.play, () => play(answer, [b]));
    reveal.onclick = () => {
      stop();
      revealed[b] = !revealed[b];
      drawStaff();
    };

    const measure = document.createElement("div");
    measure.className = "measure";
    measure.dataset.bar = b;
    measure.innerHTML = grid(b);
    slot.append(measure);
    $("staff").append(slot);

    bar.forEach((item) => {
      const el = addFigure(measure, item);
      el.onpointerdown = (e) => drag(e, item.figure, { bar: b, item });
      if (revealed[b]) el.classList.add(isFigureRight(item, b) ? "ok" : "mistake");
    });

    if (!revealed[b]) return;
    const right = isBarRight(b);
    measure.classList.add(right ? "right" : "wrong");
    slot.insertAdjacentHTML("beforeend", `<div class="caption">${t(right ? "correct" : "correctSolution")}</div>`);
    const key = document.createElement("div");
    key.className = "key";
    key.innerHTML = grid(b);
    slot.append(key);
    target[b].forEach((item) => addFigure(key, item));
  });
  $("staff").style.minHeight = "";
  $("solution").dataset.i18n = revealed.every(Boolean) ? "hideSolution" : "solution";
  $("solution").textContent = t($("solution").dataset.i18n);
  showPlaying();
}

function drawPalette() {
  const isRest = (f) => f.notes.every((n) => n < 0);
  const groups = [
    ["silences", available().filter(isRest)],
    ["notes", available().filter((f) => !isRest(f) && f.notes.length === 1)],
    ["figures", available().filter((f) => !isRest(f) && f.notes.length > 1)],
  ];
  $("palette").innerHTML = "";

  groups.forEach(([title, figures]) => {
    const group = document.createElement("div");
    group.className = "group";
    figures.sort((a, b) => length(b) - length(a) || a.notes.length - b.notes.length);
    figures.forEach((figure) => {
      const tile = document.createElement("div");
      const shortest = Math.min(...figure.notes.map(Math.abs));
      const spaced = Math.max(48, 12 + (20 * length(figure)) / shortest);
      const width = figure.name === "Pause" ? 48 : matchMedia("(max-width: 640px)").matches ? spaced : Math.max(spaced, length(figure) * 4);
      tile.className = "tile " + title;
      tile.style.width = Math.max(width + 14, 76) + "px";
      tile.innerHTML = drawFigure(figure, width) + figureName(figure.name);
      tile.onpointerdown = (e) => drag(e, figure);
      group.append(tile);
    });
    $("palette").insertAdjacentHTML("beforeend", `<h2 class="${title}">${t(title)}</h2>`);
    $("palette").append(group);
  });
}

// ===== DRAG AND DROP =====
function freeStart(bar, figure, wanted) {
  const size = length(figure);
  let best = null;
  for (let s = 0; s + size <= meter().ticks; s += GRID) {
    const free = answer[bar].every((i) => s + size <= i.start || s >= i.start + length(i.figure));
    const onGrid = s % 3 === 0 || answer[bar].some((i) => s === i.start + length(i.figure));
    if (free && onGrid && (best === null || Math.abs(s - wanted) < Math.abs(best - wanted))) best = s;
  }
  return best;
}

// Without pulsations, figures simply follow each other, as on paper
function pack(bar) {
  let start = 0;
  for (const item of answer[bar].sort((a, b) => a.start - b.start)) {
    item.start = start;
    start += length(item.figure);
  }
}

function place(bar, figure, wanted) {
  if (!$("pulses").checked) {
    const used = answer[bar].reduce((sum, i) => sum + length(i.figure), 0);
    if (used + length(figure) > meter().ticks) return false;
    const next = answer[bar].sort((a, b) => a.start - b.start).find((i) => wanted < i.start + length(i.figure) / 2);
    answer[bar].push({ figure, start: next ? next.start - 0.5 : meter().ticks });
    pack(bar);
    return true;
  }
  const start = freeStart(bar, figure, wanted);
  if (start === null) return false;
  answer[bar].push({ figure, start });
  return true;
}

function drag(event, figure, origin) {
  event.preventDefault();
  const source = event.currentTarget;
  const box = source.getBoundingClientRect();
  const grab = origin ? event.clientX - box.left : 10;
  const ghost = source.cloneNode(true);
  let moved = false;
  let swiping = false;
  const palette = $("palette");
  const scrolled = palette.scrollLeft;

  const move = (e) => {
    if (!moved && Math.hypot(e.clientX - event.clientX, e.clientY - event.clientY) < 6) return;
    if (!moved) {
      // A sideways swipe on the palette scrolls it instead of dragging a figure
      const sideways = Math.abs(e.clientX - event.clientX) > Math.abs(e.clientY - event.clientY) * 1.5;
      swiping = !origin && e.pointerType === "touch" && sideways && palette.scrollWidth > palette.clientWidth;
      moved = true;
      ghost.classList.add("ghost");
      ghost.style.width = box.width + "px";
      if (!swiping) document.body.append(ghost);
    }
    if (swiping) {
      palette.scrollLeft = scrolled - (e.clientX - event.clientX);
      return;
    }
    ghost.style.left = e.clientX - grab + "px";
    ghost.style.top = e.clientY - 30 + "px";
  };

  const end = (e) => {
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", end);
    removeEventListener("pointercancel", end);
    ghost.remove();
    if (swiping || e.type === "pointercancel") return;

    const measure = document.elementFromPoint(e.clientX, e.clientY)?.closest(".measure");
    if (origin) answer[origin.bar] = answer[origin.bar].filter((i) => i !== origin.item);

    if (moved && measure) {
      const rect = measure.getBoundingClientRect();
      const wanted = ((e.clientX - grab - rect.left) / rect.width) * meter().ticks;
      if (!place(Number(measure.dataset.bar), figure, wanted) && origin) answer[origin.bar].push(origin.item);
    } else if (!moved && !origin) {
      answer.some((bar, b) => {
        const used = bar.reduce((max, i) => Math.max(max, i.start + length(i.figure)), 0);
        return used < meter().ticks && place(b, figure, used);
      });
    }
    if (!$("pulses").checked) answer.forEach((_, b) => pack(b));
    drawStaff();
  };

  addEventListener("pointermove", move);
  addEventListener("pointerup", end);
  addEventListener("pointercancel", end);
}

// ===== CORRECTION =====
function events(bar) {
  const list = [];
  [...bar].sort((a, b) => a.start - b.start).forEach(({ figure, start }) => {
    let time = start;
    figure.notes.forEach((n) => {
      const last = list.at(-1);
      if (n < 0 && last?.rest && last.start + last.d === time) last.d -= n;
      else list.push({ start: time, d: Math.abs(n), rest: n < 0 });
      time += Math.abs(n);
    });
  });
  return list;
}

const isBarRight = (b) => JSON.stringify(events(answer[b])) === JSON.stringify(events(target[b]));

function isFigureRight({ figure, start }, b) {
  const expected = events(target[b]);
  let time = start;
  return figure.notes.every((n) => {
    const from = time;
    const d = Math.abs(n);
    time += d;
    if (n < 0) return expected.some((e) => e.rest && e.start <= from && e.start + e.d >= from + d);
    return expected.some((e) => !e.rest && e.start === from && e.d === d);
  });
}

function check() {
  let score = 0;
  document.querySelectorAll(".measure").forEach((el, b) => {
    const right = isBarRight(b);
    el.classList.remove("right", "wrong");
    el.classList.add(right ? "right" : "wrong");
    if (right) score++;
    el.querySelectorAll(".placed").forEach((placed, i) => placed.classList.add(isFigureRight(answer[b][i], b) ? "ok" : "mistake"));
  });
  say($("message"), score === BARS ? "allRight" : "scoreRhythm", { score });
}

// ===== PLAYBACK =====
function play(bars, chosen = [0, 1, 2, 3]) {
  const { ticks, beats, pulse, accents } = meter();
  return playBars({
    accents,
    ticks,
    beats,
    pulse,
    chosen,
    bars: bars.map((bar) => events(bar).filter((e) => !e.rest).map((e) => ({ ...e, midi: 67 }))),
    tempo: Number($("tempo").value),
    volume: Number($("volume").value) / 100,
    measure: (b) => document.querySelectorAll(".measure")[b],
  });
}

// ===== BUTTONS =====
$("level").onchange = () => {
  level = Number($("level").value);
  newExercise();
};
$("level").value = level;
$("meter").onchange = newExercise;

// The pulsation choice is remembered
function showPulses() {
  $("staff").classList.toggle("no-pulses", !$("pulses").checked);
  if (!$("pulses").checked) answer.forEach((_, b) => pack(b));
}
try {
  $("pulses").checked = localStorage.getItem("pulses") !== "off";
} catch {}
$("pulses").onchange = () => {
  try {
    localStorage.setItem("pulses", $("pulses").checked ? "on" : "off");
  } catch {}
  showPulses();
  drawStaff();
};
addEventListener("language", () => {
  fillMeterMenu($("meter"));
  drawPalette();
  drawStaff();
  if (["allRight", "scoreRhythm"].includes($("message").dataset.msg)) check();
});
fillMeterMenu($("meter"));
$("new").onclick = newExercise;
$("back").onclick = () => {
  const old = past.back();
  if (!old) return;
  stop();
  ({ settings, target, answer, revealed } = old);
  level = settings.level;
  $("level").value = level;
  $("meter").value = settings.meter;
  say($("message"), "startRhythm");
  drawPalette();
  drawStaff();
};
$("tempo").oninput = () => ($("bpm").textContent = $("tempo").value);
$("play").onclick = () => toggle($("play"), "r-all", () => play(target));
$("mine").onclick = () => toggle($("mine"), "r-my", () => play(answer));
$("solution").onclick = () => {
  const show = !revealed.every(Boolean);
  revealed = Array(BARS).fill(show);
  drawStaff();
  say($("message"), show ? "mistakesRhythm" : "startRhythm");
};
$("clear").onclick = () => {
  answer = Array.from({ length: BARS }, () => []);
  revealed = Array(BARS).fill(false);
  say($("message"), "");
  drawStaff();
};
let drawnWidth = innerWidth;
addEventListener("resize", () => {
  if (innerWidth !== drawnWidth) drawStaff();
  drawnWidth = innerWidth;
});
addEventListener("pageshown", drawStaff);

newExercise();
showPulses();
