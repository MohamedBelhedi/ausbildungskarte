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
  assert.strictEqual(a.gesamt, 4 + 7 + 1 + 1 + 2 + 5 + 7 + 7);
  assert.strictEqual(p.gesamt, 4 + 3 + 4 + 7 + 5 + 1);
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
  assert.strictEqual(karte.daten.version, 5);
  assert.ok(karte.kategorien("pruefung").some((k) => k.art === "ampel"));
  // Neue Kategorien an passender Stelle ergänzt, eigene bleiben
  assert.deepStrictEqual(namen(karte, "ausbildung"), ["Grundaufgaben", "Verkehrsbeobachtung", "Sonderfahrt Überland",
    "Sonderfahrt Autobahn", "Sonderfahrt Dämmerung / Dunkelheit", "Besonderheiten der Stadt"]);
  assert.ok(karte.kategorien("pruefung").length >= 5);
  assert.strictEqual(karte.stufe("s1", "p1"), 3);
  assert.ok(karte.erledigt("s1", "p1"));
  assert.deepStrictEqual(karte.fortschritt("s1", { karte: "ausbildung" }), { fertig: 1, gesamt: 2 + 7 + 5 + 7 + 7 });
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
  assert.strictEqual(ampel.length, 16);
  let e = karte.pruefungsErgebnis(s.id);
  assert.strictEqual(e.status, "offen");
  assert.strictEqual(e.grenze, 4);

  ampel.forEach((p) => karte.ampelSetzen(s.id, p.id, GRUEN));
  assert.strictEqual(karte.pruefungsErgebnis(s.id).status, "bestanden");

  // 3 leichte Fehler: noch bestanden, der 4. kippt es
  for (const p of ampel.slice(0, 3)) karte.ampelSetzen(s.id, p.id, GELB);
  e = karte.pruefungsErgebnis(s.id);
  assert.deepStrictEqual([e.status, e.leicht, e.ohneFehler], ["bestanden", 3, 13]);
  karte.ampelSetzen(s.id, ampel[3].id, GELB);
  assert.strictEqual(karte.pruefungsErgebnis(s.id).status, "nicht_bestanden");

  // Grenze ändern
  karte.fehlerGrenzeSetzen(6);
  assert.strictEqual(karte.pruefungsErgebnis(s.id).status, "bestanden");

  // Ein schwerer Fehler: sofort nicht bestanden
  karte.ampelSetzen(s.id, ampel[5].id, ROT);
  e = karte.pruefungsErgebnis(s.id);
  assert.deepStrictEqual([e.status, e.schwer], ["nicht_bestanden", 1]);

  // Gleiche Farbe nochmal tippen = Bewertung entfernen; nicht geprüfte Punkte zählen nicht mit
  karte.ampelSetzen(s.id, ampel[5].id, ROT);
  assert.strictEqual(karte.stufe(s.id, ampel[5].id), 0);
  e = karte.pruefungsErgebnis(s.id);
  assert.deepStrictEqual([e.status, e.offen], ["bestanden", 1]);

  // Neue Simulation: leere Bewertung, die alte bleibt gespeichert, Voraussetzungen bleiben
  const sehtest = karte.kategorien("pruefung")[0].punkte[0];
  karte.stufeWeiter(s.id, sehtest.id);
  const alt = karte.simulationHeute(s.id);
  karte.neueSimulation(s.id);
  assert.deepStrictEqual([karte.pruefungsErgebnis(s.id).offen, karte.pruefungsErgebnis(s.id).status], [16, "offen"]);
  assert.strictEqual(karte.pruefungsErgebnis(s.id, alt.id).status, "bestanden");
  assert.strictEqual(karte.simulationen(s.id).length, 2);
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
  assert.strictEqual(karte.daten.version, 5);
  assert.strictEqual(karte.fehlerGrenze, 4);
  assert.strictEqual(karte.punkt(p1.id).art, "ampel");
  // Alte Bewertungen: frühere Simulation ohne Datum – die Karte von heute ist leer
  assert.strictEqual(karte.stufe(s.id, p1.id), 0);
  const [alt] = karte.simulationen(s.id);
  assert.strictEqual(alt.ohneDatum, true);
  assert.strictEqual(karte.pruefungsErgebnis(s.id, alt.id).datum, null);
  assert.strictEqual(karte.stufe(s.id, p1.id, alt.id), GRUEN);
  assert.strictEqual(karte.stufe(s.id, p2.id, alt.id), GELB);
  assert.strictEqual(karte.stufe(s.id, p3.id, alt.id), 0);
  assert.strictEqual(karte.stufe(s.id, ausb.id), 2); // Ausbildungskarte unverändert
  assert.strictEqual(karte.punkt(ausb.id).art, "stufen");
});

test("Nicht gefahrene Punkte verhindern das Bestehen nicht", () => {
  const { karte } = neueKarte();
  const s = karte.schuelerHinzufuegen("A");
  const fahraufgaben = karte.kategorien("pruefung").find((k) => k.name === "Fahraufgaben der Prüfung").punkte;
  // Nur zwei Punkte gefahren, beide OK; Rest nicht geprüft
  karte.ampelSetzen(s.id, fahraufgaben[0].id, GRUEN);
  karte.ampelSetzen(s.id, fahraufgaben[2].id, GRUEN);
  const e = karte.pruefungsErgebnis(s.id);
  assert.strictEqual(e.status, "bestanden");
  assert.strictEqual(e.offen, 14);
});

test("Vorfahrt & Lichtzeichen: ein Rot = durchgefallen", () => {
  const { karte } = neueKarte();
  const kat = karte.kategorien("pruefung").find((k) => k.name === "Vorfahrt & Lichtzeichen");
  assert.strictEqual(kat.art, "ampel");
  assert.ok(kat.hinweis.includes("nicht bestanden"));
  assert.deepStrictEqual(kat.punkte.map((p) => p.name), ["Stoppschild (Halt! Vorfahrt gewähren)", "Rechts vor links",
    "Vorfahrt gewähren / Vorfahrtstraße", "Rote Ampel"]);
  for (const punkt of kat.punkte) {
    const s = karte.schuelerHinzufuegen("A");
    // alles andere fehlerfrei …
    karte.kategorien("pruefung").flatMap((k) => k.punkte).filter((p) => p.art === "ampel")
      .forEach((p) => karte.ampelSetzen(s.id, p.id, GRUEN));
    assert.strictEqual(karte.pruefungsErgebnis(s.id).status, "bestanden");
    // … ein Rot in Vorfahrt & Lichtzeichen → durchgefallen
    karte.ampelSetzen(s.id, punkt.id, ROT);
    assert.strictEqual(karte.pruefungsErgebnis(s.id).status, "nicht_bestanden", punkt.name);
    assert.ok(!karte.pruefungsreif(s.id));
  }
});

test("Ausbildungskarte: Verkehrsbeobachtung und Sonderfahrten mit Inhalten", () => {
  const { karte } = neueKarte();
  const punkte = (n) => karte.kategorien("ausbildung").find((k) => k.name === n).punkte.map((p) => p.name).join(" | ");
  assert.match(punkte("Verkehrsbeobachtung"), /Spiegel.*Blinker.*Schulterblick/);
  assert.match(punkte("Sonderfahrt Überland"), /Geschwindigkeitsanpassung.*Abstand/);
  assert.match(punkte("Sonderfahrt Autobahn"), /Einfädeln.*Geschwindigkeitsanpassung.*Abstand.*Überholen.*Ausfädeln/);
  assert.match(punkte("Sonderfahrt Dämmerung / Dunkelheit"), /Standlicht.*Abblendlicht.*Fernlicht.*Warnblinklicht/);
  for (const k of karte.kategorien("ausbildung")) assert.strictEqual(k.art, "stufen");
});

test("Version 3 → 5: neue Kategorien ergänzt, nichts doppelt, Daten bleiben", () => {
  const { karte: v3 } = neueKarte();
  // Zustand wie Version 3 herstellen
  const neu = ["Verkehrsbeobachtung", "Sonderfahrt Überland", "Sonderfahrt Autobahn", "Sonderfahrt Dämmerung / Dunkelheit", "Vorfahrt & Lichtzeichen"];
  v3.daten.kategorien = v3.daten.kategorien.filter((k) => !neu.includes(k.name));
  v3.daten.version = 3;
  const s = v3.schuelerHinzufuegen("Zadoo");
  const stadt = v3.kategorien("ausbildung").find((k) => k.name === "Besonderheiten der Stadt");
  const eigen = v3.punktHinzufuegen(stadt.id, "Rechts vor links Päpinghausen");
  v3.stufeWeiter(s.id, eigen.id);
  const fa = v3.kategorien("pruefung").find((k) => k.name === "Fahraufgaben der Prüfung").punkte[0];
  v3.ampelSetzen(s.id, fa.id, GELB);

  const { karte, speicher } = neueKarte(JSON.parse(JSON.stringify(v3.daten)));
  assert.strictEqual(karte.daten.version, 5);
  assert.deepStrictEqual(namen(karte, "ausbildung"), ["Grundaufgaben", "Verkehrsbeobachtung", "Kreuzungen & Vorfahrt",
    "Abbiegen", "Bahnübergänge", "Sonderfahrt Überland", "Sonderfahrt Autobahn", "Sonderfahrt Dämmerung / Dunkelheit",
    "Besonderheiten der Stadt"]);
  assert.deepStrictEqual(namen(karte, "pruefung"), ["Voraussetzungen", "Sonderfahrten (je 45 Minuten)",
    "Vorfahrt & Lichtzeichen", "Fahraufgaben der Prüfung", "Fahrkompetenzen", "Prüfungssimulation"]);
  assert.strictEqual(karte.stufe(s.id, eigen.id), 1);
  assert.strictEqual(karte.stufe(s.id, fa.id), GELB);
  // Erneut laden: nichts doppelt
  karte.speichern();
  assert.strictEqual(new Karte(speicher).kategorien().length, karte.kategorien().length);
});

test("Prüfungssimulationen: jeden Tag eine neue mit aktuellem Datum, alte bleiben", () => {
  const { karte, speicher } = neueKarte();
  let jetzt = new Date(2026, 11, 14, 16, 30);
  karte.jetzt = () => jetzt;
  const s = karte.schuelerHinzufuegen("Zadoo", "2026-10-01");
  assert.strictEqual(s.beginn, "2026-10-01");
  const ampel = karte.kategorien("pruefung").flatMap((k) => k.punkte).filter((p) => p.art === "ampel");
  const reifMachen = () => karte.kategorien("pruefung").flatMap((k) => k.punkte).filter((p) => p.art !== "ampel")
    .forEach((p) => { while (!karte.erledigt(s.id, p.id)) karte.stufeWeiter(s.id, p.id); });
  reifMachen();

  // Gestern: noch keine Simulation – erstes Antippen legt sie mit Datum an
  assert.strictEqual(karte.simulationHeute(s.id), null);
  karte.ampelSetzen(s.id, ampel[0].id, ROT);
  const gestern = karte.simulationHeute(s.id);
  assert.strictEqual(new Date(gestern.datum).getDate(), 14);
  assert.strictEqual(karte.pruefungsErgebnis(s.id).status, "nicht_bestanden");
  assert.strictEqual(karte.pruefungsreif(s.id), false);

  // Heute: Karte ist leer, gestern bleibt gespeichert und zählt noch für „prüfungsreif“
  jetzt = new Date(2026, 11, 15, 9, 0);
  assert.strictEqual(karte.simulationHeute(s.id), null);
  assert.strictEqual(karte.stufe(s.id, ampel[0].id), 0);
  assert.strictEqual(karte.pruefungsErgebnis(s.id).status, "offen");
  assert.strictEqual(karte.stufe(s.id, ampel[0].id, gestern.id), ROT);
  assert.strictEqual(karte.pruefungsreif(s.id), false);
  karte.ampelSetzen(s.id, ampel[0].id, ROT); // nochmal Rot heute: neue Simulation, nicht Abwahl von gestern
  assert.strictEqual(karte.stufe(s.id, ampel[0].id), ROT);
  karte.ampelSetzen(s.id, ampel[0].id, GRUEN);
  karte.ampelSetzen(s.id, ampel[1].id, GRUEN);
  const heute = karte.simulationHeute(s.id);
  assert.notStrictEqual(heute.id, gestern.id);
  assert.strictEqual(new Date(heute.datum).getDate(), 15);
  assert.deepStrictEqual(karte.simulationen(s.id).map((x) => x.id), [heute.id, gestern.id]);
  assert.strictEqual(karte.pruefungsErgebnis(s.id, gestern.id).status, "nicht_bestanden");
  assert.strictEqual(karte.pruefungsErgebnis(s.id).status, "bestanden");
  assert.strictEqual(karte.pruefungsreif(s.id), true);

  // Zweite Simulation am selben Tag; leer zählt nicht für „prüfungsreif“
  karte.neueSimulation(s.id);
  assert.strictEqual(karte.simulationen(s.id).length, 3);
  assert.strictEqual(karte.pruefungsErgebnis(s.id).status, "offen");
  assert.strictEqual(karte.pruefungsreif(s.id), true);

  // Löschen einer alten Simulation; nach Neuladen alles noch da
  karte.simulationLoeschen(s.id, gestern.id);
  const neu = new Karte(speicher);
  assert.strictEqual(neu.simulationen(s.id).length, 2);
  assert.strictEqual(neu.pruefungsErgebnis(s.id, heute.id).ohneFehler, 2);
});

test("Ausbildungsbeginn: vom Fahrlehrer einstellbar, alte Daten bekommen das Anlagedatum", () => {
  const { karte } = neueKarte();
  karte.jetzt = () => new Date(2026, 11, 15, 10, 0);
  const s = karte.schuelerHinzufuegen("A");
  assert.strictEqual(s.beginn, "2026-12-15");
  karte.beginnSetzen(s.id, "2026-09-03");
  assert.strictEqual(karte.schuelerById(s.id).beginn, "2026-09-03");
  assert.throws(() => karte.beginnSetzen(s.id, "3.9.2026"), /Ungültiges Datum/);

  const alt = JSON.parse(JSON.stringify(karte.daten));
  alt.version = 4;
  delete alt.schueler[0].beginn;
  delete alt.schueler[0].simulationen;
  alt.schueler[0].angelegt = new Date(2026, 7, 20, 12).toISOString();
  const { karte: k2 } = neueKarte(alt);
  assert.strictEqual(k2.schueler[0].beginn, "2026-08-20");
  assert.deepStrictEqual(k2.schueler[0].simulationen, []);
});

test("Datum einer Simulation nachträglich ändern", () => {
  const { karte } = neueKarte();
  let jetzt = new Date(2026, 11, 15, 10, 0);
  karte.jetzt = () => jetzt;
  const s = karte.schuelerHinzufuegen("A");
  const p = karte.kategorien("pruefung").flatMap((k) => k.punkte).find((x) => x.art === "ampel");
  karte.ampelSetzen(s.id, p.id, ROT);
  const sim = karte.simulationHeute(s.id);
  // Eigentlich gestern gefahren → Karte von heute ist wieder leer, Uhrzeit bleibt
  karte.simulationDatumSetzen(s.id, sim.id, "2026-12-14");
  assert.strictEqual(karte.simulationHeute(s.id), null);
  assert.strictEqual(karte.stufe(s.id, p.id), 0);
  const d = new Date(karte.simulation(s.id, sim.id).datum);
  assert.deepStrictEqual([d.getDate(), d.getHours()], [14, 10]);
  assert.throws(() => karte.simulationDatumSetzen(s.id, sim.id, "2026-12-16"), /Zukunft/);
  // Heute neu bewerten, dann eine ältere davor einsortieren
  karte.ampelSetzen(s.id, p.id, GRUEN);
  const heute = karte.simulationHeute(s.id);
  karte.simulationDatumSetzen(s.id, sim.id, "2026-12-01");
  assert.strictEqual(karte.simulationHeute(s.id).id, heute.id);
  assert.deepStrictEqual(karte.simulationen(s.id).map((x) => x.id), [heute.id, sim.id]);
});

test("Eigene Kategorie in die andere Karte kopieren", () => {
  const { karte } = neueKarte();
  const porta = karte.kategorieHinzufuegen("Porta", "pruefung");
  ["Hausberge strecken", "Barkhausen", "Tunnel"].forEach((n) => karte.punktHinzufuegen(porta.id, n));
  const s = karte.schuelerHinzufuegen("Gomez");
  karte.ampelSetzen(s.id, porta.punkte[0].id, GRUEN);

  const { kategorie, neu } = karte.kategorieKopieren(porta.id, "ausbildung");
  assert.strictEqual(neu, 3);
  assert.deepStrictEqual([kategorie.karte, kategorie.art, kategorie.name], ["ausbildung", "stufen", "Porta"]);
  assert.deepStrictEqual(kategorie.punkte.map((p) => [p.name, p.art]),
    [["Hausberge strecken", "stufen"], ["Barkhausen", "stufen"], ["Tunnel", "stufen"]]);
  assert.strictEqual(karte.stufe(s.id, kategorie.punkte[0].id), 0); // Stand wird nicht übernommen
  assert.strictEqual(karte.stufe(s.id, porta.punkte[0].id), GRUEN); // Original unverändert

  // Erneut kopieren: nichts doppelt, nur neue Punkte ergänzt
  karte.punktHinzufuegen(porta.id, "Neesen");
  const zweit = karte.kategorieKopieren(porta.id, "ausbildung");
  assert.strictEqual(zweit.neu, 1);
  assert.strictEqual(karte.kategorien("ausbildung").filter((k) => k.name === "Porta").length, 1);
  assert.strictEqual(zweit.kategorie.punkte.length, 4);

  // Zurück in die Prüfungskarte: wird Ampel, nichts doppelt
  const ausb = karte.kategorieHinzufuegen("Minden Besonderheiten", "ausbildung");
  karte.punktHinzufuegen(ausb.id, "Weserbrücke geradeaus");
  const pr = karte.kategorieKopieren(ausb.id, "pruefung");
  assert.deepStrictEqual([pr.kategorie.art, pr.kategorie.punkte[0].art], ["ampel", "ampel"]);
  assert.throws(() => karte.kategorieKopieren(ausb.id, "ausbildung"), /Zielkarte/);
});

test("Praktische Prüfung: eigene Karte mit allen Punkten, alte bleiben", () => {
  const { karte, speicher } = neueKarte();
  const porta = karte.kategorieHinzufuegen("Porta", "pruefung");
  ["Hausberge strecken", "Tunnel"].forEach((n) => karte.punktHinzufuegen(porta.id, n));
  karte.kategorieHinzufuegen("Leer", "pruefung"); // ohne Punkte – wird nicht übernommen
  const s = karte.schuelerHinzufuegen("Gomez");
  karte.ampelSetzen(s.id, porta.punkte[0].id, ROT); // Simulation – zählt nicht für die Prüfung

  const p1 = karte.pruefungAnlegen(s.id, "2026-12-16");
  const namen = p1.kategorien.map((k) => k.name);
  assert.deepStrictEqual(namen, ["Vorfahrt & Lichtzeichen", "Fahraufgaben der Prüfung", "Fahrkompetenzen", "Porta"]);
  assert.deepStrictEqual(p1.kategorien[3].punkte.map((x) => x.name), ["Hausberge strecken", "Tunnel"]);
  assert.ok(p1.kategorien[0].hinweis.includes("nicht bestanden"));
  let e = karte.pruefungAuswertung(s.id, p1.id);
  assert.deepStrictEqual([e.status, e.gesamt, e.versuch, e.schwer], ["offen", 18, 1, 0]);

  karte.pruefungBewerten(s.id, p1.id, porta.punkte[1].id, GRUEN);
  assert.strictEqual(karte.pruefungAuswertung(s.id, p1.id).status, "bestanden");
  karte.pruefungBewerten(s.id, p1.id, porta.punkte[0].id, ROT);
  e = karte.pruefungAuswertung(s.id, p1.id);
  assert.deepStrictEqual([e.status, e.berechnet, e.vomPruefer], ["nicht_bestanden", "nicht_bestanden", false]);
  karte.pruefungErgebnisSetzen(s.id, p1.id, "bestanden");
  assert.deepStrictEqual([karte.pruefungAuswertung(s.id, p1.id).status, karte.pruefungAuswertung(s.id, p1.id).vomPruefer], ["bestanden", true]);
  karte.pruefungErgebnisSetzen(s.id, p1.id, "nicht_bestanden");
  assert.strictEqual(karte.fuehrerscheinBestanden(s.id), false);

  // Vorlage ändern: angelegte Prüfung bleibt wie sie ist
  karte.punktHinzufuegen(porta.id, "Neesen");
  karte.punktUmbenennen(porta.id, porta.punkte[0].id, "Hausberge");
  assert.strictEqual(karte.pruefungById(s.id, p1.id).kategorien[3].punkte.length, 2);
  assert.strictEqual(karte.pruefungById(s.id, p1.id).kategorien[3].punkte[0].name, "Hausberge strecken");

  // Wiederholung: zweite Karte, neue Punkte drin, erste bleibt
  const p2 = karte.pruefungAnlegen(s.id, "2027-01-20");
  assert.strictEqual(p2.kategorien[3].punkte.length, 3);
  assert.deepStrictEqual(karte.pruefungen(s.id).map((x) => x.id), [p1.id, p2.id]);
  assert.strictEqual(karte.pruefungAuswertung(s.id, p2.id).versuch, 2);
  karte.pruefungErgebnisSetzen(s.id, p2.id, "bestanden");
  assert.strictEqual(karte.fuehrerscheinBestanden(s.id), true);

  karte.pruefungDatumSetzen(s.id, p2.id, "2026-12-01");
  assert.strictEqual(karte.pruefungAuswertung(s.id, p2.id).versuch, 1);
  const neu = new Karte(speicher);
  assert.strictEqual(neu.pruefungen(s.id).length, 2);
  neu.pruefungLoeschen(s.id, p1.id);
  assert.strictEqual(neu.pruefungen(s.id).length, 1);
  assert.throws(() => neu.pruefungAnlegen(s.id, "16.12.2026"), /Ungültiges Datum/);
});

test("Notizen: Ausbildung, Simulation und praktische Prüfung", () => {
  const { karte, speicher } = neueKarte();
  let jetzt = new Date(2026, 11, 16, 9, 0);
  karte.jetzt = () => jetzt;
  const s = karte.schuelerHinzufuegen("Gomez");
  karte.ausbildungsNotizSetzen(s.id, "Unsicher beim Einfädeln.\nNächstes Mal Autobahn.");
  assert.strictEqual(karte.ausbildungsNotiz(s.id), "Unsicher beim Einfädeln.\nNächstes Mal Autobahn.");

  // Notiz ohne Bewertung legt die Simulation von heute an; leere Notiz ohne Simulation tut nichts
  assert.strictEqual(karte.simulationNotizSetzen(s.id, null, "  "), null);
  assert.strictEqual(karte.simulationen(s.id).length, 0);
  const sim = karte.simulationNotizSetzen(s.id, null, "Weserbrücke zu schnell");
  assert.strictEqual(karte.simulationHeute(s.id).id, sim.id);
  assert.strictEqual(karte.simulationLeer(sim), false);
  // Neue Simulation verdoppelt sie nicht, sondern legt eine weitere an (Notiz bleibt)
  const zweite = karte.neueSimulation(s.id);
  assert.notStrictEqual(zweite.id, sim.id);
  assert.strictEqual(karte.simulation(s.id, sim.id).notiz, "Weserbrücke zu schnell");
  // Am nächsten Tag Notiz der alten ändern
  jetzt = new Date(2026, 11, 17, 9, 0);
  karte.simulationNotizSetzen(s.id, sim.id, "Weserbrücke: Tempo!");
  assert.strictEqual(karte.simulation(s.id, sim.id).notiz, "Weserbrücke: Tempo!");
  assert.strictEqual(karte.simulationHeute(s.id), null);

  const p = karte.pruefungAnlegen(s.id, "2026-12-20");
  karte.pruefungNotizSetzen(s.id, p.id, "Prüfer: Herr M., Strecke Porta");
  const neu = new Karte(speicher);
  assert.strictEqual(neu.pruefungById(s.id, p.id).notiz, "Prüfer: Herr M., Strecke Porta");
  assert.strictEqual(neu.ausbildungsNotiz(s.id).split("\n").length, 2);
  neu.ausbildungsNotizSetzen(s.id, "");
  assert.strictEqual(neu.ausbildungsNotiz(s.id), "");
});

test("Arabisch: Wörterbuch deckt alle Standardtexte ab, eigene Bezeichnungen", () => {
  const Arabisch = require("../arabisch.js");
  const { AMPEL, STUFEN } = require("../karte.js");
  const { karte } = neueKarte();
  const fehlend = [];
  for (const k of karte.kategorien()) {
    if (!Arabisch.uebersetzen(k.name)) fehlend.push(k.name);
    if (k.hinweis && !Arabisch.uebersetzen(k.hinweis)) fehlend.push(k.hinweis);
    for (const p of k.punkte) if (!Arabisch.uebersetzen(p.name)) fehlend.push(p.name);
  }
  for (const g of karte.fahrstundenVorlage) {
    if (!Arabisch.uebersetzen(g.name)) fehlend.push(g.name);
    for (const p of g.punkte) if (!Arabisch.uebersetzen(p.name)) fehlend.push(p.name);
  }
  assert.deepStrictEqual(fehlend, []);
  assert.strictEqual(Arabisch.AMPEL.length, AMPEL.length);
  assert.strictEqual(Arabisch.STUFEN.length, STUFEN.length);
  for (const t of Object.values(Arabisch.WOERTER)) assert.ok(Arabisch.istArabisch(t), t);

  // Eigene Punkte: ohne Angabe deutscher Text, mit Angabe die eigene Bezeichnung
  const porta = karte.kategorieHinzufuegen("Porta", "pruefung");
  const tunnel = karte.punktHinzufuegen(porta.id, "Tunnel");
  assert.strictEqual(Arabisch.name(tunnel), "Tunnel");
  karte.arabischSetzen(porta.id, tunnel.id, "  النفق ");
  karte.arabischSetzen(porta.id, null, "بورتا");
  assert.strictEqual(Arabisch.name(karte.punkt(tunnel.id)), "النفق");
  assert.strictEqual(Arabisch.name(karte.kategorie(porta.id)), "بورتا");
  // Standardpunkt kann überschrieben und wieder zurückgesetzt werden
  const rvl = karte.kategorien("ausbildung").find((k) => k.name === "Kreuzungen & Vorfahrt");
  karte.arabischSetzen(rvl.id, rvl.punkte[0].id, "اليمين أولاً");
  assert.strictEqual(Arabisch.name(rvl.punkte[0]), "اليمين أولاً");
  karte.arabischSetzen(rvl.id, rvl.punkte[0].id, "");
  assert.strictEqual(Arabisch.name(rvl.punkte[0]), "الأولوية لليمين");

  // Kopieren und praktische Prüfung übernehmen die arabische Bezeichnung
  const kopie = karte.kategorieKopieren(porta.id, "ausbildung").kategorie;
  assert.deepStrictEqual([kopie.ar, kopie.punkte[0].ar], ["بورتا", "النفق"]);
  const s = karte.schuelerHinzufuegen("A");
  const pr = karte.pruefungAnlegen(s.id, "2026-12-16");
  const prPorta = pr.kategorien.find((k) => k.name === "Porta");
  assert.deepStrictEqual([prPorta.ar, prPorta.punkte[0].ar], ["بورتا", "النفق"]);
});

test("Fahrstunde: Fehler antippen, je Stunde mit Datum, häufigste Fehler", () => {
  const { karte, speicher } = neueKarte();
  let jetzt = new Date(2026, 11, 15, 14, 30);
  karte.jetzt = () => jetzt;
  const vorlage = karte.fahrstundenVorlage;
  assert.deepStrictEqual(vorlage.map((g) => g.name),
    ["Verkehrsbeobachtung", "Geschwindigkeit", "Fahrzeugpositionierung", "Vorfahrt & Verkehrsregeln", "Fahrzeugbedienung"]);
  const finde = (n) => vorlage.flatMap((g) => g.punkte).find((p) => p.name === n);
  const schulter = finde("Schulterblick vergessen"), schnell = finde("Zu schnell"), zoeger = finde("Zu zögerlich");
  const s = karte.schuelerHinzufuegen("Gomez");

  // Gestern: dreimal Schulterblick, einmal zu schnell
  assert.strictEqual(karte.fahrstundeHeute(s.id), null);
  assert.strictEqual(karte.fahrstundeZaehlen(s.id, null, schulter, -1), 0); // Minus legt nichts an
  assert.strictEqual(karte.fahrstunden(s.id).length, 0);
  for (let i = 0; i < 3; i++) karte.fahrstundeZaehlen(s.id, null, schulter, 1);
  karte.fahrstundeZaehlen(s.id, null, schnell, 1);
  const gestern = karte.fahrstundeHeute(s.id);
  assert.strictEqual(karte.fahrstundeAnzahl(s.id, null, schulter.id), 3);
  assert.strictEqual(karte.fahrstundeSumme(gestern), 4);

  // Heute: neue, leere Stunde; gestern bleibt
  jetzt = new Date(2026, 11, 16, 9, 0);
  assert.strictEqual(karte.fahrstundeAnzahl(s.id, null, schulter.id), 0);
  karte.fahrstundeZaehlen(s.id, null, schulter, 1);
  karte.fahrstundeZaehlen(s.id, null, zoeger, 1);
  karte.fahrstundeZaehlen(s.id, null, zoeger, 1);
  karte.fahrstundeZaehlen(s.id, null, zoeger, -1);
  karte.fahrstundeNotizSetzen(s.id, null, "Kreisverkehr am Bahnhof üben");
  const heute = karte.fahrstundeHeute(s.id);
  assert.notStrictEqual(heute.id, gestern.id);
  assert.deepStrictEqual(karte.fahrstundeFehlerListe(heute).map((f) => [f.name, f.anzahl]),
    [["Schulterblick vergessen", 1], ["Zu zögerlich", 1]]);
  assert.strictEqual(karte.fahrstundeAnzahl(s.id, gestern.id, schulter.id), 3);

  // Häufigste Fehler über alle Stunden
  const top = karte.haeufigsteFehler(s.id);
  assert.deepStrictEqual(top.map((f) => [f.name, f.anzahl, f.stunden]),
    [["Schulterblick vergessen", 4, 2], ["Zu schnell", 1, 1], ["Zu zögerlich", 1, 1]]);
  assert.strictEqual(karte.haeufigsteFehler(s.id, 1).length, 2); // nur die letzte Stunde

  // Vorlage ändern: frühere Stunden behalten Namen; eigener Punkt zählbar
  karte.fsUmbenennen(vorlage[0].id, schulter.id, "Kein Schulterblick");
  karte.fsLoeschen(vorlage[1].id, schnell.id);
  assert.strictEqual(karte.fahrstunde(s.id, gestern.id).fehler[schnell.id].name, "Zu schnell");
  const eigen = karte.fsPunktHinzufuegen(vorlage[2].id, "Weserbrücke: falsche Spur");
  karte.fsArabischSetzen(vorlage[2].id, eigen.id, "جسر فيزر: مسار خاطئ");
  karte.fahrstundeZaehlen(s.id, null, karte.fsGruppe(vorlage[2].id).punkte.at(-1), 1);
  assert.strictEqual(karte.fahrstundeHeute(s.id).fehler[eigen.id].ar, "جسر فيزر: مسار خاطئ");

  // Weitere Stunde am selben Tag, leere wird nicht verdoppelt; Datum ändern; Neuladen
  const zweite = karte.neueFahrstunde(s.id);
  assert.strictEqual(karte.neueFahrstunde(s.id).id, zweite.id);
  assert.strictEqual(karte.fahrstunden(s.id).length, 3);
  karte.fahrstundeDatumSetzen(s.id, heute.id, "2026-12-10");
  assert.strictEqual(karte.fahrstunden(s.id).at(-1).id, heute.id); // jetzt die älteste
  assert.throws(() => karte.fahrstundeDatumSetzen(s.id, heute.id, "2026-12-24"), /Zukunft/);
  const neu = new Karte(speicher);
  assert.strictEqual(neu.fahrstunden(s.id).length, 3);
  assert.strictEqual(neu.fahrstunde(s.id, heute.id).notiz, "Kreisverkehr am Bahnhof üben");
  neu.fahrstundeLoeschen(s.id, gestern.id);
  assert.strictEqual(neu.fahrstunden(s.id).length, 2);
});

test("Fahrstunde: ältere Daten bekommen die Standardvorlage", () => {
  const { karte } = neueKarte();
  karte.schuelerHinzufuegen("A");
  const alt = JSON.parse(JSON.stringify(karte.daten));
  delete alt.fahrstunde;
  delete alt.schueler[0].fahrstunden;
  const { karte: k2 } = neueKarte(alt);
  assert.strictEqual(k2.fahrstundenVorlage.length, 5);
  assert.deepStrictEqual(k2.schueler[0].fahrstunden, []);
});
