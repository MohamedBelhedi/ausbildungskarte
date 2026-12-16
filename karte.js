/**
 * Datenmodell der Ausbildungsdiagrammkarte – ohne Oberfläche, damit es testbar ist.
 *
 * Gespeichertes Format (Version 5):
 * {
 *   version: 5,
 *   einstellungen: { fehlerGrenze },   // ab so vielen leichten Fehlern „nicht bestanden“
 *   kategorien: [{ id, name, ar?, karte: "ausbildung"|"pruefung", art, hinweis?, punkte: [{ id, name, ar?, art, ziel? }] }],
 *               // ar = eigene arabische Bezeichnung für das zweisprachige Protokoll (optional)
 *   fahrstunde: [{ id, name, ar?, punkte: [{ id, name, ar? }] }],   // Vorlage: häufige Fehler in der Fahrstunde
 *   schueler:   [{ id, name, angelegt, beginn: "JJJJ-MM-TT", stand: { <punktId>: Zahl },
 *                  fahrstunden: [{ id, datum, notiz?, fehler: { <punktId>: { name, ar?, anzahl } } }],
 *                  notizen: { ausbildung: Text },
 *                  simulationen: [{ id, datum, ohneDatum?, notiz?, bewertung: { <punktId>: Ampelwert } }],
 *                  pruefungen:   [{ id, tag: "JJJJ-MM-TT", ergebnis: null|"bestanden"|"nicht_bestanden", notiz?,
 *                                   kategorien: [{ name, ar?, hinweis?, punkte: [{ id, name, ar? }] }],   // Kopie beim Anlegen
 *                                   bewertung: { <punktId>: Ampelwert } }] }]
 * }
 *
 * Ampel-Bewertungen gehören zu einer Prüfungssimulation mit Datum. Bewertet wird immer die
 * Simulation von heute; gibt es heute noch keine, wird beim ersten Antippen eine neue angelegt.
 * Frühere Simulationen bleiben gespeichert.
 *
 * Praktische Prüfungen (beim Prüfer) sind eigene Karten: Beim Anlegen werden alle bewerteten
 * Punkte der Prüfungskarte kopiert (auch eigene Kategorien). Spätere Änderungen an der Vorlage
 * ändern eine angelegte Prüfung nicht. Bei einer Wiederholung kommt eine weitere Karte dazu.
 *
 * Es gibt zwei Karten pro Schüler: „Ausbildung“ und „Prüfungsvorbereitung“.
 * Die Kategorien sind die Vorlage des Fahrlehrers und gelten für alle Schüler.
 *
 * Arten von Punkten:
 *   "stufen"  – offen → besprochen → geübt → beherrscht  (Wert 0..3)
 *   "haken"   – offen / erledigt                          (Wert 0..1)
 *   "zaehler" – Anzahl, erledigt ab „ziel“                 (z. B. Sonderfahrten 3 von 5)
 *   "ampel"   – Prüfungsbewertung: 1 = ohne Fehler (grün), 2 = leichter Fehler (gelb),
 *               3 = schwerer Fehler (rot), 0 = noch nicht bewertet
 */
(function (global) {
  "use strict";

  const STUFEN = ["offen", "besprochen", "geübt", "beherrscht"];
  const BEHERRSCHT = STUFEN.length - 1;
  const AMPEL = ["nicht geprüft", "ohne Fehler", "leichter Fehler", "schwerer Fehler"];
  const GRUEN = 1, GELB = 2, ROT = 3;
  // Annahme, in der App änderbar: ab 4 leichten Fehlern gilt die Simulation als nicht bestanden.
  const STANDARD_FEHLERGRENZE = 4;
  const KARTEN = [
    { id: "ausbildung", name: "Ausbildung" },
    { id: "pruefung", name: "Prüfungsvorbereitung" },
  ];

  // [Kategorie, Art der Punkte, Punkte, Hinweis?] – ein Punkt ist ein Name oder [Name, Ziel] bei Zählern
  const STANDARD_KATEGORIEN = {
    ausbildung: [
      ["Grundaufgaben", "stufen", [
        "Seitlich einparken am Fahrbahnrand",
        "Einparken in Querparklücke vorwärts",
        "Umkehren / Wenden",
        "Gefahrbremsung",
      ]],
      ["Verkehrsbeobachtung", "stufen", [
        "Innenspiegel und Außenspiegel",
        "Blinker rechtzeitig setzen",
        "Schulterblick",
        "Toter Winkel",
        "Reihenfolge: Spiegel – Blinker – Schulterblick",
        "Blickführung / vorausschauend fahren",
        "Rückspiegel vor dem Bremsen",
      ]],
      ["Kreuzungen & Vorfahrt", "stufen", ["Rechts vor links"]],
      ["Abbiegen", "stufen", ["Doppeltes Abbiegen (zwei Fahrstreifen) an der Ampel"]],
      ["Bahnübergänge", "stufen", [
        "Bahnübergang mit Schranke / Lichtzeichen",
        "Bahnübergang ohne Schranke (Andreaskreuz)",
      ]],
      ["Sonderfahrt Überland", "stufen", [
        "Geschwindigkeitsanpassung (Kurven, Ortseingang, Sicht)",
        "Abstand halten",
        "Kurven: Blickführung und Tempo",
        "Überholen auf der Landstraße",
        "Wild, landwirtschaftlicher Verkehr, Radfahrer",
      ]],
      ["Sonderfahrt Autobahn", "stufen", [
        "Einfädeln (Beschleunigungsstreifen)",
        "Geschwindigkeitsanpassung",
        "Abstand halten",
        "Fahrstreifenwechsel",
        "Überholen",
        "Ausfädeln (Verzögerungsstreifen)",
        "Verhalten im Stau / Rettungsgasse",
      ]],
      ["Sonderfahrt Dämmerung / Dunkelheit", "stufen", [
        "Standlicht",
        "Abblendlicht",
        "Fernlicht: auf- und abblenden",
        "Warnblinklicht",
        "Nebelscheinwerfer / Nebelschlussleuchte",
        "Blendung durch Gegenverkehr",
        "Sehen und gesehen werden (Geschwindigkeit an Sichtweite anpassen)",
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
      ["Vorfahrt & Lichtzeichen", "ampel", [
        "Stoppschild (Halt! Vorfahrt gewähren)",
        "Rechts vor links",
        "Vorfahrt gewähren / Vorfahrtstraße",
        "Rote Ampel",
      ], "Rot = Vorfahrt oder Rotlicht missachtet: Prüfung nicht bestanden."],
      ["Fahraufgaben der Prüfung", "ampel", [
        "Abfahrtkontrolle / Fahrtvorbereitung",
        "Ein- und Ausfahren (Autobahn / Kraftfahrstraße)",
        "Fahrstreifenwechsel",
        "Vorbeifahren und Überholen",
        "Kreuzungen, Einmündungen, Kreisverkehre",
        "Kurven",
        "Annäherung an Fußgängerüberwege und Haltestellen",
      ]],
      ["Fahrkompetenzen", "ampel", [
        "Verkehrsbeobachtung",
        "Fahrzeugpositionierung",
        "Geschwindigkeitsanpassung",
        "Kommunikation mit anderen",
        "Fahrzeugbedienung / umweltbewusste Fahrweise",
      ]],
      ["Prüfungssimulation", "haken", ["Simulierte Prüfungsfahrt bestanden"]],
    ],
  };

  const NEU_IN_V4 = ["Verkehrsbeobachtung", "Sonderfahrt Überland", "Sonderfahrt Autobahn",
    "Sonderfahrt Dämmerung / Dunkelheit", "Vorfahrt & Lichtzeichen"];

  const neueId = () =>
    Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  function standardKategorien(karte) {
    return STANDARD_KATEGORIEN[karte].map(([name, art, punkte, hinweis]) => ({
      id: neueId(),
      name,
      karte,
      art,
      ...(hinweis ? { hinweis } : {}),
      punkte: punkte.map((p) => Array.isArray(p)
        ? { id: neueId(), name: p[0], art, ziel: p[1] }
        : { id: neueId(), name: p, art }),
    }));
  }

  /**
   * Notizkarte für die Fahrstunde: häufige Fehler zum schnellen Antippen.
   * Die gängigen Punkte aus Ausbildungs- und Prüfungskarte, als Fehler formuliert.
   */
  const STANDARD_FAHRSTUNDE = [
    ["Verkehrsbeobachtung", [
      "Schulterblick vergessen",
      "Spiegel nicht genutzt",
      "Blinker vergessen / zu spät",
      "Toter Winkel nicht beachtet",
      "Zu wenig vorausschauend",
    ]],
    ["Geschwindigkeit", [
      "Zu schnell",
      "Zu langsam",
      "Zu zögerlich",
      "Zu spät / zu stark gebremst",
    ]],
    ["Fahrzeugpositionierung", [
      "Spur nicht gehalten",
      "Falsch eingeordnet",
      "Abstand zu gering",
    ]],
    ["Vorfahrt & Verkehrsregeln", [
      "Vorfahrt / Rechts vor links nicht beachtet",
      "Stoppschild: nicht angehalten",
      "Verkehrszeichen übersehen",
      "Fußgänger / Radfahrer übersehen",
    ]],
    ["Fahrzeugbedienung", [
      "Anfahren / Kupplung",
      "Schalten / falscher Gang",
      "Lenktechnik",
      "Motor abgewürgt",
    ]],
  ];

  function standardFahrstunde() {
    return STANDARD_FAHRSTUNDE.map(([name, punkte]) => ({
      id: neueId(), name, punkte: punkte.map((n) => ({ id: neueId(), name: n })),
    }));
  }

  function standardDaten() {
    return {
      version: 5,
      einstellungen: { fehlerGrenze: STANDARD_FEHLERGRENZE },
      kategorien: [...standardKategorien("ausbildung"), ...standardKategorien("pruefung")],
      fahrstunde: standardFahrstunde(),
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
    if (d.version < 3) {
      // Prüfungskarte: Stufen werden zur Ampel-Bewertung.
      // beherrscht → ohne Fehler (grün), geübt → leichter Fehler (gelb), besprochen → nicht bewertet
      const umrechnung = { 1: 0, 2: GELB, 3: GRUEN };
      for (const k of d.kategorien.filter((x) => x.karte === "pruefung" && (x.art || "stufen") === "stufen")) {
        k.art = "ampel";
        for (const p of k.punkte.filter((x) => (x.art || "stufen") === "stufen")) {
          p.art = "ampel";
          for (const s of d.schueler) {
            const neu = umrechnung[s.stand[p.id]];
            if (neu) s.stand[p.id] = neu; else delete s.stand[p.id];
          }
        }
      }
      d.version = 3;
    }
    if (d.version < 4) {
      // Neue Standard-Kategorien ergänzen (nur wenn es keine gleichnamige gibt), an passender Stelle.
      for (const karte of ["ausbildung", "pruefung"]) {
        const reihenfolge = STANDARD_KATEGORIEN[karte].map((k) => k[0]);
        for (const kat of standardKategorien(karte)) {
          if (!NEU_IN_V4.includes(kat.name)) continue;
          if (d.kategorien.some((k) => k.karte === karte && k.name === kat.name)) continue;
          const danach = reihenfolge.slice(reihenfolge.indexOf(kat.name) + 1);
          let pos = d.kategorien.findIndex((k) => k.karte === karte && danach.includes(k.name));
          if (pos < 0) {
            d.kategorien.forEach((k, i) => { if (k.karte === karte) pos = i + 1; });
            if (pos < 0) pos = d.kategorien.length;
          }
          d.kategorien.splice(pos, 0, kat);
        }
      }
      d.version = 4;
    }
    if (d.version < 5) {
      // Ausbildungsbeginn und Prüfungssimulationen mit Datum.
      // Bisherige Ampel-Bewertungen werden zu einer früheren Simulation ohne bekanntes Datum
      // (die App hat vorher kein Datum gespeichert). Der Fahrlehrer kann es nachtragen.
      const ampelIds = new Set(d.kategorien.flatMap((k) => k.punkte).filter((p) => p.art === "ampel").map((p) => p.id));
      for (const s of d.schueler) {
        const bewertung = {};
        for (const id of Object.keys(s.stand)) {
          if (ampelIds.has(id)) { bewertung[id] = s.stand[id]; delete s.stand[id]; }
        }
        if (!Array.isArray(s.simulationen)) s.simulationen = [];
        if (Object.keys(bewertung).length) {
          s.simulationen.unshift({ id: neueId(), datum: new Date().toISOString(), ohneDatum: true, bewertung });
        }
      }
      d.version = 5;
    }
    for (const s of d.schueler) {
      if (!Array.isArray(s.simulationen)) s.simulationen = [];
      if (!Array.isArray(s.pruefungen)) s.pruefungen = [];
      if (!s.notizen || typeof s.notizen !== "object") s.notizen = {};
      if (!Array.isArray(s.fahrstunden)) s.fahrstunden = [];
      if (!gueltigesDatum(s.beginn)) s.beginn = tagSchluessel(s.angelegt ? new Date(s.angelegt) : new Date());
    }
    if (!Array.isArray(d.fahrstunde)) d.fahrstunde = standardFahrstunde();
    d.einstellungen = d.einstellungen || {};
    if (!Number.isInteger(d.einstellungen.fehlerGrenze)) d.einstellungen.fehlerGrenze = STANDARD_FEHLERGRENZE;
    return d;
  }

  /** Datum als "JJJJ-MM-TT" in Ortszeit (ein Kalendertag). */
  function tagSchluessel(d) {
    if (isNaN(d)) d = new Date();
    const zwei = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
  }

  function gueltigesDatum(t) {
    return typeof t === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t) && !isNaN(new Date(t + "T12:00:00"));
  }

  class Karte {
    /**
     * @param speicher Objekt mit laden() -> Daten|null und speichern(daten)
     */
    constructor(speicher) {
      this.speicher = speicher;
      const geladen = speicher.laden();
      this.daten = gueltig(geladen) ? migrieren(geladen) : standardDaten();
      /** Aktuelle Zeit – in Tests ersetzbar. */
      this.jetzt = () => new Date();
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

    kategorieHinzufuegen(name, karte = "ausbildung", art = karte === "pruefung" ? "ampel" : "stufen") {
      const k = { id: neueId(), name: name.trim(), karte, art, punkte: [] };
      this.daten.kategorien.push(k);
      this.speichern();
      return k;
    }

    /**
     * Kategorie mit ihren Punkten in die andere Karte kopieren (z. B. eigene Strecken der Stadt).
     * Gibt es dort schon eine gleichnamige Kategorie, werden nur fehlende Punkte ergänzt.
     * Ausbildungskarte → Stufen, Prüfungskarte → Ampel. Der Stand der Schüler wird nicht kopiert.
     * @returns { kategorie, neu: Anzahl ergänzter Punkte }
     */
    kategorieKopieren(id, zielKarte) {
      const quelle = this.kategorie(id);
      if (!KARTEN.some((k) => k.id === zielKarte) || zielKarte === quelle.karte) throw new Error("Ungültige Zielkarte.");
      const gleich = (a, b) => a.trim().toLocaleLowerCase("de") === b.trim().toLocaleLowerCase("de");
      let ziel = this.kategorien(zielKarte).find((k) => gleich(k.name, quelle.name));
      if (!ziel) {
        ziel = { id: neueId(), name: quelle.name, karte: zielKarte, art: zielKarte === "pruefung" ? "ampel" : "stufen", punkte: [] };
        if (quelle.ar) ziel.ar = quelle.ar;
        this.daten.kategorien.push(ziel);
      }
      let neu = 0;
      for (const p of quelle.punkte) {
        if (ziel.punkte.some((x) => gleich(x.name, p.name))) continue;
        const kopie = { id: neueId(), name: p.name, art: ziel.art };
        if (p.ar) kopie.ar = p.ar;
        if (kopie.art === "zaehler") kopie.ziel = p.ziel || 1;
        ziel.punkte.push(kopie);
        neu++;
      }
      this.speichern();
      return { kategorie: ziel, neu };
    }

    /**
     * Eigene arabische Bezeichnung (für das zweisprachige Protokoll).
     * punktId null = die Kategorie selbst. Leerer Text = wieder Standard (Wörterbuch bzw. deutscher Text).
     */
    arabischSetzen(katId, punktId, text) {
      const k = this.kategorie(katId);
      const ziel = punktId ? k.punkte.find((p) => p.id === punktId) : k;
      if (String(text || "").trim()) ziel.ar = String(text).trim(); else delete ziel.ar;
      this.speichern();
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
      this.schueler.forEach((s) => {
        delete s.stand[punktId];
        s.simulationen.forEach((sim) => { delete sim.bewertung[punktId]; });
      });
    }

    // ---------- Schüler ----------

    get schueler() { return this.daten.schueler; }

    schuelerById(id) { return this.schueler.find((s) => s.id === id); }

    schuelerHinzufuegen(name, beginn) {
      const jetzt = this.jetzt();
      const s = {
        id: neueId(), name: name.trim(), angelegt: jetzt.toISOString(),
        beginn: gueltigesDatum(beginn) ? beginn : tagSchluessel(jetzt), stand: {}, simulationen: [], pruefungen: [], notizen: {}, fahrstunden: [],
      };
      this.schueler.push(s);
      this.speichern();
      return s;
    }

    schuelerUmbenennen(id, name) {
      this.schuelerById(id).name = name.trim();
      this.speichern();
    }

    /** Ausbildungsbeginn ("JJJJ-MM-TT") – trägt der Fahrlehrer selbst ein. */
    beginnSetzen(id, beginn) {
      if (!gueltigesDatum(beginn)) throw new Error("Ungültiges Datum.");
      this.schuelerById(id).beginn = beginn;
      this.speichern();
    }

    // ---------- Notizen ----------

    ausbildungsNotiz(id) { return this.schuelerById(id).notizen.ausbildung || ""; }

    ausbildungsNotizSetzen(id, text) {
      const n = this.schuelerById(id).notizen;
      if (String(text).trim()) n.ausbildung = String(text); else delete n.ausbildung;
      this.speichern();
    }

    /**
     * Notiz einer Simulation. Ohne simId: die von heute – gibt es noch keine, wird sie angelegt.
     * @returns die Simulation (oder null, wenn leerer Text und keine Simulation von heute)
     */
    simulationNotizSetzen(schuelerId, simId, text) {
      const leer = !String(text).trim();
      let sim = simId ? this.simulation(schuelerId, simId) : this.simulationHeute(schuelerId);
      if (!sim && leer) return null;
      if (!sim) sim = this._simulationAnlegen(this.schuelerById(schuelerId));
      if (leer) delete sim.notiz; else sim.notiz = String(text);
      this.speichern();
      return sim;
    }

    pruefungNotizSetzen(schuelerId, pruefId, text) {
      const p = this.pruefungById(schuelerId, pruefId);
      if (String(text).trim()) p.notiz = String(text); else delete p.notiz;
      this.speichern();
    }

    /** Simulation ohne Bewertung und ohne Notiz */
    simulationLeer(sim) {
      return !Object.keys(sim.bewertung).length && !sim.notiz;
    }

    schuelerLoeschen(id) {
      this.daten.schueler = this.schueler.filter((s) => s.id !== id);
      this.speichern();
    }

    /**
     * Gespeicherter Wert eines Punktes (Stufe, Haken oder Anzahl).
     * Ampel-Punkte: Bewertung in der Simulation von heute (oder der angegebenen Simulation).
     */
    stufe(schuelerId, punktId, simId) {
      const s = this.schuelerById(schuelerId);
      if ((this.punkt(punktId) || {}).art === "ampel") {
        const sim = simId ? this.simulation(schuelerId, simId) : this.simulationHeute(schuelerId);
        return (sim && sim.bewertung[punktId]) || 0;
      }
      return s.stand[punktId] || 0;
    }

    _setzen(schuelerId, punktId, wert) {
      const s = this.schuelerById(schuelerId);
      let ziel = s.stand;
      if ((this.punkt(punktId) || {}).art === "ampel") {
        // Bewertet wird immer heute: gibt es noch keine Simulation von heute, beginnt eine neue.
        const sim = this.simulationHeute(schuelerId) || (wert > 0 ? this._simulationAnlegen(s) : null);
        if (!sim) return wert;
        ziel = sim.bewertung;
      }
      if (wert > 0) ziel[punktId] = wert; else delete ziel[punktId];
      this.speichern();
      return wert;
    }

    // ---------- Prüfungssimulationen ----------

    /** Alle Simulationen, neueste zuerst. */
    simulationen(schuelerId) {
      return [...this.schuelerById(schuelerId).simulationen].reverse();
    }

    simulation(schuelerId, simId) {
      return this.schuelerById(schuelerId).simulationen.find((x) => x.id === simId);
    }

    /** Die neueste Simulation, wenn sie von heute ist – sonst null. */
    simulationHeute(schuelerId) {
      const liste = this.schuelerById(schuelerId).simulationen;
      const letzte = liste[liste.length - 1];
      return letzte && !letzte.ohneDatum && tagSchluessel(new Date(letzte.datum)) === tagSchluessel(this.jetzt())
        ? letzte : null;
    }

    /**
     * Datum einer Simulation ändern ("JJJJ-MM-TT"), z. B. wenn erst später eingetragen.
     * Die Uhrzeit bleibt; die Liste wird nach Datum neu sortiert. Kein Datum in der Zukunft.
     */
    simulationDatumSetzen(schuelerId, simId, tag) {
      if (!gueltigesDatum(tag)) throw new Error("Ungültiges Datum.");
      if (tag > tagSchluessel(this.jetzt())) throw new Error("Das Datum darf nicht in der Zukunft liegen.");
      const s = this.schuelerById(schuelerId);
      const sim = this.simulation(schuelerId, simId);
      const alt = sim.ohneDatum ? new Date(tag + "T12:00:00") : new Date(sim.datum);
      const [j, m, t] = tag.split("-").map(Number);
      const neu = new Date(j, m - 1, t, alt.getHours(), alt.getMinutes(), alt.getSeconds());
      sim.datum = neu.toISOString();
      delete sim.ohneDatum;
      // Sortieren: ohne Datum zuerst, sonst nach Zeit (stabil)
      s.simulationen.sort((a, b) => (b.ohneDatum ? 1 : 0) - (a.ohneDatum ? 1 : 0) ||
        (a.ohneDatum || b.ohneDatum ? 0 : new Date(a.datum) - new Date(b.datum)));
      this.speichern();
    }

    _simulationAnlegen(s) {
      const sim = { id: neueId(), datum: this.jetzt().toISOString(), bewertung: {} };
      s.simulationen.push(sim);
      return sim;
    }

    /** Neue Simulation mit heutigem Datum beginnen. Frühere bleiben gespeichert. */
    neueSimulation(schuelerId) {
      const s = this.schuelerById(schuelerId);
      const letzte = s.simulationen[s.simulationen.length - 1];
      // Eine noch leere Simulation wird nur neu datiert, nicht verdoppelt.
      if (letzte && this.simulationLeer(letzte)) {
        letzte.datum = this.jetzt().toISOString();
        this.speichern();
        return letzte;
      }
      const sim = this._simulationAnlegen(s);
      this.speichern();
      return sim;
    }

    simulationLoeschen(schuelerId, simId) {
      const s = this.schuelerById(schuelerId);
      s.simulationen = s.simulationen.filter((x) => x.id !== simId);
      this.speichern();
    }

    /**
     * Antippen: Stufen  offen → besprochen → geübt → beherrscht → offen
     *           Haken   offen ↔ erledigt
     *           Zähler  +1
     *           Ampel   nicht bewertet → grün → gelb → rot → nicht bewertet
     */
    stufeWeiter(schuelerId, punktId) {
      const art = (this.punkt(punktId) || {}).art || "stufen";
      const alt = this.stufe(schuelerId, punktId);
      const neu = art === "zaehler" ? alt + 1
        : art === "haken" ? (alt ? 0 : 1)
          : (alt + 1) % (art === "ampel" ? AMPEL.length : STUFEN.length);
      return this._setzen(schuelerId, punktId, neu);
    }

    /** Ampel direkt setzen; dieselbe Farbe nochmal = Bewertung entfernen. */
    ampelSetzen(schuelerId, punktId, farbe) {
      const neu = this.stufe(schuelerId, punktId) === farbe ? 0 : farbe;
      return this._setzen(schuelerId, punktId, neu);
    }

    /** Zähler um eins verringern (nicht unter 0). */
    zaehlerMinus(schuelerId, punktId) {
      return this._setzen(schuelerId, punktId, Math.max(0, this.stufe(schuelerId, punktId) - 1));
    }

    erledigt(schuelerId, punktId, simId) {
      const p = this.punkt(punktId);
      const wert = this.stufe(schuelerId, punktId, simId);
      if (!p) return false;
      if (p.art === "zaehler") return wert >= p.ziel;
      if (p.art === "haken") return wert >= 1;
      if (p.art === "ampel") return wert === GRUEN;
      return wert === BEHERRSCHT;
    }

    // ---------- Prüfungsauswertung ----------

    get fehlerGrenze() { return this.daten.einstellungen.fehlerGrenze; }

    fehlerGrenzeSetzen(anzahl) {
      this.daten.einstellungen.fehlerGrenze = Math.max(1, Math.round(Number(anzahl) || STANDARD_FEHLERGRENZE));
      this.speichern();
    }

    _ampelPunkte() {
      return this.kategorien("pruefung").flatMap((k) => k.punkte).filter((p) => p.art === "ampel");
    }

    /**
     * Fehler zählen und Ergebnis berechnen:
     *   - ein schwerer Fehler (z. B. Stoppschild, rote Ampel) → nicht bestanden
     *   - leichte Fehler ≥ Fehlergrenze                      → nicht bestanden
     *   - sonst bestanden, sobald mindestens ein Punkt bewertet ist.
     *     Nicht geprüfte Punkte (in der Fahrt nicht vorgekommen) zählen nicht mit.
     *   - noch gar nichts bewertet → offen
     * Ohne simId: die Simulation von heute.
     */
    pruefungsErgebnis(schuelerId, simId) {
      const sim = simId ? this.simulation(schuelerId, simId) : this.simulationHeute(schuelerId);
      const e = this._auswerten(this._ampelPunkte().map((p) => (sim && sim.bewertung[p.id]) || 0));
      e.datum = sim && !sim.ohneDatum ? sim.datum : null;
      return e;
    }

    /** Fehler zählen und Ergebnis berechnen (gemeinsame Regel für Simulation und Prüfung). */
    _auswerten(werte) {
      const zaehle = (w) => werte.filter((x) => x === w).length;
      const e = {
        ohneFehler: zaehle(GRUEN), leicht: zaehle(GELB), schwer: zaehle(ROT),
        offen: zaehle(0), gesamt: werte.length, grenze: this.fehlerGrenze,
      };
      e.status = e.schwer > 0 || e.leicht >= e.grenze ? "nicht_bestanden"
        : e.offen === e.gesamt ? "offen" : "bestanden";
      return e;
    }

    // ---------- Praktische Prüfungen (beim Prüfer) ----------

    /** Alle praktischen Prüfungen, nach Datum (erste zuerst). */
    pruefungen(schuelerId) {
      return [...this.schuelerById(schuelerId).pruefungen].sort((a, b) => a.tag.localeCompare(b.tag));
    }

    pruefungById(schuelerId, pruefId) {
      return this.schuelerById(schuelerId).pruefungen.find((x) => x.id === pruefId);
    }

    /** Der wievielte Versuch (1, 2, …) – nach Datum gezählt. */
    pruefungVersuch(schuelerId, pruefId) {
      return this.pruefungen(schuelerId).findIndex((x) => x.id === pruefId) + 1;
    }

    /**
     * Neue Prüfungskarte anlegen. Alle Ampel-Kategorien der Prüfungskarte (auch eigene,
     * z. B. Strecken der Stadt) werden mit ihren Punkten übernommen; bewertet wird frisch.
     */
    pruefungAnlegen(schuelerId, tag) {
      if (!gueltigesDatum(tag)) throw new Error("Ungültiges Datum.");
      const kategorien = this.kategorien("pruefung").filter((k) => k.art === "ampel" && k.punkte.length)
        .map((k) => ({
          name: k.name, ...(k.ar ? { ar: k.ar } : {}), ...(k.hinweis ? { hinweis: k.hinweis } : {}),
          punkte: k.punkte.filter((p) => p.art === "ampel")
            .map((p) => ({ id: p.id, name: p.name, ...(p.ar ? { ar: p.ar } : {}) })),
        }));
      const p = { id: neueId(), tag, ergebnis: null, kategorien, bewertung: {} };
      this.schuelerById(schuelerId).pruefungen.push(p);
      this.speichern();
      return p;
    }

    pruefungWert(schuelerId, pruefId, punktId) {
      return this.pruefungById(schuelerId, pruefId).bewertung[punktId] || 0;
    }

    /** Ampel in der Prüfung setzen; dieselbe Farbe nochmal = Bewertung entfernen. */
    pruefungBewerten(schuelerId, pruefId, punktId, farbe) {
      const p = this.pruefungById(schuelerId, pruefId);
      if (p.bewertung[punktId] === farbe || !farbe) delete p.bewertung[punktId];
      else p.bewertung[punktId] = farbe;
      this.speichern();
    }

    pruefungDatumSetzen(schuelerId, pruefId, tag) {
      if (!gueltigesDatum(tag)) throw new Error("Ungültiges Datum.");
      this.pruefungById(schuelerId, pruefId).tag = tag;
      this.speichern();
    }

    /** Ergebnis laut Prüfer festhalten (null = nicht eingetragen, dann zählt die Berechnung). */
    pruefungErgebnisSetzen(schuelerId, pruefId, ergebnis) {
      if (![null, "bestanden", "nicht_bestanden"].includes(ergebnis)) throw new Error("Ungültiges Ergebnis.");
      this.pruefungById(schuelerId, pruefId).ergebnis = ergebnis;
      this.speichern();
    }

    /**
     * Auswertung einer Prüfung: Fehler gezählt wie bei der Simulation.
     * status = Ergebnis laut Prüfer, wenn eingetragen, sonst das berechnete (berechnet).
     */
    pruefungAuswertung(schuelerId, pruefId) {
      const p = this.pruefungById(schuelerId, pruefId);
      const e = this._auswerten(p.kategorien.flatMap((k) => k.punkte).map((x) => p.bewertung[x.id] || 0));
      e.berechnet = e.status;
      e.vomPruefer = !!p.ergebnis;
      if (p.ergebnis) e.status = p.ergebnis;
      e.tag = p.tag;
      e.versuch = this.pruefungVersuch(schuelerId, pruefId);
      return e;
    }

    pruefungLoeschen(schuelerId, pruefId) {
      const s = this.schuelerById(schuelerId);
      s.pruefungen = s.pruefungen.filter((x) => x.id !== pruefId);
      this.speichern();
    }

    // ---------- Fahrstunde: Notizkarte für häufige Fehler ----------

    /** Vorlage (gilt für alle Schüler) */
    get fahrstundenVorlage() { return this.daten.fahrstunde; }

    fsGruppe(gruppeId) { return this.daten.fahrstunde.find((g) => g.id === gruppeId); }

    fsGruppeHinzufuegen(name) {
      const g = { id: neueId(), name: name.trim(), punkte: [] };
      this.daten.fahrstunde.push(g);
      this.speichern();
      return g;
    }

    fsPunktHinzufuegen(gruppeId, name) {
      const p = { id: neueId(), name: name.trim() };
      this.fsGruppe(gruppeId).punkte.push(p);
      this.speichern();
      return p;
    }

    /** Gruppe (punktId null) oder Punkt der Vorlage umbenennen. Bereits gezählte Stunden behalten den alten Namen. */
    fsUmbenennen(gruppeId, punktId, name) {
      const g = this.fsGruppe(gruppeId);
      (punktId ? g.punkte.find((p) => p.id === punktId) : g).name = name.trim();
      this.speichern();
    }

    /** Aus der Vorlage löschen. Frühere Fahrstunden behalten ihre gezählten Fehler. */
    fsLoeschen(gruppeId, punktId) {
      if (punktId) {
        const g = this.fsGruppe(gruppeId);
        g.punkte = g.punkte.filter((p) => p.id !== punktId);
      } else {
        this.daten.fahrstunde = this.daten.fahrstunde.filter((g) => g.id !== gruppeId);
      }
      this.speichern();
    }

    fsArabischSetzen(gruppeId, punktId, text) {
      const g = this.fsGruppe(gruppeId);
      const ziel = punktId ? g.punkte.find((p) => p.id === punktId) : g;
      if (String(text || "").trim()) ziel.ar = String(text).trim(); else delete ziel.ar;
      this.speichern();
    }

    /** Fahrstunden eines Schülers, neueste zuerst */
    fahrstunden(schuelerId) {
      return [...this.schuelerById(schuelerId).fahrstunden].reverse();
    }

    fahrstunde(schuelerId, fsId) {
      return this.schuelerById(schuelerId).fahrstunden.find((x) => x.id === fsId);
    }

    /** Die neueste Fahrstunde, wenn sie von heute ist – sonst null */
    fahrstundeHeute(schuelerId) {
      const liste = this.schuelerById(schuelerId).fahrstunden;
      const letzte = liste[liste.length - 1];
      return letzte && tagSchluessel(new Date(letzte.datum)) === tagSchluessel(this.jetzt()) ? letzte : null;
    }

    fahrstundeLeer(fs) {
      return !Object.keys(fs.fehler).length && !fs.notiz;
    }

    _fahrstundeAnlegen(s) {
      const fs = { id: neueId(), datum: this.jetzt().toISOString(), fehler: {} };
      s.fahrstunden.push(fs);
      return fs;
    }

    /** Neue Fahrstunde mit aktuellem Datum (z. B. zweite Stunde am selben Tag). Eine leere wird nur neu datiert. */
    neueFahrstunde(schuelerId) {
      const s = this.schuelerById(schuelerId);
      const letzte = s.fahrstunden[s.fahrstunden.length - 1];
      if (letzte && this.fahrstundeLeer(letzte)) {
        letzte.datum = this.jetzt().toISOString();
        this.speichern();
        return letzte;
      }
      const fs = this._fahrstundeAnlegen(s);
      this.speichern();
      return fs;
    }

    /** Fahrstunde zum Bearbeiten: die angegebene oder die von heute (wird bei Bedarf angelegt) */
    _fahrstundeZiel(schuelerId, fsId, anlegen) {
      if (fsId) return this.fahrstunde(schuelerId, fsId);
      return this.fahrstundeHeute(schuelerId) || (anlegen ? this._fahrstundeAnlegen(this.schuelerById(schuelerId)) : null);
    }

    fahrstundeAnzahl(schuelerId, fsId, punktId) {
      const fs = this._fahrstundeZiel(schuelerId, fsId, false);
      return (fs && fs.fehler[punktId] && fs.fehler[punktId].anzahl) || 0;
    }

    /**
     * Fehler zählen (+1 / −1). punkt = { id, name, ar? } aus der Vorlage.
     * Name und arabische Bezeichnung werden mitgespeichert, damit frühere Stunden lesbar bleiben.
     */
    fahrstundeZaehlen(schuelerId, fsId, punkt, delta) {
      const fs = this._fahrstundeZiel(schuelerId, fsId, delta > 0);
      if (!fs) return 0;
      const alt = fs.fehler[punkt.id];
      const anzahl = Math.max(0, ((alt && alt.anzahl) || 0) + delta);
      if (anzahl) fs.fehler[punkt.id] = { name: punkt.name, ...(punkt.ar ? { ar: punkt.ar } : {}), anzahl };
      else delete fs.fehler[punkt.id];
      this.speichern();
      return anzahl;
    }

    fahrstundeNotizSetzen(schuelerId, fsId, text) {
      const leer = !String(text).trim();
      const fs = this._fahrstundeZiel(schuelerId, fsId, !leer);
      if (!fs) return null;
      if (leer) delete fs.notiz; else fs.notiz = String(text);
      this.speichern();
      return fs;
    }

    fahrstundeDatumSetzen(schuelerId, fsId, tag) {
      if (!gueltigesDatum(tag)) throw new Error("Ungültiges Datum.");
      if (tag > tagSchluessel(this.jetzt())) throw new Error("Das Datum darf nicht in der Zukunft liegen.");
      const s = this.schuelerById(schuelerId);
      const fs = this.fahrstunde(schuelerId, fsId);
      const alt = new Date(fs.datum);
      const [j, m, t] = tag.split("-").map(Number);
      fs.datum = new Date(j, m - 1, t, alt.getHours(), alt.getMinutes(), alt.getSeconds()).toISOString();
      s.fahrstunden.sort((a, b) => new Date(a.datum) - new Date(b.datum));
      this.speichern();
    }

    fahrstundeLoeschen(schuelerId, fsId) {
      const s = this.schuelerById(schuelerId);
      s.fahrstunden = s.fahrstunden.filter((x) => x.id !== fsId);
      this.speichern();
    }

    /** Summe aller Fehler einer Stunde */
    fahrstundeSumme(fs) {
      return Object.values(fs.fehler).reduce((n, f) => n + f.anzahl, 0);
    }

    /** Fehler einer Stunde, häufigste zuerst: [{ id, name, ar?, anzahl }] */
    fahrstundeFehlerListe(fs) {
      return Object.entries(fs.fehler).map(([id, f]) => ({ id, ...f }))
        .sort((a, b) => b.anzahl - a.anzahl || a.name.localeCompare(b.name, "de"));
    }

    /**
     * Häufigste Fehler über die letzten Fahrstunden: [{ id, name, ar?, anzahl, stunden }]
     * @param stundenAnzahl wie viele der letzten Stunden (Standard: alle)
     */
    haeufigsteFehler(schuelerId, stundenAnzahl) {
      const liste = this.fahrstunden(schuelerId).slice(0, stundenAnzahl || undefined);
      const summe = new Map();
      for (const fs of liste) {
        for (const [id, f] of Object.entries(fs.fehler)) {
          const e = summe.get(id) || { id, name: f.name, ar: f.ar, anzahl: 0, stunden: 0 };
          e.anzahl += f.anzahl;
          e.stunden += 1;
          summe.set(id, e);
        }
      }
      return [...summe.values()]
        .sort((a, b) => b.anzahl - a.anzahl || b.stunden - a.stunden || a.name.localeCompare(b.name, "de"));
    }

    /** Bestanden, wenn die letzte praktische Prüfung bestanden ist. */
    fuehrerscheinBestanden(schuelerId) {
      const liste = this.pruefungen(schuelerId);
      return !!liste.length && this.pruefungAuswertung(schuelerId, liste[liste.length - 1].id).status === "bestanden";
    }

    /** Die neueste Simulation, in der schon etwas bewertet ist (auch von früheren Tagen). */
    letzteBewerteteSimulation(schuelerId) {
      return this.simulationen(schuelerId).find((x) => Object.keys(x.bewertung).length) || null;
    }

    /**
     * Prüfungsreif: alle Voraussetzungen und Sonderfahrten erledigt und
     * die letzte bewertete Simulation bestanden.
     */
    pruefungsreif(schuelerId) {
      const uebrige = this.kategorien("pruefung").flatMap((k) => k.punkte).filter((p) => p.art !== "ampel");
      const letzte = this.letzteBewerteteSimulation(schuelerId);
      return uebrige.every((p) => this.erledigt(schuelerId, p.id)) && !!letzte &&
        this.pruefungsErgebnis(schuelerId, letzte.id).status === "bestanden";
    }

    /** { fertig, gesamt } für eine Kategorie (katId) oder eine ganze Karte ({ karte }) */
    fortschritt(schuelerId, auswahl, simId) {
      const kats = typeof auswahl === "string" ? [this.kategorie(auswahl)]
        : this.kategorien(auswahl && auswahl.karte);
      const punkte = kats.flatMap((k) => k.punkte);
      const fertig = punkte.filter((p) => this.erledigt(schuelerId, p.id, simId)).length;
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

  const api = {
    Karte, STUFEN, BEHERRSCHT, AMPEL, GRUEN, GELB, ROT, KARTEN, standardDaten, gueltig, migrieren, tagSchluessel,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else global.Ausbildungskarte = api;
})(typeof window !== "undefined" ? window : globalThis);
