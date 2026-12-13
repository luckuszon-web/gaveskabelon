import Link from "next/link";
import { BRAND, PRICE_KR } from "@/lib/brand";

export default function Home() {
  return (
    <>
      <nav className="nav">
        <div className="wrap">
          <Link href="/" className="logo">
            <span className="logo-mark">✈</span>
            {BRAND}
          </Link>
          <div className="nav-links">
            <a href="#oplevelsen">Oplevelsen</a>
            <a href="#saadan">Sådan virker det</a>
            <a href="#pris">Pris</a>
            <Link href="/lav" className="btn btn-primary">
              Lav din gave
            </Link>
          </div>
        </div>
      </nav>

      <header className="hero">
        <div className="wrap">
          <div>
            <div className="eyebrow">Oplevelsesgave · Hemmelig destination</div>
            <h1>Giv rejsen. Hold destinationen hemmelig.</h1>
            <p className="lead">
              Pak din rejse ind som en rigtig flyrejse. Modtageren får et boardingpas med “???” som destination, sit
              eget pas og en online check-in med gåder trin for trin, før destinationen bliver afsløret.
            </p>
            <div className="hero-cta">
              <Link href="/lav" className="btn btn-primary">
                Lav din gave · {PRICE_KR} kr.
              </Link>
              <a href="#oplevelsen" className="btn btn-ghost">
                Se oplevelsen
              </a>
            </div>
            <p className="hero-note">Udfyld på ca. 10 minutter. Klar til print med det samme.</p>
          </div>

          <div className="hero-visual" aria-hidden>
            <div className="bp">
              <div className="bp-main">
                <div className="bp-head">
                  <span className="air">Lukes Airways</span>
                  <span className="tag">BOARDING PASS</span>
                </div>
                <div className="bp-route">
                  <div>
                    <div className="bp-code">CPH</div>
                    <div className="bp-city">København</div>
                  </div>
                  <div className="bp-plane">
                    <span>✈</span>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="bp-code q">???</div>
                    <div className="bp-city">Hemmelig</div>
                  </div>
                </div>
                <div className="bp-grid">
                  <div>
                    <label>Passager</label>
                    <b>CELINA</b>
                  </div>
                  <div>
                    <label>Dato</label>
                    <b>21 JAN</b>
                  </div>
                  <div>
                    <label>Afgang</label>
                    <b>18:05</b>
                  </div>
                  <div>
                    <label>Sæde</label>
                    <b>2A</b>
                  </div>
                </div>
              </div>
              <div className="bp-stub">
                <small>SCAN FOR CHECK-IN</small>
                <div className="qr" />
                <small>LK2101</small>
              </div>
            </div>
            <div className="passport-mini">
              <div className="emb">♥</div>
              <div className="t">PAS</div>
            </div>
          </div>
        </div>
      </header>

      <section className="block dark" id="oplevelsen">
        <div className="wrap">
          <div className="section-head">
            <div className="eyebrow">Set fra modtageren</div>
            <h2>Spændingen bygges op trin for trin</h2>
            <p className="muted">
              Modtageren ved, at der venter en rejse. Men ikke hvorhen, før check-in er gennemført.
            </p>
          </div>
          <ol className="journey">
            <li>
              <b>Gaven åbnes</b>
              <span>Et boardingpas med “???” som destination og et pas med modtagerens eget billede.</span>
            </li>
            <li>
              <b>QR-koden scannes</b>
              <span>Den fører til en realistisk check-in-side fra dit eget, fiktive flyselskab.</span>
            </li>
            <li>
              <b>Sikkerhedstjekket</b>
              <span>Bookingnummer, “Hvem rejser du med?” og pasnummeret fra det printede pas.</span>
            </li>
            <li>
              <b>Sædevalget</b>
              <span>Der er kun én ledig plads. Den ved siden af dig.</span>
            </li>
            <li>
              <b>Pasfotoet</b>
              <span>Fx ved juletræet. Fotoet kommer med på boardingkortet.</span>
            </li>
            <li>
              <b>Destinationen gættes</b>
              <span>Med dine hints, ét ad gangen. Ingen sidder fast.</span>
            </li>
            <li>
              <b>Afsløringen</b>
              <span>Boardingkort med den rigtige destination, dit brev, hotel, billeder og pakkeliste.</span>
            </li>
            <li>
              <b>Du får reaktionen</b>
              <span>Boardingkortet sendes til dig med ét tryk, også hvis I ikke er sammen.</span>
            </li>
          </ol>
        </div>
      </section>

      <section className="block">
        <div className="wrap">
          <div className="section-head">
            <div className="eyebrow">Det får du</div>
            <h2>Tre dele, der hænger sammen</h2>
          </div>
          <div className="cards3">
            <div className="card">
              <div className="ic">🎫</div>
              <h3>Boardingpas</h3>
              <p>
                Flyselskab, flynummer, afgang og hjemrejse. Destinationen står som “???”. QR-koden fører til check-in.
              </p>
            </div>
            <div className="card">
              <div className="ic">📕</div>
              <h3>Personligt pas</h3>
              <p>
                Med pasfoto, navn, rejsemakker og pasnummer. Fire stempler med romertal, der først giver mening efter
                afsløringen.
              </p>
            </div>
            <div className="card">
              <div className="ic">📱</div>
              <h3>Check-in-side</h3>
              <p>
                Hele forløbet fra login til afsløring på modtagerens telefon. Destinationen er krypteret, så den ikke kan
                findes i koden.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="block alt" id="saadan">
        <div className="wrap">
          <div className="section-head">
            <div className="eyebrow">For dig som giver</div>
            <h2>Fra idé til gave på 10 minutter</h2>
          </div>
          <div className="steps3">
            <div>
              <div className="n">1</div>
              <h3>Udfyld formularen</h3>
              <p className="muted">
                Navne, rejsens detaljer, hints, dit brev og billeder. Trin for trin, med tjek for spoilere undervejs.
              </p>
            </div>
            <div>
              <div className="n">2</div>
              <h3>Betal {PRICE_KR} kr.</h3>
              <p className="muted">Sikker betaling med kort eller MobilePay. Alt genereres automatisk bagefter.</p>
            </div>
            <div>
              <div className="n">3</div>
              <h3>Print og giv</h3>
              <p className="muted">
                Print boardingpas og pas på tykt papir derhjemme. Check-in-siden er klar, så snart QR-koden scannes.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="block" id="pris">
        <div className="wrap price">
          <div>
            <div className="eyebrow">Pris</div>
            <h2>Én pris. Det hele er med.</h2>
            <p className="muted">
              Du køber selv rejsen. Vi pakker den ind, så selve afsløringen bliver en del af gaven.
            </p>
          </div>
          <div className="price-card">
            <div className="price-amount">
              {PRICE_KR}
              <small>kr. inkl. moms</small>
            </div>
            <ul className="checklist">
              <li>Printklar PDF med boardingpas og pas (A4)</li>
              <li>Personlig check-in-side med din egen gåde</li>
              <li>Afsløring med brev, hotel, billeder og pakkeliste</li>
              <li>QR-kode, der virker med det samme</li>
              <li>“Send boardingkort til giveren”-knap</li>
            </ul>
            <Link href="/lav" className="btn btn-primary" style={{ width: "100%" }}>
              Lav din gave nu
            </Link>
          </div>
        </div>
      </section>

      <section className="block alt">
        <div className="wrap" style={{ maxWidth: 820 }}>
          <div className="section-head">
            <div className="eyebrow">Spørgsmål</div>
            <h2>Godt at vide</h2>
          </div>
          <div className="faq">
            <details>
              <summary>Skal jeg selv købe rejsen?</summary>
              <p>Ja. Du booker fly og hotel som normalt. Vi laver indpakningen: boardingpas, pas og check-in-oplevelsen.</p>
            </details>
            <details>
              <summary>Kan I se, hvor rejsen går hen?</summary>
              <p>
                Nej. Destinationen og alt i afsløringen krypteres i din egen browser med kodeordet, før det sendes til
                os. Kun den, der kender kodeordet, kan låse det op.
              </p>
            </details>
            <details>
              <summary>Hvad hvis destinationen ikke bliver gættet?</summary>
              <p>
                Modtageren får dine hints ét ad gangen, og hjælpen vises automatisk efter tre forkerte svar. Sikkerhedsspørgsmålene
                lukker igennem efter tre forsøg, så ingen sidder fast.
              </p>
            </details>
            <details>
              <summary>Hvordan printer jeg?</summary>
              <p>
                A4 liggende, 100 % størrelse, dobbeltsidet med “vend på kort kant”. Brug gerne papir på 160–200 g, og
                tag en prøveudskrift på almindeligt papir først.
              </p>
            </details>
            <details>
              <summary>Bruger I rigtige flyselskaber?</summary>
              <p>Nej. Flyselskabet er altid fiktivt og personligt, fx “Lukes Airways”. Du vælger selv navnet.</p>
            </details>
            <details>
              <summary>Hvad med billederne?</summary>
              <p>
                Brug egne billeder eller billeder fra frie billedbanker. Pasfotoet fra check-in bliver på modtagerens
                telefon.
              </p>
            </details>
          </div>
        </div>
      </section>

      <section className="block dark">
        <div className="wrap" style={{ textAlign: "center" }}>
          <h2>Klar til at gøre rejsen til en oplevelse?</h2>
          <p className="muted" style={{ marginBottom: 28 }}>
            {PRICE_KR} kr. · Klar til print på 10 minutter
          </p>
          <Link href="/lav" className="btn btn-light">
            Lav din gave
          </Link>
        </div>
      </section>

      <footer className="footer">
        <div className="wrap">
          <span>© {new Date().getFullYear()} {BRAND}</span>
          <span>Alle flyselskaber på gaverne er fiktive.</span>
        </div>
      </footer>
    </>
  );
}
