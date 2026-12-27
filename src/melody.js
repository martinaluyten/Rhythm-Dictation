import { playBars, playChord, playNote, playScale, stop, toggle, showPlaying } from "./player.js";
import { t, say, noteLetter, keyLabel } from "./i18n.js";
import { EYE, EYE_OFF } from "./icons.js";
import { history } from "./history.js";
import { METERS, fillMeterMenu, segmentStarts } from "./meters.js";
import { compose } from "./composer.js";

// ===== MEASURES =====
const BARS = 4;
// ===== KEYS (positive = sharps, negative = flats; level = when "Random" can pick it) =====
const key = (name, tonic, signs, level = 3) => ({ name, tonic, signs, level, minor: name.includes("mineur") });
const KEYS = [
  key("Do majeur (C)", 0, 0, 1),
  key("Sol majeur (G)", 4, 1, 1),
  key("Fa majeur (F)", 3, -1, 1),
  key("Ré majeur (D)", 1, 2, 2),
  key("Si♭ majeur (B♭)", 6, -2, 2),
  key("La majeur (A)", 5, 3),
  key("Mi♭ majeur (E♭)", 2, -3),
  key("Mi majeur (E)", 2, 4),
  key("La♭ majeur (A♭)", 5, -4),
  key("Si majeur (B)", 6, 5),
  key("Ré♭ majeur (D♭)", 1, -5),
  key("Fa♯ majeur (F♯)", 3, 6),
  key("Sol♭ majeur (G♭)", 4, -6),
  key("Do♯ majeur (C♯)", 0, 7),
  key("Do♭ majeur (C♭)", 0, -7),

  key("La mineur (Am)", 5, 0, 2),
  key("Mi mineur (Em)", 2, 1, 2),
  key("Ré mineur (Dm)", 1, -1, 2),
  key("Si mineur (Bm)", 6, 2),
  key("Sol mineur (Gm)", 4, -2),
  key("Fa♯ mineur (F♯m)", 3, 3),
  key("Do mineur (Cm)", 0, -3),
  key("Do♯ mineur (C♯m)", 0, 4),
  key("Fa mineur (Fm)", 3, -4),
  key("Sol♯ mineur (G♯m)", 4, 5),
  key("Si♭ mineur (B♭m)", 6, -5),
  key("Ré♯ mineur (D♯m)", 1, 6),
  key("Mi♭ mineur (E♭m)", 2, -6),
  key("La♯ mineur (A♯m)", 5, 7),
  key("La♭ mineur (A♭m)", 5, -7),
];

// ===== PITCH (step = diatonic position, Do4 = 28) =====
const SHARPS = [3, 0, 4, 1, 5, 2, 6];
const FLATS = [6, 2, 5, 1, 4, 0, 3];
const LOWEST = 24;
const HIGHEST = 42;
// The range (and how much of it is used) grows with the level
const RANGES = [
  { low: 27, high: 37, leap: 3, swing: 6, spread: 3 },
  { low: 26, high: 39, leap: 4, swing: 8.5, spread: 3.5 },
  { low: 25, high: 41, leap: 5, swing: 11, spread: 4 },
  { low: 24, high: 42, leap: 7, swing: 13, spread: 5 },
];

function alteration(step) {
  const letter = step % 7;
  if (current.signs > 0 && SHARPS.slice(0, current.signs).includes(letter)) return 1;
  if (current.signs < 0 && FLATS.slice(0, -current.signs).includes(letter)) return -1;
  return 0;
}
const midi = (step, alt = alteration(step)) => 12 * (Math.floor(step / 7) + 1) + [0, 2, 4, 5, 7, 9, 11][step % 7] + alt;
const noteName = (step, alt) => noteLetter(step % 7) + ["♭", "", "♯"][alt + 1];

// An accidental lasts until the end of the measure, on the same line or space
function resolve(notes) {
  const carried = {};
  return notes.map((n) => {
    if (!n || n.step === null) return null;
    if (n.acc !== null) carried[n.step] = n.acc;
    return carried[n.step] ?? alteration(n.step);
  });
}

function written(bar) {
  const carried = {};
  return bar.map((n) => {
    if (n.rest || n.alt === (carried[n.step] ?? alteration(n.step))) return null;
    return (carried[n.step] = n.alt);
  });
}

// ===== STATE =====
const $ = (id) => document.getElementById("m-" + id);
let level = 1;
let current = KEYS[0];
let target = [];
let answer = [];
let revealed = [];
let checked = false;
let showFirst = [];
let keyShown = false;
let tool = null;

const meter = () => METERS[$("meter").value];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// ===== EXERCISE GENERATOR =====
function makeMelody() {
  const bars = compose({ meter: meter(), level, tonic: current.tonic, minor: current.minor, range: RANGES[level - 1], pitch: (step) => midi(step) });
  bars.flat().forEach((n) => !n.rest && (n.alt = alteration(n.step)));
  return bars;
}

// ===== OCCASIONAL ACCIDENTALS (chromatic notes leading to the next one) =====
const useAccidentals = () => level >= 3 && $("accidentals").checked;

function addAccidentals(bars) {
  const notes = bars.flat().filter((n) => !n.rest);
  const candidates = [];
  for (let i = 1; i < notes.length - 1; i++) {
    const note = notes[i];
    const next = notes[i + 1];
    const direction = next.step - note.step;
    const whole = Math.abs(midi(next.step) - midi(note.step)) === 2;
    if (Math.abs(direction) === 1 && whole && Math.abs(alteration(note.step) + direction) <= 1) candidates.push({ note, direction });
  }
  const leading = (c) => current.minor && c.direction === 1 && (c.note.step - current.tonic + 70) % 7 === 6;
  candidates.sort(() => Math.random() - 0.5).sort((a, b) => leading(b) - leading(a)).slice(0, level === 4 ? 6 : 3).forEach(({ note, direction }) => (note.alt += direction));
  return candidates.length > 0;
}

const past = history($("back"));
let settings;

// The keys "Random" can pick: the ticked ones, or else those of the level
let picked = null;
try {
  picked = JSON.parse(localStorage.getItem("randomKeys"));
} catch {}
const ticked = () => KEYS.filter((k) => picked?.includes(k.name));
const randomKeys = () => (ticked().length ? ticked() : KEYS.filter((k) => k.level <= level && (level < 4 || Math.abs(k.signs) >= 3)));

function newExercise() {
  stop();
  if (target.length) past.keep({ settings, current, target, answer, revealed, showFirst, checked, keyShown });
  settings = { level, meter: $("meter").value, keys: picked, accidentals: $("accidentals").checked };
  const choices = randomKeys();
  keyShown = false;
  current = pick(choices);
  for (let attempt = 0; attempt < 30; attempt++) {
    target = makeMelody();
    if (!useAccidentals() || addAccidentals(target)) break;
  }
  clearAnswer();
  say($("message"), "startMelody");
  showKeyName();
  draw();
}

function clearAnswer() {
  answer = target.map((bar) => bar.map((note) => ({ ...note, step: null, acc: null })));
  revealed = Array(BARS).fill(false);
  showFirst = Array(BARS).fill(false);
  checked = false;
}

// ===== ANSWER HELPERS =====
const firstIndex = (b) => target[b].findIndex((n) => !n.rest);
const isGiven = (b, i) => showFirst[b] && i === firstIndex(b);
function shown(b) {
  const signs = written(target[b]);
  return target[b].map((n, i) => (isGiven(b, i) ? { ...n, acc: signs[i] } : answer[b][i]));
}

function wrongNotes(b) {
  const notes = shown(b);
  const alts = resolve(notes);
  return target[b].map((n, i) => !n.rest && (notes[i].step === null || midi(notes[i].step, alts[i]) !== midi(n.step, n.alt)));
}
const isBarRight = (b) => !wrongNotes(b).includes(true);

// ===== NOTATION DRAWING =====
const HEIGHT = 215;
const BOTTOM = 160;
const GAP = 7;
const INK = "#1f2f6b";
const y = (step) => BOTTOM - (step - 30) * GAP;
const line = (x1, y1, x2, y2, w = 1.4, color = INK) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}"/>`;

function drawHead(x, step, d, color = INK) {
  let out = "";
  for (let s = 28; s >= step; s -= 2) out += line(x - 10, y(s), x + 10, y(s), 1.4);
  for (let s = 40; s <= step; s += 2) out += line(x - 10, y(s), x + 10, y(s), 1.4);
  const hollow = d >= 24;
  out += `<ellipse cx="${x}" cy="${y(step)}" rx="6.8" ry="5" transform="rotate(-20 ${x} ${y(step)})" fill="${hollow ? "none" : color}" stroke="${color}" stroke-width="${hollow ? 2.2 : 1}"/>`;
  if ([36, 18, 9].includes(d)) out += `<circle cx="${x + 12}" cy="${y(step) - (step % 2 === 0 ? GAP / 2 : 0)}" r="2.3" fill="${color}"/>`;
  return out;
}

function drawStem(x, step, tip, d, color, flag) {
  if (d >= 48) return "";
  const up = tip < y(step);
  const sx = up ? x + 6 : x - 6;
  let out = line(sx, y(step), sx, tip, 1.6, color);
  const turn = up ? 1 : -1;
  const curl = (at) => `<path d="M${sx} ${at} q10 ${8 * turn} 5 ${19 * turn}" fill="none" stroke="${color}" stroke-width="2.2"/>`;
  if (flag && d < 12) out += curl(tip);
  if (flag && d === 3) out += curl(tip + 7 * turn);
  return out;
}

function drawAccidental(x, cy, acc, color = INK) {
  const stroke = (x1, y1, x2, y2, w) => line(x1, y1, x2, y2, w, color);
  if (acc === 1) return stroke(x + 2, cy - 10, x + 2, cy + 11) + stroke(x + 7, cy - 11, x + 7, cy + 10) + stroke(x - 1, cy - 2, x + 10, cy - 5, 3) + stroke(x - 1, cy + 6, x + 10, cy + 3, 3);
  if (acc === -1) return stroke(x + 1, cy - 18, x + 1, cy + 6) + `<path d="M${x + 1} ${cy - 1} c9 -8 12 3 0 7" fill="none" stroke="${color}" stroke-width="2"/>`;
  return stroke(x + 1, cy - 12, x + 1, cy + 6) + stroke(x + 8, cy - 6, x + 8, cy + 12) + stroke(x + 1, cy - 3, x + 8, cy - 5, 3) + stroke(x + 1, cy + 5, x + 8, cy + 3, 3);
}

function drawRest(x, d) {
  if (d >= 12) return `<path d="M${x - 4} 132 l9 10 l-6 7 l7 9 q-10 -3 -7 7" fill="none" stroke="${INK}" stroke-width="2.8"/>`;
  return line(x + 6, 139, x - 1, 159, 1.6) + `<circle cx="${x - 2}" cy="142" r="3.2"/><path d="M${x - 2} 144 q5 2 8 -4" fill="none" stroke="${INK}"/>`;
}

function drawRhythmRow(bar, xs) {
  const top = 12;
  const base = 36;
  let out = "";
  const groups = beamGroups(bar);
  bar.forEach((n, i) => {
    const x = xs[i];
    if (n.rest) {
      // Rest symbols are narrow, so they never cover the neighbouring notes
      if (n.d >= 12) out += `<path d="M${x - 3} 14 l7 8 l-5 6 l6 7 q-8 -3 -6 6" fill="none" stroke="${INK}" stroke-width="2.4"/>`;
      else out += line(x + 4, 22, x - 1, 39) + `<circle cx="${x - 2}" cy="24" r="2.6"/><path d="M${x - 2} 26 q4 2 6 -3" fill="none" stroke="${INK}"/>`;
      return;
    }
    const hollow = n.d >= 24;
    out += `<ellipse cx="${x}" cy="${base}" rx="4.5" ry="3.4" fill="${hollow ? "#fff" : INK}" stroke="${INK}" stroke-width="1.4"/>`;
    if ([36, 18, 9].includes(n.d)) out += `<circle cx="${x + 9}" cy="${base}" r="1.8"/>`;
    if (n.d >= 48) return;
    out += line(x + 4, base, x + 4, top);
    if (n.d < 12 && !groups.some((g) => g.includes(i))) out += `<path d="M${x + 4} ${top} q8 6 4 14" fill="none" stroke="${INK}" stroke-width="1.8"/>`;
  });
  // A small 3 above each triplet
  bar.forEach((n, i) => {
    if (n.d === 4 && n.start % 12 === 0) out += `<text x="${xs[i + 1] + 2}" y="9" font-size="11" font-style="italic" text-anchor="middle">3</text>`;
  });
  groups.forEach((g) => {
    out += line(xs[g[0]] + 4, top + 1, xs[g.at(-1)] + 4, top + 1, 3.5);
    g.forEach((i, k) => {
      if (bar[i].d !== 3) return;
      if (bar[g[k + 1]]?.d === 3) out += line(xs[i] + 4, top + 7, xs[g[k + 1]] + 4, top + 7, 3.5);
      else if (bar[g[k - 1]]?.d !== 3) out += line(xs[i] + 4, top + 7, xs[i] + 4 + (k === 0 ? 7 : -7), top + 7, 3.5);
    });
  });
  return out;
}

function beamGroups(bar) {
  const starts = segmentStarts(meter()).flatMap((s) => Array.from({ length: s.len / s.beat }, (_, i) => s.start + i * s.beat));
  const groups = new Map();
  bar.forEach((n, i) => {
    if (n.rest || n.d >= 12) return;
    const id = starts.filter((s) => s <= n.start).length;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(i);
  });
  return [...groups.values()].filter((g) => g.length > 1 && g.every((i, k) => k === 0 || i === g[k - 1] + 1));
}

function drawNotes(bar, xs, steps, colors, signs) {
  let out = "";
  const beamed = new Set();
  beamGroups(bar).forEach((g) => {
    if (g.some((i) => steps[i] === null)) return;
    const up = g.reduce((sum, i) => sum + steps[i], 0) / g.length < 34;
    const heads = g.map((i) => y(steps[i]));
    const tip = up ? Math.min(...heads) - 34 : Math.max(...heads) + 34;
    const offset = up ? 6 : -6;
    const second = tip + (up ? 7 : -7);
    out += line(xs[g[0]] + offset, tip, xs[g.at(-1)] + offset, tip, 4.5);
    g.forEach((i, k) => {
      beamed.add(i);
      out += drawStem(xs[i], steps[i], tip, bar[i].d, colors[i], false);
      if (bar[i].d !== 3) return;
      if (bar[g[k + 1]]?.d === 3) out += line(xs[i] + offset, second, xs[g[k + 1]] + offset, second, 4.5);
      else if (bar[g[k - 1]]?.d !== 3) out += line(xs[i] + offset, second, xs[i] + offset + (k === 0 ? 9 : -9), second, 4.5);
    });
  });
  bar.forEach((n, i) => {
    if (n.rest) out += drawRest(xs[i], n.d);
    else if (steps[i] !== null) {
      out += drawHead(xs[i], steps[i], n.d, colors[i]);
      if (signs[i] !== null) out += drawAccidental(xs[i] - 20, y(steps[i]), signs[i], colors[i]);
      if (!beamed.has(i)) out += drawStem(xs[i], steps[i], y(steps[i]) + (steps[i] < 34 ? -36 : 36), n.d, colors[i], true);
    }
  });
  return out;
}

function drawSignature(b, withClef) {
  let out = "";
  let x = 8;
  if (withClef) {
    out += `<path transform="translate(22 ${y(32)})" d="M2 -38 C12 -31 9 -21 0 -12 C-9 -3 -13 5 -9 12 C-4 20 10 19 11 10 C12 2 5 -3 -1 -1 C-7 2 -6 10 1 11 M2 -38 C-5 -38 -6 -26 -3 -12 L5 24 C8 35 -4 37 -6 29" fill="none" stroke="${INK}" stroke-width="2.2"/>`;
    x = 44;
    const signs = current.signs > 0 ? [38, 35, 39, 36, 33, 37, 34] : [34, 37, 33, 36, 32, 35, 31];
    for (let i = 0; i < Math.abs(current.signs); i++, x += 11) {
      const cy = y(signs[i]);
      out += drawAccidental(x, cy, Math.sign(current.signs));
    }
  }
  if (b === 0) {
    $("meter").value.split("/").forEach((number, i) => {
      out += `<text x="${x + 19}" y="${y(36) + i * 28}" font-family="Georgia, serif" font-weight="700" font-size="28" text-anchor="middle" dominant-baseline="central">${number}</text>`;
    });
    x += 38;
  }
  return { out, width: x + 8 };
}

// ===== STAFF =====
function makeScore(b, parent, className, steps, colors, signs) {
  const box = document.createElement("div");
  box.className = "score " + className;
  parent.append(box);
  const visible = box.clientWidth || 500;
  const signature = drawSignature(b, b % 2 === 0 || meter().ticks > 48 || matchMedia("(max-width: 640px)").matches);
  const slots = meter().ticks / Math.min(...target[b].map((n) => n.d));
  const needed = matchMedia("(max-width: 640px)").matches ? signature.width + 16 + slots * 26 : 0;
  const width = Math.max(visible, needed);
  const room = width - signature.width - 16;
  const xs = target[b].map((n) => signature.width + 6 + (n.start / meter().ticks) * room);

  box.dataset.from = (signature.width + 6) / visible;
  box.dataset.span = room / visible;

  let staff = "";
  for (let s = 30; s <= 38; s += 2) staff += line(0, y(s), width, y(s), 1.2);
  staff += line(width - 1, y(38), width - 1, y(30), 3);

  const draw = () => {
    box.innerHTML = `<svg viewBox="0 0 ${width} ${HEIGHT}" height="${HEIGHT}" style="width:${width}px">${staff}${signature.out}${drawRhythmRow(target[b], xs)}${drawNotes(target[b], xs, steps, colors, signs)}<g></g><text x="${width - 6}" y="${HEIGHT - 6}" font-size="12" fill="#6d685c" text-anchor="end"></text></svg>`;
  };
  draw();
  return { box, xs };
}

function makeEditable(b, { box, xs }) {
  const locate = (point, column) => {
    const rect = box.getBoundingClientRect();
    const px = point.clientX - rect.left + box.scrollLeft;
    const py = point.clientY - rect.top;
    const open = target[b].map((n, i) => i).filter((i) => !target[b][i].rest && !isGiven(b, i));
    if (!open.length) return null;
    const i = column ?? open.reduce((a, c) => (Math.abs(xs[c] - px) < Math.abs(xs[a] - px) ? c : a));
    const step = Math.max(LOWEST, Math.min(HIGHEST, Math.round(30 + (BOTTOM - py) / GAP)));
    return { i, step, px, py };
  };

  const preview = ({ i, step }) => {
    const alt = tool ?? resolve(shown(b).map((n, k) => (k === i ? { step, acc: null } : n)))[i];
    box.querySelector("g").innerHTML = `<g opacity=".45">${drawHead(xs[i], step, 12)}</g><text x="${xs[i]}" y="58" font-size="15" font-weight="700" text-anchor="middle">${noteName(step, alt)}</text>`;
  };
  const hidePreview = () => (box.querySelector("g").innerHTML = "");

  let press = null;

  // A finger that starts on a note column slides the note; elsewhere it scrolls the page
  box.addEventListener("touchstart", (e) => {
    const spot = locate(e.touches[0]);
    if (spot && Math.abs(spot.px - xs[spot.i]) <= 28) e.preventDefault();
  }, { passive: false });

  box.onpointerdown = (e) => {
    const spot = locate(e);
    if (!spot) return;
    box.setPointerCapture(e.pointerId);
    press = { i: spot.i, step: spot.step, slid: false, x: e.clientX, y: e.clientY, left: box.scrollLeft };
    if (spot.py >= 58) preview(spot);
  };
  box.onpointermove = (e) => {
    // A sideways swipe scrolls a wide measure
    if (press && !press.slid && e.pointerType === "touch") {
      const dx = e.clientX - press.x;
      const sideways = Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - press.y) * 1.5;
      if (press.swiping || (sideways && box.scrollWidth > box.clientWidth)) {
        press.swiping = true;
        hidePreview();
        box.scrollLeft = press.left - dx;
        return;
      }
    }
    const spot = locate(e, press?.i);
    if (!spot || (!press && e.pointerType === "touch")) return;
    if (press && (spot.step !== press.step || Math.abs(e.clientY - press.y) > 8)) press.slid = true;
    if (spot.py < 58) return hidePreview();
    preview(spot);
  };
  box.onpointerleave = () => !press && hidePreview();
  box.onpointercancel = () => {
    press = null;
    hidePreview();
  };
  box.onpointerup = (e) => {
    if (!press) return;
    const spot = locate(e, press.i);
    // Releasing above the staff places nothing
    if (press.swiping || spot.py < 58) {
      press = null;
      return hidePreview();
    }
    const note = answer[b][spot.i];
    const remove = !press.slid && note.step === spot.step && note.acc === tool;
    press = null;
    note.step = remove ? null : spot.step;
    note.acc = remove ? null : tool;
    checked = false;
    if (!remove && $("sound").checked) playNote(midi(note.step, resolve(shown(b))[spot.i]), volume());
    draw();
  };
}

function draw() {
  const scrolled = [...$("staff").querySelectorAll(".mine")].map((box) => box.scrollLeft);
  // Keep the height while redrawing, so the page does not jump
  $("staff").style.minHeight = $("staff").offsetHeight + "px";
  $("staff").innerHTML = "";
  $("staff").classList.toggle("long", meter().ticks > 48);
  const count = showFirst.filter(Boolean).length;
  $("summary").textContent = `${t("firstNotes")}${count ? ` (${count}/${BARS})` : ""} ▾`;
  $("first").checked = count === BARS;
  showFirst.forEach((on, b) => ($("first-" + b).checked = on));

  for (let b = 0; b < BARS; b++) {
    const slot = document.createElement("div");
    slot.innerHTML = `<div class="solo" data-n="${t("measureN", { n: b + 1 })}">
      <button>${t("hear", { n: b + 1 })}</button>
      <button>${t("mine", { n: b + 1 })}</button>
      <button>${revealed[b] ? EYE_OFF : EYE} ${t(revealed[b] ? "hide" : "show")}</button>
    </div>`;
    $("staff").append(slot);
    const [hear, mine, reveal] = slot.querySelectorAll("button");
    hear.dataset.play = "m-hear-" + b;
    mine.dataset.play = "m-mine-" + b;
    hear.onclick = () => toggle(hear, hear.dataset.play, () => play(target, $("previous").checked && b > 0 ? [b - 1, b] : [b]));
    mine.onclick = () => toggle(mine, mine.dataset.play, () => play(myBars(), [b]));
    reveal.onclick = () => {
      stop();
      revealed[b] = !revealed[b];
      draw();
    };

    const notes = shown(b);
    const wrong = wrongNotes(b);
    const steps = target[b].map((n, i) => (n.rest ? null : notes[i].step));
    const signs = target[b].map((n, i) => (n.rest ? null : notes[i].acc));
    const colors = target[b].map((n, i) => {
      if (isGiven(b, i)) return "#2f7a3a";
      // Green when right, red when wrong
      if (!(revealed[b] || checked)) return INK;
      return wrong[i] ? "#d93a2b" : "#2f7a3a";
    });
    const result = revealed[b] || checked ? (isBarRight(b) ? "right" : "wrong") : "";
    const score = makeScore(b, slot, "editable mine " + result, steps, colors, signs);
    makeEditable(b, score);

    // A red ? shows where a note is missing
    if (result) {
      target[b].forEach((n, i) => {
        if (n.rest || steps[i] !== null) return;
        score.box.querySelector("svg").insertAdjacentHTML("beforeend", `<text x="${score.xs[i]}" y="${y(34) + 9}" font-size="26" font-weight="700" fill="#d93a2b" text-anchor="middle">?</text>`);
      });
    }

    if (revealed[b]) {
      slot.insertAdjacentHTML("beforeend", `<div class="caption">${t(isBarRight(b) ? "correct" : "correctSolution")}</div>`);
      makeScore(b, slot, "solution", target[b].map((n) => (n.rest ? null : n.step)), target[b].map(() => INK), written(target[b]));
    }
  }
  $("staff").querySelectorAll(".mine").forEach((box, b) => (box.scrollLeft = scrolled[b] ?? 0));
  $("staff").style.minHeight = "";
  $("solution").dataset.i18n = revealed.every(Boolean) ? "hideSolution" : "solution";
  $("solution").textContent = t($("solution").dataset.i18n);
  showPlaying();
}

// ===== PLAYBACK =====
const volume = () => Number($("volume").value) / 100;
const myBars = () =>
  target.map((bar, b) => {
    const notes = shown(b);
    const alts = resolve(notes);
    return bar.map((n, i) => ({ ...n, step: notes[i].step, alt: alts[i] }));
  });

function play(bars, chosen = [0, 1, 2, 3]) {
  const { ticks, beats, pulse, accents } = meter();
  return playBars({
    leadIn: chosen[0] === 0,
    accents,
    ticks,
    beats,
    pulse,
    chosen,
    bars: bars.map((bar) => bar.filter((n) => !n.rest && n.step !== null).map((n) => ({ ...n, midi: midi(n.step, n.alt), accent: n.start === 0 ? 1.15 : meter().beats.includes(n.start) ? 1 : 0.85 }))),
    tempo: Number($("tempo").value),
    volume: volume(),
    click: $("click").checked,
    measure: (b) => $("staff").querySelectorAll(".mine")[b],
  });
}

// ===== BUTTONS =====
function listKeys() {
  const group = (label, minor) => {
    const boxes = KEYS.filter((k) => k.minor === minor).map((k) => `<label><input type="checkbox" value="${k.name}" ${picked?.includes(k.name) ? "checked" : ""}> ${keyLabel(k.name)}</label>`);
    return `<b>${t(label)}</b>${boxes.join("")}`;
  };
  $("keylist").innerHTML = group("major", false) + group("minor", true);
}

// The list shows the key; when it is drawn at random, a small button reveals it
function showKeyName() {
  const single = ticked().length === 1;
  $("keys-title").textContent = `${t("key")} : ${single ? keyLabel(ticked()[0].name) : keyShown ? keyLabel(current.name) : "?"} ▾`;
  $("reveal").hidden = single;
  $("reveal").innerHTML = keyShown ? EYE_OFF : EYE;
  $("reveal").title = t(keyShown ? "hideKey" : "showKey");
}

function choose(keys) {
  picked = keys;
  try {
    localStorage.setItem("randomKeys", JSON.stringify(picked));
  } catch {}
}

function showAccidentalTools() {
  $("accidental-bar").hidden = level < 3;
  $("accidentals").closest("label").hidden = level < 3;
  $("tools").hidden = !useAccidentals();
  if (!useAccidentals()) selectTool("");
}

function selectTool(value) {
  tool = value === "" ? null : Number(value);
  $("tools").querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.acc === value));
}

$("level").onchange = () => {
  level = Number($("level").value);
  $("accidentals").checked = level === 4;
  showAccidentalTools();
  newExercise();
};
$("level").value = level;
$("reveal").onclick = () => {
  keyShown = !keyShown;
  showKeyName();
};

$("scale").onclick = () =>
  toggle($("scale"), "m-scale", () => {
    const up = Array.from({ length: 8 }, (_, i) => midi(28 + current.tonic + i));
    return playScale([...up, ...up.slice(0, -1).reverse()], volume());
  });
$("accidentals").onchange = () => {
  showAccidentalTools();
  newExercise();
};
$("tools").onclick = (e) => {
  if (e.target.dataset.acc !== undefined) selectTool(e.target.dataset.acc);
};
$("meter").onchange = newExercise;
$("new").onclick = newExercise;
$("back").onclick = () => {
  const old = past.back();
  if (!old) return;
  stop();
  ({ settings, current, target, answer, revealed, showFirst, checked, keyShown } = old);
  level = settings.level;
  $("level").value = level;
  $("meter").value = settings.meter;
  choose(settings.keys);
  listKeys();
  $("accidentals").checked = settings.accidentals;
  showAccidentalTools();
  showKeyName();
  say($("message"), "startMelody");
  draw();
};
$("keylist").onchange = () => choose([...$("keylist").querySelectorAll("input:checked")].map((box) => box.value));
$("anykey").onclick = () => {
  choose(null);
  listKeys();
  $("keys").open = false;
};
$("keys-close").onclick = () => ($("keys").open = false);
// Keep the list inside the screen
let opened = "";
$("keys").ontoggle = () => {
  const now = JSON.stringify(ticked().map((k) => k.name));
  if ($("keys").open) opened = now;
  else if (now !== opened) newExercise();
  const list = $("keys").querySelector(".drop");
  list.style.left = "0px";
  const over = list.getBoundingClientRect().right - innerWidth + 24;
  if (over > 0) list.style.left = -over + "px";
};
$("tempo").oninput = () => ($("bpm").textContent = $("tempo").value);
$("tonic").onclick = () =>
  toggle($("tonic"), "m-tonic", () => {
    const root = 28 + current.tonic;
    return playChord([root, root + 2, root + 4].map(midi), volume());
  });
$("play").onclick = () => toggle($("play"), "m-all", () => play(target));
$("mine").onclick = () => toggle($("mine"), "m-my", () => play(myBars()));
$("first").onchange = () => {
  showFirst = Array(BARS).fill($("first").checked);
  checked = false;
  draw();
};
for (let b = 0; b < BARS; b++) {
  $("first-" + b).onchange = () => {
    showFirst[b] = $("first-" + b).checked;
    checked = false;
    draw();
  };
}
// Any tap outside the menu closes it (iPhone sends no "click" for taps on the background)
document.addEventListener("pointerdown", (e) => {
  for (const id of ["menu", "keys"]) if (!$(id).contains(e.target)) $(id).open = false;
});
$("close").onclick = () => ($("menu").open = false);

// The note sound choice is remembered
try {
  $("sound").checked = localStorage.getItem("noteSound") !== "off";
} catch {}
$("sound").onchange = () => {
  try {
    localStorage.setItem("noteSound", $("sound").checked ? "on" : "off");
  } catch {}
};
$("solution").onclick = () => {
  const show = !revealed.every(Boolean);
  revealed = Array(BARS).fill(show);
  checked = false;
  draw();
  say($("message"), show ? "mistakesMelody" : "startMelody");
};
$("clear").onclick = () => {
  clearAnswer();
  say($("message"), "");
  draw();
};
let drawnWidth = innerWidth;
addEventListener("resize", () => {
  if (innerWidth !== drawnWidth) draw();
  drawnWidth = innerWidth;
});
addEventListener("pageshown", draw);

addEventListener("language", () => {
  listKeys();
  fillMeterMenu($("meter"));
  showKeyName();
  draw();
});
listKeys();
fillMeterMenu($("meter"));
newExercise();
