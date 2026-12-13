// Indholdet der først må ses efter afsløringen. Krypteres i kundens browser,
// så serveren aldrig kender destinationen.
export type RevealContent = {
  destCode: string;
  destCity: string;
  hotelName: string;
  hotelDesc: string;
  letter: string;
  packing: string[];
  sights: string[]; // 4 seværdigheder, matcher stemplerne I–IV
  hotelImages: string[]; // data-URL'er
  cityImages: string[];
};

export type EncryptedReveal = {
  salt: string; // base64
  iv: string;
  ct: string;
  wrapped: { iv: string; ct: string }[]; // indholdsnøglen pakket ind én gang pr. kodeordsvariant
};

// Det kunden sender ind fra formularen
export type GiftInput = {
  recipient: string;
  giver: string;
  airline: string;
  bookingNumber: string;
  passportNumber: string;
  recipientAge: string;
  fromCode: string;
  fromCity: string;
  outDate: string; // YYYY-MM-DD
  outTime: string; // HH:MM
  homeDate: string;
  homeTime: string;
  seat: string;
  giverSeat: string;
  travelWith: string[]; // godkendte svar på "Hvem rejser du med?"
  hints: string[];
  photoTask: string;
  passportPhoto: string; // data-URL eller ""
  email: string;
  reveal: EncryptedReveal;
};

// Det check-in-siden får udleveret. Ingen klartekst-svar.
export type PublicGift = {
  id: string;
  paid: boolean;
  recipient: string;
  giver: string;
  airline: string;
  flightNo: string;
  fromCode: string;
  fromCity: string;
  outDate: string;
  outTime: string;
  homeDate: string;
  homeTime: string;
  seat: string;
  giverSeat: string;
  hints: string[];
  photoTask: string;
  passportPhoto: string;
  hashSalt: string;
  hashes: { booking: string; passport: string; travelWith: string[] };
  reveal: EncryptedReveal;
};

// Det der gemmes
export type GiftRecord = PublicGift & {
  createdAt: string;
  bookingNumber: string;
  passportNumber: string;
  recipientAge: string;
  email: string;
  tokenHash: string;
  stripeSessionId?: string;
};
