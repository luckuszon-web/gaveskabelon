"use client";

import { useEffect, useRef, useState } from "react";
import { decryptReveal, hashAnswer } from "@/lib/crypto";
import { longDate, shortDate } from "@/lib/format";
import type { PublicGift, RevealContent } from "@/lib/types";

type Stage = "login" | "trip" | "security" | "photo" | "seat" | "dest" | "reveal";
const STEPPER: { label: string; stages: Stage[] }[] = [
  { label: "Log ind", stages: ["login"] },
  { label: "Rejse", stages: ["trip"] },
  { label: "Sikkerhed", stages: ["security", "photo"] },
  { label: "Sæde", stages: ["seat"] },
  { label: "Boardingkort", stages: ["dest", "reveal"] },
];
const ORDER: Stage[] = ["login", "trip", "security", "photo", "seat", "dest", "reveal"];
const ROMAN = ["I", "II", "III", "IV"];
const SYMBOLS = ["✈", "⌖", "♥", "☀"];

function boardingTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  if (isNaN(h)) return t;
  const total = (h * 60 + m - 30 + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

async function fileToDataUrl(file: File, max = 1400): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const s = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * s);
    c.height = Math.round(img.height * s);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadImg(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}

export default function CheckIn({ gift }: { gift: PublicGift }) {
  const [stage, setStage] = useState<Stage>("login");
  const [wait, setWait] = useState("");
  const [input, setInput] = useState("");
  const [tries, setTries] = useState(0);
  const [err, setErr] = useState("");
  const [secQ, setSecQ] = useState(0); // 0 = rejsemakker, 1 = pasnummer
  const [manual, setManual] = useState(false);
  const [photo, setPhoto] = useState("");
  const [seat, setSeat] = useState("");
  const [hintsShown, setHintsShown] = useState(0);
  const [reveal, setReveal] = useState<RevealContent | null>(null);
  const [busy, setBusy] = useState(false);
  const [shareMsg, setShareMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [stage, secQ]);

  function go(next: Stage, msg: string, ms = 1400) {
    setWait(msg);
    setTimeout(() => {
      setWait("");
      setInput("");
      setTries(0);
      setErr("");
      setManual(false);
      setStage(next);
    }, ms);
  }

  async function check(hashes: string[]) {
    const h = await hashAnswer(gift.hashSalt, input);
    return hashes.includes(h);
  }

  async function onLogin(e: React.FormEvent) {
    e.preventDefault();
    if (await check([gift.hashes.booking])) return go("trip", "Henter din booking…");
    setTries((t) => t + 1);
    setErr("Vi kan ikke finde en booking med det nummer.");
  }

  async function onSecurity(e: React.FormEvent) {
    e.preventDefault();
    const ok = await check(secQ === 0 ? gift.hashes.travelWith : [gift.hashes.passport]);
    if (ok) {
      setErr("");
      if (secQ === 0) {
        setInput("");
        setTries(0);
        setSecQ(1);
      } else go("photo", "Bekræfter din identitet…");
      return;
    }
    const t = tries + 1;
    setTries(t);
    if (t >= 3) {
      setManual(true);
      setErr("");
    } else setErr("Svaret stemmer ikke med vores oplysninger. Prøv igen.");
  }

  function afterManual() {
    if (secQ === 0) {
      setInput("");
      setTries(0);
      setManual(false);
      setSecQ(1);
    } else go("photo", "Bekræfter din identitet…");
  }

  async function onDest(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await decryptReveal<RevealContent>(gift.reveal, input);
    setBusy(false);
    if (r) {
      setReveal(r);
      go("reveal", "Udsteder boardingkort…", 2200);
      return;
    }
    const t = tries + 1;
    setTries(t);
    setErr("Det er desværre ikke destinationen.");
    if (t >= 3 && hintsShown < gift.hints.length) setHintsShown((n) => Math.max(n, Math.min(gift.hints.length, t - 2)));
  }

  async function pickPhoto(file?: File) {
    if (!file) return;
    setPhoto(await fileToDataUrl(file));
  }

  async function shareCard() {
    if (!reveal) return;
    setShareMsg("");
    const W = 1080,
      H = 1350;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const x = c.getContext("2d")!;
    x.fillStyle = "#f4f1ea";
    x.fillRect(0, 0, W, H);
    // kort
    const cx = 70,
      cy = 120,
      cw = W - 140,
      ch = H - 240;
    x.fillStyle = "#ffffff";
    x.beginPath();
    x.roundRect(cx, cy, cw, ch, 40);
    x.fill();
    x.save();
    x.beginPath();
    x.roundRect(cx, cy, cw, 170, [40, 40, 0, 0]);
    x.clip();
    x.fillStyle = "#1e2a44";
    x.fillRect(cx, cy, cw, 170);
    x.restore();
    x.fillStyle = "#ffffff";
    x.font = "56px 'DM Serif Display', Georgia, serif";
    x.fillText(gift.airline, cx + 50, cy + 105);
    x.fillStyle = "#e9b44c";
    x.font = "bold 26px 'Space Mono', monospace";
    x.textAlign = "right";
    x.fillText("BOARDING PASS", cx + cw - 50, cy + 100);
    x.textAlign = "left";
    // rute
    x.fillStyle = "#1e2a44";
    x.font = "bold 120px 'Space Mono', monospace";
    x.fillText(gift.fromCode, cx + 50, cy + 340);
    x.fillStyle = "#b5482a";
    x.textAlign = "right";
    x.fillText(reveal.destCode, cx + cw - 50, cy + 340);
    x.fillStyle = "#5d6678";
    x.font = "32px Inter, sans-serif";
    x.fillText(reveal.destCity, cx + cw - 50, cy + 390);
    x.textAlign = "left";
    x.fillText(gift.fromCity, cx + 50, cy + 390);
    x.fillStyle = "#e9b44c";
    x.font = "60px sans-serif";
    x.textAlign = "center";
    x.fillText("✈", W / 2, cy + 320);
    x.textAlign = "left";
    // foto
    const py = cy + 450;
    if (photo) {
      try {
        const img = await loadImg(photo);
        const pw = 420,
          ph = 520;
        const s = Math.max(pw / img.width, ph / img.height);
        const sw = pw / s,
          sh = ph / s;
        x.save();
        x.beginPath();
        x.roundRect(W / 2 - pw / 2, py, pw, ph, 28);
        x.clip();
        x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, W / 2 - pw / 2, py, pw, ph);
        x.restore();
      } catch {}
    }
    // felter
    const fy = photo ? py + 600 : py + 40;
    const fields: [string, string][] = [
      ["PASSAGER", gift.recipient.toUpperCase()],
      ["DATO", shortDate(gift.outDate)],
      ["AFGANG", gift.outTime],
      ["SÆDE", seat || gift.seat],
    ];
    fields.forEach(([l, v], i) => {
      const fx = cx + 50 + i * ((cw - 100) / 4);
      x.fillStyle = "#8a92a3";
      x.font = "22px 'Space Mono', monospace";
      x.fillText(l, fx, fy);
      x.fillStyle = "#1e2a44";
      x.font = "bold 34px 'Space Mono', monospace";
      x.fillText(v, fx, fy + 46);
    });
    x.fillStyle = "#2f7d4f";
    x.font = "bold 30px Inter, sans-serif";
    x.textAlign = "center";
    x.fillText("✓ CHECKET IND", W / 2, cy + ch - 50);

    const blob: Blob | null = await new Promise((r) => c.toBlob(r, "image/png"));
    if (!blob) return;
    const file = new File([blob], "boardingkort.png", { type: "image/png" });
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    if (nav.canShare && nav.canShare({ files: [file] })) {
      try {
        await nav.share({ files: [file], title: "Mit boardingkort", text: `Jeg er checket ind! ✈ ${reveal.destCity}` });
        setShareMsg("Sendt!");
      } catch {
        // brugeren annullerede
      }
    } else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "boardingkort.png";
      a.click();
      setShareMsg(`Billedet er gemt. Send det til ${gift.giver}.`);
    }
  }

  const stageIdx = ORDER.indexOf(stage);
  const giverInitial = gift.giver.trim().charAt(0).toUpperCase();

  // Sædekort: 6 rækker, A–F. Kun modtagerens sæde er ledigt.
  const rows = Array.from({ length: 6 }, (_, i) => i + 1);
  const letters = ["A", "B", "C", "D", "E", "F"];

  return (
    <div className="ci">
      <div className="ci-top">
        <div className="in">
          <span>Dansk</span>
          <span>DKK</span>
          <span>{gift.airline} Club</span>
        </div>
      </div>
      <header className="ci-head">
        <div className="in">
          <div className="ci-logo">
            <i>✈</i>
            {gift.airline}
          </div>
          <nav className="ci-menu">
            <span>Book</span>
            <span>Mine rejser</span>
            <span>Check-in</span>
            <span>Hjælp</span>
          </nav>
        </div>
      </header>
      <div className="ci-steps">
        <div className="in">
          {STEPPER.map((s, i) => {
            const first = ORDER.indexOf(s.stages[0]);
            const last = ORDER.indexOf(s.stages[s.stages.length - 1]);
            const cls = stageIdx > last || stage === "reveal" ? "done" : stageIdx >= first ? "on" : "";
            return (
              <div key={s.label} className={`ci-step ${cls}`}>
                <div className="dot">{cls === "done" ? "✓" : i + 1}</div>
                {s.label}
              </div>
            );
          })}
        </div>
      </div>
      <div className="ci-info">
        <div className="in">
          Online check-in for fly {gift.flightNo} den {longDate(gift.outDate)} er nu åben.
        </div>
      </div>

      <main className="ci-main">
        {stage === "login" && (
          <form className="ci-card" onSubmit={onLogin}>
            <h2>Online check-in</h2>
            <p>Log ind med bookingnummeret fra dit boardingpas.</p>
            <div className="ci-field">
              <label>Bookingnummer</label>
              <input className="code" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off" autoCapitalize="characters" placeholder="ABC123" />
            </div>
            <button className="ci-btn" disabled={!input.trim()}>
              Find min booking
            </button>
            {err && <div className="ci-err">{err}</div>}
            {tries >= 3 && (
              <div className="ci-help">
                <b>Hjælp:</b> Bookingnummeret står på dit boardingpas, under QR-koden og nederst til højre. Det består af
                bogstaver og tal.
              </div>
            )}
          </form>
        )}

        {stage === "trip" && (
          <div className="ci-card">
            <h2>Din rejse</h2>
            <p>Hej {gift.recipient}. Bekræft venligst, at dette er din rejse.</p>
            <div className="flight">
              <div className="r">
                <div>
                  <div className="c">{gift.fromCode}</div>
                  <div className="ct">{gift.fromCity}</div>
                </div>
                <div className="pl">
                  <span>✈</span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="c q">???</div>
                  <div className="ct">Afsløres efter check-in</div>
                </div>
              </div>
              <div className="g">
                <div>
                  <small>Fly</small>
                  <b>{gift.flightNo}</b>
                </div>
                <div>
                  <small>Afgang</small>
                  <b>
                    {shortDate(gift.outDate)} {gift.outTime}
                  </b>
                </div>
                <div>
                  <small>Hjemrejse</small>
                  <b>
                    {shortDate(gift.homeDate)} {gift.homeTime}
                  </b>
                </div>
                <div>
                  <small>Passager</small>
                  <b>{gift.recipient.toUpperCase()}</b>
                </div>
                <div>
                  <small>Boarding</small>
                  <b>{boardingTime(gift.outTime)}</b>
                </div>
                <div>
                  <small>Klasse</small>
                  <b>Business</b>
                </div>
              </div>
            </div>
            <button className="ci-btn" onClick={() => go("security", "Forbereder sikkerhedstjek…")}>
              Ja, det er min rejse
            </button>
          </div>
        )}

        {stage === "security" && (
          <form className="ci-card" onSubmit={onSecurity}>
            <h2>Sikkerhedstjek</h2>
            <p>Af sikkerhedshensyn skal du besvare to spørgsmål. Spørgsmål {secQ + 1} af 2.</p>
            {!manual ? (
              <>
                <div className="ci-field">
                  <label>{secQ === 0 ? "Hvem rejser du med?" : "Hvad er dit pasnummer?"}</label>
                  <input
                    className={secQ === 1 ? "code" : ""}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    autoComplete="off"
                    placeholder={secQ === 0 ? "Fornavn" : "Står i dit pas"}
                  />
                </div>
                <button className="ci-btn" disabled={!input.trim()}>
                  Bekræft
                </button>
                {err && <div className="ci-err">{err}</div>}
                {secQ === 1 && tries >= 1 && <div className="ci-help">Tip: Pasnummeret står på personsiden i dit pas.</div>}
              </>
            ) : (
              <>
                <div className="ci-ok">
                  <b>En medarbejder har godkendt dig manuelt.</b> Du kan fortsætte din check-in.
                </div>
                <button type="button" className="ci-btn" onClick={afterManual}>
                  Fortsæt
                </button>
              </>
            )}
          </form>
        )}

        {stage === "photo" && (
          <div className="ci-card">
            <h2>Pasfoto</h2>
            <p>{gift.photoTask}</p>
            <div className="selfie" onClick={() => fileRef.current?.click()} style={{ cursor: "pointer" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {photo ? <img src={photo} alt="Dit pasfoto" /> : "📷 Tryk for at tage et foto"}
            </div>
            <input ref={fileRef} type="file" accept="image/*" capture="user" hidden onChange={(e) => pickPhoto(e.target.files?.[0])} />
            <p style={{ fontSize: ".8rem", textAlign: "center" }}>Fotoet bliver på din telefon og bruges kun på dit boardingkort.</p>
            {photo ? (
              <>
                <button className="ci-btn" onClick={() => go("seat", "Gemmer pasfoto…")}>
                  Brug dette foto
                </button>
                <button className="ci-btn sec" onClick={() => fileRef.current?.click()}>
                  Tag et nyt
                </button>
              </>
            ) : (
              <>
                <button className="ci-btn" onClick={() => fileRef.current?.click()}>
                  Tag foto
                </button>
                <button className="ci-btn sec" onClick={() => go("seat", "Henter sædekort…", 900)}>
                  Spring over
                </button>
              </>
            )}
          </div>
        )}

        {stage === "seat" && (
          <div className="ci-card">
            <h2>Vælg sæde</h2>
            <p>Flyet er næsten fuldt. Der er én ledig plads tilbage.</p>
            <div className="seatmap">
              {rows.map((r) =>
                letters.map((l, li) => {
                  const id = `${r}${l}`;
                  const isFree = id === gift.seat;
                  const isGiver = id === gift.giverSeat;
                  const cls = isFree ? (seat === id ? "seat free sel" : "seat free") : isGiver ? "seat giver" : "seat";
                  return [
                    li === 3 ? (
                      <div key={`a${r}`} className="aisle">
                        {r}
                      </div>
                    ) : null,
                    <button
                      key={id}
                      type="button"
                      className={cls}
                      disabled={!isFree}
                      title={isGiver ? `Optaget af ${gift.giver}` : undefined}
                      onClick={() => setSeat(id)}
                    >
                      {isGiver ? giverInitial : isFree ? id : ""}
                    </button>,
                  ];
                }),
              )}
            </div>
            <div className="legend">
              <span>
                <i style={{ background: "#fff", border: "2px solid #2f7d4f" }} />
                Ledig
              </span>
              <span>
                <i style={{ background: "#d7d2c7" }} />
                Optaget
              </span>
              <span>
                <i style={{ background: "#1e2a44" }} />
                {gift.giver}
              </span>
            </div>
            {seat && (
              <div className="ci-ok">
                Sæde {seat} er valgt. Du sidder ved siden af {gift.giver} på {gift.giverSeat}.
              </div>
            )}
            <button className="ci-btn" disabled={!seat} onClick={() => go("dest", "Reserverer sæde…")}>
              Bekræft sæde
            </button>
          </div>
        )}

        {stage === "dest" && (
          <form className="ci-card" onSubmit={onDest}>
            <h2>Sidste trin: destinationen</h2>
            <p>For at udstede dit boardingkort skal du bekræfte din destination. Hvor tror du, rejsen går hen?</p>
            <div className="ci-field">
              <label>Destination (by)</label>
              <input value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off" placeholder="Skriv byen" />
            </div>
            <button className="ci-btn" disabled={!input.trim() || busy}>
              {busy ? "Tjekker…" : "Lås destinationen op"}
            </button>
            {err && <div className="ci-err">{err}</div>}
            {gift.hints.slice(0, hintsShown).map((h, i) => (
              <div className="hint" key={i}>
                <b>HINT {i + 1}</b>
                {h}
              </div>
            ))}
            {hintsShown < gift.hints.length && (
              <button type="button" className="ci-btn sec" onClick={() => setHintsShown((n) => n + 1)}>
                {hintsShown === 0 ? "Giv mig et hint" : "Giv mig et hint mere"}
              </button>
            )}
          </form>
        )}

        {stage === "reveal" && reveal && (
          <>
            <div className="reveal-hero">
              <div className="eyebrow">DU SKAL TIL</div>
              <h1>{reveal.destCity}!</h1>
              <p style={{ color: "#5d6678" }}>
                {longDate(gift.outDate)} – {longDate(gift.homeDate)}
              </p>
            </div>

            <div className="bcard">
              <div className="bcard-h">
                <span>{gift.airline}</span>
                <span>BOARDING PASS</span>
              </div>
              <div className="bcard-b">
                <div>
                  <div className="bcard-r">
                    <span className="c">{gift.fromCode}</span>
                    <span style={{ color: "#e9b44c" }}>✈</span>
                    <span className="c d">{reveal.destCode}</span>
                  </div>
                  <div style={{ fontSize: ".82rem", color: "#5d6678" }}>
                    {gift.fromCity} → {reveal.destCity}
                  </div>
                </div>
                <div className="bcard-photo" onClick={() => !photo && fileRef.current?.click()}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {photo && <img src={photo} alt="" />}
                </div>
              </div>
              <div className="bcard-g">
                <div>
                  <small>PASSAGER</small>
                  <b>{gift.recipient.toUpperCase()}</b>
                </div>
                <div>
                  <small>FLY</small>
                  <b>{gift.flightNo}</b>
                </div>
                <div>
                  <small>AFGANG</small>
                  <b>
                    {shortDate(gift.outDate)} {gift.outTime}
                  </b>
                </div>
                <div>
                  <small>SÆDE</small>
                  <b>{seat || gift.seat}</b>
                </div>
              </div>
            </div>

            {!photo && (
              <div className="ci-card">
                <h2>Mangler: dit pasfoto</h2>
                <p>{gift.photoTask} Så kommer det med på dit boardingkort.</p>
                <input ref={fileRef} type="file" accept="image/*" capture="user" hidden onChange={(e) => pickPhoto(e.target.files?.[0])} />
                <button className="ci-btn" onClick={() => fileRef.current?.click()}>
                  Tag foto
                </button>
              </div>
            )}

            <div className="ci-card">
              <button className="ci-btn" style={{ marginTop: 0 }} onClick={shareCard}>
                Send boardingkort til {gift.giver}
              </button>
              {shareMsg && <div className="ci-ok">{shareMsg}</div>}
            </div>

            <div className="ci-card">
              <h2>Et brev til dig</h2>
              <div className="letter">{reveal.letter}</div>
            </div>

            <div className="ci-card">
              <h2>Rejsedetaljer</h2>
              <div className="flight" style={{ marginBottom: 0 }}>
                <div className="g" style={{ marginTop: 0, paddingTop: 0, borderTop: 0 }}>
                  <div>
                    <small>Udrejse</small>
                    <b>
                      {shortDate(gift.outDate)} {gift.outTime}
                    </b>
                  </div>
                  <div>
                    <small>Hjemrejse</small>
                    <b>
                      {shortDate(gift.homeDate)} {gift.homeTime}
                    </b>
                  </div>
                  <div>
                    <small>Rejsemakker</small>
                    <b>{gift.giver.toUpperCase()}</b>
                  </div>
                </div>
              </div>
              <h3 style={{ font: "1.2rem 'DM Serif Display', Georgia, serif", margin: "18px 0 4px" }}>{reveal.hotelName}</h3>
              {reveal.hotelDesc && <p>{reveal.hotelDesc}</p>}
              {reveal.hotelImages.length > 0 && (
                <div className="gallery">
                  {reveal.hotelImages.map((src, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={src} alt={`${reveal.hotelName} ${i + 1}`} />
                  ))}
                </div>
              )}
            </div>

            {reveal.cityImages.length > 0 && (
              <div className="ci-card">
                <h2>{reveal.destCity}</h2>
                <div className="gallery">
                  {reveal.cityImages.map((src, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={i} src={src} alt={`${reveal.destCity} ${i + 1}`} />
                  ))}
                </div>
              </div>
            )}

            <div className="ci-card">
              <h2>Stemplerne i dit pas</h2>
              <p>Nu kan du se, hvad de fire stempler står for.</p>
              <div className="stampguide">
                {reveal.sights.map((s, i) => (
                  <div key={i}>
                    <b>{ROMAN[i]}</b>
                    <span>
                      {SYMBOLS[i]} {s}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {reveal.packing.length > 0 && (
              <div className="ci-card">
                <h2>Pakkeliste</h2>
                <ul className="packing">
                  {reveal.packing.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        {stage !== "reveal" && (
          <div className="ci-boxes">
            <div>
              <b>Håndbagage</b>1 taske, maks. 8 kg
            </div>
            <div>
              <b>Væsker</b>Maks. 100 ml pr. beholder
            </div>
            <div>
              <b>Gate</b>Lukker 20 min. før afgang
            </div>
          </div>
        )}
      </main>

      <footer className="ci-foot">
        <div className="in">
          <div>
            <b>{gift.airline}</b>Om os
            <br />
            Presse
            <br />
            Karriere
          </div>
          <div>
            <b>Rejseinfo</b>Bagage
            <br />
            Check-in
            <br />
            Lufthavne
          </div>
          <div>
            <b>Kundeservice</b>Kontakt
            <br />
            Hjælp
            <br />
            ♡ ✈ ◎
          </div>
          <div className="copy">
            <span>
              © {new Date().getFullYear()} {gift.airline}
            </span>
            <span>Fiktivt flyselskab</span>
          </div>
        </div>
      </footer>

      {wait && (
        <div className="ci-wait">
          <div className="ci-spin" />
          {wait}
        </div>
      )}
    </div>
  );
}
