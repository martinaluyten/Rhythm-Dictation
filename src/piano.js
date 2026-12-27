// ===== PIANO SOUND =====
export const sound = { name: "flute" };
try {
  if (localStorage.getItem("instrument") === "piano") sound.name = "piano";
} catch {}

// The note stays audible until its end, so that its length can be heard
export function piano(audio, out, midi, at, duration, accent) {
  const frequency = 440 * 2 ** ((midi - 69) / 12);
  const end = at + duration * 0.95;
  const release = Math.min(0.08, duration * 0.25);
  const gain = audio.createGain();
  gain.connect(out);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(0.17 * accent, at + 0.006);
  gain.gain.setTargetAtTime(0.075 * accent, at + 0.006, 0.35);
  gain.gain.setTargetAtTime(0, end - release, release / 4);

  [1, 0.5, 0.22, 0.12, 0.05, 0.03].forEach((volume, i) => {
    const osc = audio.createOscillator();
    const partial = audio.createGain();
    const n = i + 1;
    // Piano strings are slightly stretched, and high partials fade first
    osc.frequency.value = frequency * n * Math.sqrt(1 + 0.0004 * n * n);
    partial.gain.setValueAtTime(volume, at);
    partial.gain.setTargetAtTime(volume * 0.3, at, 1 / n);
    osc.connect(partial).connect(gain);
    osc.start(at);
    osc.stop(end + 0.05);
  });
}
