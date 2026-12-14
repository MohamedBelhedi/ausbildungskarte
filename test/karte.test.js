// Ausführen: node --test
const test = require("node:test");
const assert = require("node:assert");
const { Karte, BEHERRSCHT, GRUEN, GELB, ROT } = require("../karte.js");

function neueKarte(start = null) {
  const speicher = { daten: start, laden() { return this.daten; }, speichern(d) { this.daten = JSON.parse(JSON.stringify(d)); } };
  return { karte: new Karte(speicher), speicher };
}

const namen = (karte, k) => karte.kategorien(k).map((x) => x.name);

test("Standardkategorien beider Karten sind vorhanden", () => {
  const { karte } = neueKarte();
  for (const n of ["Grundaufgaben", "Kreuzungen & Vorfahrt", "Abbiegen", "Bahnübergänge", "Besonderheiten der Stadt"]) {
    assert.ok(namen(karte, "ausbildung").includes(n), n);
  }
  for (const n of ["Voraussetzungen", "Sonderfahrten (je 45 Minuten)", "Fahraufgaben der Prüfung", "Fahrkompetenzen", "Prüfungssimulation"]) {
    assert.ok(namen(karte, "pruefung").includes(n), n);
  }
  assert.strictEqual(karte.kategorien("ausbildung")[0].punkte.length, 4);
  const sonder = karte.kategorien("pruefung").find((k) => k.art === "zaehler");
  assert.deepStrictEqual(sonder.punkte.map((p) => p.ziel), [5, 4, 3]);
});

test("Stufen weiterschalten und wieder laden", () => {
  const { karte, speicher } = neueKarte();
  const s = karte.schuelerHinzufuegen("  Lena  ");
  assert.strictEqual(s.name, "Lena");
  const kat = karte.kategorien("ausbildung")[0];
  const p = kat.punkte[0].id;
  for (let i = 0; i < BEHERRSCHT; i++) karte.stufeWeiter(s.id, p);
  const neu = new Karte(speicher);
  assert.strictEqual(neu.stufe(s.id, p), BEHERRSCHT);
  assert.deepStrictEqual(neu.fortschritt(s.id, kat.id), { fertig: 1, gesamt: 4 });
  karte.stufeWeiter(s.id, p);
  assert.strictEqual(karte.stufe(s.id, p), 0);
});

test("Haken: umschalten zwischen offen und erledigt", () => {
  const { karte } = neueKarte();
  const s = karte.schuelerHinzufuegen("A");
  const sehtest = karte.kategorien("pruefung")[0].punkte[0];
  assert.strictEqual(sehtest.art, "haken");
  karte.stufeWeiter(s.id, sehtest.id);
  assert.ok(karte.erledigt(s.id, sehtest.id));
  karte.stufeWeiter(s.id, sehtest.id);
  assert.ok(!karte.erledigt(s.id, sehtest.id));
});

test("Zähler: Sonderfahrten hoch- und runterzählen", () => {
  const { karte } = neueKarte();
  const s = karte.schuelerHinzufuegen("A");
  const autobahn = karte.kategorien("pruefung").find((k) => k.art === "zaehler").punkte[1];
  for (let i = 0; i < 3; i++) karte.stufeWeiter(s.id, autobahn.id);
  assert.strictEqual(karte.stufe(s.id, autobahn.id), 3);
  assert.ok(!karte.erledigt(s.id, autobahn.id));
  karte.stufeWeiter(s.id, autobahn.id);
  assert.ok(karte.erledigt(s.id, autobahn.id)); // 4 von 4
  for (let i = 0; i < 6; i++) karte.zaehlerMinus(s.id, autobahn.id);
  assert.strictEqual(karte.stufe(s.id, autobahn.id), 0); // nicht unter 0
  karte.punktZielSetzen(autobahn.id, 2);
  karte.stufeWeiter(s.id, autobahn.id); karte.stufeWeiter(s.id, autobahn.id);
  assert.ok(karte.erledigt(s.id, autobahn.id));
});

test("Fortschritt getrennt nach Karte", () => {
  const { karte } = neueKarte();
  const s = karte.schuelerHinzufuegen("A");
  const a = karte.fortschritt(s.id, { karte: "ausbildung" });
  const p = karte.fortschritt(s.id, { karte: "pruefung" });
  assert.strictEqual(a.gesamt, 4 + 1 + 1 + 2);
  assert.strictEqual(p.gesamt, 4 + 3 + 7 + 5 + 1);
  // Alle Prüfungspunkte erledigen → prüfungsreif
  assert.ok(!karte.pruefungsreif(s.id));
  for (const k of karte.kategorien("pruefung")) {
    for (const pt of k.punkte) {
      if (pt.art === "ampel") { karte.ampelSetzen(s.id, pt.id, GRUEN); continue; }
      const n = pt.art === "zaehler" ? pt.ziel : 1;
      for (let i = 0; i < n; i++) karte.stufeWeiter(s.id, pt.id);
    }
  }
  const fertig = karte.fortschritt(s.id, { karte: "pruefung" });
  assert.strictEqual(fertig.fertig, fertig.gesamt);
  assert.ok(karte.pruefungsreif(s.id));
  assert.strictEqual(karte.fortschritt(s.id, { karte: "ausbildung" }).fertig, 0);
});

test("Neue Punkte übernehmen die Art der Kategorie", () => {
  const { karte } = neueKarte();
  const sonder = karte.kategorien("pruefung").find((k) => k.art === "zaehler");
  const p = karte.punktHinzufuegen(sonder.id, "Nachtfahrt Autobahn", 2);
  assert.strictEqual(p.art, "zaehler");
  assert.strictEqual(p.ziel, 2);
  const neu = karte.kategorieHinzufuegen("Prüfungsstrecke", "pruefung");
  assert.strictEqual(karte.punktHinzufuegen(neu.id, "Strecke Nord").art, "ampel");
  const ausb = karte.kategorieHinzufuegen("Autobahn", "ausbildung");
  assert.strictEqual(karte.punktHinzufuegen(ausb.id, "Auffahren").art, "stufen");
  assert.ok(namen(karte, "pruefung").includes("Prüfungsstrecke"));
  assert.ok(!namen(karte, "ausbildung").includes("Prüfungsstrecke"));
});

test("Besonderheit der Stadt gilt für alle Schüler und wird sauber gelöscht", () => {
  const { karte } = neueKarte();
  const a = karte.schuelerHinzufuegen("A");
  const b = karte.schuelerHinzufuegen("B");
  const stadt = karte.kategorien("ausbildung").at(-1).id;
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
  const kat = karte.kategorien("ausbildung")[0];
  karte.stufeWeiter(s.id, kat.punkte[0].id);
  karte.kategorieLoeschen(kat.id);
  assert.deepStrictEqual(karte.schuelerById(s.id).stand, {});
});

// Daten im Format der ersten Version (vor der Prüfungskarte)
const ALTE_DATEN = {
  version: 1,
  kategorien: [{ id: "k1", name: "Grundaufgaben", punkte: [{ id: "p1", name: "Gefahrbremsung" }] },
    { id: "k2", name: "Besonderheiten der Stadt", punkte: [{ id: "p2", name: "Kreisel Nord" }] }],
  schueler: [{ id: "s1", name: "Alt", stand: { p1: 3, p2: 1 } }],
};

test("Alte Daten werden übernommen und um die Prüfungskarte ergänzt", () => {
  const { karte, speicher } = neueKarte(JSON.parse(JSON.stringify(ALTE_DATEN)));
  assert.strictEqual(karte.daten.version, 3);
  assert.ok(karte.kategorien("pruefung").some((k) => k.art === "ampel"));
  assert.deepStrictEqual(namen(karte, "ausbildung"), ["Grundaufgaben", "Besonderheiten der Stadt"]);
  assert.ok(karte.kategorien("pruefung").length >= 5);
  assert.strictEqual(karte.stufe("s1", "p1"), 3);
  assert.ok(karte.erledigt("s1", "p1"));
  assert.deepStrictEqual(karte.fortschritt("s1", { karte: "ausbildung" }), { fertig: 1, gesamt: 2 });
  // Nochmal laden: Prüfungskarte nicht doppelt
  karte.speichern();
  const zweite = new Karte(speicher);
  assert.strictEqual(zweite.kategorien("pruefung").length, karte.kategorien("pruefung").length);
});

test("Export und Import, auch alter Sicherungen", () => {
  const { karte } = neueKarte();
  karte.schuelerHinzufuegen("A");
  const { karte: zweite } = neueKarte();
  zweite.importieren(karte.exportieren());
  assert.strictEqual(zweite.schueler[0].name, "A");
  zweite.importieren(JSON.stringify(ALTE_DATEN));
  assert.strictEqual(zweite.schueler[0].name, "Alt");
  assert.ok(zweite.kategorien("pruefung").length >= 5);
  assert.throws(() => zweite.importieren("kein json"), /keine gültige/);
  assert.throws(() => zweite.importieren('{"foo":1}'), /keine Sicherung/);
  assert.strictEqual(zweite.schueler[0].name, "Alt"); // unverändert nach Fehler
});

test("Kaputte gespeicherte Daten führen zu Standarddaten", () => {
  const { karte } = neueKarte({ kategorien: "kaputt" });
  assert.ok(karte.kategorien().length > 0);
});

test("Ampel: Fehler zählen und Ergebnis berechnen", () => {
  const { karte } = neueKarte();
  const s = karte.schuelerHinzufuegen("A");
  const ampel = karte.kategorien("pruefung").flatMap((k) => k.punkte).filter((p) => p.art === "ampel");
  assert.strictEqual(ampel.length, 12);
  let e = karte.pruefungsErgebnis(s.id);
  assert.strictEqual(e.status, "offen");
  assert.strictEqual(e.grenze, 4);

  ampel.forEach((p) => karte.ampelSetzen(s.id, p.id, GRUEN));
  assert.strictEqual(karte.pruefungsErgebnis(s.id).status, "bestanden");

  // 3 leichte Fehler: noch bestanden, der 4. kippt es
  for (const p of ampel.slice(0, 3)) karte.ampelSetzen(s.id, p.id, GELB);
  e = karte.pruefungsErgebnis(s.id);
  assert.deepStrictEqual([e.status, e.leicht, e.ohneFehler], ["bestanden", 3, 9]);
  karte.ampelSetzen(s.id, ampel[3].id, GELB);
  assert.strictEqual(karte.pruefungsErgebnis(s.id).status, "nicht_bestanden");

  // Grenze ändern
  karte.fehlerGrenzeSetzen(6);
  assert.strictEqual(karte.pruefungsErgebnis(s.id).status, "bestanden");

  // Ein schwerer Fehler: sofort nicht bestanden
  karte.ampelSetzen(s.id, ampel[5].id, ROT);
  e = karte.pruefungsErgebnis(s.id);
  assert.deepStrictEqual([e.status, e.schwer], ["nicht_bestanden", 1]);

  // Gleiche Farbe nochmal tippen = Bewertung entfernen
  karte.ampelSetzen(s.id, ampel[5].id, ROT);
  assert.strictEqual(karte.stufe(s.id, ampel[5].id), 0);
  assert.strictEqual(karte.pruefungsErgebnis(s.id).status, "offen");

  // Neue Simulation: Bewertungen weg, Voraussetzungen bleiben
  const sehtest = karte.kategorien("pruefung")[0].punkte[0];
  karte.stufeWeiter(s.id, sehtest.id);
  karte.bewertungZuruecksetzen(s.id);
  assert.strictEqual(karte.pruefungsErgebnis(s.id).offen, 12);
  assert.ok(karte.erledigt(s.id, sehtest.id));
});

test("Daten der Version 2: Prüfungs-Stufen werden zur Ampel", () => {
  const { karte: v2 } = neueKarte();
  v2.daten.version = 2;
  delete v2.daten.einstellungen;
  const pr = v2.daten.kategorien.filter((k) => k.karte === "pruefung" && k.art === "ampel");
  pr.forEach((k) => { k.art = "stufen"; k.punkte.forEach((p) => { p.art = "stufen"; }); });
  const s = v2.schuelerHinzufuegen("Zadoo");
  const [p1, p2, p3] = pr[0].punkte;
  Object.assign(s.stand, { [p1.id]: 3, [p2.id]: 2, [p3.id]: 1 }); // beherrscht, geübt, besprochen
  const ausb = v2.kategorien("ausbildung")[0].punkte[0];
  s.stand[ausb.id] = 2;

  const { karte } = neueKarte(JSON.parse(JSON.stringify(v2.daten)));
  assert.strictEqual(karte.daten.version, 3);
  assert.strictEqual(karte.fehlerGrenze, 4);
  assert.strictEqual(karte.punkt(p1.id).art, "ampel");
  assert.strictEqual(karte.stufe(s.id, p1.id), GRUEN);
  assert.strictEqual(karte.stufe(s.id, p2.id), GELB);
  assert.strictEqual(karte.stufe(s.id, p3.id), 0);
  assert.strictEqual(karte.stufe(s.id, ausb.id), 2); // Ausbildungskarte unverändert
  assert.strictEqual(karte.punkt(ausb.id).art, "stufen");
});
