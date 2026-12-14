// Ausführen im Ordner fahrlehrer-app: node --test
const test = require("node:test");
const assert = require("node:assert");
const { Karte, BEHERRSCHT } = require("../karte.js");

function neueKarte(start = null) {
  const speicher = { daten: start, laden() { return this.daten; }, speichern(d) { this.daten = JSON.parse(JSON.stringify(d)); } };
  return { karte: new Karte(speicher), speicher };
}

test("Standardkategorien sind vorhanden", () => {
  const { karte } = neueKarte();
  const namen = karte.kategorien.map((k) => k.name);
  for (const n of ["Grundaufgaben", "Kreuzungen & Vorfahrt", "Abbiegen", "Bahnübergänge", "Besonderheiten der Stadt"]) {
    assert.ok(namen.includes(n), n);
  }
  assert.strictEqual(karte.kategorien[0].punkte.length, 4);
});

test("Stufen weiterschalten und wieder laden", () => {
  const { karte, speicher } = neueKarte();
  const s = karte.schuelerHinzufuegen("  Lena  ");
  assert.strictEqual(s.name, "Lena");
  const p = karte.kategorien[0].punkte[0].id;
  for (let i = 0; i < BEHERRSCHT; i++) karte.stufeWeiter(s.id, p);
  const neu = new Karte(speicher);
  assert.strictEqual(neu.stufe(s.id, p), BEHERRSCHT);
  assert.deepStrictEqual(neu.fortschritt(s.id, neu.kategorien[0].id), { fertig: 1, gesamt: 4 });
  karte.stufeWeiter(s.id, p);
  assert.strictEqual(karte.stufe(s.id, p), 0);
});

test("Besonderheit der Stadt gilt für alle Schüler und wird sauber gelöscht", () => {
  const { karte } = neueKarte();
  const a = karte.schuelerHinzufuegen("A");
  const b = karte.schuelerHinzufuegen("B");
  const stadt = karte.kategorien.at(-1).id;
  const p = karte.punktHinzufuegen(stadt, "Kreisel am Bahnhof");
  assert.deepStrictEqual(karte.fortschritt(a.id, stadt), { fertig: 0, gesamt: 1 });
  assert.deepStrictEqual(karte.fortschritt(b.id, stadt), { fertig: 0, gesamt: 1 });
  karte.stufeWeiter(a.id, p.id);
  karte.punktLoeschen(stadt, p.id);
  assert.ok(!(p.id in karte.schuelerById(a.id).stand));
});

test("Kategorie löschen entfernt auch den Stand", () => {
  const { karte } = neueKarte();
  const s = karte.schuelerHinzufuegen("A");
  const kat = karte.kategorien[0];
  karte.stufeWeiter(s.id, kat.punkte[0].id);
  karte.kategorieLoeschen(kat.id);
  assert.deepStrictEqual(karte.schuelerById(s.id).stand, {});
});

test("Export und Import", () => {
  const { karte } = neueKarte();
  karte.schuelerHinzufuegen("A");
  const text = karte.exportieren();
  const { karte: zweite } = neueKarte();
  zweite.importieren(text);
  assert.strictEqual(zweite.schueler[0].name, "A");
  assert.throws(() => zweite.importieren("kein json"), /keine gültige/);
  assert.throws(() => zweite.importieren('{"foo":1}'), /keine Sicherung/);
  assert.strictEqual(zweite.schueler.length, 1); // unverändert nach Fehler
});

test("Kaputte gespeicherte Daten führen zu Standarddaten", () => {
  const { karte } = neueKarte({ kategorien: "kaputt" });
  assert.ok(karte.kategorien.length > 0);
});
