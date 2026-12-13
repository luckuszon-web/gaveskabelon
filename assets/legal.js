// Fylder sælgerens oplysninger fra config.js ind på siderne ([data-co="name"] osv.).
// Mangler et felt, vises en tydelig markering, så det ikke går live uudfyldt.
import { CONFIG } from "./config.js";

const co = CONFIG.company || {};
document.querySelectorAll("[data-co]").forEach((el) => {
  const key = el.dataset.co, val = (co[key] || "").trim();
  if (val) {
    if (key === "email") el.innerHTML = `<a href="mailto:${val}">${val}</a>`;
    else el.textContent = val;
  } else if (el.dataset.optional !== undefined) {
    el.closest("[data-co-row]")?.remove();
  } else {
    el.textContent = `[${{ name: "firmanavn", cvr: "CVR-nummer", address: "adresse", email: "e-mail", phone: "telefon" }[key] || key} mangler]`;
    el.classList.add("co-missing");
  }
});
document.querySelectorAll("[data-price]").forEach((el) => (el.textContent = `${CONFIG.priceKr} kr.`));
document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
