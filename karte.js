/**
 * Datenmodell der Ausbildungsdiagrammkarte – ohne Oberfläche, damit es testbar ist.
 *
 * Gespeichertes Format (Version 2):
 * {
 *   version: 2,
 *   kategorien: [{ id, name, karte: "ausbildung"|"pruefung", art, punkte: [{ id, name, art, ziel? }] }],
 *   schueler:   [{ id, name, angelegt, stand: { <punktId>: Zahl } }]
 * }
 *
 * Es gibt zwei Karten pro Schüler: „Ausbildung“ und „Prüfungsvorbereitung“.
 * Die Kategorien sind die Vorlage des Fahrlehrers und gelten für alle Schüler.
 *
 * Arten von Punkten:
 *   "stufen"  – offen → besprochen → geübt → beherrscht  (Wert 0..3)
 *   "haken"   – offen / erledigt                          (Wert 0..1)
 *   "zaehler" – Anzahl, erledigt ab „ziel“                 (z. B. Sonderfahrten 3 von 5)
 */
(function (global) {
  "use strict";

  const STUFEN = ["offen", "besprochen", "geübt", "beherrscht"];
  const BEHERRSCHT = STUFEN.length - 1;
  const KARTEN = [
    { id: "ausbildung", name: "Ausbildung" },
    { id: "pruefung", name: "Prüfungsvorbereitung" },
  ];

  // [Kategorie, Art der Punkte, Punkte] – ein Punkt ist ein Name oder [Name, Ziel] bei Zählern
  const STANDARD_KATEGORIEN = {
    ausbildung: [
      ["Grundaufgaben", "stufen", [
        "Seitlich einparken am Fahrbahnrand",
        "Einparken in Querparklücke vorwärts",
        "Umkehren / Wenden",
        "Gefahrbremsung",
      ]],
      ["Kreuzungen & Vorfahrt", "stufen", ["Rechts vor links"]],
      ["Abbiegen", "stufen", ["Doppeltes Abbiegen (zwei Fahrstreifen) an der Ampel"]],
      ["Bahnübergänge", "stufen", [
        "Bahnübergang mit Schranke / Lichtzeichen",
        "Bahnübergang ohne Schranke (Andreaskreuz)",
      ]],
      // Leer: hier trägt der Fahrlehrer die Stellen seiner Stadt ein.
      ["Besonderheiten der Stadt", "stufen", []],
    ],
    pruefung: [
      ["Voraussetzungen", "haken", [
        "Sehtest",
        "Erste-Hilfe-Kurs",
        "Antrag bei der Führerscheinstelle",
        "Theorieprüfung bestanden",
      ]],
      ["Sonderfahrten (je 45 Minuten)", "zaehler", [
        ["Überlandfahrt", 5],
        ["Autobahnfahrt", 4],
        ["Fahrt bei Dämmerung / Dunkelheit", 3],
      ]],
      ["Fahraufgaben der Prüfung", "stufen", [
        "Abfahrtkontrolle / Fahrtvorbereitung",
        "Ein- und Ausfahren (Autobahn / Kraftfahrstraße)",
        "Fahrstreifenwechsel",
        "Vorbeifahren und Überholen",
        "Kreuzungen, Einmündungen, Kreisverkehre",
        "Kurven",
        "Annäherung an Fußgängerüberwege und Haltestellen",
      ]],
      ["Fahrkompetenzen", "stufen", [
        "Verkehrsbeobachtung",
        "Fahrzeugpositionierung",
        "Geschwindigkeitsanpassung",
        "Kommunikation mit anderen",
        "Fahrzeugbedienung / umweltbewusste Fahrweise",
      ]],
      ["Prüfungssimulation", "haken", ["Simulierte Prüfungsfahrt bestanden"]],
    ],
  };

  const neueId = () =>
    Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  function standardKategorien(karte) {
    return STANDARD_KATEGORIEN[karte].map(([name, art, punkte]) => ({
      id: neueId(),
      name,
      karte,
      art,
      punkte: punkte.map((p) => Array.isArray(p)
        ? { id: neueId(), name: p[0], art, ziel: p[1] }
        : { id: neueId(), name: p, art }),
    }));
  }

  function standardDaten() {
    return {
      version: 2,
      kategorien: [...standardKategorien("ausbildung"), ...standardKategorien("pruefung")],
      schueler: [],
    };
  }

  /** Prüft Daten grob, damit eine falsche Datei nichts kaputt macht. */
  function gueltig(d) {
    return (
      d && typeof d === "object" &&
      Array.isArray(d.kategorien) && Array.isArray(d.schueler) &&
      d.kategorien.every((k) => k && typeof k.id === "string" && typeof k.name === "string" &&
        Array.isArray(k.punkte) &&
        k.punkte.every((p) => p && typeof p.id === "string" && typeof p.name === "string")) &&
      d.schueler.every((s) => s && typeof s.id === "string" && typeof s.name === "string" &&
        s.stand && typeof s.stand === "object")
    );
  }

  /** Ältere Daten (Version 1, nur Ausbildungskarte) auf den aktuellen Stand bringen. */
  function migrieren(d) {
    if ((d.version || 1) < 2) {
      d.kategorien.forEach((k) => {
        k.karte = k.karte || "ausbildung";
        k.art = k.art || "stufen";
        k.punkte.forEach((p) => { p.art = p.art || "stufen"; });
      });
      if (!d.kategorien.some((k) => k.karte === "pruefung")) {
        d.kategorien.push(...standardKategorien("pruefung"));
      }
      d.version = 2;
    }
    return d;
  }

  class Karte {
    /**
     * @param speicher Objekt mit laden() -> Daten|null und speichern(daten)
     */
    constructor(speicher) {
      this.speicher = speicher;
      const geladen = speicher.laden();
      this.daten = gueltig(geladen) ? migrieren(geladen) : standardDaten();
    }

    speichern() {
      this.speicher.speichern(this.daten);
    }

    // ---------- Kategorien und Punkte ----------

    /** Alle Kategorien, oder nur die einer Karte ("ausbildung" / "pruefung"). */
    kategorien(karte) {
      return karte ? this.daten.kategorien.filter((k) => k.karte === karte) : this.daten.kategorien;
    }

    kategorie(id) { return this.daten.kategorien.find((k) => k.id === id); }

    punkt(id) {
      for (const k of this.daten.kategorien) {
        const p = k.punkte.find((x) => x.id === id);
        if (p) return p;
      }
      return undefined;
    }

    kategorieHinzufuegen(name, karte = "ausbildung", art = "stufen") {
      const k = { id: neueId(), name: name.trim(), karte, art, punkte: [] };
      this.daten.kategorien.push(k);
      this.speichern();
      return k;
    }

    kategorieUmbenennen(id, name) {
      this.kategorie(id).name = name.trim();
      this.speichern();
    }

    kategorieLoeschen(id) {
      const k = this.kategorie(id);
      k.punkte.forEach((p) => this._standEntfernen(p.id));
      this.daten.kategorien = this.daten.kategorien.filter((x) => x.id !== id);
      this.speichern();
    }

    /** Neuer Punkt übernimmt die Art seiner Kategorie; Zähler brauchen ein Ziel. */
    punktHinzufuegen(katId, name, ziel) {
      const kat = this.kategorie(katId);
      const p = { id: neueId(), name: name.trim(), art: kat.art || "stufen" };
      if (p.art === "zaehler") p.ziel = Math.max(1, Math.round(Number(ziel) || 1));
      kat.punkte.push(p);
      this.speichern();
      return p;
    }

    punktUmbenennen(katId, punktId, name) {
      this.kategorie(katId).punkte.find((p) => p.id === punktId).name = name.trim();
      this.speichern();
    }

    /** Ziel eines Zählers ändern (z. B. andere Pflichtstundenzahl). */
    punktZielSetzen(punktId, ziel) {
      this.punkt(punktId).ziel = Math.max(1, Math.round(Number(ziel) || 1));
      this.speichern();
    }

    punktLoeschen(katId, punktId) {
      const k = this.kategorie(katId);
      k.punkte = k.punkte.filter((p) => p.id !== punktId);
      this._standEntfernen(punktId);
      this.speichern();
    }

    _standEntfernen(punktId) {
      this.schueler.forEach((s) => { delete s.stand[punktId]; });
    }

    // ---------- Schüler ----------

    get schueler() { return this.daten.schueler; }

    schuelerById(id) { return this.schueler.find((s) => s.id === id); }

    schuelerHinzufuegen(name) {
      const s = { id: neueId(), name: name.trim(), angelegt: new Date().toISOString(), stand: {} };
      this.schueler.push(s);
      this.speichern();
      return s;
    }

    schuelerUmbenennen(id, name) {
      this.schuelerById(id).name = name.trim();
      this.speichern();
    }

    schuelerLoeschen(id) {
      this.daten.schueler = this.schueler.filter((s) => s.id !== id);
      this.speichern();
    }

    /** Gespeicherter Wert eines Punktes (Stufe, Haken oder Anzahl). */
    stufe(schuelerId, punktId) {
      return this.schuelerById(schuelerId).stand[punktId] || 0;
    }

    _setzen(schuelerId, punktId, wert) {
      const s = this.schuelerById(schuelerId);
      if (wert > 0) s.stand[punktId] = wert; else delete s.stand[punktId];
      this.speichern();
      return wert;
    }

    /**
     * Antippen: Stufen  offen → besprochen → geübt → beherrscht → offen
     *           Haken   offen ↔ erledigt
     *           Zähler  +1
     */
    stufeWeiter(schuelerId, punktId) {
      const art = (this.punkt(punktId) || {}).art || "stufen";
      const alt = this.stufe(schuelerId, punktId);
      const neu = art === "zaehler" ? alt + 1
        : art === "haken" ? (alt ? 0 : 1)
          : (alt + 1) % STUFEN.length;
      return this._setzen(schuelerId, punktId, neu);
    }

    /** Zähler um eins verringern (nicht unter 0). */
    zaehlerMinus(schuelerId, punktId) {
      return this._setzen(schuelerId, punktId, Math.max(0, this.stufe(schuelerId, punktId) - 1));
    }

    erledigt(schuelerId, punktId) {
      const p = this.punkt(punktId);
      const wert = this.stufe(schuelerId, punktId);
      if (!p) return false;
      if (p.art === "zaehler") return wert >= p.ziel;
      if (p.art === "haken") return wert >= 1;
      return wert === BEHERRSCHT;
    }

    /** { fertig, gesamt } für eine Kategorie (katId) oder eine ganze Karte ({ karte }) */
    fortschritt(schuelerId, auswahl) {
      const kats = typeof auswahl === "string" ? [this.kategorie(auswahl)]
        : this.kategorien(auswahl && auswahl.karte);
      const punkte = kats.flatMap((k) => k.punkte);
      const fertig = punkte.filter((p) => this.erledigt(schuelerId, p.id)).length;
      return { fertig, gesamt: punkte.length };
    }

    // ---------- Sicherung ----------

    exportieren() {
      return JSON.stringify(this.daten, null, 2);
    }

    /** Ersetzt alle Daten. Wirft einen Fehler, wenn die Datei nicht passt. Alte Sicherungen werden übernommen. */
    importieren(text) {
      let d;
      try { d = JSON.parse(text); } catch (e) { throw new Error("Die Datei ist keine gültige Sicherung."); }
      if (!gueltig(d)) throw new Error("Die Datei ist keine Sicherung dieser App.");
      this.daten = migrieren(d);
      this.speichern();
    }
  }

  const api = { Karte, STUFEN, BEHERRSCHT, KARTEN, standardDaten, gueltig, migrieren };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else global.Ausbildungskarte = api;
})(typeof window !== "undefined" ? window : globalThis);
