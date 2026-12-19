"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { encryptReveal, normalize, randomCode } from "@/lib/crypto";
import { longDate } from "@/lib/format";
import { BRAND, PRICE_KR } from "@/lib/brand";
import type { RevealContent } from "@/lib/types";

type Form = {
  recipient: string;
  giver: string;
  recipientAge: string;
  email: string;
  travelWith: string[];
  airline: string;
  bookingNumber: string;
  passportNumber: string;
  seat: string;
  giverSeat: string;
  fromCode: string;
  fromCity: string;
  outDate: string;
  outTime: string;
  homeDate: string;
  homeTime: string;
  destCode: string;
  destCity: string;
  passwords: string[];
  hints: string[];
  hotelName: string;
  hotelDesc: string;
  letter: string;
  packing: string;
  sights: string[];
  photoTask: string;
};

type Images = { passportPhoto: string; hotelImages: string[]; cityImages: string[] };

const DRAFT_KEY = "gave-kladde-v1";
const IMG_KEY = "gave-kladde-billeder-v1";

function initialForm(): Form {
  return {
    recipient: "",
    giver: "",
    recipientAge: "",
    email: "",
    travelWith: [],
    airline: "",
    bookingNumber: randomCode(2, "ABCDEFGHJKLMNPRSTUVXYZ") + randomCode(4, "0123456789"),
    passportNumber: randomCode(2, "ABCDEFGHJKLMNPRSTUVXYZ") + randomCode(4, "0123456789"),
    seat: "2A",
    giverSeat: "2B",
    fromCode: "CPH",
    fromCity: "København",
    outDate: "",
    outTime: "",
    homeDate: "",
    homeTime: "",
    destCode: "",
    destCity: "",
    passwords: [],
    hints: ["", "", ""],
    hotelName: "",
    hotelDesc: "",
    letter: "",
    packing: "",
    sights: ["", "", "", ""],
    photoTask: "Tag et billede af dig selv, gerne et sted der betyder noget for dig.",
  };
}

const STEPS = ["Jer to", "Flyselskab", "Rejsen", "Destinationen", "Afsløringen", "Billeder", "Tjek og betal"];

async function downscale(file: File, max: number, quality: number): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function ChipInput({ values, onChange, placeholder }: { values: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [v, setV] = useState("");
  const add = () => {
    const t = v.trim();
    if (t && !values.some((x) => normalize(x) === normalize(t))) onChange([...values, t]);
    setV("");
  };
  return (
    <div>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          value={v}
          placeholder={placeholder}
          onChange={(e) => setV(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" className="btn btn-ghost" style={{ padding: "10px 18px" }} onClick={add}>
          Tilføj
        </button>
      </div>
      {values.length > 0 && (
        <div className="chips" style={{ marginTop: 10 }}>
          {values.map((x) => (
            <span className="chip" key={x}>
              {x}
              <button type="button" aria-label={`Fjern ${x}`} onClick={() => onChange(values.filter((y) => y !== x))}>
                ✕
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function ImageSlots({ images, onChange, label }: { images: string[]; onChange: (v: string[]) => void; label: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="field">
      <label>{label}</label>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={async (e) => {
          const files = Array.from(e.target.files || []).slice(0, 3 - images.length);
          setBusy(true);
          const out = [...images];
          for (const f of files) out.push(await downscale(f, 1000, 0.72));
          onChange(out.slice(0, 3));
          setBusy(false);
          e.target.value = "";
        }}
      />
      <div className="thumbs">
        {[0, 1, 2].map((i) =>
          images[i] ? (
            <div className="th" key={i}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={images[i]} alt="" />
              <button type="button" aria-label="Fjern billede" onClick={() => onChange(images.filter((_, j) => j !== i))}>
                ✕
              </button>
            </div>
          ) : (
            <div className="th" key={i} onClick={() => ref.current?.click()}>
              {busy ? "Behandler…" : "+ Tilføj billede"}
            </div>
          ),
        )}
      </div>
    </div>
  );
}

export default function Wizard() {
  const [step, setStep] = useState(0);
  const [f, setF] = useState<Form>(initialForm);
  const [imgs, setImgs] = useState<Images>({ passportPhoto: "", hotelImages: [], cityImages: [] });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Betalingsformularen (Stripe Checkout, indlejret). Sættes, når serveren har oprettet sessionen.
  const [clientSecret, setClientSecret] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [confirmed, setConfirmed] = useState({ photo: false, hints: false });
  const [cancelled, setCancelled] = useState(false);

  // Gendan kladde
  useEffect(() => {
    try {
      const d = localStorage.getItem(DRAFT_KEY);
      if (d) setF({ ...initialForm(), ...JSON.parse(d) });
      const i = localStorage.getItem(IMG_KEY);
      if (i) setImgs(JSON.parse(i));
    } catch {}
    setCancelled(new URLSearchParams(window.location.search).has("annulleret"));
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(f));
    } catch {}
  }, [f, loaded]);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(IMG_KEY, JSON.stringify(imgs));
    } catch {
      // Billeder kan være for store til lokal lagring. Det er ok.
    }
  }, [imgs, loaded]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const setAt = (k: "hints" | "sights", i: number, v: string) =>
    setF((p) => {
      const arr = [...p[k]];
      arr[i] = v;
      return { ...p, [k]: arr };
    });

  // Spoiler-tjek: tekster modtageren ser før afsløringen må ikke nævne destinationen
  const spoilers = useMemo(() => {
    const terms = new Set<string>();
    [f.destCity, f.destCode, f.hotelName, ...f.passwords].forEach((t) => {
      const n = normalize(t);
      if (n.length >= 3) terms.add(n);
    });
    f.sights.forEach((s) =>
      s
        .split(/[\s,/-]+/)
        .map(normalize)
        .filter((w) => w.length >= 5)
        .forEach((w) => terms.add(w)),
    );
    const visible: [string, string][] = [
      ["Flyselskabets navn", f.airline],
      ["Pasfoto-opgaven", f.photoTask],
      ["Modtagerens navn", f.recipient],
      ["Giverens navn", f.giver],
      ["Fra-lufthavn", `${f.fromCode} ${f.fromCity}`],
      ["Bookingnummer", f.bookingNumber],
      ["Pasnummer", f.passportNumber],
      ...f.hints.map((h, i) => [`Hint ${i + 1}`, h] as [string, string]),
    ];
    const found: string[] = [];
    for (const [label, text] of visible) {
      const words = text.split(/[\s,.!?/-]+/).map(normalize);
      const joined = normalize(text);
      for (const t of terms) {
        if (words.includes(t) || (t.length >= 5 && joined.includes(t))) {
          found.push(`${label} indeholder “${t}”`);
        }
      }
    }
    return found;
  }, [f]);

  function validate(s: number): string {
    const need = (cond: boolean, msg: string) => (cond ? "" : msg);
    switch (s) {
      case 0:
        return (
          need(!!f.recipient.trim(), "Skriv modtagerens navn.") ||
          need(!!f.giver.trim(), "Skriv dit navn.") ||
          need(f.travelWith.length > 0, "Tilføj mindst ét svar på “Hvem rejser du med?”.") ||
          need(/^\S+@\S+\.\S+$/.test(f.email), "Skriv din e-mail, så du kan få dine links.")
        );
      case 1:
        return (
          need(!!f.airline.trim(), "Giv flyselskabet et navn.") ||
          need(/^[A-Z0-9]{4,10}$/i.test(f.bookingNumber), "Bookingnummeret skal være 4–10 bogstaver/tal.") ||
          need(/^[A-Z0-9]{4,10}$/i.test(f.passportNumber), "Pasnummeret skal være 4–10 bogstaver/tal.") ||
          need(!!f.seat && !!f.giverSeat, "Udfyld begge sæder.")
        );
      case 2:
        return (
          need(/^[A-Z]{3}$/i.test(f.fromCode), "Lufthavnskoden skal være 3 bogstaver, fx CPH.") ||
          need(!!f.fromCity.trim(), "Skriv byen, I flyver fra.") ||
          need(!!f.outDate && !!f.outTime, "Udfyld dato og tid for udrejse.") ||
          need(!!f.homeDate && !!f.homeTime, "Udfyld dato og tid for hjemrejse.") ||
          need(f.homeDate >= f.outDate, "Hjemrejsen ligger før udrejsen.")
        );
      case 3:
        return (
          need(/^[A-Z]{3}$/i.test(f.destCode), "Destinationens lufthavnskode skal være 3 bogstaver, fx LIS.") ||
          need(!!f.destCity.trim(), "Skriv destinationens by.") ||
          need(f.passwords.length > 0 || !!f.destCity.trim(), "Tilføj mindst ét kodeord.") ||
          need(f.hints.every((h) => h.trim()), "Skriv alle tre hints.")
        );
      case 4:
        return (
          need(!!f.hotelName.trim(), "Skriv hotellets navn.") ||
          need(f.letter.trim().length > 20, "Skriv et brev til modtageren.") ||
          need(f.sights.every((s) => s.trim()), "Skriv fire seværdigheder til stemplerne.")
        );
      case 5:
        return need(!!imgs.passportPhoto, "Tilføj et pasfoto af modtageren.");
      default:
        return "";
    }
  }

  function next() {
    const e = validate(step);
    setError(e);
    if (e) return;
    if (step === 0 && !f.airline) {
      const first = f.giver.trim().split(" ")[0];
      set("airline", `${first}${/[sxz]$/i.test(first) ? "'" : "s"} Airways`);
    }
    if (step === 3 && f.passwords.length === 0) set("passwords", [f.destCity]);
    setStep(step + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit() {
    for (let s = 0; s < 6; s++) {
      const e = validate(s);
      if (e) {
        setStep(s);
        setError(e);
        return;
      }
    }
    setSubmitting(true);
    setError("");
    try {
      const reveal: RevealContent = {
        destCode: f.destCode.toUpperCase(),
        destCity: f.destCity.trim(),
        hotelName: f.hotelName.trim(),
        hotelDesc: f.hotelDesc.trim(),
        letter: f.letter.trim(),
        packing: f.packing
          .split("\n")
          .map((x) => x.replace(/^[-•*]\s*/, "").trim())
          .filter(Boolean),
        sights: f.sights.map((s) => s.trim()),
        hotelImages: imgs.hotelImages,
        cityImages: imgs.cityImages,
      };
      const encrypted = await encryptReveal(reveal, f.passwords);
      const payload = JSON.stringify({
          recipient: f.recipient,
          giver: f.giver,
          airline: f.airline,
          bookingNumber: f.bookingNumber,
          passportNumber: f.passportNumber,
          recipientAge: f.recipientAge,
          fromCode: f.fromCode,
          fromCity: f.fromCity,
          outDate: f.outDate,
          outTime: f.outTime,
          homeDate: f.homeDate,
          homeTime: f.homeTime,
          seat: f.seat,
          giverSeat: f.giverSeat,
          travelWith: f.travelWith,
          hints: f.hints,
          photoTask: f.photoTask,
          passportPhoto: imgs.passportPhoto,
          email: f.email,
          reveal: encrypted,
      });
      if (payload.length > 4_200_000) throw new Error("Billederne fylder for meget. Fjern et eller to billeder og prøv igen.");
      const res = await fetch("/api/gifts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Noget gik galt. Prøv igen.");
      if (json.client_secret) setClientSecret(json.client_secret);
      else window.location.href = json.redirect;
    } catch (e) {
      setError((e as Error).message);
      setSubmitting(false);
    }
  }

  // Monterer Stripes betalingsformular, når sessionen er klar. Betalingen sender kunden til return_url.
  useEffect(() => {
    if (!clientSecret) return;
    let form: { unmount?: () => void } | undefined;
    (async () => {
      const Stripe = (window as unknown as { Stripe?: (key: string) => any }).Stripe;
      if (!Stripe) { setError("Betalingen kunne ikke indlæses. Genindlæs siden, og prøv igen."); setSubmitting(false); return; }
      const stripe = Stripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "");
      const appearance = {
        theme: "stripe",
        labels: "auto",
        inputs: "spaced",
        variables: {
          borderRadius: "4px",
          colorBackground: "#ffffff",
          colorDanger: "#df1b41",
          colorPrimary: "#0570de",
          colorSuccess: "#00c853",
          colorText: "#30313d",
          fontFamily: "default",
          fontSizeBase: "16px",
          spacingUnit: "4px",
        },
      };
      const checkout = stripe.initCheckoutFormSdk({ clientSecret: Promise.resolve(clientSecret), appearance });
      form = checkout.createForm({ layout: "expanded" });
      (form as any).mount("#checkout-form");
      const loadActionsResult = await checkout.loadActions();
      if (loadActionsResult.type === "success") {
        (form as any).on("confirm", async (event: unknown) => {
          try {
            await loadActionsResult.actions.confirm({ formConfirmEvent: event });
          } catch (err) {
            console.error("Payment confirmation error:", err);
          }
        });
      }
    })();
    return () => form?.unmount?.();
  }, [clientSecret]);

  const photoRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <nav className="nav">
        <div className="wrap">
          <Link href="/" className="logo">
            <span className="logo-mark">✈</span>
            {BRAND}
          </Link>
          <span className="mono muted" style={{ fontSize: ".85rem" }}>
            {PRICE_KR} kr.
          </span>
        </div>
      </nav>
      <div className="wizard">
        {cancelled && step === 0 && (
          <div className="notice warn">Betalingen blev annulleret. Dine oplysninger er gemt, så du kan prøve igen.</div>
        )}
        <div className="step-label">
          Trin {step + 1} af {STEPS.length} · {STEPS[step]}
        </div>
        <div className="progress">
          {STEPS.map((s, i) => (
            <span key={s} className={i <= step ? "on" : ""} />
          ))}
        </div>

        <div className="panel">
          {step === 0 && (
            <>
              <h2>Hvem er gaven til?</h2>
              <p className="muted">Navnene står på boardingpas, pas og check-in-siden. Skriv dem præcis, som de skal stå.</p>
              <div className="row2">
                <div className="field">
                  <label>Modtagerens fornavn</label>
                  <input value={f.recipient} onChange={(e) => set("recipient", e.target.value)} placeholder="Sofie" />
                </div>
                <div className="field">
                  <label>Dit fornavn</label>
                  <input value={f.giver} onChange={(e) => set("giver", e.target.value)} placeholder="Emil" />
                </div>
              </div>
              <div className="field">
                <label>Modtagerens alder (valgfri)</label>
                <input
                  value={f.recipientAge}
                  inputMode="numeric"
                  onChange={(e) => set("recipientAge", e.target.value.replace(/\D/g, "").slice(0, 3))}
                  placeholder="29"
                  style={{ maxWidth: 140 }}
                />
                <div className="help">Står på passets personside.</div>
              </div>
              <div className="field">
                <label>Svar på sikkerhedsspørgsmålet “Hvem rejser du med?”</label>
                <ChipInput values={f.travelWith} onChange={(v) => set("travelWith", v)} placeholder="Fx dit navn eller kælenavn" />
                <div className="help">Tilføj alle de svar, der skal godkendes, fx “Emil” og “Emse”. Store/små bogstaver er ligegyldige.</div>
              </div>
              <div className="field">
                <label>Din e-mail</label>
                <input type="email" value={f.email} onChange={(e) => set("email", e.target.value)} placeholder="dig@eksempel.dk" />
                <div className="help">Bruges til kvitteringen. Modtageren ser den aldrig.</div>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h2>Dit flyselskab</h2>
              <p className="muted">Flyselskabet er fiktivt og personligt. Brug aldrig et rigtigt flyselskabs navn.</p>
              <div className="field">
                <label>Flyselskabets navn</label>
                <input value={f.airline} onChange={(e) => set("airline", e.target.value)} placeholder="Emils Airways" />
              </div>
              <div className="row2">
                <div className="field">
                  <label>Bookingnummer</label>
                  <input className="mono" value={f.bookingNumber} onChange={(e) => set("bookingNumber", e.target.value.toUpperCase())} />
                  <div className="help">Står på boardingpasset. Bruges til at logge ind.</div>
                </div>
                <div className="field">
                  <label>Pasnummer</label>
                  <input className="mono" value={f.passportNumber} onChange={(e) => set("passportNumber", e.target.value.toUpperCase())} />
                  <div className="help">Står kun i passet. Er et sikkerhedsspørgsmål, så passet skal gives samtidig.</div>
                </div>
              </div>
              <div className="row2">
                <div className="field">
                  <label>Modtagerens sæde</label>
                  <input className="mono" value={f.seat} onChange={(e) => set("seat", e.target.value.toUpperCase())} />
                </div>
                <div className="field">
                  <label>Dit sæde</label>
                  <input className="mono" value={f.giverSeat} onChange={(e) => set("giverSeat", e.target.value.toUpperCase())} />
                  <div className="help">Ved sædevalget er kun sædet ved siden af dig ledigt.</div>
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2>Rejsens detaljer</h2>
              <p className="muted">Det her står på boardingpasset. Destinationen kommer i næste trin og holdes hemmelig.</p>
              <div className="row3">
                <div className="field">
                  <label>Fra (kode)</label>
                  <input className="mono" value={f.fromCode} maxLength={3} onChange={(e) => set("fromCode", e.target.value.toUpperCase())} />
                </div>
                <div className="field" style={{ gridColumn: "span 2" }}>
                  <label>Fra (by)</label>
                  <input value={f.fromCity} onChange={(e) => set("fromCity", e.target.value)} />
                </div>
              </div>
              <div className="row2">
                <div className="field">
                  <label>Udrejse, dato</label>
                  <input type="date" value={f.outDate} onChange={(e) => set("outDate", e.target.value)} />
                </div>
                <div className="field">
                  <label>Udrejse, afgang</label>
                  <input type="time" value={f.outTime} onChange={(e) => set("outTime", e.target.value)} />
                </div>
              </div>
              <div className="row2">
                <div className="field">
                  <label>Hjemrejse, dato</label>
                  <input type="date" value={f.homeDate} onChange={(e) => set("homeDate", e.target.value)} />
                </div>
                <div className="field">
                  <label>Hjemrejse, afgang</label>
                  <input type="time" value={f.homeTime} onChange={(e) => set("homeTime", e.target.value)} />
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h2>Den hemmelige destination</h2>
              <div className="notice">
                🔒 Alt fra nu af krypteres i din browser med kodeordet, før det sendes. Ikke engang vi kan se destinationen.
              </div>
              <div className="row3">
                <div className="field">
                  <label>Destination (kode)</label>
                  <input className="mono" value={f.destCode} maxLength={3} placeholder="LIS" onChange={(e) => set("destCode", e.target.value.toUpperCase())} />
                </div>
                <div className="field" style={{ gridColumn: "span 2" }}>
                  <label>Destination (by)</label>
                  <input value={f.destCity} placeholder="Lissabon" onChange={(e) => set("destCity", e.target.value)} />
                </div>
              </div>
              <div className="field">
                <label>Kodeord, der låser destinationen op</label>
                <ChipInput values={f.passwords} onChange={(v) => set("passwords", v)} placeholder="Fx Lissabon, Lisboa, Lisbon" />
                <div className="help">Modtageren skal gætte byen. Tilføj alle stavemåder, der skal godkendes.</div>
              </div>
              {[0, 1, 2].map((i) => (
                <div className="field" key={i}>
                  <label>Hint {i + 1}{i === 0 ? " (sværest)" : i === 2 ? " (nemmest)" : ""}</label>
                  <input
                    value={f.hints[i]}
                    onChange={(e) => setAt("hints", i, e.target.value)}
                    placeholder={["Byen ligger på syv bakker", "Her blev fado født", "Hjemby for pastel de nata"][i]}
                  />
                </div>
              ))}
              <div className="help">Hints vises ét ad gangen, så modtageren aldrig sidder fast.</div>
            </>
          )}

          {step === 4 && (
            <>
              <h2>Afsløringen</h2>
              <p className="muted">Det her ser modtageren først, når destinationen er gættet.</p>
              <div className="row2">
                <div className="field">
                  <label>Hotellets navn</label>
                  <input value={f.hotelName} onChange={(e) => set("hotelName", e.target.value)} placeholder="Casa do Rio" />
                </div>
                <div className="field">
                  <label>Kort om hotellet</label>
                  <input value={f.hotelDesc} onChange={(e) => set("hotelDesc", e.target.value)} placeholder="Boutiquehotel i Alfama" />
                </div>
              </div>
              <div className="field">
                <label>Dit brev</label>
                <textarea value={f.letter} onChange={(e) => set("letter", e.target.value)} placeholder={`Kære ${f.recipient || "…"},\n\n`} style={{ minHeight: 180 }} />
                <div className="help">Dine egne ord. Resten af teksterne på siden holdes neutrale.</div>
              </div>
              <div className="field">
                <label>Pakkeliste (én ting pr. linje)</label>
                <textarea value={f.packing} onChange={(e) => set("packing", e.target.value)} placeholder={"Gode sko\nVarm jakke\nSolbriller"} />
              </div>
              <div className="field">
                <label>Fire seværdigheder (passets stempler I–IV)</label>
                <div className="row2">
                  {[0, 1, 2, 3].map((i) => (
                    <input key={i} value={f.sights[i]} onChange={(e) => setAt("sights", i, e.target.value)} placeholder={["Belém-tårnet", "Sporvogn 28", "Alfama", "São Jorge-borgen"][i]} />
                  ))}
                </div>
                <div className="help">Stemplerne viser kun romertal og neutrale symboler. Navnene afsløres efter check-in.</div>
              </div>
            </>
          )}

          {step === 5 && (
            <>
              <h2>Billeder</h2>
              <div className="field">
                <label>Pasfoto af modtageren</label>
                <div className="photo-pick">
                  <div className="ph" onClick={() => photoRef.current?.click()} style={{ cursor: "pointer" }}>
                    {imgs.passportPhoto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={imgs.passportPhoto} alt="Pasfoto" />
                    ) : (
                      "+ Vælg foto"
                    )}
                  </div>
                  <div className="help" style={{ marginTop: 0 }}>
                    Bruges i det printede pas. Et portræt, hvor ansigtet fylder godt, virker bedst. Billedet må ikke afsløre
                    destinationen.
                  </div>
                </div>
                <input
                  ref={photoRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const d = await downscale(file, 800, 0.85);
                      setImgs((p) => ({ ...p, passportPhoto: d }));
                    }
                    e.target.value = "";
                  }}
                />
              </div>
              <ImageSlots label="Billeder af hotellet (op til 3, vises i afsløringen)" images={imgs.hotelImages} onChange={(v) => setImgs((p) => ({ ...p, hotelImages: v }))} />
              <ImageSlots label="Billeder af byen (op til 3, vises i afsløringen)" images={imgs.cityImages} onChange={(v) => setImgs((p) => ({ ...p, cityImages: v }))} />
              <div className="help" style={{ marginBottom: 20 }}>Brug egne billeder eller billeder fra frie billedbanker.</div>
              <div className="field">
                <label>Pasfoto-opgaven under check-in</label>
                <input value={f.photoTask} onChange={(e) => set("photoTask", e.target.value)} />
                <div className="help">Modtageren tager et foto under check-in. Det kommer med på boardingkortet og bliver på telefonen.</div>
              </div>
            </>
          )}

          {step === 6 && (
            <>
              <h2>Tjek og betal</h2>
              {spoilers.length > 0 ? (
                <div className="notice warn">
                  <b>Mulige spoilere.</b> Det her ser modtageren før afsløringen:
                  <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
                    {spoilers.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="notice ok">Automatisk spoiler-tjek: ingen tekster før afsløringen nævner destinationen.</div>
              )}
              <div className="field">
                <label style={{ fontWeight: 400, display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <input type="checkbox" style={{ width: "auto", marginTop: 4 }} checked={confirmed.photo} onChange={(e) => setConfirmed((c) => ({ ...c, photo: e.target.checked }))} />
                  Pasfotoet viser intet, der afslører destinationen.
                </label>
                <label style={{ fontWeight: 400, display: "flex", gap: 10, alignItems: "flex-start", marginTop: 8 }}>
                  <input type="checkbox" style={{ width: "auto", marginTop: 4 }} checked={confirmed.hints} onChange={(e) => setConfirmed((c) => ({ ...c, hints: e.target.checked }))} />
                  Det første hint er svært nok til, at det ikke afslører destinationen med det samme.
                </label>
              </div>
              <table className="summary">
                <tbody>
                  <tr><td>Modtager</td><td>{f.recipient}{f.recipientAge ? `, ${f.recipientAge} år` : ""}</td></tr>
                  <tr><td>Giver</td><td>{f.giver}</td></tr>
                  <tr><td>Flyselskab</td><td>{f.airline}</td></tr>
                  <tr><td>Booking / pas</td><td className="mono">{f.bookingNumber} / {f.passportNumber}</td></tr>
                  <tr><td>Rute</td><td>{f.fromCode} {f.fromCity} → {f.destCode} {f.destCity} <span className="muted">(hemmelig)</span></td></tr>
                  <tr><td>Udrejse</td><td>{longDate(f.outDate)} kl. {f.outTime}</td></tr>
                  <tr><td>Hjemrejse</td><td>{longDate(f.homeDate)} kl. {f.homeTime}</td></tr>
                  <tr><td>Sæder</td><td>{f.seat} (modtager), {f.giverSeat} (dig)</td></tr>
                  <tr><td>Kodeord</td><td>{f.passwords.join(", ")}</td></tr>
                  <tr><td>Hotel</td><td>{f.hotelName}</td></tr>
                  <tr><td>Billeder</td><td>{imgs.hotelImages.length} af hotellet, {imgs.cityImages.length} af byen</td></tr>
                </tbody>
              </table>
              <p className="muted" style={{ marginTop: 18, fontSize: ".9rem" }}>
                Efter betaling får du med det samme printfilen og linket til check-in-siden. Gem linket til din bestilling.
              </p>
            </>
          )}

          {error && <div className="err">{error}</div>}

          {clientSecret && <div id="checkout-form" style={{ marginTop: 18 }} />}

          <div className="wiz-nav">
            {step > 0 ? (
              <button type="button" className="btn btn-ghost" onClick={() => { setError(""); setStep(step - 1); }}>
                Tilbage
              </button>
            ) : (
              <span />
            )}
            {step < STEPS.length - 1 ? (
              <button type="button" className="btn btn-primary" onClick={next}>
                Næste
              </button>
            ) : (
              <button type="button" className="btn btn-primary" disabled={submitting || !!clientSecret || !confirmed.photo || !confirmed.hints} onClick={submit}>
                {submitting ? "Genererer…" : `Betal ${PRICE_KR} kr. og generér`}
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
