// Forsidens hero: viser en rigtig billet, et rigtigt pas og den rigtige check-in-side,
// tegnet med de samme funktioner som selve gaven. Farverne sættes kun på scenen, ikke på siden.
import { theme, designed, applyColors } from "./themes.js";
import { sheets } from "./sheets.js";
import { withExamples, previewModel, blankDraft, SILHOUETTE } from "./examples.js";

const stage = document.getElementById("heroStage");
const sw = document.getElementById("heroSwitch");
const W = 640, H = 500;
const ORDER = ["fly", "oplevelse", "spa"];
let cur = "fly", qr = "", msg = null, timer = 0, ready = false;

async function qrSvg() {
  if (qr || !window.QRCode) return qr;
  qr = await QRCode.toString(new URL("checkin.html#eksempel", location.href).href,
    { errorCorrectionLevel: "L", margin: 0, type: "svg", color: { dark: "#1e2a44", light: "#ffffff" } });
  return qr;
}

function build() {
  stage.innerHTML = `
    <div class="hv-scene">
      <div class="hv-pass" aria-hidden="true"></div>
      <div class="hv-ticket" aria-hidden="true"></div>
      <div class="hv-phone pv-phone"><iframe src="checkin.html?preview" title="Eksempel på check-in-siden" tabindex="-1" loading="lazy"></iframe></div>
    </div>`;
  const frame = stage.querySelector("iframe");
  addEventListener("message", (e) => {
    if (e.origin !== location.origin || e.source !== frame.contentWindow || e.data?.type !== "preview-ready") return;
    ready = true; post();
  });
  new ResizeObserver(fitStage).observe(stage);
}

function fitStage() {
  const k = Math.min(1, stage.clientWidth / W);
  const scene = stage.querySelector(".hv-scene");
  scene.style.transform = `scale(${k})`;
  stage.style.height = `${H * k}px`;
}

function post() {
  const frame = stage.querySelector("iframe");
  if (ready && msg) frame.contentWindow.postMessage(msg, location.origin);
}

async function show(id) {
  cur = id;
  const t = designed(theme(id), [0, 0, 0, 0, 0]);
  applyColors(t, stage);
  const { g, reveal } = previewModel(withExamples(blankDraft(id), t));
  const tmp = document.createElement("div");
  tmp.innerHTML = sheets(g, SILHOUETTE, await qrSvg(), t);
  const cover = tmp.querySelectorAll(".pp-cover")[1];
  stage.querySelector(".hv-pass").innerHTML = cover.outerHTML;
  stage.querySelector(".hv-ticket").innerHTML = tmp.querySelector(".bpp").outerHTML;
  msg = { type: "preview", tpl: id, design: [0, 0, 0, 0, 0], g, reveal, photo: SILHOUETTE };
  post();
  sw.querySelectorAll("[data-hv]").forEach((b) => {
    const on = b.dataset.hv === id;
    b.classList.toggle("on", on);
    b.setAttribute("aria-selected", on);
  });
}

// Skifter automatisk mellem skabelonerne. Vælger man selv, bliver valget stående lidt længere.
const STEP = 6000, HOLD = 12000;
function cycle(first = STEP) {
  clearTimeout(timer);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const bar = sw.querySelector(".on .tpl-bar");
  if (bar) { bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = `tpl-fill ${first}ms linear forwards`; }
  timer = setTimeout(() => { show(ORDER[(ORDER.indexOf(cur) + 1) % ORDER.length]); cycle(); }, first);
}

if (stage && sw) {
  build();
  fitStage();
  show("fly");
  cycle();
  const pick = (el) => { show(el.dataset.hv); cycle(HOLD); };
  sw.addEventListener("click", (e) => {
    const b = e.target.closest("[data-hv]");
    if (!b || e.target.closest("a")) return;
    pick(b);
  });
  sw.addEventListener("keydown", (e) => {
    const b = e.target.closest("[data-hv]");
    if (b && (e.key === "Enter" || e.key === " ") && !e.target.closest("a")) { e.preventDefault(); pick(b); }
  });
}
