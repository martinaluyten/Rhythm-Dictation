// ===== PHONE LAYOUT: settings in a panel, few buttons on the screen =====
import { stop } from "./player.js";
import { t, applyLanguage } from "./i18n.js";
import { sound } from "./piano.js";
import { SETTINGS } from "./icons.js";

const phone = matchMedia("(max-width: 640px)");
let undo = [];

const make = (html) => {
  const box = document.createElement("div");
  box.innerHTML = html;
  return box.firstElementChild;
};

function move(element, target) {
  const mark = document.createComment("");
  element.before(mark);
  target.append(element);
  undo.push(() => mark.replaceWith(element));
}

function rename(find, key) {
  const long = find().dataset.i18n;
  const set = (name) => {
    find().dataset.i18n = name;
    find().textContent = t(name);
  };
  set(key);
  undo.push(() => set(long));
}

function build(id, p) {
  const section = document.getElementById(id);
  const get = (name) => document.getElementById(p + name);
  const top = make('<div class="mk"></div>');
  const listen = make('<div class="mk listen"></div>');
  const open = make(`<button>${SETTINGS} <span data-i18n="settings">${t("settings")}</span></button>`);
  const sheet = make(`<div class="sheet" hidden><div class="panel">
    <div class="panel-head"><b data-i18n="settings"></b><button data-i18n="close"></button></div></div></div>`);
  const panel = sheet.firstElementChild;
  section.prepend(top, listen, sheet);
  // Undone last, once everything inside has moved back
  undo.push(() => [top, listen, sheet].forEach((element) => element.remove()));
  sheet.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));

  move(get("back"), top);
  top.append(open);
  move(get("new"), top);
  rename(() => get("new"), "newShort");

  move(get("play"), listen);
  rename(() => get("play").querySelector("span"), "listen");
  if (p) {
    for (const name of ["tonic", "scale"]) {
      move(get(name), listen);
      rename(() => get(name), name + "Short");
    }
  }
  move(get("mine"), get("solution").parentElement);
  rename(() => get("mine"), "mineShort");

  const label = (element) => element?.closest("label");
  [
    label(get("level")), section.querySelector(".keyname"), label(get("meter")), label(section.querySelector(".instrument")),
    label(get("tempo")), label(get("volume")), get("menu"), label(get("previous")),
    label(get("pulses")), label(get("sound")), label(get("accidentals")),
  ].forEach((element) => element && move(element, panel));

  const language = make(`<label><span data-i18n="languageName"></span> <select class="language"><option value="fr">Français</option><option value="en">English</option></select></label>`);
  language.firstElementChild.textContent = t("languageName");
  panel.append(language);
  language.querySelector("select").value = document.documentElement.lang;
  language.querySelector("select").onchange = (e) => {
    stop();
    applyLanguage(e.target.value);
    document.querySelectorAll(".language").forEach((s) => (s.value = e.target.value));
  };

  const close = () => {
    sheet.hidden = true;
    sheet.querySelectorAll("details").forEach((d) => (d.open = false));
  };
  open.onclick = () => (sheet.hidden = false);
  panel.querySelector("button").onclick = close;
  sheet.onclick = (e) => {
    if (e.target === sheet) close();
  };
}

function arrange() {
  stop();
  undo.reverse().forEach((step) => step());
  undo = [];
  document.body.classList.toggle("phone", phone.matches);
  if (!phone.matches) return;
  build("rhythm", "");
  build("melodic", "m-");
}

export function layout() {
  const lists = document.querySelectorAll(".instrument");
  lists.forEach((list) => {
    list.value = sound.name;
    list.onchange = () => {
      stop();
      sound.name = list.value;
      lists.forEach((other) => (other.value = sound.name));
      try {
        localStorage.setItem("instrument", sound.name);
      } catch {}
    };
  });
  phone.addEventListener("change", arrange);
  arrange();
}
