// Forsidens banner: først fotoet, derefter en rigtig billet, et rigtigt pas og den rigtige check-in-side
// for hver skabelon, tegnet med de samme funktioner som selve gaven. Farverne sættes kun på banneret.
import { theme, designed, applyColors } from "./themes.js";
import { sheets } from "./sheets.js";
import { withExamples, previewModel, blankDraft, SILHOUETTE } from "./examples.js";

const stage = document.getElementById("heroStage");
const hb = document.getElementById("hb");
const demo = hb?.querySelector(".hb-demo");
const W = 640, H = 500;
const SLIDES = ["photo", "fly", "oplevelse", "spa"];
const COPY = {
  fly: ["Flyrejse", "Et boardingpas til en hemmelig destination", "Pas og billet fra dit eget, fiktive flyselskab. Modtageren ved, at de skal ud at rejse, men destinationen afsløres først ved check-in.", "Vælg flyrejse"],
  oplevelse: ["Oplevelse", "En VIP-billet til noget helt særligt", "Til koncert, middag eller event. Modtageren gætter sig frem, og først til sidst afsløres, hvad I skal opleve.", "Vælg oplevelse"],
  spa: ["Spa-ophold", "Et wellness-pas til en dag med forkælelse", "Wellness-billet og pas til et spaophold. Stedet og behandlingerne afsløres først ved check-in.", "Vælg spa-ophold"],
};
let cur = "fly", qr = "", msg = null, timer = 0, ready = false, idx = 0;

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
}

function setSlide(i) {
  idx = (i + SLIDES.length) % SLIDES.length;
  const isPhoto = idx === 0;
  hb.querySelector(".hb-photo").classList.toggle("on", isPhoto);
  demo.classList.toggle("on", !isPhoto);
  hb.querySelector(".hb-photo").setAttribute("aria-hidden", !isPhoto);
  demo.setAttribute("aria-hidden", isPhoto);
  if (!isPhoto) {
    const id = SLIDES[idx], [name, title, text, cta] = COPY[id];
    applyColors(designed(theme(id), [0, 0, 0, 0, 0]), demo);
    demo.querySelector("#hbName").textContent = name;
    demo.querySelector("#hbTitle").textContent = title;
    demo.querySelector("#hbText").textContent = text;
    const a = demo.querySelector("#hbCta");
    a.textContent = cta; a.href = `lav.html?skabelon=${id}`;
    demo.querySelector(".hb-text").animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 350, easing: "ease-out" });
    show(id);
  }
  hb.querySelectorAll("#hbDots [data-go]").forEach((b) => {
    const on = Number(b.dataset.go) === idx;
    b.classList.toggle("on", on);
    b.setAttribute("aria-selected", on);
  });
}

// Skifter automatisk. Fotoet står lidt længere; vælger man selv, bliver valget stående endnu længere.
const STEP = 3500, PHOTO = 5000, HOLD = 9000;
function cycle(first) {
  clearTimeout(timer);
  const ms = first || (idx === 0 ? PHOTO : STEP);
  const bar = hb.querySelector("#hbDots .on i");
  hb.querySelectorAll("#hbDots i").forEach((x) => (x.style.animation = "none"));
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (bar) { void bar.offsetWidth; bar.style.animation = `hb-fill ${ms}ms linear forwards`; }
  timer = setTimeout(() => { setSlide(idx + 1); cycle(); }, ms);
}

if (stage && hb) {
  build();
  fitStage();
  setSlide(0);
  cycle();
  hb.addEventListener("click", (e) => {
    const go = e.target.closest("[data-go]"), step = e.target.closest("[data-step]");
    if (go) { setSlide(Number(go.dataset.go)); cycle(HOLD); }
    else if (step) { setSlide(idx + Number(step.dataset.step)); cycle(HOLD); }
  });
}
