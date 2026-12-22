import { t } from "./i18n.js";

// ===== BUILDING BLOCKS (quarter note = 12 ticks) =====
const simple = (len) => ({ len, family: "simple", beat: 12 });
const compound = (len) => ({ len, family: "compound", beat: 18 });

function meter(segments, step, pulse, sub = 6) {
  const ticks = segments.reduce((sum, s) => sum + s.len, 0);
  const beats = Array.from({ length: ticks / step }, (_, i) => i * step);
  const accents = segments.map((_, i) => segments.slice(0, i).reduce((sum, s) => sum + s.len, 0));
  return { ticks, segments, beats, pulse, sub, accents };
}

// ===== TIME SIGNATURES =====
export const METERS = {
  "2/4": meter([simple(24)], 12, 12),
  "3/4": meter([simple(36)], 12, 12),
  "4/4": meter([simple(48)], 12, 12),
  "2/2": meter([simple(48)], 24, 24),
  "3/2": meter([simple(72)], 24, 24),
  "4/2": meter([simple(96)], 24, 24),
  "3/8": meter([compound(18)], 6, 6, 3),
  "6/8": meter([compound(36)], 18, 18),
  "9/8": meter([compound(54)], 18, 18),
  "12/8": meter([compound(72)], 18, 18),
  "5/4": meter([simple(36), simple(24)], 12, 12),
  "6/4": meter([simple(36), simple(36)], 12, 12),
  "7/4": meter([simple(48), simple(36)], 12, 12),
  "5/8": meter([compound(18), simple(12)], 6, 12, 3),
  "7/8": meter([simple(12), simple(12), compound(18)], 6, 12, 3),
};

// ===== MENU =====
const GROUPS = {
  simple: ["2/4", "3/4", "4/4", "2/2", "3/2", "4/2"],
  compound: ["3/8", "6/8", "9/8", "12/8"],
  irregular: ["5/4", "6/4", "7/4", "5/8", "7/8"],
};

export function fillMeterMenu(select) {
  const chosen = select.value || "4/4";
  select.innerHTML = Object.entries(GROUPS)
    .map(([label, names]) => `<optgroup label="${t(label)}">${names.map((n) => `<option>${n}</option>`).join("")}</optgroup>`)
    .join("");
  select.value = chosen;
}

// ===== HELPERS =====
export function segmentStarts({ segments }) {
  let start = 0;
  return segments.map((s) => {
    const entry = { ...s, start };
    start += s.len;
    return entry;
  });
}
