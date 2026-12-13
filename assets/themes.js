// Skabeloner: tekster, farver og standardeksempler. Ret her for at tilpasse.
export const THEMES = {
  fly: {
    g: { providerDef: "flyselskabet", providerGen: "Flyselskabets", providerYour: "Dit flyselskab", seatDef: "sædet", seatYour: "Dit sæde", passDef: "passet", ticketDef: "boardingpasset", cardDef: "boardingkortet", toDef: "destinationen", stayDef: "hotellet" },
    companion: "Rejsemakker / Companion", portrait: "pasfoto", portraitDef: "pasfotoet", photoTitle: "Pasfoto", booking: "booking", bookingStep: "Rejse",
    done: "CHECKET IND", doneShare: "Jeg er checket ind!", details: "Rejsedetaljer",
    footer: ["Rejseinfo", "Bagage<br>Check-in<br>Lufthavne", "Fiktivt flyselskab"],
    id: "fly", name: "Flyrejse", icon: "✈",
    pitch: "Boardingpas, pas og online check-in, der først afslører destinationen til sidst.",
    colors: { main: "#1e2a44", accent: "#b5482a", cover: "#5b1f2b", gold: "#e9b44c", foil: "#d6b25e" },
    provider: "Flyselskab", providerSuffix: "Airways", providerPh: "Emils Airways",
    providerHelp: "Flyselskabet er fiktivt og personligt. Brug aldrig et rigtigt flyselskabs navn.",
    ticket: "Boardingpas", ticketEn: "BOARDING PASS", card: "boardingkort",
    pass: "Pas", coverTitle: "PAS", coverSub: "PASSAGER", holder: "Passager",
    checkin: "Online check-in", number: "Fly", codes: true,
    from: "Fra", to: "Destination", fromPh: ["CPH", "København"], toPh: ["LIS", "Lissabon"],
    out: "Udrejse", home: "Hjemrejse", outTime: "Afgang", early: "Boarding",
    secret: "Hemmelig destination", afterCheckin: "Afsløres efter check-in",
    seatTitle: "Vælg sæde", seatIntro: "Flyet er næsten fuldt. Der er én ledig plads tilbage.", seat: "Sæde", rowWord: "",
    guessTitle: "Sidste trin: destinationen",
    guessText: "For at udstede dit boardingkort skal du bekræfte din destination. Hvor tror du, rejsen går hen?",
    guessLabel: "Destination (by)", guessPh: "Skriv byen", guessWrong: "Det er desværre ikke destinationen.",
    unlock: "Lås destinationen op", issuing: "Udsteder boardingkort…",
    revealEyebrow: "DU SKAL TIL",
    eyebrows: ["DU SKAL TIL", "PAK KUFFERTEN, DU SKAL TIL", "TILLYKKE, VI SKAL TIL", "KURSEN ER SAT MOD"],
    classes: ["Economy", "Business", "First Class", "Drømmeklasse"],
    stay: "Hotel", stayPh: ["Casa do Rio", "Boutiquehotel i Alfama"],
    highlights: "Fire seværdigheder", highlightsPh: ["Belém-tårnet", "Sporvogn 28", "Alfama", "São Jorge-borgen"],
    stampTitle: "VISA", stampWord: "ANKOMST", stampSub: "ANKOMST / ARRIVAL", stampGuide: "Stemplerne i dit pas",
    hintsPh: ["Byen ligger på syv bakker", "Her blev fado født", "Hjemby for pastel de nata"],
    passwordsPh: "Fx Lisboa, Lisbon", packingPh: "Gode sko\nVarm jakke\nSolbriller",
    infoBoxes: [["Håndbagage", "1 taske, maks. 8 kg"], ["Væsker", "Maks. 100 ml pr. beholder"], ["Gate", "Lukker 20 min. før afgang"]],
    menu: ["Book", "Mine rejser", "Check-in", "Hjælp"], klasse: ["Klasse", "Business"],
    waits: ["Henter din booking…", "Forbereder sikkerhedstjek…", "Bekræfter din identitet…", "Henter sædekort…", "Reserverer sæde…"],
    passText: "Dette pas er udstedt til én bestemt rejse og er gyldigt fra afgang til hjemkomst. Indehaveren bedes have det ved hånden ved check-in.",
  },
  oplevelse: {
    g: { providerDef: "arrangøren", providerGen: "Arrangørens", providerYour: "Din arrangør", seatDef: "pladsen", seatYour: "Din plads", passDef: "VIP-passet", ticketDef: "billetten", cardDef: "billetten", toDef: "oplevelsen", stayDef: "stedet" },
    companion: "Ledsager / Companion", portrait: "portræt", portraitDef: "portrættet", photoTitle: "Gæstefoto", booking: "billet", bookingStep: "Bestilling",
    done: "BILLET INDLØST", doneShare: "Min billet er indløst!", details: "Detaljer",
    footer: ["Praktisk", "Garderobe<br>Indgang<br>Adgang", "Fiktiv arrangør"],
    id: "oplevelse", name: "Oplevelse", icon: "★",
    pitch: "Billet og VIP-pas til en koncert, middag eller event. Hvad I skal opleve, afsløres til sidst.",
    colors: { main: "#2a1f44", accent: "#c2367a", cover: "#1d1530", gold: "#f0c05a", foil: "#e5c36a" },
    provider: "Arrangør", providerSuffix: "Events", providerPh: "Emils Events",
    providerHelp: "Arrangøren er fiktiv og personlig. Brug aldrig et rigtigt firmas navn eller logo.",
    ticket: "Billet", ticketEn: "ADMIT ONE", card: "billet",
    pass: "VIP-pas", coverTitle: "VIP", coverSub: "GÆSTEPAS", holder: "Gæst",
    checkin: "Billetindløsning", number: "Event", codes: false,
    from: "Mødested", to: "Oplevelsen", fromPh: ["", "Hjemme"], toPh: ["", "Koncert og middag"],
    out: "Start", home: "Slut", outTime: "Start", early: "Dørene åbner",
    secret: "Hemmelig oplevelse", afterCheckin: "Afsløres ved indløsning",
    seatTitle: "Vælg plads", seatIntro: "Der er udsolgt. Én plads er stadig ledig.", seat: "Plads", rowWord: "Række",
    guessTitle: "Sidste trin: oplevelsen",
    guessText: "For at indløse din billet skal du gætte, hvad I skal opleve.",
    guessLabel: "Oplevelsen", guessPh: "Skriv dit gæt", guessWrong: "Det er desværre ikke det, I skal.",
    unlock: "Lås oplevelsen op", issuing: "Udsteder billet…",
    revealEyebrow: "I SKAL OPLEVE",
    eyebrows: ["I SKAL OPLEVE", "TILLYKKE, I SKAL OPLEVE", "GØR JER KLAR TIL", "ENDELIG! I SKAL OPLEVE"],
    classes: ["VIP", "Backstage", "Æresgæst", "Forreste række"],
    stay: "Sted", stayPh: ["Den Blå Sal", "Koncertsal i centrum"],
    highlights: "Fire højdepunkter", highlightsPh: ["Middag", "Koncert", "Drinks i baren", "Overnatning"],
    stampTitle: "ADGANG", stampWord: "ADGANG", stampSub: "ADGANG / ENTRY", stampGuide: "Stemplerne i dit VIP-pas",
    hintsPh: ["Der bliver musik", "Tag pænt tøj på", "Du har lyttet til dem i årevis"],
    passwordsPh: "Fx koncert, middag", packingPh: "Pænt tøj\nØrepropper\nGodt humør",
    infoBoxes: [["Garderobe", "Inkluderet i billetten"], ["Dresscode", "Pænt tøj"], ["Indgang", "Åbner 30 min. før start"]],
    menu: ["Events", "Mine billetter", "Indløs", "Hjælp"], klasse: ["Billettype", "VIP"],
    waits: ["Henter din billet…", "Forbereder kontrol…", "Bekræfter din identitet…", "Henter salplan…", "Reserverer plads…"],
    passText: "Dette VIP-pas giver adgang til én bestemt oplevelse. Indehaveren bedes have det ved hånden ved indløsning.",
  },
  spa: {
    g: { providerDef: "spa'et", providerGen: "Spa'ets", providerYour: "Dit spa", seatDef: "værelset", seatYour: "Dit værelse", passDef: "wellness-passet", ticketDef: "wellness-billetten", cardDef: "wellness-billetten", toDef: "stedet", stayDef: "overnatningen" },
    companion: "Ledsager / Companion", portrait: "portræt", portraitDef: "portrættet", photoTitle: "Gæstefoto", booking: "booking", bookingStep: "Booking",
    done: "CHECKET IND", doneShare: "Jeg er checket ind!", details: "Opholdet",
    footer: ["Opholdet", "Behandlinger<br>Check-in<br>Faciliteter", "Fiktivt spa"],
    id: "spa", name: "Spa-ophold", icon: "❀",
    pitch: "Wellness-billet og wellness-pas til et spaophold. Stedet afsløres først ved check-in.",
    colors: { main: "#1f3a34", accent: "#b0745b", cover: "#2f4a42", gold: "#d9b77e", foil: "#e2c99a" },
    provider: "Spa", providerSuffix: "Spa & Wellness", providerPh: "Emils Spa & Wellness",
    providerHelp: "Spa'et er fiktivt og personligt. Brug aldrig et rigtigt firmas navn eller logo.",
    ticket: "Wellness-billet", ticketEn: "SPA TICKET", card: "wellness-billet",
    pass: "Wellness-pas", coverTitle: "SPA", coverSub: "WELLNESS", holder: "Gæst",
    checkin: "Online check-in", number: "Booking", codes: false,
    from: "Fra", to: "Spa'et", fromPh: ["", "København"], toPh: ["", "Havbadets Spa"],
    out: "Ankomst", home: "Afrejse", outTime: "Check-in", early: "Velkomst",
    secret: "Hemmeligt spa", afterCheckin: "Afsløres efter check-in",
    seatTitle: "Vælg værelse", seatIntro: "Stedet er fuldt booket. Ét værelse er stadig ledigt.", seat: "Værelse", rowWord: "Etage",
    guessTitle: "Sidste trin: stedet",
    guessText: "For at udstede din wellness-billet skal du gætte, hvor I skal hen.",
    guessLabel: "Stedet", guessPh: "Skriv dit gæt", guessWrong: "Det er desværre ikke stedet.",
    unlock: "Lås stedet op", issuing: "Udsteder wellness-billet…",
    revealEyebrow: "I SKAL TIL",
    eyebrows: ["I SKAL TIL", "TID TIL AT SLAPPE AF PÅ", "TILLYKKE, I SKAL TIL", "FORKÆLELSEN VENTER PÅ"],
    classes: ["Deluxe", "Royal", "Forkælelse", "Suite"],
    stay: "Overnatning", stayPh: ["Havudsigt-suiten", "Dobbeltværelse med terrasse"],
    highlights: "Fire behandlinger", highlightsPh: ["Massage", "Sauna", "Ansigtsbehandling", "Tre-retters middag"],
    stampTitle: "BEHANDLINGER", stampWord: "WELLNESS", stampSub: "BEHANDLINGER / TREATMENTS", stampGuide: "Stemplerne i dit wellness-pas",
    hintsPh: ["Du kan høre bølgerne", "Tag badetøj med", "Byen er kendt for sit lys"],
    passwordsPh: "Fx Skagen, havbadet", packingPh: "Badetøj\nSandaler\nEn god bog",
    infoBoxes: [["Medbring", "Badetøj og sandaler"], ["Kåbe", "Ligger klar på værelset"], ["Ankomst", "Check-in fra kl. 15"]],
    menu: ["Ophold", "Behandlinger", "Check-in", "Hjælp"], klasse: ["Pakke", "Deluxe"],
    waits: ["Henter din booking…", "Forbereder tjek…", "Bekræfter din identitet…", "Henter værelsesoversigt…", "Reserverer værelse…"],
    passText: "Dette wellness-pas er udstedt til ét bestemt ophold og er gyldigt fra ankomst til afrejse. Indehaveren bedes have det ved hånden ved check-in.",
  },
};

export const theme = (id) => THEMES[id] || THEMES.fly;

// Design-editor: kundens valg gemmes som [farve, skrift, ikon, stempler, mønster] (0 = skabelonens standard).
export const PALETTES = [
  { name: "Original" },
  { name: "Midnat", main: "#14213d", accent: "#e07a5f", cover: "#0f1a30", gold: "#f2cc8f", foil: "#e0c08a" },
  { name: "Skov", main: "#1f3d33", accent: "#c8553d", cover: "#193229", gold: "#e9c46a", foil: "#d9b979" },
  { name: "Bordeaux", main: "#3d1424", accent: "#c97b4a", cover: "#4a1528", gold: "#f1c27d", foil: "#d8b26e" },
  { name: "Hav", main: "#0b3954", accent: "#e8673a", cover: "#0a2f45", gold: "#ffd166", foil: "#e3c27a" },
  { name: "Sort og guld", main: "#1a1a1a", accent: "#a8834a", cover: "#121212", gold: "#d4af37", foil: "#cfae63" },
  { name: "Rosa", main: "#4a2c3b", accent: "#c95a83", cover: "#5e2a44", gold: "#f6c6a8", foil: "#e8b9a0" },
  { name: "Lavendel", main: "#2e2a52", accent: "#8a6fd1", cover: "#2a2448", gold: "#e6d3a3", foil: "#d4c08f" },
];
export const FONTS = [
  { name: "Klassisk", display: "'DM Serif Display', Georgia, serif", serif: "'Cormorant Garamond', Georgia, serif", sample: "DM Serif Display" },
  { name: "Elegant", display: "'Playfair Display', Georgia, serif", serif: "'Playfair Display', Georgia, serif", sample: "Playfair Display", load: "Playfair+Display:ital,wght@0,500;0,600;0,700;1,500" },
  { name: "Moderne", display: "'Outfit', system-ui, sans-serif", serif: "'Outfit', system-ui, sans-serif", sample: "Outfit", load: "Outfit:wght@400;500;600;700" },
  { name: "Håndskrevet", display: "'Caveat', cursive", serif: "'Caveat', cursive", sample: "Caveat", load: "Caveat:wght@500;600;700" },
];
export const ICONS = ["✈", "★", "❀", "♥", "✦", "☾", "♫"];
export const STAMP_SETS = [
  { name: "Klassisk", syms: ["⌖", "♥", "☀"] },
  { name: "Stjerner", syms: ["★", "✦", "☾"] },
  { name: "Blomster", syms: ["❀", "✿", "♥"] },
  { name: "Musik", syms: ["♫", "♪", "★"] },
];
export const PATTERNS = ["Bølger", "Prikker", "Striber", "Rosetter", "Ingen"];

// Effekt ved afsløringen (0 = ingen, som gamle gaver)
export const EFFECTS = ["Ingen", "Konfetti", "Hjerter", "Guldstjerner"];

export const defaultDesign = () => [0, 0, 0, 0, 0];

export function cleanDesign(d) {
  const a = Array.isArray(d) ? d : [];
  const lim = [PALETTES.length, FONTS.length, ICONS.length + 1, STAMP_SETS.length, PATTERNS.length];
  return lim.map((n, i) => (Number.isInteger(a[i]) && a[i] >= 0 && a[i] < n ? a[i] : 0));
}

// Skabelon + kundens design = det tema, alle sider tegnes med.
export function designed(base, d) {
  const [p, fo, ic, ss, pa] = cleanDesign(d);
  const pal = PALETTES[p];
  return {
    ...base,
    colors: p ? { main: pal.main, accent: pal.accent, cover: pal.cover, gold: pal.gold, foil: pal.foil } : base.colors,
    icon: ic ? ICONS[ic - 1] : base.icon,
    stampSyms: STAMP_SETS[ss].syms,
    pattern: pa,
    font: FONTS[fo],
    design: [p, fo, ic, ss, pa],
  };
}

export function loadFont(font) {
  if (!font?.load || document.querySelector(`link[data-font="${font.sample}"]`)) return;
  const l = document.createElement("link");
  l.rel = "stylesheet"; l.dataset.font = font.sample;
  l.href = `https://fonts.googleapis.com/css2?family=${font.load}&display=swap`;
  document.head.appendChild(l);
}

export function applyColors(t, root = document.documentElement) {
  const c = t.colors;
  root.style.setProperty("--t-main", c.main);
  root.style.setProperty("--t-accent", c.accent);
  root.style.setProperty("--t-cover", c.cover);
  root.style.setProperty("--t-gold", c.gold);
  root.style.setProperty("--t-foil", c.foil);
  root.style.setProperty("--navy", c.main);
  root.style.setProperty("--terra", c.accent);
  root.style.setProperty("--terra-d", c.accent);
  const font = t.font || FONTS[0];
  root.style.setProperty("--t-display", font.display);
  root.style.setProperty("--t-serif", font.serif);
  loadFont(font);
}
