import Link from "next/link";
import QRCode from "qrcode";
import { loadGift, saveGift } from "@/lib/store";
import { isSessionPaid, paymentsEnabled } from "@/lib/stripe";
import { baseUrl, tokenMatches } from "@/lib/server-utils";
import { BRAND } from "@/lib/brand";
import { longDate } from "@/lib/format";
import CopyLink from "@/components/CopyLink";

export const dynamic = "force-dynamic";
export const metadata = { title: "Din bestilling", robots: { index: false } };

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ k?: string; session_id?: string }>;
}) {
  const { id } = await params;
  const { k, session_id } = await searchParams;
  const gift = await loadGift(id);

  if (!gift || !(await tokenMatches(gift, k))) {
    return (
      <div className="wizard">
        <div className="panel">
          <h2>Bestillingen blev ikke fundet</h2>
          <p className="muted">Tjek, at du har brugt hele linket fra din bestilling.</p>
          <Link href="/" className="btn btn-ghost">Til forsiden</Link>
        </div>
      </div>
    );
  }

  let payError = "";
  if (!gift.paid && session_id && paymentsEnabled) {
    try {
      if (await isSessionPaid(session_id, gift.id)) {
        gift.paid = true;
        await saveGift(gift);
      }
    } catch (e) {
      payError = (e as Error).message;
    }
  }

  const base = await baseUrl();
  const checkinUrl = `${base}/g/${gift.id}`;
  const orderUrl = `${base}/bestilling/${gift.id}?k=${k}`;
  const printUrl = `/g/${gift.id}/print?k=${k}`;
  const qr = await QRCode.toString(checkinUrl, { type: "svg", margin: 0, color: { dark: "#1e2a44", light: "#0000" } });

  return (
    <>
      <nav className="nav">
        <div className="wrap">
          <Link href="/" className="logo">
            <span className="logo-mark">✈</span>
            {BRAND}
          </Link>
        </div>
      </nav>
      <div className="wizard">
        {!gift.paid ? (
          <div className="panel">
            <h2>Afventer betaling</h2>
            <p className="muted">
              Vi har ikke modtaget betalingen endnu. Genindlæs siden om lidt, eller start forfra fra formularen.
            </p>
            {payError && <div className="err">{payError}</div>}
          </div>
        ) : (
          <>
            {!paymentsEnabled && (
              <div className="notice warn">Testtilstand: betaling er ikke sat op endnu, så gaven er aktiveret uden betaling.</div>
            )}
            <div className="eyebrow">Tak for din bestilling</div>
            <h1 style={{ fontSize: "2.6rem" }}>Gaven til {gift.recipient} er klar</h1>
            <p className="muted">
              Afgang {longDate(gift.outDate)} kl. {gift.outTime} fra {gift.fromCity}. Gem linket til denne side: det er
              din adgang til printfilen.
            </p>

            <div className="panel" style={{ marginTop: 24 }}>
              <h3>1. Print boardingpas og pas</h3>
              <p className="muted">
                Tre A4-sider i liggende format. Print 100 % (faktisk størrelse), dobbeltsidet med “vend på kort kant”. Tag en
                prøveudskrift på almindeligt papir, og brug derefter tykt papir (160–200 g).
              </p>
              <a href={printUrl} className="btn btn-primary" target="_blank" rel="noreferrer">
                Åbn printfilen
              </a>
            </div>

            <div className="panel" style={{ marginTop: 18 }}>
              <h3>2. Check-in-siden</h3>
              <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ width: 110, height: 110, flex: "none" }} dangerouslySetInnerHTML={{ __html: qr }} />
                <div style={{ flex: 1, minWidth: 240 }}>
                  <p className="muted" style={{ marginBottom: 10 }}>
                    QR-koden på boardingpasset fører hertil. Linket er hemmeligt: del det kun med modtageren.
                  </p>
                  <CopyLink url={checkinUrl} />
                </div>
              </div>
              <p className="muted" style={{ marginTop: 14, fontSize: ".9rem" }}>
                Du kan selv prøve siden. Den husker intet, så modtageren starter altid forfra.
              </p>
            </div>

            <div className="panel" style={{ marginTop: 18 }}>
              <h3>3. Giv gaven</h3>
              <ul className="checklist" style={{ margin: "8px 0 0" }}>
                <li>Klip boardingpasset ud langs den stiplede linje.</li>
                <li>Fold passet på midten, så personsiden med pasfotoet er første side.</li>
                <li>Giv boardingpas og pas samtidig: pasnummeret er et af sikkerhedsspørgsmålene.</li>
              </ul>
            </div>

            <div className="panel" style={{ marginTop: 18 }}>
              <h3>Link til denne side</h3>
              <CopyLink url={orderUrl} />
            </div>
          </>
        )}
      </div>
    </>
  );
}
