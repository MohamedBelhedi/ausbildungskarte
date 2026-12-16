/**
 * Oberfläche der Ausbildungsdiagrammkarte.
 * Ansichten über die Adresse: #/                          → Schülerliste
 *                             #/s/<id>                    → Ausbildungskarte eines Schülers
 *                             #/s/<id>/pruefung           → Prüfungskarte (Simulation von heute)
 *                             #/s/<id>/pruefung/<simId>   → eine frühere Prüfungssimulation
 *                             #/s/<id>/pp/<pruefId>       → Karte einer praktischen Prüfung
 *                             #/s/<id>/fahrstunde         → Fahrstunde von heute (Fehler antippen)
 *                             #/s/<id>/fs/<fsId>          → eine frühere Fahrstunde
 */
(function () {
  "use strict";

  const { Karte, STUFEN, AMPEL, GRUEN, GELB, ROT, KARTEN } = window.Ausbildungskarte;
  const Ausbildungskarte = window.Ausbildungskarte;
  const Arabisch = window.Arabisch;
  const SCHLUESSEL = "ausbildungskarte";
  const SICHERUNG = "ausbildungskarte-letzte-sicherung";

  const karte = new Karte({
    laden() {
      try { return JSON.parse(localStorage.getItem(SCHLUESSEL)); } catch (e) { return null; }
    },
    speichern(daten) {
      try {
        localStorage.setItem(SCHLUESSEL, JSON.stringify(daten));
      } catch (e) {
        alert("Speichern fehlgeschlagen: " + e.message);
      }
    },
  });
  karte.speichern();

  // Browser bitten, die Daten nicht automatisch zu löschen.
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  const app = document.getElementById("app");
  let bearbeiten = false;
  let installEreignis = null;

  // ---------- Hilfen ----------

  /** Element bauen. Text wird immer als Text gesetzt (kein HTML). */
  function el(tag, attrs, ...kinder) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (k === "class") e.className = v;
      else if (k === "style") e.style.cssText = v;
      else e.setAttribute(k, v === true ? "" : v);
    }
    for (const kind of kinder.flat()) {
      if (kind == null || kind === false) continue;
      e.append(kind instanceof Node ? kind : document.createTextNode(String(kind)));
    }
    return e;
  }

  const balken = (fertig, gesamt) =>
    el("div", { class: "balken" },
      el("span", { style: `width:${gesamt ? Math.round((fertig / gesamt) * 100) : 0}%` }));

  const DATUM_FORMAT = { day: "2-digit", month: "2-digit", year: "numeric" };
  const datum = (iso) => new Date(iso).toLocaleDateString("de-DE", DATUM_FORMAT);
  /** "JJJJ-MM-TT" als deutsches Datum (Mittag, damit keine Zeitzone den Tag verschiebt). */
  const tagText = (t) => new Date(t + "T12:00:00").toLocaleDateString("de-DE", DATUM_FORMAT);
  const heuteSchluessel = () => Ausbildungskarte.tagSchluessel(new Date());

  const istInstalliert = () =>
    window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

  const istIOS = () =>
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  // ---------- Dialoge ----------

  const dialog = document.getElementById("dialog");
  const dTitel = document.getElementById("dialog-titel");
  const dText = document.getElementById("dialog-text");
  const dEingabe = document.getElementById("dialog-eingabe");
  const dOk = document.getElementById("dialog-ok");
  let dialogFertig = null;

  document.getElementById("dialog-abbrechen").addEventListener("click", () => dialog.close("abbrechen"));
  dialog.addEventListener("close", () => {
    if (!dialogFertig) return;
    const fertig = dialogFertig;
    dialogFertig = null;
    fertig(dialog.returnValue === "ok");
  });

  const dAbbrechen = document.getElementById("dialog-abbrechen");

  function oeffneDialog({ titel, text = "", eingabe = null, hinweis = "", ok = "OK", gefahr = false,
    pin = false, zahl = false, datumFeld = false, nurOk = false, leerErlaubt = false }) {
    if (dialog.open) {
      // Offenen Dialog sofort als „abgebrochen“ beenden, bevor der neue übernimmt.
      const alt = dialogFertig;
      dialogFertig = null;
      dialog.close();
      if (alt) alt(false);
    }
    dTitel.textContent = titel;
    dEingabe.type = pin ? "password" : datumFeld ? "date" : "text";
    dEingabe.inputMode = pin || zahl ? "numeric" : "text";
    dEingabe.maxLength = pin ? 8 : zahl ? 2 : 120;
    dAbbrechen.hidden = nurOk;
    dText.textContent = text;
    dEingabe.hidden = eingabe === null;
    dEingabe.value = eingabe || "";
    dEingabe.placeholder = hinweis;
    dEingabe.required = eingabe !== null && !leerErlaubt;
    dEingabe.dir = "auto";
    dOk.textContent = ok;
    dOk.className = "knopf" + (gefahr ? " rot" : "");
    dialog.returnValue = "";
    return new Promise((resolve) => {
      dialogFertig = (bestaetigt) => {
        if (eingabe === null) resolve(bestaetigt);
        else if (leerErlaubt) resolve(bestaetigt ? dEingabe.value.trim() : null);
        else resolve(bestaetigt && dEingabe.value.trim() ? dEingabe.value.trim() : null);
      };
      dialog.showModal();
      if (eingabe !== null && !datumFeld) setTimeout(() => { dEingabe.focus(); dEingabe.select(); }, 50);
    });
  }

  const zeigeHinweis = (titel, text) => oeffneDialog({ titel, text, nurOk: true });

  const fragePin = (titel, text) =>
    oeffneDialog({ titel, text, eingabe: "", hinweis: "4 bis 8 Ziffern", ok: "Weiter", pin: true });

  const frageText = (titel, hinweis, vorgabe = "") =>
    oeffneDialog({ titel, eingabe: vorgabe, hinweis, ok: "Speichern" });

  /** Datum abfragen ("JJJJ-MM-TT"), null bei Abbruch. */
  async function frageDatum(titel, text, vorgabe) {
    const t = await oeffneDialog({ titel, text, eingabe: vorgabe, ok: "Speichern", datumFeld: true });
    return t && /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null;
  }

  const frageLoeschen = (text) =>
    oeffneDialog({ titel: "Wirklich löschen?", text, ok: "Löschen", gefahr: true });

  /** Impressum, Datenschutz und Quellcode – auf der Startseite und auf dem Sperrbildschirm erreichbar. */
  const rechtlicheLinks = () => el("p", { class: "fuss" },
    el("a", { href: "anleitung.html" }, "Installieren"), " · ",
    el("a", { href: "impressum.html" }, "Impressum"), " · ",
    el("a", { href: "datenschutz.html" }, "Datenschutz"), " · ",
    el("a", { href: "https://github.com/MohamedBelhedi/ausbildungskarte", rel: "noopener" }, "Open Source"));

  // ---------- Ansicht 1: Schülerliste ----------

  function zeigeListe() {
    const schueler = [...karte.schueler].sort((a, b) => a.name.localeCompare(b.name, "de"));
    const kinder = [];

    if (!istInstalliert() && !localStorage.getItem("hinweis-weg")) {
      const text = istIOS()
        ? "Tipp: In Safari unten auf „Teilen“ und dann „Zum Home-Bildschirm“ tippen – dann ist die Karte wie eine App installiert und funktioniert offline."
        : "Tipp: Über das Browser-Menü „App installieren“ bzw. „Zum Startbildschirm hinzufügen“ wählen – dann funktioniert die Karte wie eine App, auch offline.";
      kinder.push(el("div", { class: "hinweis" },
        el("button", { class: "mini", "aria-label": "Hinweis schließen",
          onclick: () => { localStorage.setItem("hinweis-weg", "1"); render(); } }, "OK"),
        text, " ", el("a", { href: "anleitung.html" }, "Anleitung Schritt für Schritt"),
        installEreignis && el("div", { style: "margin-top:10px" },
          el("button", { class: "knopf", onclick: installieren }, "Jetzt installieren"))));
    }

    if (!schueler.length) {
      kinder.push(el("p", { class: "leer" },
        "Noch keine Fahrschüler eingetragen.", el("br"),
        "Unten auf „+ Fahrschüler“ tippen."));
    }

    for (const s of schueler) {
      const { fertig, gesamt } = karte.fortschritt(s.id, { karte: "ausbildung" });
      const pruefung = karte.fortschritt(s.id, { karte: "pruefung" });
      const bereit = karte.pruefungsreif(s.id);
      const bestanden = karte.fuehrerscheinBestanden(s.id);
      kinder.push(el("button", { class: "schueler", onclick: () => { location.hash = "#/s/" + s.id; } },
        el("span", { class: "name" }, s.name,
          el("small", { class: bereit || bestanden ? "bereit" : "" },
            bestanden ? "Prüfung bestanden ✓" : bereit ? "Prüfungsreif" : `Prüfung ${pruefung.fertig}/${pruefung.gesamt}`)),
        balken(fertig, gesamt),
        el("span", { class: "zahl" }, `${fertig}/${gesamt}`)));
    }

    const letzte = localStorage.getItem(SICHERUNG);
    kinder.push(el("div", { class: "menue" },
      el("button", { class: "knopf grau voll", onclick: sichern }, "Sicherung speichern"),
      el("button", { class: "knopf grau voll", onclick: () => document.getElementById("import-datei").click() },
        "Sicherung wiederherstellen"),
      pinGespeichert()
        ? [el("button", { class: "knopf grau voll", onclick: pinAendern }, "PIN ändern"),
          el("button", { class: "knopf grau voll", onclick: pinAusschalten }, "PIN-Sperre ausschalten")]
        : el("button", { class: "knopf grau voll", onclick: pinEinrichten }, "PIN-Sperre einrichten"),
      el("p", { class: "leer", style: "padding:4px" },
        letzte ? `Letzte Sicherung: ${datum(letzte)}` : "Noch keine Sicherung gespeichert.",
        el("br"), "Alle Daten bleiben nur auf diesem Gerät."),
      rechtlicheLinks()));

    app.replaceChildren(
      el("header", { class: "kopf" }, el("h1", {}, "Ausbildungsdiagrammkarte")),
      el("div", { class: "inhalt" }, kinder),
      el("div", { class: "leiste-unten" },
        el("button", { class: "knopf", onclick: neuerSchueler }, "+ Fahrschüler")));
  }

  async function neuerSchueler() {
    const name = await frageText("Neuer Fahrschüler", "Vor- und Nachname");
    if (!name) return;
    const beginn = await frageDatum("Ausbildungsbeginn",
      `Seit wann ist „${name}“ bei dir in der Ausbildung?`, heuteSchluessel());
    const s = karte.schuelerHinzufuegen(name, beginn || undefined);
    location.hash = "#/s/" + s.id;
  }

  // ---------- Ansicht 2: Karte eines Schülers ----------

  /** Reiter oben: Ausbildung · Prüfung · Fahrstunde */
  function reiter(id, aktiv) {
    const liste = [["ausbildung", "Ausbildung", ""], ["pruefung", "Prüfung", "/pruefung"], ["fahrstunde", "Fahrstunde", "/fahrstunde"]];
    return el("div", { class: "reiter", role: "tablist" },
      liste.map(([k, text, pfad]) => el("button", {
        role: "tab", "aria-selected": k === aktiv ? "true" : "false",
        class: k === aktiv ? "aktiv" : "",
        onclick: () => { location.hash = `#/s/${id}${pfad}`; },
      }, text)));
  }

  function zeigeSchueler(id, kartenId) {
    const s = karte.schuelerById(id);
    if (!s) { location.hash = "#/"; return; }
    const istPruefung = kartenId === "pruefung";
    const { fertig, gesamt } = karte.fortschritt(id, { karte: kartenId });
    const bereit = istPruefung && karte.pruefungsreif(id);

    const inhalt = [
      reiter(id, kartenId),
      el("div", { class: "gesamt" },
        el("div", { class: "zeile" },
          el("span", {}, `${fertig} von ${gesamt} ${istPruefung ? "erledigt" : "beherrscht"}`),
          !istPruefung && el("button", { class: "link klein", "aria-label": "Ausbildungsbeginn ändern",
            onclick: () => beginnAendern(s) }, `Ausbildung seit ${tagText(s.beginn)}`)),
        balken(fertig, gesamt)),
      bereit && el("div", { class: "bereit-hinweis" }, "Alles erledigt und Simulation bestanden – bereit für die Prüfung."),
      istPruefung && ergebnisKasten(s, null),
      istPruefung
        ? el("div", { class: "legende" },
          [["--a1", AMPEL[GRUEN]], ["--a2", AMPEL[GELB]], ["--a3", AMPEL[ROT]]]
            .map(([f, n]) => el("span", { style: `--farbe:var(${f})` }, n)))
        : el("div", { class: "legende" },
          STUFEN.map((n, i) => el("span", { style: `--farbe:var(--s${i})` }, n))),
    ];

    for (const kat of karte.kategorien(kartenId)) inhalt.push(kategorieBlock(s, kat));
    if (istPruefung) {
      const heute = karte.simulationHeute(id);
      inhalt.push(notizFeld("Notizen zur Simulation heute", heute && heute.notiz,
        (t) => karte.simulationNotizSetzen(id, null, t), "z. B. Strecke, was gut lief, was noch geübt werden muss"));
    } else {
      inhalt.push(notizFeld("Notizen zur Ausbildung", karte.ausbildungsNotiz(id),
        (t) => karte.ausbildungsNotizSetzen(id, t), "z. B. Stärken, Schwächen, was in der nächsten Stunde dran ist"));
    }
    if (istPruefung) inhalt.push(praktischePruefungen(s), fruehereSimulationen(s));

    if (bearbeiten) {
      inhalt.push(el("div", { class: "menue" },
        el("button", { class: "knopf grau voll", onclick: async () => {
          const n = await frageText("Neue Kategorie", istPruefung ? "z. B. Prüfungsstrecke" : "z. B. Autobahn, Überlandfahrt");
          if (n) { karte.kategorieHinzufuegen(n, kartenId); render(); }
        } }, "+ Neue Kategorie"),
        istPruefung && el("button", { class: "knopf grau voll", onclick: async () => {
          const z = await frageZahl("Fehlergrenze: ab wie vielen leichten Fehlern nicht bestanden?", karte.fehlerGrenze);
          if (z) { karte.fehlerGrenzeSetzen(z); render(); }
        } }, `Fehlergrenze ändern (jetzt: ab ${karte.fehlerGrenze} leichten Fehlern)`),
        el("button", { class: "knopf grau voll", onclick: async () => {
          const n = await frageText("Name ändern", "Vor- und Nachname", s.name);
          if (n) { karte.schuelerUmbenennen(id, n); render(); }
        } }, "Namen ändern"),
        !istPruefung && el("button", { class: "knopf grau voll", onclick: () => beginnAendern(s) }, "Ausbildungsbeginn ändern"),
        el("button", { class: "knopf rot voll", onclick: async () => {
          if (await frageLoeschen(`Fahrschüler „${s.name}“ mit allen Einträgen löschen?`)) {
            karte.schuelerLoeschen(id); bearbeiten = false; location.hash = "#/";
          }
        } }, "Fahrschüler löschen")));
    } else {
      inhalt.push(el("div", { class: "menue" },
        el("button", { class: "knopf grau voll", onclick: () => pdfErstellen(s, kartenId) },
          "PDF erstellen (teilen / drucken)"),
        el("button", { class: "knopf grau voll", onclick: () => protokollZweisprachig(s, kartenId) },
          "PDF Deutsch / Arabisch", el("span", { lang: "ar" }, " · عربي"))));
    }

    app.replaceChildren(
      el("header", { class: "kopf" },
        el("button", { onclick: () => { bearbeiten = false; location.hash = "#/"; }, "aria-label": "Zurück zur Liste" }, "‹ Zurück"),
        el("h1", {}, s.name),
        el("button", { class: bearbeiten ? "aktiv" : "", onclick: () => { bearbeiten = !bearbeiten; render(); } },
          bearbeiten ? "Fertig" : "Bearbeiten")),
      el("div", { class: "inhalt" }, inhalt));
  }

  /** Anzeige-Text und Farbe eines Punktes je nach Art */
  function anzeige(s, p) {
    const wert = karte.stufe(s.id, p.id);
    if (p.art === "haken") return { text: wert ? "erledigt" : "offen", farbe: wert ? 3 : 0 };
    if (p.art === "zaehler") {
      return { text: `${wert} / ${p.ziel}`, farbe: wert >= p.ziel ? 3 : wert > 0 ? 2 : 0 };
    }
    if (p.art === "ampel") return { text: AMPEL[wert], ampel: wert };
    return { text: STUFEN[wert], farbe: wert };
  }

  /**
   * Notizfeld: speichert bei jeder Eingabe, ohne die Seite neu aufzubauen (Cursor bleibt).
   */
  function notizFeld(titel, wert, setzen, hinweis) {
    const feld = el("textarea", {
      class: "notiz", rows: "4", maxlength: "10000", placeholder: hinweis, "aria-label": titel,
      oninput: () => setzen(feld.value),
    });
    feld.value = wert || "";
    const groesse = () => { feld.style.height = "auto"; feld.style.height = Math.max(feld.scrollHeight, 96) + "px"; };
    feld.addEventListener("input", groesse);
    requestAnimationFrame(groesse);
    return el("section", { class: "kategorie notizen" },
      el("div", { class: "kategorie-kopf" }, el("h2", {}, titel)),
      feld);
  }

  /** Zeile mit OK / leicht / schwer; nochmal tippen entfernt die Bewertung. */
  function ampelZeile(name, wert, setzen) {
    const knopf = (farbe, kurz) => el("button", {
      class: `ampel-knopf a${farbe}` + (wert === farbe ? " an" : ""),
      "aria-pressed": wert === farbe ? "true" : "false",
      "aria-label": `${name}: ${AMPEL[farbe]}`,
      onclick: () => { setzen(farbe); render(); },
    }, kurz);
    return el("div", { class: "punkt" + (wert ? ` bewertet-${wert}` : "") },
      el("span", { class: "name" }, name),
      el("div", { class: "ampel" }, knopf(GRUEN, "OK"), knopf(GELB, "leicht"), knopf(ROT, "schwer")));
  }

  function kategorieBlock(s, kat) {
    const { fertig, gesamt } = karte.fortschritt(s.id, kat.id);
    const kopf = el("div", { class: "kategorie-kopf" + (bearbeiten ? " bearbeiten" : "") },
      el("h2", {}, kat.name),
      !bearbeiten && el("span", { class: "zahl" }, `${fertig}/${gesamt}`),
      bearbeiten && el("button", { class: "mini", onclick: async () => {
        const n = await frageText("Kategorie umbenennen", "Name", kat.name);
        if (n) { karte.kategorieUmbenennen(kat.id, n); render(); }
      } }, "Umbenennen"),
      bearbeiten && el("button", { class: "mini", lang: "ar", "aria-label": "Arabische Bezeichnung",
        onclick: () => arabischAendern(kat, null) }, "عربي"),
      bearbeiten && el("button", { class: "mini", onclick: () => kategorieKopieren(kat) },
        kat.karte === "pruefung" ? "In Ausbildung kopieren" : "In Prüfung kopieren"),
      bearbeiten && el("button", { class: "mini rot", onclick: async () => {
        if (await frageLoeschen(`Kategorie „${kat.name}“ mit allen Punkten für alle Schüler löschen?`)) {
          karte.kategorieLoeschen(kat.id); render();
        }
      } }, "Löschen"));

    const punkte = kat.punkte.map((p) => {
      const { text, farbe } = anzeige(s, p);
      if (bearbeiten) {
        return el("div", { class: "punkt bearbeiten-zeile" },
          el("span", { class: "name" }, p.name,
            Arabisch.name(p) !== p.name && el("small", { class: "ar-name", lang: "ar", dir: "rtl" }, Arabisch.name(p))),
          el("button", { class: "mini", lang: "ar", "aria-label": `${p.name}: arabische Bezeichnung`,
            onclick: () => arabischAendern(kat, p) }, "عربي"),
          el("button", { class: "mini", onclick: async () => {
            const n = await frageText("Punkt umbenennen", "Bezeichnung", p.name);
            if (n) { karte.punktUmbenennen(kat.id, p.id, n); render(); }
          } }, "Ändern"),
          p.art === "zaehler" && el("button", { class: "mini", onclick: async () => {
            const z = await frageZahl(`Anzahl für „${p.name}“`, p.ziel);
            if (z) { karte.punktZielSetzen(p.id, z); render(); }
          } }, `Ziel ${p.ziel}`),
          el("button", { class: "mini rot", onclick: async () => {
            if (await frageLoeschen(`„${p.name}“ für alle Schüler löschen?`)) {
              karte.punktLoeschen(kat.id, p.id); render();
            }
          } }, "Löschen"));
      }
      if (p.art === "ampel") {
        // Ampel: je ein Knopf für grün / gelb / rot; nochmal tippen entfernt die Bewertung
        return ampelZeile(p.name, karte.stufe(s.id, p.id), (farbe) => karte.ampelSetzen(s.id, p.id, farbe));
      }
      if (p.art === "zaehler") {
        // Zähler: eigene Knöpfe für − und +
        return el("div", { class: "punkt" },
          el("span", { class: "name" }, p.name),
          el("span", { class: `stufe stufe-${farbe} schmal` }, text),
          el("button", { class: "zaehl-knopf", "aria-label": `${p.name}: eine weniger`,
            onclick: () => { karte.zaehlerMinus(s.id, p.id); render(); } }, "−"),
          el("button", { class: "zaehl-knopf", "aria-label": `${p.name}: eine mehr`,
            onclick: () => { karte.stufeWeiter(s.id, p.id); render(); } }, "+"));
      }
      // Ganze Zeile antippen = nächste Stufe bzw. Haken umschalten
      return el("button", {
        class: "punkt",
        "aria-label": `${p.name}: ${text}. Antippen zum Ändern.`,
        onclick: () => { karte.stufeWeiter(s.id, p.id); render(); },
      },
        el("span", { class: "name" }, p.name),
        el("span", { class: `stufe stufe-${farbe}` }, text));
    });

    if (!kat.punkte.length) {
      punkte.push(el("p", { class: "punkt-leer" }, "Noch keine Punkte. Eigene Punkte hier eintragen:"));
    }

    return el("section", { class: "kategorie" }, kopf,
      kat.hinweis && el("p", { class: "kategorie-hinweis" }, kat.hinweis),
      punkte,
      el("button", { class: "link", onclick: async () => {
        const n = await frageText(`Neuer Punkt: ${kat.name}`,
          kat.karte === "pruefung" ? "z. B. Prüfungsstrecke abgefahren" : "z. B. Kreisverkehr am Bahnhof");
        if (!n) return;
        let ziel;
        if (kat.art === "zaehler") {
          ziel = await frageZahl(`Anzahl für „${n}“`, 1);
          if (!ziel) return;
        }
        karte.punktHinzufuegen(kat.id, n, ziel);
        render();
      } }, `+ Punkt zu „${kat.name}“`));
  }

  /** Eigene arabische Bezeichnung für Kategorie (p null) oder Punkt */
  async function arabischAendern(kat, p) {
    const obj = p || kat;
    const standard = Arabisch.uebersetzen(obj.name);
    const t = await oeffneDialog({
      titel: "Arabische Bezeichnung",
      text: `Für das zweisprachige PDF: „${obj.name}“. ` +
        (standard ? "Leer lassen = Standardübersetzung." : "Leer lassen = der deutsche Text erscheint auch auf der arabischen Seite."),
      eingabe: obj.ar || "", hinweis: standard || "auf Arabisch", ok: "Speichern", leerErlaubt: true,
    });
    if (t === null) return;
    karte.arabischSetzen(kat.id, p ? p.id : null, t);
    render();
  }

  async function kategorieKopieren(kat) {
    const ziel = kat.karte === "pruefung" ? "ausbildung" : "pruefung";
    const zielName = ziel === "pruefung" ? "Prüfungskarte" : "Ausbildungskarte";
    const ok = await oeffneDialog({
      titel: `„${kat.name}“ kopieren?`,
      text: `Die Kategorie mit ${kat.punkte.length} Punkten kommt zusätzlich in die ${zielName} – für alle Schüler. ` +
        (ziel === "pruefung" ? "Dort wird mit OK / leicht / schwer bewertet." : "Dort mit besprochen / geübt / beherrscht.") +
        " Gibt es sie dort schon, werden nur fehlende Punkte ergänzt.",
      ok: "Kopieren",
    });
    if (!ok) return;
    const { neu } = karte.kategorieKopieren(kat.id, ziel);
    await zeigeHinweis("Kopiert", neu
      ? `${neu} ${neu === 1 ? "Punkt" : "Punkte"} von „${kat.name}“ ${neu === 1 ? "steht" : "stehen"} jetzt auch in der ${zielName}.`
      : `Alle Punkte von „${kat.name}“ waren schon in der ${zielName}.`);
    render();
  }

  async function beginnAendern(s) {
    const t = await frageDatum("Ausbildungsbeginn", `Seit wann ist „${s.name}“ bei dir in der Ausbildung?`, s.beginn);
    if (t) { karte.beginnSetzen(s.id, t); render(); }
  }

  const simDatum = (sim) => sim.ohneDatum ? "Datum unbekannt" : datum(sim.datum);

  async function simDatumAendern(s, sim) {
    const vorgabe = sim.ohneDatum ? heuteSchluessel() : Ausbildungskarte.tagSchluessel(new Date(sim.datum));
    const t = await frageDatum("Datum der Prüfungssimulation", "An welchem Tag war diese Prüfungsfahrt?", vorgabe);
    if (!t) return;
    try {
      karte.simulationDatumSetzen(s.id, sim.id, t);
    } catch (e) {
      await zeigeHinweis("Datum nicht gespeichert", e.message);
    }
    render();
  }

  const STATUS_TEXT = { bestanden: "Bestanden", nicht_bestanden: "Nicht bestanden", offen: "Noch keine Bewertung" };

  /**
   * Auswertung einer Prüfungssimulation: Fehler zählen, bestanden oder nicht.
   * simId null = Simulation von heute (bearbeitbar), sonst eine frühere (nur ansehen).
   */
  function ergebnisKasten(s, simId) {
    const e = karte.pruefungsErgebnis(s.id, simId || undefined);
    const heute = !simId;
    const nichtGeprueft = e.offen ? ` · ${e.offen} nicht geprüft` : "";
    const grund = e.schwer > 0 ? `Schwerer Fehler${nichtGeprueft}`
      : e.status === "nicht_bestanden" ? `${e.leicht} leichte Fehler – Grenze ist ${e.grenze}${nichtGeprueft}`
        : e.status === "offen"
          ? (heute ? "Punkte mit OK, leicht oder schwer bewerten. Nicht gefahrene Punkte einfach leer lassen." : "")
          : e.offen ? `${e.offen} Punkte nicht geprüft – zählen nicht mit` : "Alle Punkte bewertet";
    const wann = heute ? `Prüfungssimulation heute, ${datum(new Date())}`
      : !e.datum ? "Prüfungssimulation, Datum unbekannt"
        : `Prüfungssimulation vom ${datum(e.datum)}, ${new Date(e.datum).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr`;
    const bewertet = e.gesamt - e.offen > 0;
    const sim = simId ? karte.simulation(s.id, simId) : karte.simulationHeute(s.id);
    return el("div", { class: `ergebnis ergebnis-${e.status}` },
      el("div", { class: "ergebnis-datum" }, wann,
        sim && bewertet && el("button", { class: "link klein datum-aendern", onclick: () => simDatumAendern(s, sim) },
          "Datum ändern")),
      el("div", { class: "ergebnis-kopf" },
        el("strong", {}, STATUS_TEXT[e.status]),
        grund && el("span", {}, grund)),
      el("div", { class: "ergebnis-zahlen" },
        el("span", {}, el("b", {}, e.ohneFehler), " ohne Fehler"),
        el("span", {}, el("b", {}, e.leicht), ` leicht (max. ${e.grenze - 1})`),
        el("span", {}, el("b", {}, e.schwer), " schwer")),
      heute && !bewertet && el("p", { class: "ergebnis-tipp" },
        "Die Simulation bekommt automatisch das heutige Datum. Frühere Simulationen bleiben unten gespeichert."),
      heute && bewertet && el("button", { class: "link", onclick: () => {
        karte.neueSimulation(s.id);
        render();
      } }, "Weitere Prüfungssimulation starten"));
  }

  /** Liste der gespeicherten Simulationen (ohne die von heute, die oben steht). */
  function fruehereSimulationen(s) {
    const heute = karte.simulationHeute(s.id);
    const liste = karte.simulationen(s.id).filter((x) => x !== heute && !karte.simulationLeer(x));
    return el("section", { class: "kategorie simulationen" },
      el("div", { class: "kategorie-kopf" },
        el("h2", {}, "Frühere Prüfungssimulationen"),
        el("span", { class: "zahl" }, liste.length)),
      !liste.length && el("p", { class: "punkt-leer" }, "Noch keine. Jede Simulation wird mit Datum hier aufgehoben."),
      liste.map((sim) => {
        const e = karte.pruefungsErgebnis(s.id, sim.id);
        const zeile = el("button", { class: "punkt", onclick: () => { location.hash = `#/s/${s.id}/pruefung/${sim.id}`; } },
          el("span", { class: "name" }, simDatum(sim),
            el("small", {}, ` · ${e.schwer} schwer, ${e.leicht} leicht` + (sim.notiz ? " · Notiz" : ""))),
          el("span", { class: `stufe sim-${e.status}` }, STATUS_TEXT[e.status]));
        if (!bearbeiten) return zeile;
        return el("div", { class: "punkt" },
          el("span", { class: "name" }, simDatum(sim), el("small", {}, ` · ${STATUS_TEXT[e.status]}`)),
          el("button", { class: "mini rot", onclick: async () => {
            if (await frageLoeschen(`Prüfungssimulation (${simDatum(sim)}) löschen?`)) {
              karte.simulationLoeschen(s.id, sim.id); render();
            }
          } }, "Löschen"));
      }));
  }

  // ---------- Praktische Prüfungen (beim Prüfer) ----------

  const pruefungTitel = (e) => `${e.versuch}. praktische Prüfung`;

  function praktischePruefungen(s) {
    const liste = karte.pruefungen(s.id);
    return el("section", { class: "kategorie pruefungen" },
      el("div", { class: "kategorie-kopf" },
        el("h2", {}, "Praktische Prüfungen"),
        el("span", { class: "zahl" }, liste.length)),
      !liste.length && el("p", { class: "punkt-leer" },
        "Am Prüfungstag eine Prüfungskarte anlegen. Alle Punkte dieser Karte werden übernommen, auch eigene."),
      liste.map((p) => {
        const e = karte.pruefungAuswertung(s.id, p.id);
        return el("button", { class: "punkt", onclick: () => { location.hash = `#/s/${s.id}/pp/${p.id}`; } },
          el("span", { class: "name" }, pruefungTitel(e), el("small", {}, ` · ${tagText(p.tag)}`)),
          el("span", { class: `stufe sim-${e.status}` }, STATUS_TEXT[e.status]));
      }),
      el("button", { class: "knopf voll", onclick: async () => {
        const t = await frageDatum("Praktische Prüfung", `Prüfungstag von „${s.name}“:`, heuteSchluessel());
        if (!t) return;
        const p = karte.pruefungAnlegen(s.id, t);
        location.hash = `#/s/${s.id}/pp/${p.id}`;
      } }, "+ Praktische Prüfung eintragen"));
  }

  function zeigePruefung(id, pruefId) {
    const s = karte.schuelerById(id);
    const p = s && karte.pruefungById(id, pruefId);
    if (!p) { location.hash = s ? `#/s/${id}/pruefung` : "#/"; return; }
    const e = karte.pruefungAuswertung(id, pruefId);
    const grund = e.schwer > 0 ? "Schwerer Fehler"
      : e.berechnet === "nicht_bestanden" ? `${e.leicht} leichte Fehler – Grenze ist ${e.grenze}`
        : e.berechnet === "offen" ? "Fehler mit leicht oder schwer eintragen, gefahrene Punkte mit OK."
          : e.offen ? `${e.offen} Punkte nicht geprüft – zählen nicht mit` : "Alle Punkte bewertet";
    const prueferKnopf = (wert, text) => el("button", {
      class: `pruefer-knopf ${wert}` + (p.ergebnis === wert ? " an" : ""),
      "aria-pressed": p.ergebnis === wert ? "true" : "false",
      onclick: () => { karte.pruefungErgebnisSetzen(id, pruefId, p.ergebnis === wert ? null : wert); render(); },
    }, text);
    const inhalt = [
      el("div", { class: `ergebnis ergebnis-${e.status}` },
        el("div", { class: "ergebnis-datum" }, `${pruefungTitel(e)} am ${tagText(p.tag)}`,
          el("button", { class: "link klein datum-aendern", onclick: async () => {
            const t = await frageDatum("Prüfungstag", "An welchem Tag war die Prüfung?", p.tag);
            if (t) { karte.pruefungDatumSetzen(id, pruefId, t); render(); }
          } }, "Datum ändern")),
        el("div", { class: "ergebnis-kopf" },
          el("strong", {}, STATUS_TEXT[e.status] + (e.vomPruefer ? " (laut Prüfer)" : "")),
          el("span", {}, e.vomPruefer && e.berechnet !== e.status && e.berechnet !== "offen"
            ? `Nach den eingetragenen Fehlern wäre es „${STATUS_TEXT[e.berechnet]}“.` : grund)),
        el("div", { class: "ergebnis-zahlen" },
          el("span", {}, el("b", {}, e.ohneFehler), " ohne Fehler"),
          el("span", {}, el("b", {}, e.leicht), ` leicht (max. ${e.grenze - 1})`),
          el("span", {}, el("b", {}, e.schwer), " schwer")),
        el("div", { class: "pruefer" },
          el("span", {}, "Ergebnis laut Prüfer:"),
          el("div", {}, prueferKnopf("bestanden", "Bestanden"), prueferKnopf("nicht_bestanden", "Nicht bestanden")))),
      el("div", { class: "legende" },
        [["--a1", AMPEL[GRUEN]], ["--a2", AMPEL[GELB]], ["--a3", AMPEL[ROT]]]
          .map(([f, n]) => el("span", { style: `--farbe:var(${f})` }, n))),
    ];
    for (const kat of p.kategorien) {
      inhalt.push(el("section", { class: "kategorie" },
        el("div", { class: "kategorie-kopf" }, el("h2", {}, kat.name)),
        kat.hinweis && el("p", { class: "kategorie-hinweis" }, kat.hinweis),
        kat.punkte.map((x) => ampelZeile(x.name, karte.pruefungWert(id, pruefId, x.id),
          (farbe) => karte.pruefungBewerten(id, pruefId, x.id, farbe)))));
    }
    inhalt.push(notizFeld("Notizen zur Prüfung", p.notiz, (t) => karte.pruefungNotizSetzen(id, pruefId, t),
      "z. B. Prüfer, Strecke, Rückmeldung nach der Prüfung"));
    inhalt.push(el("div", { class: "menue" },
      el("button", { class: "knopf grau voll", onclick: () => pdfPruefung(s, pruefId) }, "PDF dieser Prüfung erstellen"),
      el("button", { class: "knopf grau voll", onclick: () => protokollZweisprachigPruefung(s, pruefId) },
        "PDF Deutsch / Arabisch", el("span", { lang: "ar" }, " · عربي")),
      el("button", { class: "knopf rot voll", onclick: async () => {
        if (await frageLoeschen(`${pruefungTitel(e)} vom ${tagText(p.tag)} löschen?`)) {
          karte.pruefungLoeschen(id, pruefId); location.hash = `#/s/${id}/pruefung`;
        }
      } }, "Diese Prüfung löschen")));
    app.replaceChildren(
      el("header", { class: "kopf" },
        el("button", { onclick: () => { location.hash = `#/s/${id}/pruefung`; }, "aria-label": "Zurück zur Prüfungskarte" }, "‹ Zurück"),
        el("h1", {}, s.name),
        el("span", {})),
      el("div", { class: "inhalt" }, inhalt));
  }

  // ---------- Fahrstunde: Fehler während der Stunde antippen ----------

  const uhrzeit = (iso) => new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  const hinweisText = (n) => (n === 1 ? "1 Hinweis" : `${n} Hinweise`);

  /** Gezählte Fehler einer Stunde nach den Gruppen der Vorlage; Entferntes unter „Weitere“ */
  function fsGruppiert(fs) {
    const gruppen = [];
    const bekannt = new Set();
    for (const g of karte.fahrstundenVorlage) {
      const eintraege = g.punkte.filter((p) => fs.fehler[p.id])
        .map((p) => { bekannt.add(p.id); return { id: p.id, ...fs.fehler[p.id] }; });
      if (eintraege.length) gruppen.push({ gruppe: g, eintraege });
    }
    const rest = karte.fahrstundeFehlerListe(fs).filter((f) => !bekannt.has(f.id));
    if (rest.length) gruppen.push({ gruppe: { name: "Weitere", ar: Arabisch.TEXTE.weitere }, eintraege: rest });
    return gruppen;
  }

  const kurzFehler = (fs, max = 3) => karte.fahrstundeFehlerListe(fs).slice(0, max)
    .map((f) => `${f.name} ×${f.anzahl}`).join(" · ");

  function zeigeFahrstunde(id, fsId) {
    const s = karte.schuelerById(id);
    if (!s) { location.hash = "#/"; return; }
    const fs = fsId ? karte.fahrstunde(id, fsId) : karte.fahrstundeHeute(id);
    if (fsId && !fs) { location.hash = `#/s/${id}/fahrstunde`; return; }
    const summe = fs ? karte.fahrstundeSumme(fs) : 0;
    const inhalt = [];
    if (!fsId) inhalt.push(reiter(id, "fahrstunde"));

    // Kopf mit Datum und Summe
    const wann = fsId ? `Fahrstunde vom ${datum(fs.datum)}, ${uhrzeit(fs.datum)} Uhr` : `Fahrstunde heute, ${datum(new Date())}`;
    inhalt.push(el("div", { class: "ergebnis fs-kasten" },
      el("div", { class: "ergebnis-datum" }, wann,
        fs && !karte.fahrstundeLeer(fs) && el("button", { class: "link klein datum-aendern", onclick: async () => {
          const t = await frageDatum("Datum der Fahrstunde", "An welchem Tag war die Fahrstunde?",
            Ausbildungskarte.tagSchluessel(new Date(fs.datum)));
          if (!t) return;
          try { karte.fahrstundeDatumSetzen(id, fs.id, t); } catch (e) { await zeigeHinweis("Datum nicht gespeichert", e.message); }
          render();
        } }, "Datum ändern")),
      el("div", { class: "ergebnis-kopf" },
        el("strong", {}, summe ? hinweisText(summe) : "Noch nichts notiert"),
        el("span", {}, fsId ? (kurzFehler(fs) || "Keine Fehler notiert")
          : "Während der Fahrt antippen, was nicht klappt – jeder Tipp zählt eins hoch. Mit − korrigieren.")),
      !fsId && fs && !karte.fahrstundeLeer(fs) && el("button", { class: "link", onclick: () => {
        karte.neueFahrstunde(id); render();
      } }, "Weitere Fahrstunde starten")));

    // Häufigste Fehler über die letzten Stunden
    if (!fsId) {
      const top = karte.haeufigsteFehler(id, 10).slice(0, 5);
      if (top.length) {
        inhalt.push(el("section", { class: "kategorie fs-top" },
          el("div", { class: "kategorie-kopf" }, el("h2", {}, "Häufigste Fehler"),
            el("span", { class: "zahl" }, "letzte 10 Stunden")),
          top.map((f) => el("div", { class: "punkt" },
            el("span", { class: "name" }, f.name),
            el("span", { class: "fs-anzahl" }, `×${f.anzahl}`),
            el("small", { class: "fs-stunden" }, f.stunden === 1 ? "in 1 Stunde" : `in ${f.stunden} Stunden`)))));
      }
    }

    // Gruppen der Vorlage zum Antippen
    const zeile = (name, anzahl, plus, minus) => el("div", { class: "punkt fs-zeile" + (anzahl ? " gezaehlt" : "") },
      el("button", { class: "fs-plus", "aria-label": `${name}: eins mehr (jetzt ${anzahl})`, onclick: () => { plus(); render(); } },
        el("span", { class: "name" }, name),
        el("span", { class: "fs-anzahl" }, anzahl ? `×${anzahl}` : "+")),
      el("button", { class: "zaehl-knopf", "aria-label": `${name}: eins weniger`, disabled: !anzahl,
        onclick: () => { minus(); render(); } }, "−"));

    for (const g of karte.fahrstundenVorlage) {
      const kopf = el("div", { class: "kategorie-kopf" + (bearbeiten ? " bearbeiten" : "") },
        el("h2", {}, g.name),
        !bearbeiten && fs && el("span", { class: "zahl" },
          g.punkte.reduce((n, p) => n + karte.fahrstundeAnzahl(id, fs.id, p.id), 0) || ""),
        bearbeiten && el("button", { class: "mini", onclick: async () => {
          const n = await frageText("Gruppe umbenennen", "Name", g.name);
          if (n) { karte.fsUmbenennen(g.id, null, n); render(); }
        } }, "Umbenennen"),
        bearbeiten && el("button", { class: "mini", lang: "ar", "aria-label": "Arabische Bezeichnung",
          onclick: () => fsArabischAendern(g, null) }, "عربي"),
        bearbeiten && el("button", { class: "mini rot", onclick: async () => {
          if (await frageLoeschen(`Gruppe „${g.name}“ aus der Notizkarte löschen? Frühere Fahrstunden behalten ihre Einträge.`)) {
            karte.fsLoeschen(g.id, null); render();
          }
        } }, "Löschen"));
      const punkte = g.punkte.map((p) => {
        if (bearbeiten) {
          return el("div", { class: "punkt bearbeiten-zeile" },
            el("span", { class: "name" }, p.name,
              Arabisch.name(p) !== p.name && el("small", { class: "ar-name", lang: "ar", dir: "rtl" }, Arabisch.name(p))),
            el("button", { class: "mini", lang: "ar", "aria-label": `${p.name}: arabische Bezeichnung`,
              onclick: () => fsArabischAendern(g, p) }, "عربي"),
            el("button", { class: "mini", onclick: async () => {
              const n = await frageText("Punkt umbenennen", "Bezeichnung", p.name);
              if (n) { karte.fsUmbenennen(g.id, p.id, n); render(); }
            } }, "Ändern"),
            el("button", { class: "mini rot", onclick: async () => {
              if (await frageLoeschen(`„${p.name}“ aus der Notizkarte löschen? Frühere Fahrstunden behalten ihre Einträge.`)) {
                karte.fsLoeschen(g.id, p.id); render();
              }
            } }, "Löschen"));
        }
        const anzahl = fs ? karte.fahrstundeAnzahl(id, fs.id, p.id) : 0;
        return zeile(p.name, anzahl,
          () => karte.fahrstundeZaehlen(id, fsId || null, p, 1),
          () => karte.fahrstundeZaehlen(id, fsId || null, p, -1));
      });
      inhalt.push(el("section", { class: "kategorie" }, kopf, punkte,
        el("button", { class: "link", onclick: async () => {
          const n = await frageText(`Neuer Punkt: ${g.name}`, "z. B. Kreisverkehr Bahnhof: falsche Spur");
          if (n) { karte.fsPunktHinzufuegen(g.id, n); render(); }
        } }, `+ Punkt zu „${g.name}“`)));
    }

    // In einer früheren Stunde: gezählte Punkte, die nicht mehr in der Vorlage stehen
    if (fs) {
      const inVorlage = new Set(karte.fahrstundenVorlage.flatMap((g) => g.punkte.map((p) => p.id)));
      const rest = karte.fahrstundeFehlerListe(fs).filter((f) => !inVorlage.has(f.id));
      if (rest.length) {
        inhalt.push(el("section", { class: "kategorie" },
          el("div", { class: "kategorie-kopf" }, el("h2", {}, "Weitere")),
          rest.map((f) => zeile(f.name, f.anzahl,
            () => karte.fahrstundeZaehlen(id, fs.id, f, 1),
            () => karte.fahrstundeZaehlen(id, fs.id, f, -1)))));
      }
    }

    if (bearbeiten) {
      inhalt.push(el("div", { class: "menue" },
        el("button", { class: "knopf grau voll", onclick: async () => {
          const n = await frageText("Neue Gruppe", "z. B. Stadtverkehr Minden");
          if (n) { karte.fsGruppeHinzufuegen(n); render(); }
        } }, "+ Neue Gruppe")));
    }

    inhalt.push(notizFeld(fsId ? "Notizen zur Fahrstunde" : "Notizen zur Fahrstunde heute", fs && fs.notiz,
      (t) => karte.fahrstundeNotizSetzen(id, fsId || null, t), "z. B. was heute gut lief, was nächstes Mal dran ist"));

    // Frühere Fahrstunden
    if (!fsId) {
      const liste = karte.fahrstunden(id).filter((x) => x !== fs && !karte.fahrstundeLeer(x));
      inhalt.push(el("section", { class: "kategorie simulationen fs-liste" },
        el("div", { class: "kategorie-kopf" }, el("h2", {}, "Frühere Fahrstunden"), el("span", { class: "zahl" }, liste.length)),
        !liste.length && el("p", { class: "punkt-leer" }, "Noch keine. Jede Fahrstunde wird mit Datum hier aufgehoben."),
        liste.map((x) => {
          const n = karte.fahrstundeSumme(x);
          if (bearbeiten) {
            return el("div", { class: "punkt" },
              el("span", { class: "name" }, datum(x.datum), el("small", {}, ` · ${hinweisText(n)}`)),
              el("button", { class: "mini rot", onclick: async () => {
                if (await frageLoeschen(`Fahrstunde vom ${datum(x.datum)} löschen?`)) { karte.fahrstundeLoeschen(id, x.id); render(); }
              } }, "Löschen"));
          }
          return el("button", { class: "punkt", onclick: () => { location.hash = `#/s/${id}/fs/${x.id}`; } },
            el("span", { class: "name" }, datum(x.datum),
              el("small", {}, " · " + (kurzFehler(x, 2) || "nur Notiz"))),
            el("span", { class: "stufe sim-offen" }, hinweisText(n)));
        })));
    }

    if (!bearbeiten) {
      inhalt.push(el("div", { class: "menue" },
        el("button", { class: "knopf grau voll", disabled: !fs, onclick: () => fs && pdfFahrstunde(s, fs.id) },
          "PDF erstellen (teilen / drucken)"),
        el("button", { class: "knopf grau voll", disabled: !fs, onclick: () => fs && protokollZweisprachigFahrstunde(s, fs.id) },
          "PDF Deutsch / Arabisch", el("span", { lang: "ar" }, " · عربي")),
        fsId && el("button", { class: "knopf rot voll", onclick: async () => {
          if (await frageLoeschen(`Fahrstunde vom ${datum(fs.datum)} löschen?`)) {
            karte.fahrstundeLoeschen(id, fs.id); location.hash = `#/s/${id}/fahrstunde`;
          }
        } }, "Diese Fahrstunde löschen")));
    }

    app.replaceChildren(
      el("header", { class: "kopf" },
        fsId
          ? el("button", { onclick: () => { bearbeiten = false; location.hash = `#/s/${id}/fahrstunde`; }, "aria-label": "Zurück zur Fahrstunde" }, "‹ Zurück")
          : el("button", { onclick: () => { bearbeiten = false; location.hash = "#/"; }, "aria-label": "Zurück zur Liste" }, "‹ Zurück"),
        el("h1", {}, s.name),
        el("button", { class: bearbeiten ? "aktiv" : "", onclick: () => { bearbeiten = !bearbeiten; render(); } },
          bearbeiten ? "Fertig" : "Bearbeiten")),
      el("div", { class: "inhalt" }, inhalt));
  }

  async function fsArabischAendern(g, p) {
    const obj = p || g;
    const standard = Arabisch.uebersetzen(obj.name);
    const t = await oeffneDialog({
      titel: "Arabische Bezeichnung",
      text: `Für das zweisprachige PDF: „${obj.name}“. ` +
        (standard ? "Leer lassen = Standardübersetzung." : "Leer lassen = der deutsche Text erscheint auch auf der arabischen Seite."),
      eingabe: obj.ar || "", hinweis: standard || "auf Arabisch", ok: "Speichern", leerErlaubt: true,
    });
    if (t === null) return;
    karte.fsArabischSetzen(g.id, p ? p.id : null, t);
    render();
  }

  // ---------- Ansicht 3: eine frühere Prüfungssimulation (nur ansehen) ----------

  function zeigeSimulation(id, simId) {
    const s = karte.schuelerById(id);
    const sim = s && karte.simulation(id, simId);
    if (!sim) { location.hash = s ? `#/s/${id}/pruefung` : "#/"; return; }
    const inhalt = [ergebnisKasten(s, simId)];
    for (const kat of karte.kategorien("pruefung").filter((k) => k.art === "ampel")) {
      inhalt.push(el("section", { class: "kategorie" },
        el("div", { class: "kategorie-kopf" }, el("h2", {}, kat.name)),
        kat.punkte.map((p) => {
          const wert = karte.stufe(id, p.id, simId);
          return el("div", { class: "punkt" + (wert ? ` bewertet-${wert}` : "") },
            el("span", { class: "name" }, p.name),
            el("span", { class: `stufe ampel-wert a${wert}` }, AMPEL[wert]));
        })));
    }
    inhalt.push(notizFeld("Notizen zur Simulation", sim.notiz, (t) => karte.simulationNotizSetzen(id, simId, t),
      "z. B. Strecke, was gut lief, was noch geübt werden muss"));
    inhalt.push(el("div", { class: "menue" },
      el("button", { class: "knopf grau voll", onclick: () => pdfErstellen(s, "pruefung", simId) },
        "PDF dieser Simulation erstellen"),
      el("button", { class: "knopf grau voll", onclick: () => protokollZweisprachig(s, "pruefung", simId) },
        "PDF Deutsch / Arabisch", el("span", { lang: "ar" }, " · عربي")),
      el("button", { class: "knopf rot voll", onclick: async () => {
        if (await frageLoeschen(`Prüfungssimulation (${simDatum(sim)}) löschen?`)) {
          karte.simulationLoeschen(id, simId); location.hash = `#/s/${id}/pruefung`;
        }
      } }, "Diese Simulation löschen")));
    app.replaceChildren(
      el("header", { class: "kopf" },
        el("button", { onclick: () => { location.hash = `#/s/${id}/pruefung`; }, "aria-label": "Zurück zur Prüfungskarte" }, "‹ Zurück"),
        el("h1", {}, s.name),
        el("span", {})),
      el("div", { class: "inhalt" }, inhalt));
  }

  /** Ganze Zahl von 1 bis 99 abfragen, null bei Abbruch oder Unsinn. */
  async function frageZahl(titel, vorgabe) {
    const t = await oeffneDialog({ titel, eingabe: String(vorgabe), hinweis: "Anzahl", ok: "Speichern", zahl: true });
    const z = Number(t);
    return Number.isInteger(z) && z >= 1 && z <= 99 ? z : null;
  }

  // ---------- PDF ----------

  /**
   * Erzeugt die Karte als PDF-Datei (pdf.js) und gibt sie weiter.
   * window.print() geht in installierten Web-Apps auf dem iPhone nicht – eine Datei überall.
   */
  async function pdfErstellen(s, kartenId, simId) {
    const istPruefung = kartenId === "pruefung";
    simId = simId || undefined;
    const { fertig, gesamt } = karte.fortschritt(s.id, { karte: kartenId }, simId);
    const heute = new Date();
    const titel = istPruefung ? "Prüfungsvorbereitung" : "Ausbildungsdiagrammkarte";
    let info = `Stand: ${datum(heute)} · Ausbildung seit ${tagText(s.beginn)} · ` +
      `${fertig} von ${gesamt} Punkten ` + (istPruefung ? "erledigt" : "beherrscht");
    let ergebnis;
    if (istPruefung) {
      const e = karte.pruefungsErgebnis(s.id, simId);
      const t = { bestanden: "BESTANDEN", nicht_bestanden: "NICHT BESTANDEN", offen: "noch nicht bewertet" }[e.status];
      const vom = e.datum ? ` vom ${datum(e.datum)}` : "";
      ergebnis = {
        text: `Prüfungssimulation${vom}: ${t} – ${e.schwer} schwere, ${e.leicht} leichte Fehler (Grenze ${e.grenze})` +
          (e.offen ? ` · ${e.offen} nicht geprüft` : ""),
        farbe: { bestanden: "gruen", nicht_bestanden: "rot" }[e.status],
      };
    }
    let notiz;
    if (istPruefung) {
      const sim = simId ? karte.simulation(s.id, simId) : karte.simulationHeute(s.id);
      notiz = sim && sim.notiz;
    } else notiz = karte.ausbildungsNotiz(s.id);
    const bytes = PdfKarte.karteAlsPdf({
      titel: `${titel} – ${s.name}`,
      info,
      ergebnis,
      notiz,
      spalten: STUFEN.slice(1),
      abschnitte: karte.kategorien(kartenId).map((kat) => ({
        name: kat.name,
        spaltenName: kat.art === "ampel" ? "Bewertung" : "Stand",
        punkte: kat.punkte.map((p) => p.art === "ampel"
          ? { name: p.name, wert: AMPEL[karte.stufe(s.id, p.id, simId)],
            farbe: ["", "gruen", "gelb", "rot"][karte.stufe(s.id, p.id, simId)] }
          : (p.art === "haken" || p.art === "zaehler")
          // Haken und Zähler: ein Text über alle Stufen-Spalten
          ? { name: p.name, wert: anzeige(s, p).text.replace(" / ", " von "), erledigt: karte.erledigt(s.id, p.id) }
          : { name: p.name, stufe: karte.stufe(s.id, p.id) }),
      })),
    });
    const dateiname = `${istPruefung ? "Pruefungsvorbereitung" : "Ausbildungskarte"}_` +
      `${dateinamenTeil(s.name)}_${Ausbildungskarte.tagSchluessel(simId && !karte.simulation(s.id, simId).ohneDatum
        ? new Date(karte.simulation(s.id, simId).datum) : heute)}.pdf`;
    try {
      await dateiWeitergeben(new File([bytes], dateiname, { type: "application/pdf" }), `${titel} – ${s.name}`);
    } catch (e) {
      if (e.name !== "AbortError") alert("PDF konnte nicht erstellt werden: " + e.message);
    }
  }

  async function pdfPruefung(s, pruefId) {
    const p = karte.pruefungById(s.id, pruefId);
    const e = karte.pruefungAuswertung(s.id, pruefId);
    const t = { bestanden: "BESTANDEN", nicht_bestanden: "NICHT BESTANDEN", offen: "noch kein Ergebnis" }[e.status];
    const bytes = PdfKarte.karteAlsPdf({
      titel: `${pruefungTitel(e)} – ${s.name}`,
      notiz: p.notiz,
      info: `Prüfungstag: ${tagText(p.tag)} · Ausbildung seit ${tagText(s.beginn)}`,
      ergebnis: {
        text: `Ergebnis${e.vomPruefer ? " laut Prüfer" : ""}: ${t} – ${e.schwer} schwere, ${e.leicht} leichte Fehler` +
          (e.offen ? ` · ${e.offen} nicht geprüft` : ""),
        farbe: { bestanden: "gruen", nicht_bestanden: "rot" }[e.status],
      },
      spalten: STUFEN.slice(1),
      abschnitte: p.kategorien.map((kat) => ({
        name: kat.name,
        spaltenName: "Bewertung",
        punkte: kat.punkte.map((x) => {
          const w = karte.pruefungWert(s.id, pruefId, x.id);
          return { name: x.name, wert: AMPEL[w], farbe: ["", "gruen", "gelb", "rot"][w] };
        }),
      })),
    });
    const name = `Pruefung_${e.versuch}_${dateinamenTeil(s.name)}_${p.tag}.pdf`;
    try {
      await dateiWeitergeben(new File([bytes], name, { type: "application/pdf" }), `${pruefungTitel(e)} – ${s.name}`);
    } catch (err) {
      if (err.name !== "AbortError") alert("PDF konnte nicht erstellt werden: " + err.message);
    }
  }

  // ---------- Zweisprachiges Protokoll (Deutsch / Arabisch) ----------

  const AR = () => window.Arabisch;
  const FARBE_STUFE = [null, "blau", "gelb", "gruen"];
  const FARBE_AMPEL = [null, "gruen", "gelb", "rot"];

  const protokollTexte = () => ({
    notizen: { de: "Notizen", ar: AR().TEXTE.notizen },
    fortsetzung: { de: "(Fortsetzung)", ar: AR().TEXTE.fortsetzung },
    unterschrift: { de: "Unterschrift Fahrlehrer/in", ar: AR().TEXTE.unterschrift },
    seite: (i, n) => ({ de: `Seite ${i} von ${n}`, ar: AR().TEXTE.seite(i, n) }),
  });

  /** Wert eines Punktes auf Deutsch und Arabisch, mit Farbe */
  function zweisprachigerWert(s, p, simId) {
    const A = AR(), w = karte.stufe(s.id, p.id, simId);
    if (p.art === "ampel") return { wert: { de: AMPEL[w], ar: A.AMPEL[w] }, farbe: FARBE_AMPEL[w] };
    if (p.art === "haken") return { wert: { de: w ? "erledigt" : "offen", ar: A.HAKEN[w ? 1 : 0] }, farbe: w ? "gruen" : null };
    if (p.art === "zaehler") {
      return { wert: { de: `${w} von ${p.ziel}`, ar: A.TEXTE.zaehler(w, p.ziel) },
        farbe: w >= p.ziel ? "gruen" : w > 0 ? "gelb" : null };
    }
    return { wert: { de: STUFEN[w], ar: A.STUFEN[w] }, farbe: FARBE_STUFE[w] };
  }

  async function protokollTeilen(bauen, dateiname, titel) {
    let bytes;
    try {
      bytes = PdfZweisprachig.protokollAlsPdf(bauen());
    } catch (e) {
      alert("PDF konnte nicht erstellt werden: " + e.message);
      return;
    }
    try {
      await dateiWeitergeben(new File([bytes], dateiname, { type: "application/pdf" }), titel);
    } catch (e) {
      if (e.name !== "AbortError") alert("PDF konnte nicht geteilt werden: " + e.message);
    }
  }

  /** Ausbildungskarte oder Prüfungsvorbereitung (Simulation von heute bzw. simId) */
  function protokollZweisprachig(s, kartenId, simId) {
    const A = AR(), T = A.TEXTE;
    const istPruefung = kartenId === "pruefung";
    simId = simId || undefined;
    const heute = datum(new Date());
    const { fertig, gesamt } = karte.fortschritt(s.id, { karte: kartenId }, simId);
    const sim = istPruefung ? (simId ? karte.simulation(s.id, simId) : karte.simulationHeute(s.id)) : null;
    const tag = Ausbildungskarte.tagSchluessel(sim && !sim.ohneDatum ? new Date(sim.datum) : new Date());
    protokollTeilen(() => {
      let ergebnis;
      if (istPruefung) {
        const e = karte.pruefungsErgebnis(s.id, simId);
        const st = { bestanden: "BESTANDEN", nicht_bestanden: "NICHT BESTANDEN", offen: "noch nicht bewertet" }[e.status];
        const vom = e.datum ? datum(e.datum) : null;
        ergebnis = {
          de: `Prüfungssimulation${vom ? ` vom ${vom}` : ""}: ${st} – ${e.schwer} schwere, ${e.leicht} leichte Fehler ` +
            `(Grenze ${e.grenze})` + (e.offen ? ` · ${e.offen} nicht geprüft` : ""),
          ar: T.simulationErgebnis({ ...e, datum: vom }),
          farbe: { bestanden: "gruen", nicht_bestanden: "rot" }[e.status],
        };
      }
      return {
        titel: {
          de: `${istPruefung ? "Prüfungsvorbereitung" : "Ausbildungsdiagrammkarte"}\n${s.name}`,
          ar: `${istPruefung ? T.pruefungsvorbereitung : T.ausbildungskarte}\n${s.name}`,
        },
        info: [
          { de: `Stand: ${heute}`, ar: T.stand(heute) },
          { de: `Ausbildung seit ${tagText(s.beginn)}`, ar: T.ausbildungSeit(tagText(s.beginn)) },
          istPruefung
            ? { de: `${fertig} von ${gesamt} Punkten erledigt`, ar: T.erledigt(fertig, gesamt) }
            : { de: `${fertig} von ${gesamt} Punkten beherrscht`, ar: T.beherrscht(fertig, gesamt) },
        ],
        ergebnis,
        abschnitte: karte.kategorien(kartenId).filter((k) => k.punkte.length).map((kat) => ({
          de: kat.name, ar: A.name(kat),
          spalte: kat.art === "ampel" ? { de: "Bewertung", ar: T.spalteBewertung } : { de: "Stand", ar: T.spalteStand },
          punkte: kat.punkte.map((p) => ({ de: p.name, ar: A.name(p), ...zweisprachigerWert(s, p, simId) })),
        })),
        notiz: istPruefung ? sim && sim.notiz : karte.ausbildungsNotiz(s.id),
        texte: protokollTexte(),
      };
    }, `${istPruefung ? "Pruefungsvorbereitung" : "Ausbildungskarte"}_${dateinamenTeil(s.name)}_${tag}_DE-AR.pdf`,
    `${istPruefung ? "Prüfungsvorbereitung" : "Ausbildungskarte"} – ${s.name}`);
  }

  function protokollZweisprachigPruefung(s, pruefId) {
    const A = AR(), T = A.TEXTE;
    const p = karte.pruefungById(s.id, pruefId);
    const e = karte.pruefungAuswertung(s.id, pruefId);
    protokollTeilen(() => {
      const st = { bestanden: "BESTANDEN", nicht_bestanden: "NICHT BESTANDEN", offen: "noch kein Ergebnis" }[e.status];
      return {
        titel: { de: `${pruefungTitel(e)}\n${s.name}`, ar: `${T.praktischePruefung(e.versuch)}\n${s.name}` },
        info: [
          { de: `Prüfungstag: ${tagText(p.tag)}`, ar: T.pruefungstag(tagText(p.tag)) },
          { de: `Ausbildung seit ${tagText(s.beginn)}`, ar: T.ausbildungSeit(tagText(s.beginn)) },
        ],
        ergebnis: {
          de: `Ergebnis${e.vomPruefer ? " laut Prüfer" : ""}: ${st} – ${e.schwer} schwere, ${e.leicht} leichte Fehler` +
            (e.offen ? ` · ${e.offen} nicht geprüft` : ""),
          ar: T.pruefungErgebnis(e),
          farbe: { bestanden: "gruen", nicht_bestanden: "rot" }[e.status],
        },
        abschnitte: p.kategorien.map((kat) => ({
          de: kat.name, ar: A.name(kat),
          spalte: { de: "Bewertung", ar: T.spalteBewertung },
          punkte: kat.punkte.map((x) => {
            const w = karte.pruefungWert(s.id, pruefId, x.id);
            return { de: x.name, ar: A.name(x), wert: { de: AMPEL[w], ar: A.AMPEL[w] }, farbe: FARBE_AMPEL[w] };
          }),
        })),
        notiz: p.notiz,
        texte: protokollTexte(),
      };
    }, `Pruefung_${e.versuch}_${dateinamenTeil(s.name)}_${p.tag}_DE-AR.pdf`, `${pruefungTitel(e)} – ${s.name}`);
  }

  async function pdfFahrstunde(s, fsId) {
    const fs = karte.fahrstunde(s.id, fsId);
    const summe = karte.fahrstundeSumme(fs);
    const top = karte.haeufigsteFehler(s.id).slice(0, 5);
    const abschnitte = fsGruppiert(fs).map(({ gruppe, eintraege }) => ({
      name: gruppe.name, spaltenName: "Anzahl",
      punkte: eintraege.map((f) => ({ name: f.name, wert: `${f.anzahl}×`, farbe: f.anzahl >= 3 ? "rot" : "gelb" })),
    }));
    if (top.length) {
      abschnitte.push({ name: "Häufigste Fehler (alle Fahrstunden)", spaltenName: "Anzahl",
        punkte: top.map((f) => ({ name: f.name, wert: `${f.anzahl}× (${f.stunden} Std.)` })) });
    }
    const bytes = PdfKarte.karteAlsPdf({
      titel: `Fahrstunde – ${s.name}`,
      info: `Fahrstunde vom ${datum(fs.datum)}, ${uhrzeit(fs.datum)} Uhr · Ausbildung seit ${tagText(s.beginn)} · ` +
        (summe ? hinweisText(summe) : "keine Fehler notiert"),
      spalten: STUFEN.slice(1),
      abschnitte,
      notiz: fs.notiz,
    });
    const name = `Fahrstunde_${dateinamenTeil(s.name)}_${Ausbildungskarte.tagSchluessel(new Date(fs.datum))}.pdf`;
    try {
      await dateiWeitergeben(new File([bytes], name, { type: "application/pdf" }), `Fahrstunde – ${s.name}`);
    } catch (e) {
      if (e.name !== "AbortError") alert("PDF konnte nicht erstellt werden: " + e.message);
    }
  }

  function protokollZweisprachigFahrstunde(s, fsId) {
    const A = AR(), T = A.TEXTE;
    const fs = karte.fahrstunde(s.id, fsId);
    const summe = karte.fahrstundeSumme(fs);
    protokollTeilen(() => {
      const anzahl = { de: "Anzahl", ar: T.spalteAnzahl };
      const abschnitte = fsGruppiert(fs).map(({ gruppe, eintraege }) => ({
        de: gruppe.name, ar: A.name(gruppe), spalte: anzahl,
        punkte: eintraege.map((f) => ({ de: f.name, ar: A.name(f),
          wert: { de: `${f.anzahl}×`, ar: T.mal(f.anzahl) }, farbe: f.anzahl >= 3 ? "rot" : "gelb" })),
      }));
      const top = karte.haeufigsteFehler(s.id).slice(0, 5);
      if (top.length) {
        abschnitte.push({ de: "Häufigste Fehler (alle Fahrstunden)", ar: T.haeufigste, spalte: anzahl,
          punkte: top.map((f) => ({ de: f.name, ar: A.name(f),
            wert: { de: `${f.anzahl}× (${f.stunden} Std.)`, ar: T.inStunden(f.anzahl, f.stunden) }, farbe: null })) });
      }
      return {
        titel: { de: `Fahrstunde\n${s.name}`, ar: `${T.fahrstunde}\n${s.name}` },
        info: [
          { de: `Fahrstunde vom ${datum(fs.datum)}, ${uhrzeit(fs.datum)} Uhr`, ar: T.fahrstundeVom(datum(fs.datum), uhrzeit(fs.datum)) },
          { de: `Ausbildung seit ${tagText(s.beginn)}`, ar: T.ausbildungSeit(tagText(s.beginn)) },
          { de: summe ? `Insgesamt ${hinweisText(summe)}` : "Keine Fehler notiert", ar: T.hinweise(summe) },
        ],
        abschnitte,
        notiz: fs.notiz,
        texte: protokollTexte(),
      };
    }, `Fahrstunde_${dateinamenTeil(s.name)}_${Ausbildungskarte.tagSchluessel(new Date(fs.datum))}_DE-AR.pdf`,
    `Fahrstunde – ${s.name}`);
  }

  /** Nur ASCII im Dateinamen: Umlaute werden umgeschrieben, manche Browser verwerfen sonst den Namen. */
  const dateinamenTeil = (text) =>
    text.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue")
      .replace(/Ä/g, "Ae").replace(/Ö/g, "Oe").replace(/Ü/g, "Ue").replace(/ß/g, "ss")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9-]+/g, "_").replace(/^_+|_+$/g, "") || "Schueler";

  /** Auf dem Handy: Teilen-Menü (Dateien, Mail, Drucken …). Sonst: normaler Download. */
  async function dateiWeitergeben(datei, titel) {
    if (navigator.canShare && navigator.canShare({ files: [datei] })) {
      try {
        await navigator.share({ files: [datei], title: titel });
      } catch (e) {
        if (e.name !== "NotAllowedError") throw e;
        // Hat das Erzeugen zu lange gedauert, verlangt der Browser ein erneutes Antippen.
        if (await oeffneDialog({ titel: "PDF ist fertig", text: datei.name, ok: "Teilen" })) {
          await navigator.share({ files: [datei], title: titel });
        }
      }
      return;
    }
    const a = el("a", { href: URL.createObjectURL(datei), download: datei.name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- Sicherung ----------

  async function sichern() {
    const name = `ausbildungskarte-${new Date().toISOString().slice(0, 10)}.json`;
    const datei = new File([karte.exportieren()], name, { type: "application/json" });
    try {
      await dateiWeitergeben(datei, "Ausbildungskarte – Sicherung");
      localStorage.setItem(SICHERUNG, new Date().toISOString());
      render();
    } catch (e) {
      if (e.name !== "AbortError") alert("Sicherung fehlgeschlagen: " + e.message);
    }
  }

  document.getElementById("import-datei").addEventListener("change", async (ev) => {
    const datei = ev.target.files[0];
    ev.target.value = "";
    if (!datei) return;
    const ok = await oeffneDialog({
      titel: "Sicherung wiederherstellen?",
      text: `Alle Daten auf diesem Gerät werden durch „${datei.name}“ ersetzt.`,
      ok: "Ersetzen", gefahr: true,
    });
    if (!ok) return;
    try {
      karte.importieren(await datei.text());
      location.hash = "#/";
      render();
    } catch (e) {
      alert(e.message);
    }
  });

  // ---------- Installieren (Android/Chrome) ----------

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEreignis = e;
    render();
  });

  async function installieren() {
    if (!installEreignis) return;
    installEreignis.prompt();
    await installEreignis.userChoice;
    installEreignis = null;
    render();
  }

  // ---------- PIN-Sperre ----------

  const PIN = "ausbildungskarte-pin";
  const FEHLER = "ausbildungskarte-pin-fehler";  // { anzahl, wartenBis } – übersteht Neuladen
  const SPERREN_NACH_MS = 60000;                  // nach 1 Minute im Hintergrund wieder sperren

  const pinGespeichert = () => {
    try { return JSON.parse(localStorage.getItem(PIN)); } catch (e) { return null; }
  };
  const fehlerStand = () => {
    try { return JSON.parse(localStorage.getItem(FEHLER)) || { anzahl: 0, wartenBis: 0 }; }
    catch (e) { return { anzahl: 0, wartenBis: 0 }; }
  };

  let gesperrt = !!pinGespeichert();
  let pinEingabe = "";
  let sperrMeldung = "";
  let pruefeGerade = false;
  let verstecktSeit = 0;

  function sperren() {
    if (!pinGespeichert()) return;
    gesperrt = true;
    pinEingabe = "";
    sperrMeldung = "";
    if (dialog.open) dialog.close("abbrechen");  // offene Dialoge können Namen zeigen
    render();
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) verstecktSeit = Date.now();
    else if (!gesperrt && verstecktSeit && Date.now() - verstecktSeit > SPERREN_NACH_MS) sperren();
  });

  function zeigeSperre() {
    const ziffer = (z) => el("button", { class: "taste", onclick: () => tippe(z) }, z);
    const punkte = Math.max(4, pinEingabe.length);
    app.replaceChildren(el("div", { class: "sperre" },
      el("img", { src: "icons/icon-192.png", alt: "", class: "sperre-symbol" }),
      el("h1", {}, "PIN eingeben"),
      el("div", { class: "pin-punkte", "aria-label": `${pinEingabe.length} Ziffern eingegeben` },
        Array.from({ length: punkte }, (_, i) => el("span", { class: i < pinEingabe.length ? "voll" : "" }))),
      el("p", { class: "sperre-meldung", role: "alert" }, sperrMeldung),
      el("div", { class: "tasten" },
        ["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(ziffer),
        el("button", { class: "taste klein", onclick: () => tippe("zurueck"), "aria-label": "Letzte Ziffer löschen" }, "Löschen"),
        ziffer("0"),
        el("button", { class: "taste klein ok", onclick: () => tippe("ok") }, "OK")),
      el("button", { class: "link", onclick: pinVergessen }, "PIN vergessen?"),
      rechtlicheLinks()));
  }

  async function tippe(taste) {
    if (pruefeGerade) return;
    if (taste === "zurueck") pinEingabe = pinEingabe.slice(0, -1);
    else if (taste === "ok") return entsperren();
    else if (pinEingabe.length < 8) pinEingabe += taste;
    sperrMeldung = "";
    render();
  }

  async function entsperren() {
    const fehler = fehlerStand();
    const rest = fehler.wartenBis - Date.now();
    if (rest > 0) {
      pinEingabe = "";
      sperrMeldung = `Zu viele Fehlversuche. Bitte ${Math.ceil(rest / 1000)} Sekunden warten.`;
      return render();
    }
    pruefeGerade = true;
    const richtig = await PinSperre.pinPruefen(pinEingabe, pinGespeichert());
    pruefeGerade = false;
    pinEingabe = "";
    if (richtig) {
      localStorage.removeItem(FEHLER);
      gesperrt = false;
      sperrMeldung = "";
    } else {
      const anzahl = fehler.anzahl + 1;
      const warten = PinSperre.wartezeitMs(anzahl);
      localStorage.setItem(FEHLER, JSON.stringify({ anzahl, wartenBis: Date.now() + warten }));
      sperrMeldung = warten
        ? `Falsche PIN. Bitte ${Math.round(warten / 1000)} Sekunden warten.`
        : "Falsche PIN. Bitte noch einmal.";
    }
    render();
  }

  document.addEventListener("keydown", (e) => {
    if (!gesperrt || dialog.open) return;
    if (/^\d$/.test(e.key)) tippe(e.key);
    else if (e.key === "Backspace") tippe("zurueck");
    else if (e.key === "Enter") tippe("ok");
  });

  async function pinVergessen() {
    const ok = await oeffneDialog({
      titel: "PIN vergessen?",
      text: "Ohne PIN kommt niemand an die Daten – auch nicht der Hersteller. Du kannst alle Daten auf " +
        "diesem Gerät löschen und neu beginnen. Danach kannst du eine Sicherungsdatei wiederherstellen.",
      ok: "Alles löschen", gefahr: true,
    });
    if (!ok) return;
    [SCHLUESSEL, PIN, FEHLER, SICHERUNG].forEach((k) => localStorage.removeItem(k));
    location.replace(location.pathname);
  }

  /** Neue PIN zweimal abfragen und speichern. true bei Erfolg. */
  async function neuePinFestlegen() {
    const pin1 = await fragePin("Neue PIN festlegen",
      "Ab jetzt fragt die App beim Öffnen nach dieser PIN. Ohne PIN kommt man nicht mehr an die Daten – gut merken!");
    if (pin1 === null) return false;
    if (!PinSperre.pinGueltig(pin1)) {
      await zeigeHinweis("Ungültige PIN", "Die PIN muss aus 4 bis 8 Ziffern bestehen.");
      return false;
    }
    const pin2 = await fragePin("PIN wiederholen", "Bitte dieselbe PIN noch einmal eingeben.");
    if (pin2 === null) return false;
    if (pin1 !== pin2) {
      await zeigeHinweis("PINs stimmen nicht überein", "Bitte noch einmal versuchen.");
      return false;
    }
    localStorage.setItem(PIN, JSON.stringify(await PinSperre.pinErstellen(pin1)));
    localStorage.removeItem(FEHLER);
    return true;
  }

  async function altePinBestaetigt() {
    const pin = await fragePin("Aktuelle PIN", "Zur Sicherheit bitte die aktuelle PIN eingeben.");
    if (pin === null) return false;
    if (await PinSperre.pinPruefen(pin, pinGespeichert())) return true;
    await zeigeHinweis("Falsche PIN", "Die PIN wurde nicht geändert.");
    return false;
  }

  async function pinEinrichten() {
    if (await neuePinFestlegen()) {
      await zeigeHinweis("PIN-Sperre ist aktiv",
        "Die App fragt beim Öffnen und nach einer Minute im Hintergrund nach der PIN.");
      render();
    }
  }

  async function pinAendern() {
    if ((await altePinBestaetigt()) && (await neuePinFestlegen())) {
      await zeigeHinweis("PIN geändert", "Ab jetzt gilt die neue PIN.");
    }
  }

  async function pinAusschalten() {
    if (!(await altePinBestaetigt())) return;
    localStorage.removeItem(PIN);
    localStorage.removeItem(FEHLER);
    render();
  }

  // ---------- Steuerung ----------

  let letzteAnsicht = null;

  function render() {
    if (gesperrt) { zeigeSperre(); letzteAnsicht = "sperre"; return; }
    const treffer = location.hash.match(
      /^#\/s\/([^/]+)(\/pruefung(?:\/([^/]+))?|\/pp\/([^/]+)|\/fahrstunde|\/fs\/([^/]+))?$/);
    const ansicht = treffer ? "s:" + treffer[1] + (treffer[2] || "") : "liste";
    const scroll = ansicht === letzteAnsicht ? window.scrollY : 0;
    if (treffer && treffer[5]) zeigeFahrstunde(treffer[1], treffer[5]);
    else if (treffer && treffer[2] === "/fahrstunde") zeigeFahrstunde(treffer[1], null);
    else if (treffer && treffer[4]) zeigePruefung(treffer[1], treffer[4]);
    else if (treffer && treffer[3]) zeigeSimulation(treffer[1], treffer[3]);
    else if (treffer) zeigeSchueler(treffer[1], treffer[2] && treffer[2].startsWith("/pruefung") ? "pruefung" : "ausbildung");
    else zeigeListe();
    letzteAnsicht = ansicht;
    window.scrollTo(0, scroll);
  }

  window.addEventListener("hashchange", render);
  render();

  if ("serviceWorker" in navigator) {
    // Neue Version: sobald der neue Service Worker übernimmt, einmal neu laden.
    // (Nur wenn vorher schon einer aktiv war – beim allerersten Start nicht.)
    const hatteAlten = !!navigator.serviceWorker.controller;
    let neuGeladen = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hatteAlten || neuGeladen || dialog.open) return;
      neuGeladen = true;
      location.reload();
    });
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((reg) => {
        // Installierte Web-Apps (v. a. iPhone) suchen selten selbst nach Updates.
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") reg.update().catch(() => {});
        });
      }).catch(() => {});
    });
  }
})();
