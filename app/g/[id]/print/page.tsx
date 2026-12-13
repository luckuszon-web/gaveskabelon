import QRCode from "qrcode";
import "./print.css";
import { loadGift } from "@/lib/store";
import { baseUrl, tokenMatches } from "@/lib/server-utils";
import { longDate, shortDate } from "@/lib/format";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Printfil", robots: { index: false } };

function mrzClean(s: string) {
  return s
    .toUpperCase()
    .replace(/Æ/g, "AE")
    .replace(/Ø/g, "OE")
    .replace(/Å/g, "AA")
    .normalize("NFD")
    .replace(/[^A-Z0-9]/g, "<");
}
function pad(s: string, n: number) {
  return (s + "<".repeat(n)).slice(0, n);
}

function Guilloche() {
  const lines = [];
  for (let i = 0; i < 26; i++) {
    const y = 8 + i * 8;
    const a = 3 + (i % 4);
    let d = `M0 ${y}`;
    for (let x = 0; x <= 150; x += 5) d += ` L${x} ${(y + Math.sin(x / 9 + i * 0.6) * a).toFixed(2)}`;
    lines.push(<path key={i} d={d} fill="none" stroke="#c9a96a" strokeWidth="0.35" />);
  }
  const rosette = [];
  for (let i = 0; i < 24; i++) {
    rosette.push(
      <ellipse key={i} cx="110" cy="150" rx="28" ry="9" fill="none" stroke="#d8bfc4" strokeWidth="0.3" transform={`rotate(${i * 7.5} 110 150)`} />,
    );
  }
  return (
    <svg className="guilloche" viewBox="0 0 148.5 210" preserveAspectRatio="none">
      {lines}
      {rosette}
    </svg>
  );
}

const STAMPS = [
  { num: "I", sym: "✈", color: "#1e2a44", rot: -12, x: 6, y: 4, rect: false },
  { num: "II", sym: "⌖", color: "#b5482a", rot: 9, x: 62, y: 18, rect: true },
  { num: "III", sym: "♥", color: "#5b1f2b", rot: 6, x: 10, y: 92, rect: true },
  { num: "IV", sym: "☀", color: "#2f6b5a", rot: -8, x: 68, y: 98, rect: false },
];

export default async function PrintPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ k?: string }>;
}) {
  const { id } = await params;
  const { k } = await searchParams;
  const g = await loadGift(id);
  if (!g || !(await tokenMatches(g, k)) || !g.paid) {
    return <div style={{ padding: 40, fontFamily: "sans-serif" }}>Printfilen blev ikke fundet.</div>;
  }

  const url = `${await baseUrl()}/g/${g.id}`;
  const qr = await QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#1e2a44", light: "#ffffff" } });
  const [bh, bm] = g.outTime.split(":").map(Number);
  const bt = (bh * 60 + bm - 30 + 1440) % 1440;
  const boarding = `${String(Math.floor(bt / 60)).padStart(2, "0")}:${String(bt % 60).padStart(2, "0")}`;
  const issued = longDate(g.createdAt.slice(0, 10));
  const airlineCode = mrzClean(g.flightNo.replace(/\s/g, "").slice(0, 2)) + "A";
  const mrz1 = pad(`P<${airlineCode}${mrzClean(g.recipient)}<<${mrzClean(g.giver)}`, 44);
  const mrz2 = pad(`${mrzClean(g.passportNumber)}<${g.outDate.replace(/-/g, "").slice(2)}<${mrzClean(g.fromCode)}<<<${g.homeDate.replace(/-/g, "").slice(2)}`, 44);

  return (
    <div className="print-root">
      <div className="print-bar">
        <div>
          <b>Printindstillinger:</b> A4 liggende · 100 % / faktisk størrelse · dobbeltsidet, vend på kort kant · ingen
          margener. Tag en prøveudskrift først.
        </div>
        <PrintButton />
      </div>

      {/* Side 1: pas, yderside */}
      <div className="sheet">
        <div className="pp pp-cover">
          <div className="frame" />
          <div className="frame2" />
          <p className="back-text">
            Dette pas er udstedt til én bestemt rejse og er gyldigt fra afgang til hjemkomst. Indehaveren bedes have det
            ved hånden ved check-in.
          </p>
          <div className="back-small">UDSTEDT {issued.toUpperCase()}</div>
        </div>
        <div className="pp pp-cover">
          <div className="frame" />
          <div className="frame2" />
          <div className="corner c1" />
          <div className="corner c2" />
          <div className="corner c3" />
          <div className="corner c4" />
          <div className="airline">{g.airline}</div>
          <svg width="40mm" height="40mm" viewBox="0 0 100 100" aria-hidden>
            <circle cx="50" cy="50" r="46" fill="none" stroke="#d6b25e" strokeWidth="1.6" />
            <circle cx="50" cy="50" r="40" fill="none" stroke="#d6b25e" strokeWidth="0.8" />
            <defs>
              <path id="ring" d="M50 50 m-43 0 a43 43 0 1 1 86 0 a43 43 0 1 1 -86 0" />
            </defs>
            <text fontSize="4.2" fill="#d6b25e" letterSpacing="1.4" fontFamily="Space Mono, monospace">
              <textPath href="#ring">
                {`${g.airline.toUpperCase()} · ${g.flightNo} · ${g.airline.toUpperCase()} · ${g.flightNo} · `}
              </textPath>
            </text>
            <path d="M28 66 C 22 52, 24 40, 32 30 M72 66 C 78 52, 76 40, 68 30" fill="none" stroke="#d6b25e" strokeWidth="1.4" />
            {[0, 1, 2, 3, 4].map((i) => (
              <g key={i}>
                <ellipse cx={26 + i * 0.6} cy={60 - i * 7} rx="2.2" ry="4" fill="#d6b25e" transform={`rotate(-30 ${26 + i * 0.6} ${60 - i * 7})`} />
                <ellipse cx={74 - i * 0.6} cy={60 - i * 7} rx="2.2" ry="4" fill="#d6b25e" transform={`rotate(30 ${74 - i * 0.6} ${60 - i * 7})`} />
              </g>
            ))}
            <path d="M50 66 C 38 57, 36 47, 43 44 C 47 42, 50 46, 50 48 C 50 46, 53 42, 57 44 C 64 47, 62 57, 50 66 Z" fill="#d6b25e" />
            <path d="M44 38 L56 34 L54 36 L60 36 L58 38 L54 38 Z" fill="#d6b25e" />
          </svg>
          <div className="title">PAS</div>
          <div className="sub">PASSAGER</div>
          <div className="name">{g.recipient}</div>
        </div>
        <div className="sheet-label">ARK 1 · FORSIDE</div>
      </div>

      {/* Side 2: pas, inderside */}
      <div className="sheet">
        <div className="pp pp-inner">
          <Guilloche />
          <div className="content">
            <div className="pp-head">
              <b>PAS</b>
              <span>{g.airline.toUpperCase()}</span>
            </div>
            <div className="person">
              <div className="photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {g.passportPhoto && <img src={g.passportPhoto} alt="" />}
              </div>
              <div>
                <div className="pf">
                  <label>Navn / Name</label>
                  <b>{g.recipient}</b>
                </div>
                <div className="pf">
                  <label>Rejsemakker / Companion</label>
                  <b>{g.giver}</b>
                </div>
                {g.recipientAge && (
                  <div className="pf">
                    <label>Alder / Age</label>
                    <b>{g.recipientAge} år</b>
                  </div>
                )}
                <div className="pf">
                  <label>Pasnummer / Passport no.</label>
                  <b className="mono">{g.passportNumber}</b>
                </div>
                <div className="pf">
                  <label>Udstedt / Issued</label>
                  <b>{issued}</b>
                </div>
                <div className="pf">
                  <label>Gyldig til / Valid until</label>
                  <b>{longDate(g.homeDate)}</b>
                </div>
              </div>
            </div>
            <div className="signature">{g.recipient}</div>
          </div>
          <div className="ghost">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {g.passportPhoto && <img src={g.passportPhoto} alt="" />}
          </div>
          <div className="seal">✦</div>
          <div className="mrz">
            {mrz1}
            {"\n"}
            {mrz2}
          </div>
        </div>
        <div className="pp pp-inner">
          <Guilloche />
          <div className="content">
            <div className="pp-head">
              <b>VISA</b>
              <span>ANKOMST / ARRIVAL</span>
            </div>
            <div className="stamps">
              {STAMPS.map((s, i) => (
                <div
                  key={s.num}
                  className={`stamp${s.rect ? " rect" : ""}`}
                  style={{ color: s.color, left: `${s.x}mm`, top: `${s.y}mm`, transform: `rotate(${s.rot}deg)` }}
                >
                  <div className="t">ANKOMST</div>
                  <div className="num">{s.num}</div>
                  <div className="sym">{s.sym}</div>
                  <div className="d">{i === 0 ? shortDate(g.outDate) : g.flightNo}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="sheet-label">ARK 1 · BAGSIDE</div>
      </div>

      {/* Side 3: boardingpas */}
      <div className="sheet single">
        <div className="bpp">
          <div className="bpp-main">
            <div className="bpp-head">
              <span className="a">{g.airline}</span>
              <span className="t">BOARDING PASS</span>
            </div>
            <div className="bpp-route">
              <div>
                <div className="bpp-code">{g.fromCode}</div>
                <div className="bpp-city">{g.fromCity}</div>
              </div>
              <div className="bpp-line">
                <span>✈</span>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="bpp-code q">???</div>
                <div className="bpp-city">Hemmelig destination</div>
              </div>
            </div>
            <div className="bpp-grid">
              <div>
                <label>Passager</label>
                <b>{g.recipient.toUpperCase()}</b>
              </div>
              <div>
                <label>Fly</label>
                <b>{g.flightNo}</b>
              </div>
              <div>
                <label>Dato</label>
                <b>{shortDate(g.outDate)}</b>
              </div>
              <div>
                <label>Afgang</label>
                <b>{g.outTime}</b>
              </div>
              <div>
                <label>Hjemrejse</label>
                <b>
                  {shortDate(g.homeDate)} {g.homeTime}
                </b>
              </div>
              <div>
                <label>Sæde</label>
                <b>{g.seat}</b>
              </div>
              <div>
                <label>Boarding</label>
                <b>{boarding}</b>
              </div>
              <div>
                <label>Booking</label>
                <b>{g.bookingNumber}</b>
              </div>
            </div>
            <div className="bpp-foot">
              <span>CHECK-IN PÅKRÆVET · SCAN QR-KODEN</span>
              <span>{g.bookingNumber}</span>
            </div>
          </div>
          <div className="bpp-stub">
            <div>
              <label>Online check-in</label>
              <b>Scan mig</b>
            </div>
            <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
            <div>
              <label>Booking</label>
              <b>{g.bookingNumber}</b>
            </div>
          </div>
        </div>
        <div className="cut" style={{ top: "52mm", left: "23.5mm" }}>
          ✂ KLIP LANGS DEN STIPLEDE LINJE
        </div>
        <div className="sheet-label">ARK 2</div>
      </div>
    </div>
  );
}
