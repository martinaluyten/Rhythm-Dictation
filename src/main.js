// ===== IMPORTS =====
import { stop } from "./player.js";
import "./rhythm.js";
import "./melody.js";
import { applyLanguage } from "./i18n.js";
import { layout } from "./layout.js";

// ===== PAGE SWITCHING =====
function showPage() {
  const page = location.hash === "#melodic" ? "melodic" : "rhythm";
  stop();
  document.querySelectorAll("section").forEach((s) => (s.hidden = s.id !== page));
  document.querySelectorAll("nav a").forEach((a) => a.classList.toggle("active", a.hash === "#" + page));
  dispatchEvent(new Event("pageshown"));
}

document.querySelectorAll("[data-language]").forEach((b) => (b.onclick = () => {
  stop();
  applyLanguage(b.dataset.language);
}));

addEventListener("hashchange", showPage);
applyLanguage();
showPage();
layout();
