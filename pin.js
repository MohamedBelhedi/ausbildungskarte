/**
 * PIN-Sperre: Die PIN selbst wird nie gespeichert, nur ein abgeleiteter Prüfwert
 * (PBKDF2 mit SHA-256, zufälligem Salz und vielen Durchläufen). Aus dem Prüfwert
 * lässt sich die PIN nicht einfach zurückrechnen.
 *
 * Hinweis: Die Sperre schützt vor fremden Blicken auf dem entsperrten Handy.
 * Die Daten selbst werden dadurch nicht verschlüsselt.
 */
(function (global) {
  "use strict";

  const DURCHLAEUFE = 150000;
  const text = new TextEncoder();

  const zuHex = (puffer) =>
    Array.from(new Uint8Array(puffer), (b) => b.toString(16).padStart(2, "0")).join("");
  const ausHex = (hex) => new Uint8Array(hex.match(/../g).map((h) => parseInt(h, 16)));

  async function ableiten(pin, salz, durchlaeufe) {
    const schluessel = await crypto.subtle.importKey("raw", text.encode(pin), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", salt: salz, iterations: durchlaeufe }, schluessel, 256);
    return zuHex(bits);
  }

  /** 4 bis 8 Ziffern */
  const pinGueltig = (pin) => /^\d{4,8}$/.test(pin);

  /** Liefert das Objekt, das gespeichert wird: { salz, durchlaeufe, pruefwert } */
  async function pinErstellen(pin) {
    if (!pinGueltig(pin)) throw new Error("Die PIN muss aus 4 bis 8 Ziffern bestehen.");
    const salz = crypto.getRandomValues(new Uint8Array(16));
    return { salz: zuHex(salz), durchlaeufe: DURCHLAEUFE, pruefwert: await ableiten(pin, salz, DURCHLAEUFE) };
  }

  async function pinPruefen(pin, gespeichert) {
    if (!gespeichert || !pinGueltig(pin)) return false;
    const wert = await ableiten(pin, ausHex(gespeichert.salz), gespeichert.durchlaeufe);
    return wert === gespeichert.pruefwert;
  }

  /** Wartezeit nach Fehlversuchen: ab dem 5. Fehler 30 s, dann jeweils länger (max. 15 min). */
  function wartezeitMs(fehlversuche) {
    if (fehlversuche < 5) return 0;
    return Math.min(30000 * 2 ** (fehlversuche - 5), 15 * 60000);
  }

  const api = { pinGueltig, pinErstellen, pinPruefen, wartezeitMs };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else global.PinSperre = api;
})(typeof window !== "undefined" ? window : globalThis);
