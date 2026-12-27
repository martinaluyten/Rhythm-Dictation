// ===== AUDIO =====
import { t } from "./i18n.js";
import { piano, sound } from "./piano.js";

const NOTE_VOLUME = 0.8;
let audio = null;
let master = null;
let frame = 0;

function tone(midi, at, duration, accent = 1, out = master) {
  if (sound.name === "piano") return piano(audio, out, midi, at, duration, accent);
  const frequency = 440 * 2 ** ((midi - 69) / 12);
  const attack = Math.min(0.07, duration * 0.25);
  const release = Math.min(0.09, duration * 0.25);
  const end = at + duration * 0.95;
  const gain = audio.createGain();
  gain.connect(out);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(0.2 * accent, at + attack);
  gain.gain.setValueAtTime(0.2 * accent, end - release);
  gain.gain.linearRampToValueAtTime(0, end);

  const vibrato = audio.createOscillator();
  const depth = audio.createGain();
  vibrato.frequency.value = 5;
  depth.gain.setValueAtTime(0, at);
  depth.gain.linearRampToValueAtTime(frequency * 0.005, at + Math.min(0.5, duration));
  vibrato.connect(depth);
  vibrato.start(at);
  vibrato.stop(end);

  [1, 0.12, 0.04].forEach((volume, i) => {
    const osc = audio.createOscillator();
    const partial = audio.createGain();
    osc.frequency.value = frequency * (i + 1);
    partial.gain.value = volume;
    depth.connect(osc.frequency);
    osc.connect(partial).connect(gain);
    osc.start(at);
    osc.stop(end);
  });

  const noise = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const breath = audio.createGain();
  noise.buffer = breathBuffer();
  noise.loop = true;
  filter.type = "bandpass";
  filter.frequency.value = frequency * 2;
  filter.Q.value = 3;
  breath.gain.value = 0.08;
  noise.connect(filter).connect(breath).connect(gain);
  noise.start(at);
  noise.stop(end);
}

let noiseData = null;
function breathBuffer() {
  if (!noiseData) {
    noiseData = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const samples = noiseData.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  return noiseData;
}

function tick(at, strong, volume) {
  const level = volume / NOTE_VOLUME;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.frequency.value = strong ? 440 : 350;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime((strong ? 0.09 : 0.05) * level, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, at + 0.09);
  osc.connect(gain).connect(master);
  osc.start(at);
  osc.stop(at + 0.1);
}

// The button that is playing shows "Stop" until the sound ends
let playing = null;
let timer = 0;

export function showPlaying() {
  if (!playing) return;
  document.querySelectorAll(`[data-play="${playing}"]`).forEach((button) => {
    if (button.dataset.idle !== undefined) return;
    button.dataset.idle = button.innerHTML;
    button.style.minWidth = button.offsetWidth + "px";
    button.textContent = t("stop");
  });
}

export function toggle(button, id, start) {
  if (playing === id) return stop();
  const seconds = start();
  button.dataset.play = playing = id;
  showPlaying();
  // Follow the sound's own clock: a phone can start the sound late
  const end = audio.currentTime + seconds + 0.1;
  timer = setInterval(() => audio.currentTime >= end && stop(), 100);
}

export function stop() {
  clearTimeout(timer);
  playing = null;
  document.querySelectorAll("[data-idle]").forEach((button) => {
    button.innerHTML = button.dataset.idle;
    button.style.minWidth = "";
    delete button.dataset.idle;
  });
  cancelAnimationFrame(frame);
  document.querySelector(".playhead")?.remove();
  if (master) {
    const old = master;
    old.gain.setTargetAtTime(0, audio.currentTime, 0.015);
    setTimeout(() => old.disconnect(), 100);
  }
  master = null;
}

export function context() {
  audio ??= new AudioContext();
  audio.resume();
  return audio;
}

function open(volume) {
  stop();
  context();
  master = audio.createGain();
  master.gain.value = NOTE_VOLUME;
  master.connect(audio.destination);
}

export function playChord(midis, volume) {
  open(volume);
  const start = audio.currentTime + 0.05;
  midis.forEach((midi, i) => tone(midi, start + i * 0.45, 0.45));
  midis.forEach((midi) => tone(midi, start + midis.length * 0.45, 1.6));
  return midis.length * 0.45 + 1.6;
}

export function playNote(midi, volume) {
  context();
  const out = audio.createGain();
  out.gain.value = NOTE_VOLUME;
  out.connect(audio.destination);
  tone(midi, audio.currentTime + 0.02, 0.5, 1, out);
  setTimeout(() => out.disconnect(), 1000);
}

export function playScale(midis, volume) {
  open(volume);
  const start = audio.currentTime + 0.05;
  midis.forEach((midi, i) => tone(midi, start + i * 0.42, 0.45));
  return midis.length * 0.42 + 0.1;
}

export function playBars({ leadIn = true, accents = [0], ticks, beats = [], pulse = 12, bars, chosen, tempo, volume, click, measure }) {
  open(volume);
  const seconds = 60 / tempo / pulse;
  const start = audio.currentTime + 0.1;
  const begin = start + (leadIn ? ticks * seconds : 0);

  for (let i = leadIn ? 0 : 1; i <= chosen.length; i++) {
    if (i === 0 || click) beats.forEach((t) => tick(begin + ((i - 1) * ticks + t) * seconds, accents.includes(t), volume));
  }
  chosen.forEach((b, i) => {
    bars[b].forEach((n) => tone(n.midi, begin + (i * ticks + n.start) * seconds, n.d * seconds, n.accent));
  });

  const head = document.createElement("div");
  head.className = "playhead";
  let followed = -1;
  const follow = () => {
    const position = (audio.currentTime - begin) / seconds;
    const index = Math.max(0, Math.floor(position / ticks));
    if (chosen.length > 1 && index !== followed) {
      followed = index;
      const next = measure(chosen[index]);
      const place = next?.getBoundingClientRect();
      if (place && (place.top < 0 || place.bottom > innerHeight)) next.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    const box = measure(chosen[Math.floor(position / ticks)]);
    if (position >= ticks * chosen.length) return head.remove();
    if (box) {
      const { from = 0, span = 1 } = box.dataset;
      head.style.left = (Number(from) + ((position % ticks) / ticks) * Number(span)) * 100 + "%";
      box.append(head);
      if (box.scrollWidth > box.clientWidth) box.scrollLeft = head.offsetLeft - box.clientWidth / 2;
    }
    frame = requestAnimationFrame(follow);
  };
  follow();
  return begin + chosen.length * ticks * seconds - audio.currentTime;
}
