/**
 * Datenmodell der Ausbildungsdiagrammkarte – ohne Oberfläche, damit es testbar ist.
 *
 * Gespeichertes Format:
 * {
 *   version: 1,
 *   kategorien: [{ id, name, punkte: [{ id, name }] }],
 *   schueler:   [{ id, name, angelegt, stand: { <punktId>: 1..3 } }]
 * }
 *
 * Die Kategorien sind die Vorlage des Fahrlehrers und gelten für alle Schüler:
 * eine Besonderheit der Stadt muss nur einmal eingetragen werden.
 */
(function (global) {
  "use strict";

  const STUFEN = ["offen", "besprochen", "geübt", "beherrscht"];
  const BEHERRSCHT = STUFEN.length - 1;

  const STANDARD_KATEGORIEN = [
    ["Grundaufgaben", [
      "Seitlich einparken am Fahrbahnrand",
      "Einparken in Querparklücke vorwärts",
      "Umkehren / Wenden",
      "Gefahrbremsung",
    ]],
    ["Kreuzungen & Vorfahrt", ["Rechts vor links"]],
    ["Abbiegen", ["Doppeltes Abbiegen (zwei Fahrstreifen) an der Ampel"]],
    ["Bahnübergänge", [
      "Bahnübergang mit Schranke / Lichtzeichen",
      "Bahnübergang ohne Schranke (Andreaskreuz)",
    ]],
    // Leer: hier trägt der Fahrlehrer die Stellen seiner Stadt ein.
    ["Besonderheiten der Stadt", []],
  ];

  const neueId = () =>
    Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  function standardDaten() {
    return {
      version: 1,
      kategorien: STANDARD_KATEGORIEN.map(([name, punkte]) => ({
        id: neueId(),
        name,
        punkte: punkte.map((p) => ({ id: neueId(), name: p })),
      })),
      schueler: [],
    };
  }

  /** Prüft importierte Daten grob, damit eine falsche Datei nichts kaputt macht. */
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

  class Karte {
    /**
     * @param speicher Objekt mit laden() -> Daten|null und speichern(daten)
     */
    constructor(speicher) {
      this.speicher = speicher;
      const geladen = speicher.laden();
      this.daten = gueltig(geladen) ? geladen : standardDaten();
    }

    speichern() {
      this.speicher.speichern(this.daten);
    }

    // ---------- Kategorien und Punkte ----------

    get kategorien() { return this.daten.kategorien; }

    kategorie(id) { return this.kategorien.find((k) => k.id === id); }

    kategorieHinzufuegen(name) {
      const k = { id: neueId(), name: name.trim(), punkte: [] };
      this.kategorien.push(k);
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
      this.daten.kategorien = this.kategorien.filter((x) => x.id !== id);
      this.speichern();
    }

    punktHinzufuegen(katId, name) {
      const p = { id: neueId(), name: name.trim() };
      this.kategorie(katId).punkte.push(p);
      this.speichern();
      return p;
    }

    punktUmbenennen(katId, punktId, name) {
      this.kategorie(katId).punkte.find((p) => p.id === punktId).name = name.trim();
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

    stufe(schuelerId, punktId) {
      return this.schuelerById(schuelerId).stand[punktId] || 0;
    }

    /** offen → besprochen → geübt → beherrscht → offen */
    stufeWeiter(schuelerId, punktId) {
      const s = this.schuelerById(schuelerId);
      const neu = ((s.stand[punktId] || 0) + 1) % STUFEN.length;
      if (neu) s.stand[punktId] = neu; else delete s.stand[punktId];
      this.speichern();
      return neu;
    }

    /** { fertig, gesamt } für eine Kategorie oder die ganze Karte */
    fortschritt(schuelerId, katId) {
      const kats = katId ? [this.kategorie(katId)] : this.kategorien;
      const punkte = kats.flatMap((k) => k.punkte);
      const fertig = punkte.filter((p) => this.stufe(schuelerId, p.id) === BEHERRSCHT).length;
      return { fertig, gesamt: punkte.length };
    }

    // ---------- Sicherung ----------

    exportieren() {
      return JSON.stringify(this.daten, null, 2);
    }

    /** Ersetzt alle Daten. Wirft einen Fehler, wenn die Datei nicht passt. */
    importieren(text) {
      let d;
      try { d = JSON.parse(text); } catch (e) { throw new Error("Die Datei ist keine gültige Sicherung."); }
      if (!gueltig(d)) throw new Error("Die Datei ist keine Sicherung dieser App.");
      this.daten = d;
      this.speichern();
    }
  }

  const api = { Karte, STUFEN, BEHERRSCHT, standardDaten, gueltig };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else global.Ausbildungskarte = api;
})(typeof window !== "undefined" ? window : globalThis);
