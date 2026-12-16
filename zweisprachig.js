/**
 * Zweisprachiges Protokoll (Deutsch links, Arabisch rechts) als PDF.
 *
 * Arabisch wird von rechts nach links geschrieben und die Buchstaben werden verbunden.
 * Das kann der Browser des Geräts: Jede A4-Seite wird auf ein Canvas gezeichnet und als
 * JPEG-Bild in das PDF gelegt (PdfKarte.bilderAlsPdf). Alles läuft auf dem Gerät.
 *
 * Alles synchron, damit das Teilen-Menü auf dem iPhone direkt danach aufgehen darf.
 *
 * protokoll = {
 *   titel:     { de, ar },
 *   info:      [{ de, ar }],
 *   ergebnis?: { de, ar, farbe: "gruen"|"rot"|null },
 *   abschnitte: [{ de, ar, spalte: { de, ar },
 *                  punkte: [{ de, ar, wert: { de, ar }, farbe: "gruen"|"gelb"|"rot"|"blau"|null }] }],
 *   notiz?:    Text,
 *   texte:     { notizen: { de, ar }, fortsetzung: { de, ar }, unterschrift: { de, ar },
 *                seite: (i, n) => ({ de, ar }) },
 * }
 */
(function (global) {
  "use strict";

  // A4 mit 150 dpi
  const B = 1240, H = 1754, RAND = 84;
  const INNEN = B - 2 * RAND;
  const HALB = (INNEN - 40) / 2;
  const SP_DE = 410, SP_WERT = 252, SP_AR = INNEN - SP_DE - SP_WERT;

  const LATEIN = '-apple-system, "Helvetica Neue", "Segoe UI", Roboto, "Noto Sans", Arial, sans-serif';
  const ARABISCH = '"Geeza Pro", "SF Arabic", "Noto Naskh Arabic", "Noto Sans Arabic", "Segoe UI", Tahoma, ' +
    '"DejaVu Sans", sans-serif';

  const FARBEN = {
    gruen: { grund: "#dcefe2", text: "#185c2f" },
    gelb: { grund: "#fbefc4", text: "#6b5200" },
    rot: { grund: "#f8dcdc", text: "#9c2424" },
    blau: { grund: "#dde6f3", text: "#1f3f6b" },
  };

  /** Schreibrichtung wie dir="auto": entscheidend ist der erste Buchstabe (arabisch oder lateinisch) */
  const istArabisch = (t) => {
    const m = /[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.exec(t);
    return !!m && !/[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF]/.test(m[0]);
  };

  function protokollAlsPdf(p) {
    const canvas = document.createElement("canvas");
    canvas.width = B; canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Erst alle Seiten als Zeichenbefehle sammeln (damit „Seite x von y“ stimmt), dann zeichnen.
    const seiten = [];
    let befehle, y;
    const neueSeite = () => { befehle = []; seiten.push(befehle); y = RAND; };
    const unten = H - RAND - 40;

    const schrift = (groesse, fett, ar) => `${fett ? "bold " : ""}${groesse}px ${ar ? ARABISCH : LATEIN}`;

    /** Text in Zeilen umbrechen (nach Wörtern; überlange Wörter nach Zeichen) */
    function umbrechen(text, groesse, fett, ar, breite) {
      ctx.font = schrift(groesse, fett, ar);
      const zeilen = [];
      for (const absatz of String(text).split(/\r?\n/)) {
        let zeile = "";
        for (const wort of absatz.split(/\s+/).filter(Boolean)) {
          const probe = zeile ? zeile + " " + wort : wort;
          if (ctx.measureText(probe).width <= breite) { zeile = probe; continue; }
          if (zeile) zeilen.push(zeile);
          if (ctx.measureText(wort).width <= breite) { zeile = wort; continue; }
          zeile = "";
          for (const z of wort) {
            if (ctx.measureText(zeile + z).width > breite && zeile) { zeilen.push(zeile); zeile = ""; }
            zeile += z;
          }
        }
        zeilen.push(zeile);
      }
      return zeilen;
    }

    /** Text zeichnen: links (Deutsch), rechts (Arabisch, rechts nach links) oder mittig */
    const text = (t, x, yy, { groesse = 21, fett = false, ar = false, farbe = "#1d1d22", ausrichtung = "links" } = {}) =>
      befehle.push(() => {
        ctx.font = schrift(groesse, fett, ar);
        ctx.fillStyle = farbe;
        ctx.textBaseline = "alphabetic";
        ctx.direction = ar ? "rtl" : "ltr";
        ctx.textAlign = ausrichtung === "rechts" ? "right" : ausrichtung === "mitte" ? "center" : "left";
        ctx.fillText(t, x, yy);
      });
    const rechteck = (x, yy, w, h, grund, rahmen) => befehle.push(() => {
      if (grund) { ctx.fillStyle = grund; ctx.fillRect(x, yy, w, h); }
      if (rahmen) { ctx.strokeStyle = rahmen; ctx.lineWidth = 1.5; ctx.strokeRect(x, yy, w, h); }
    });
    const linie = (x1, y1, x2, y2, farbe = "#999", breite = 1.5) => befehle.push(() => {
      ctx.strokeStyle = farbe; ctx.lineWidth = breite;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    });

    /** Deutsch links, Arabisch rechts, je eine halbe Breite; gibt die Höhe zurück */
    function zweiSpalten(paar, { groesse = 21, fett = false, farbe, abstand = 1.45 } = {}) {
      const lh = Math.round(groesse * abstand);
      const de = umbrechen(paar.de, groesse, fett, false, HALB);
      const ar = umbrechen(paar.ar, groesse + 2, fett, true, HALB);
      const n = Math.max(de.length, ar.length);
      if (y + n * lh > unten) neueSeite();
      de.forEach((z, i) => text(z, RAND, y + (i + 1) * lh - lh * 0.28, { groesse, fett, farbe }));
      ar.forEach((z, i) => text(z, B - RAND, y + (i + 1) * lh - lh * 0.28,
        { groesse: groesse + 2, fett, farbe, ar: true, ausrichtung: "rechts" }));
      y += n * lh;
    }

    neueSeite();

    // ---------- Kopf ----------
    zweiSpalten(p.titel, { groesse: 34, fett: true, abstand: 1.3 });
    y += 10;
    for (const zeile of p.info) zweiSpalten(zeile, { groesse: 19, farbe: "#555" });
    if (p.ergebnis) {
      y += 10;
      const f = (FARBEN[p.ergebnis.farbe] || {}).text || "#333";
      zweiSpalten(p.ergebnis, { groesse: 22, fett: true, farbe: f });
    }
    y += 26;

    // ---------- Tabellen ----------
    const PAD = 12;
    function tabellenKopf(abschnitt, fortsetzung) {
      const de = abschnitt.de + (fortsetzung ? " " + p.texte.fortsetzung.de : "");
      const ar = abschnitt.ar + (fortsetzung ? " " + p.texte.fortsetzung.ar : "");
      const deZ = umbrechen(de, 21, true, false, SP_DE - 2 * PAD);
      const arZ = umbrechen(ar, 23, true, true, SP_AR - 2 * PAD);
      const h = Math.max(deZ.length, arZ.length, 2) * 31 + 2 * PAD - 8;
      // Überschrift nicht allein unten auf der Seite stehen lassen
      if (y + h + 110 > unten) neueSeite();
      rechteck(RAND, y, INNEN, h, "#e6e9ef", "#b9bec8");
      deZ.forEach((z, i) => text(z, RAND + PAD, y + PAD + 23 + i * 31, { fett: true }));
      arZ.forEach((z, i) => text(z, B - RAND - PAD, y + PAD + 23 + i * 31, { groesse: 23, fett: true, ar: true, ausrichtung: "rechts" }));
      const mitte = RAND + SP_DE + SP_WERT / 2;
      text(abschnitt.spalte.de, mitte, y + PAD + 21, { groesse: 18, fett: true, ausrichtung: "mitte", farbe: "#444" });
      text(abschnitt.spalte.ar, mitte, y + PAD + 21 + 30, { groesse: 20, fett: true, ar: true, ausrichtung: "mitte", farbe: "#444" });
      y += h;
    }

    for (const abschnitt of p.abschnitte) {
      tabellenKopf(abschnitt, false);
      for (const punkt of abschnitt.punkte) {
        const deZ = umbrechen(punkt.de, 20, false, false, SP_DE - 2 * PAD);
        const arZ = umbrechen(punkt.ar, 22, false, true, SP_AR - 2 * PAD);
        const wDe = umbrechen(punkt.wert.de, 18, true, false, SP_WERT - 2 * PAD);
        const wAr = umbrechen(punkt.wert.ar, 20, true, true, SP_WERT - 2 * PAD);
        const zeilen = Math.max(deZ.length, arZ.length, wDe.length + wAr.length);
        const h = zeilen * 30 + 2 * PAD;
        if (y + h > unten) { neueSeite(); tabellenKopf(abschnitt, true); }
        const f = FARBEN[punkt.farbe];
        rechteck(RAND, y, INNEN, h, "#fff", "#c9cdd5");
        rechteck(RAND + SP_DE, y, SP_WERT, h, f ? f.grund : "#f6f7f9", "#c9cdd5");
        deZ.forEach((z, i) => text(z, RAND + PAD, y + PAD + 22 + i * 30, { groesse: 20 }));
        arZ.forEach((z, i) => text(z, B - RAND - PAD, y + PAD + 22 + i * 30, { groesse: 22, ar: true, ausrichtung: "rechts" }));
        const mitte = RAND + SP_DE + SP_WERT / 2;
        const wertZeilen = [...wDe.map((z) => [z, false]), ...wAr.map((z) => [z, true])];
        const start = y + (h - wertZeilen.length * 30) / 2 + 22;
        wertZeilen.forEach(([z, ar], i) => text(z, mitte, start + i * 30,
          { groesse: ar ? 20 : 18, fett: true, ar, ausrichtung: "mitte", farbe: f ? f.text : "#666" }));
        y += h;
      }
      y += 26;
    }

    // ---------- Notizen ----------
    if (p.notiz && p.notiz.trim()) {
      if (y + 120 > unten) neueSeite();
      y += 6;
      text(p.texte.notizen.de, RAND, y + 26, { groesse: 25, fett: true });
      text(p.texte.notizen.ar, B - RAND, y + 26, { groesse: 27, fett: true, ar: true, ausrichtung: "rechts" });
      y += 44;
      for (const absatz of p.notiz.trim().split(/\r?\n/)) {
        const ar = istArabisch(absatz);
        const zeilen = absatz.trim() ? umbrechen(absatz, ar ? 22 : 20, false, ar, INNEN) : [""];
        for (const z of zeilen) {
          if (y + 30 > unten) {
            neueSeite();
            text(`${p.texte.notizen.de} ${p.texte.fortsetzung.de}`, RAND, y + 26, { groesse: 25, fett: true });
            text(`${p.texte.notizen.ar} ${p.texte.fortsetzung.ar}`, B - RAND, y + 26,
              { groesse: 27, fett: true, ar: true, ausrichtung: "rechts" });
            y += 44;
          }
          if (z) text(z, ar ? B - RAND : RAND, y + 22, { groesse: ar ? 22 : 20, ar, ausrichtung: ar ? "rechts" : "links" });
          y += 30;
        }
      }
      y += 10;
    }

    // ---------- Unterschrift ----------
    if (y + 130 > unten) neueSeite();
    y += 90;
    linie(RAND, y, RAND + 460, y, "#888");
    text(p.texte.unterschrift.de, RAND, y + 28, { groesse: 18, farbe: "#555" });
    text(p.texte.unterschrift.ar, RAND + 460, y + 56, { groesse: 20, farbe: "#555", ar: true, ausrichtung: "rechts" });

    // ---------- Zeichnen und als JPEG einsammeln ----------
    const bilder = seiten.map((liste, i) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, B, H);
      liste.forEach((f) => f());
      const s = p.texte.seite(i + 1, seiten.length);
      ctx.font = schrift(16, false, false); ctx.fillStyle = "#777"; ctx.direction = "ltr"; ctx.textAlign = "left";
      ctx.fillText(s.de, RAND, H - RAND + 20);
      ctx.font = schrift(18, false, true); ctx.direction = "rtl"; ctx.textAlign = "right";
      ctx.fillText(s.ar, B - RAND, H - RAND + 20);
      return { jpeg: jpegBytes(canvas), breite: B, hoehe: H };
    });
    return global.PdfKarte.bilderAlsPdf(bilder);
  }

  /** Canvas → JPEG-Bytes (synchron über toDataURL) */
  function jpegBytes(canvas) {
    const daten = canvas.toDataURL("image/jpeg", 0.88);
    const bin = atob(daten.slice(daten.indexOf(",") + 1));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  global.PdfZweisprachig = { protokollAlsPdf };
})(typeof window !== "undefined" ? window : globalThis);
