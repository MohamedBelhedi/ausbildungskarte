/**
 * Erzeugt die Ausbildungsdiagrammkarte als echte PDF-Datei – ohne Bibliothek und ohne Server.
 *
 * Warum selbst gebaut: In installierten Web-Apps auf dem iPhone funktioniert der Druckbefehl
 * nicht. Eine fertige PDF-Datei lässt sich dagegen überall teilen, speichern und drucken.
 *
 * Verwendet die Standardschriften Helvetica/Helvetica-Bold, die jeder PDF-Betrachter kennt
 * (Zeichensatz Windows-1252: deckt ä, ö, ü, ß und „…“ ab).
 */
(function (global) {
  "use strict";

  // Zeichenbreiten in 1/1000 der Schriftgröße, Index = Windows-1252-Code
  const BREITEN = {
    normal: [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],
    fett: [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,761,556,0,278,556,500,1000,556,556,333,1000,667,333,1000,0,611,0,0,278,278,500,500,350,556,1000,333,1000,556,333,944,0,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556],
  };

  // Unicode → Windows-1252 für die Zeichen außerhalb von Latin-1
  const CP1252 = {
    "€": 0x80, "‚": 0x82, "„": 0x84, "…": 0x85, "‘": 0x91, "’": 0x92,
    "“": 0x93, "”": 0x94, "•": 0x95, "–": 0x96, "—": 0x97,
  };

  function zuByte(zeichen) {
    const c = zeichen.charCodeAt(0);
    if ((c >= 32 && c < 127) || (c >= 0xa0 && c <= 0xff)) return c;
    return CP1252[zeichen] || 63; // unbekannt → "?"
  }

  const textbreite = (text, schrift, groesse) =>
    [...text].reduce((summe, z) => summe + BREITEN[schrift][zuByte(z)], 0) * groesse / 1000;

  /** Text in Zeilen umbrechen, die höchstens "breite" Punkte breit sind. */
  function umbrechen(text, schrift, groesse, breite) {
    const zeilen = [];
    let zeile = "";
    for (const wort of String(text).split(/\s+/).filter(Boolean)) {
      const probe = zeile ? zeile + " " + wort : wort;
      if (textbreite(probe, schrift, groesse) <= breite) { zeile = probe; continue; }
      if (zeile) zeilen.push(zeile);
      // Einzelnes Wort zu lang: zeichenweise teilen
      zeile = "";
      for (const z of wort) {
        if (textbreite(zeile + z, schrift, groesse) > breite && zeile) { zeilen.push(zeile); zeile = ""; }
        zeile += z;
      }
    }
    if (zeile || !zeilen.length) zeilen.push(zeile);
    return zeilen;
  }

  // PDF-String: Windows-1252-Bytes, Klammern und Backslash maskiert
  const pdfText = (text) =>
    "(" + [...text].map((z) => {
      const b = zuByte(z);
      return b === 40 || b === 41 || b === 92 ? "\\" + String.fromCharCode(b) : String.fromCharCode(b);
    }).join("") + ")";

  const zahl = (n) => (Math.round(n * 100) / 100).toString();

  // ---------- Seitenaufbau ----------

  const SEITE = { breite: 595.28, hoehe: 841.89 }; // A4 in Punkt
  const RAND = 42;
  const GRAU = "0.93 0.93 0.93";
  const LINIE = "0.6 0.6 0.6";
  // Hintergrund für Ampel-Bewertungen (hell, damit der Text lesbar bleibt)
  const FARBEN = { gruen: "0.86 0.94 0.88", gelb: "1 0.94 0.7", rot: "0.98 0.8 0.8" };

  /**
   * @param karte {
   *   titel, info,                       // Kopf
   *   ergebnis?: { text, farbe: "gruen" | "rot" },   // hervorgehobene Zeile unter dem Kopf
   *   spalten: ["besprochen", ...],      // Stufen-Spalten
   *   abschnitte: [{ name, punkte: [{ name, stufe }      // stufe 0..spalten.length
   *                               | { name, wert, erledigt, farbe? }] }]  // Text über alle Spalten
   *                                 farbe: "gruen" | "gelb" | "rot"; spaltenName am Abschnitt: Kopf dieser Spalte
   * }
   * @returns Uint8Array mit der PDF-Datei
   */
  function karteAlsPdf(karte) {
    const innen = SEITE.breite - 2 * RAND;
    const spaltenBreite = 74;
    const nameBreite = innen - spaltenBreite * karte.spalten.length;
    const seiten = [];
    let ops, y;

    const neueSeite = () => { ops = []; seiten.push(ops); y = SEITE.hoehe - RAND; };
    const text = (t, x, yy, schrift, groesse, farbe = "0 0 0") =>
      ops.push(`BT ${farbe} rg /${schrift === "fett" ? "F2" : "F1"} ${groesse} Tf ${zahl(x)} ${zahl(yy)} Td ${pdfText(t)} Tj ET`);
    const rechteck = (x, yy, b, h, fuellung) =>
      ops.push(`${fuellung} rg ${LINIE} RG 0.6 w ${zahl(x)} ${zahl(yy)} ${zahl(b)} ${zahl(h)} re B`);
    const mittig = (t, x, b, yy, schrift, groesse) =>
      text(t, x + (b - textbreite(t, schrift, groesse)) / 2, yy, schrift, groesse);

    neueSeite();

    // Kopf
    for (const z of umbrechen(karte.titel, "fett", 17, innen)) { y -= 20; text(z, RAND, y, "fett", 17); }
    y -= 2;
    for (const z of umbrechen(karte.info, "normal", 10, innen)) { y -= 14; text(z, RAND, y, "normal", 10, "0.35 0.35 0.35"); }
    if (karte.ergebnis) {
      // Ergebnis der Prüfungssimulation, farbig hervorgehoben
      const farbe = { gruen: "0.11 0.45 0.22", rot: "0.65 0.15 0.15" }[karte.ergebnis.farbe] || "0.2 0.2 0.2";
      y -= 4;
      for (const z of umbrechen(karte.ergebnis.text, "fett", 11.5, innen)) { y -= 15; text(z, RAND, y, "fett", 11.5, farbe); }
    }
    y -= 18;

    const tabellenKopf = (name, nurStand) => {
      const h = 22;
      y -= h;
      rechteck(RAND, y, nameBreite, h, GRAU);
      text(name, RAND + 6, y + 7, "fett", 10.5);
      if (nurStand) {
        // Abschnitt ohne Stufen (nur „erledigt“ / „3 von 5“): eine Spalte „Stand“
        const breite = spaltenBreite * karte.spalten.length;
        rechteck(RAND + nameBreite, y, breite, h, GRAU);
        mittig(nurStand, RAND + nameBreite, breite, y + 7.5, "fett", 9);
        return;
      }
      karte.spalten.forEach((s, i) => {
        const x = RAND + nameBreite + i * spaltenBreite;
        rechteck(x, y, spaltenBreite, h, GRAU);
        mittig(s, x, spaltenBreite, y + 7.5, "fett", 9);
      });
    };

    for (const abschnitt of karte.abschnitte) {
      if (!abschnitt.punkte.length) continue;
      // Überschrift nicht allein unten auf der Seite stehen lassen
      if (y - 22 - 26 < RAND + 20) neueSeite();
      const nurStand = abschnitt.punkte.every((p) => p.wert !== undefined);
      const kopfText = abschnitt.spaltenName || "Stand";
      tabellenKopf(abschnitt.name, nurStand && kopfText);

      for (const punkt of abschnitt.punkte) {
        const zeilen = umbrechen(punkt.name, "normal", 10, nameBreite - 12);
        const h = Math.max(22, zeilen.length * 12.5 + 9);
        if (y - h < RAND + 20) { neueSeite(); tabellenKopf(abschnitt.name + " (Fortsetzung)", nurStand && kopfText); }
        y -= h;
        rechteck(RAND, y, nameBreite, h, "1 1 1");
        zeilen.forEach((z, i) => text(z, RAND + 6, y + h - 14.5 - i * 12.5, "normal", 10));
        if (punkt.wert !== undefined) {
          // Haken/Zähler: ein Feld über alle Stufen-Spalten, z. B. „erledigt“ oder „3 von 5“
          const breite = spaltenBreite * karte.spalten.length;
          const fuellung = FARBEN[punkt.farbe] || (punkt.erledigt ? FARBEN.gruen : "1 1 1");
          rechteck(RAND + nameBreite, y, breite, h, fuellung);
          mittig(String(punkt.wert), RAND + nameBreite, breite, y + h / 2 - 3.5,
            punkt.erledigt || punkt.farbe ? "fett" : "normal", 10);
        } else {
          karte.spalten.forEach((_, i) => {
            const x = RAND + nameBreite + i * spaltenBreite;
            const erreicht = punkt.stufe >= i + 1;
            rechteck(x, y, spaltenBreite, h, erreicht ? "0.86 0.94 0.88" : "1 1 1");
            if (erreicht) mittig("X", x, spaltenBreite, y + h / 2 - 4, "fett", 12);
          });
        }
      }
      y -= 14;
    }

    // Notizen
    if (karte.notiz && karte.notiz.trim()) {
      const zeilen = karte.notiz.trim().split(/\r?\n/).flatMap((absatz) =>
        absatz.trim() ? umbrechen(absatz, "normal", 10, innen) : [""]);
      if (y - 40 < RAND + 20) neueSeite();
      y -= 8;
      text("Notizen", RAND, y, "fett", 12);
      y -= 4;
      for (const z of zeilen) {
        if (y - 14 < RAND + 20) { neueSeite(); text("Notizen (Fortsetzung)", RAND, y - 12, "fett", 12); y -= 16; }
        y -= 14;
        if (z) text(z, RAND, y, "normal", 10);
      }
      y -= 6;
    }

    // Unterschriftenzeile
    if (y - 50 < RAND + 20) neueSeite();
    y -= 40;
    ops.push(`${LINIE} RG 0.6 w ${RAND} ${zahl(y)} m ${RAND + 220} ${zahl(y)} l S`);
    text("Unterschrift Fahrlehrer/in", RAND, y - 12, "normal", 9, "0.35 0.35 0.35");

    // Seitenzahlen
    seiten.forEach((s, i) => {
      ops = s;
      const t = `Seite ${i + 1} von ${seiten.length}`;
      text(t, SEITE.breite - RAND - textbreite(t, "normal", 9), RAND - 18, "normal", 9, "0.45 0.45 0.45");
    });

    return pdfDatei(seiten.map((s) => s.join("\n")));
  }

  // ---------- PDF-Datei zusammensetzen ----------

  function pdfDatei(inhalte) {
    const objekte = [];  // Index + 1 = Objektnummer
    const neu = (inhalt) => { objekte.push(inhalt); return objekte.length; };

    const katalog = neu(null);
    const seitenListe = neu(null);
    const f1 = neu("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    const f2 = neu("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    const kinder = inhalte.map((inhalt) => {
      const strom = neu(`<< /Length ${inhalt.length} >>\nstream\n${inhalt}\nendstream`);
      return neu(`<< /Type /Page /Parent ${seitenListe} 0 R /MediaBox [0 0 ${SEITE.breite} ${SEITE.hoehe}] ` +
        `/Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${strom} 0 R >>`);
    });
    objekte[katalog - 1] = `<< /Type /Catalog /Pages ${seitenListe} 0 R >>`;
    objekte[seitenListe - 1] = `<< /Type /Pages /Kids [${kinder.map((k) => k + " 0 R").join(" ")}] /Count ${kinder.length} >>`;

    // Jedes Zeichen ist hier genau ein Byte (0–255), daher stimmen die Längen.
    let pdf = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";
    const positionen = objekte.map((inhalt, i) => {
      const pos = pdf.length;
      pdf += `${i + 1} 0 obj\n${inhalt}\nendobj\n`;
      return pos;
    });
    const xref = pdf.length;
    pdf += `xref\n0 ${objekte.length + 1}\n0000000000 65535 f \n` +
      positionen.map((p) => String(p).padStart(10, "0") + " 00000 n \n").join("") +
      `trailer\n<< /Size ${objekte.length + 1} /Root ${katalog} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

    return Uint8Array.from(pdf, (z) => z.charCodeAt(0));
  }

  /**
   * PDF aus fertigen Seitenbildern (JPEG), je eine A4-Seite.
   * Für das zweisprachige Protokoll: Arabisch braucht verbundene Buchstaben und
   * Schreibrichtung rechts nach links – das zeichnet das Gerät selbst auf ein Bild.
   * @param seiten [{ jpeg: Uint8Array, breite, hoehe }]  (Pixel)
   */
  function bilderAlsPdf(seiten) {
    const teile = [];        // Strings (Latin-1) und Uint8Arrays
    let laenge = 0;
    const schreibe = (t) => { teile.push(t); laenge += t.length; };
    const objekte = [];      // Startposition je Objekt
    const objekt = (nr, kopf, daten, ende) => {
      objekte[nr - 1] = laenge;
      schreibe(`${nr} 0 obj\n${kopf}`);
      if (daten) { schreibe("\nstream\n"); schreibe(daten); schreibe("\nendstream"); }
      schreibe(`${ende || ""}\nendobj\n`);
    };
    // 1 Katalog, 2 Seitenliste, dann je Seite: Bild, Inhalt, Seite
    const kinder = seiten.map((_, i) => 5 + i * 3);
    schreibe("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n");
    objekt(1, "<< /Type /Catalog /Pages 2 0 R >>");
    objekt(2, `<< /Type /Pages /Kids [${kinder.map((k) => k + " 0 R").join(" ")}] /Count ${seiten.length} >>`);
    seiten.forEach((s, i) => {
      const bild = 3 + i * 3, inhalt = bild + 1, seite = bild + 2;
      objekt(bild, `<< /Type /XObject /Subtype /Image /Width ${s.breite} /Height ${s.hoehe} /ColorSpace /DeviceRGB ` +
        `/BitsPerComponent 8 /Filter /DCTDecode /Length ${s.jpeg.length} >>`, s.jpeg);
      const ops = `q ${zahl(SEITE.breite)} 0 0 ${zahl(SEITE.hoehe)} 0 0 cm /Im0 Do Q`;
      objekt(inhalt, `<< /Length ${ops.length} >>`, ops);
      objekt(seite, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${SEITE.breite} ${SEITE.hoehe}] ` +
        `/Resources << /XObject << /Im0 ${bild} 0 R >> >> /Contents ${inhalt} 0 R >>`);
    });
    const xref = laenge;
    schreibe(`xref\n0 ${objekte.length + 1}\n0000000000 65535 f \n` +
      objekte.map((p) => String(p).padStart(10, "0") + " 00000 n \n").join("") +
      `trailer\n<< /Size ${objekte.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

    const ergebnis = new Uint8Array(laenge);
    let pos = 0;
    for (const t of teile) {
      if (typeof t === "string") for (let i = 0; i < t.length; i++) ergebnis[pos++] = t.charCodeAt(i);
      else { ergebnis.set(t, pos); pos += t.length; }
    }
    return ergebnis;
  }

  const api = { karteAlsPdf, bilderAlsPdf, umbrechen, textbreite };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else global.PdfKarte = api;
})(typeof window !== "undefined" ? window : globalThis);
