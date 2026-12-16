# Ausbildungsdiagrammkarte für Fahrlehrer (Web-App / PWA)

Digitale Ausbildungsdiagrammkarte zum Abhaken – läuft auf **iPhone und Android**, ohne App Store,
ohne Mac und ohne Gebühren. Nach dem Installieren auf dem Home-Bildschirm funktioniert sie wie eine
App und **auch offline**.

| Schülerliste | Ausbildung | Prüfungsvorbereitung | PIN-Sperre |
|---|---|---|---|
| <img src="screenshots/liste.png" width="200"> | <img src="screenshots/karte.png" width="200"> | <img src="screenshots/pruefung.png" width="200"> | <img src="screenshots/sperre.png" width="200"> |

## Für Fahrlehrer-Kollegen: kostenlos und Open Source

- **Einfach nutzen:** Link öffnen und auf dem Handy installieren (siehe *Installieren* unten).
  Es gibt kein Konto und keine Kosten; die Daten bleiben auf dem eigenen Handy.
- **Eigene Kopie betreiben** (z. B. für die eigene Fahrschule mit eigenem Impressum):
  1. Auf GitHub oben rechts **Fork** klicken.
  2. Im eigenen Fork **Settings → Pages →** Source „Deploy from a branch“, Branch **main**, Ordner **/ (root)** → **Save**.
  3. In `impressum.html` und `datenschutz.html` die eigenen Angaben eintragen.
  4. Nach etwa einer Minute ist die eigene Kopie unter `https://<github-name>.github.io/ausbildungskarte/` erreichbar.
- **Mitmachen:** Fehler melden oder Vorschläge machen über *Issues* auf GitHub.
- **Lizenz:** [MIT](LICENSE) – frei nutzbar, veränderbar und weitergebbar, ohne Gewähr.

> **Hinweis:** Die vorgegebenen Inhalte (Kategorien, Sonderfahrten, Fehlergrenze) sind Vorschläge. Sie ersetzen nicht
> die Fahrschüler-Ausbildungsordnung oder die Prüfungsrichtlinie. Die Verantwortung für Ausbildung und Prüfungsreife
> liegt beim Fahrlehrer; alle Inhalte sind in der App änderbar.

## Bedienung

Jeder Schüler hat zwei Karten, oben umschaltbar: **Ausbildung** und **Prüfung** (Prüfungsvorbereitung).

- **Antippen** eines Punktes schaltet weiter: **offen → besprochen → geübt → beherrscht** (danach wieder offen).
- **Haken-Punkte** (z. B. Sehtest): Antippen schaltet zwischen *offen* und *erledigt*.
- **Zähler** (Sonderfahrten): mit **−** und **+** zählen, z. B. „3 / 5“; grün, sobald die Anzahl erreicht ist.
  Die Anzahl lässt sich unter *Bearbeiten → Ziel* ändern.
- **Ampel** (Prüfungssimulation, Fahraufgaben und Fahrkompetenzen): pro Punkt **OK** (grün), **leicht** (gelb,
  leichter Fehler) oder **schwer** (rot, schwerer Fehler) antippen; nochmal tippen entfernt die Bewertung.
  Oben rechnet die App mit: **ein schwerer Fehler = nicht bestanden** (z. B. Stoppschild oder rote Ampel missachtet),
  ab der **Fehlergrenze** leichter Fehler (Standard: ab 4) ebenfalls, sonst **bestanden**.
  Punkte, die in der Fahrt nicht vorkamen, einfach leer lassen: Sie gelten als *nicht geprüft* und zählen nicht mit.
  Die Fehlergrenze lässt sich unter *Bearbeiten* ändern.
- **Prüfungssimulationen mit Datum:** Bewertet wird immer die Simulation von heute. Am nächsten Tag ist die Karte
  wieder leer, und das erste Antippen startet automatisch eine neue Simulation mit dem aktuellen Datum.
  Frühere Simulationen werden nicht gelöscht: Sie stehen unter *Frühere Prüfungssimulationen*, lassen sich ansehen,
  als PDF teilen und unter *Bearbeiten* einzeln löschen. *Weitere Prüfungssimulation starten* beginnt eine zweite
  am selben Tag. *Datum ändern* trägt den richtigen Tag nach, wenn eine Fahrt später eingetragen wurde.
  Bewertungen aus Versionen vor dem Datum werden als frühere Simulation „Datum unbekannt“ übernommen.
- **Praktische Prüfung (beim Prüfer):** auf der Prüfungskarte unten „+ Praktische Prüfung eintragen“. Es entsteht eine
  eigene Karte mit Prüfungstag und allen Bewertungspunkten der Prüfungskarte, auch eigenen Kategorien wie Strecken der
  Stadt. Fehler werden wie bei der Simulation gezählt; „Ergebnis laut Prüfer“ hat Vorrang. Bei einer Wiederholung kommt
  eine weitere Karte dazu (1., 2. … praktische Prüfung), die alte bleibt. Spätere Änderungen an der Vorlage ändern
  angelegte Prüfungen nicht. In der Schülerliste steht danach „Prüfung bestanden ✓“.
- **Fahrstunde (Notizkarte):** dritter Reiter. Während der Fahrstunde antippen, was nicht klappt (z. B.
  Schulterblick vergessen, zu schnell, zu zögerlich, Spur nicht gehalten) – jeder Tipp zählt eins hoch, „−“
  korrigiert. Jeden Tag beginnt eine leere Karte, frühere Fahrstunden bleiben mit Datum erhalten. Oben stehen die
  häufigsten Fehler der letzten 10 Stunden. Punkte und Gruppen lassen sich unter *Bearbeiten* ändern oder ergänzen.
  Eigenes Notizfeld und PDF (auch Deutsch / Arabisch).
- **Notizen:** je ein Notizfeld auf der Ausbildungskarte, für jede Prüfungssimulation und für jede praktische
  Prüfung. Gespeichert wird beim Tippen; die Notizen stehen auch im PDF.
- **PDF Deutsch / Arabisch:** zweisprachiges Protokoll (Deutsch links, Arabisch rechts) für Ausbildungskarte,
  Prüfungssimulation und praktische Prüfung. Die festen Texte stehen in `arabisch.js`; eigene Punkte bekommen unter
  *Bearbeiten* mit „عربي“ eine arabische Bezeichnung (sonst bleibt der deutsche Text). Notizen erscheinen so, wie sie
  geschrieben wurden. Die Seiten zeichnet das Gerät selbst (`zweisprachig.js`, Canvas → JPEG → PDF), damit die
  arabischen Buchstaben richtig verbunden und von rechts nach links gesetzt werden. Es wird nichts an einen
  Übersetzungsdienst geschickt. Die Übersetzungen sollten von jemandem mit Arabischkenntnissen gegengelesen werden.
- **Kategorie in die andere Karte kopieren:** unter *Bearbeiten* „In Ausbildung kopieren“ bzw. „In Prüfung kopieren“,
  z. B. für eigene Strecken der Stadt. Gibt es die Kategorie dort schon, werden nur fehlende Punkte ergänzt.
- **Ausbildungsbeginn:** trägt der Fahrlehrer beim Anlegen ein. Antippen von „Ausbildung seit …“ ändert ihn.
- **Prüfungsreif** (Schülerliste und Karte): alle Voraussetzungen und Sonderfahrten erledigt **und** die letzte
  bewertete Simulation bestanden.
- **+ Punkt zu …**: eigene Punkte eintragen, z. B. unter *Besonderheiten der Stadt*.
- **Bearbeiten** (oben rechts): Punkte und Kategorien umbenennen oder löschen, neue Kategorie anlegen,
  Schüler umbenennen oder löschen.
- **PDF erstellen**: die gerade offene Karte des Schülers als PDF-Tabelle wie auf Papier (mit Unterschriftszeile). Auf dem Handy
  öffnet sich das Teilen-Menü (in Dateien sichern, Mail, WhatsApp, Drucken), am PC wird die Datei heruntergeladen.
- **Sicherung speichern / wiederherstellen** (Startseite): alle Daten als Datei, z. B. für einen Handywechsel.
- **PIN-Sperre** (Startseite, optional): 4–8 Ziffern. Die App fragt beim Öffnen und nach mehr als
  einer Minute im Hintergrund danach. Ab dem 5. Fehlversuch muss man warten (30 s, dann länger).
  *PIN vergessen?* löscht alle Daten auf dem Gerät – danach lässt sich eine Sicherungsdatei wiederherstellen.
  Die PIN wird nicht gespeichert, nur ein Prüfwert (PBKDF2). Die Sperre schützt vor fremden Blicken,
  verschlüsselt die Daten aber nicht.

Punkte und Kategorien gelten für **alle** Schüler – eine Besonderheit der Stadt muss nur einmal eingetragen werden.

## Vorgegebene Kategorien

- **Grundaufgaben:** Seitlich einparken am Fahrbahnrand, Einparken in Querparklücke vorwärts,
  Umkehren / Wenden, Gefahrbremsung
- **Kreuzungen & Vorfahrt:** Rechts vor links
- **Abbiegen:** Doppeltes Abbiegen (zwei Fahrstreifen) an der Ampel
- **Verkehrsbeobachtung:** Innen- und Außenspiegel, Blinker rechtzeitig, Schulterblick, toter Winkel,
  Reihenfolge Spiegel – Blinker – Schulterblick, Blickführung, Rückspiegel vor dem Bremsen
- **Bahnübergänge** (eigene Kategorie, nicht Teil der Grundaufgaben)
- **Sonderfahrt Überland:** Geschwindigkeitsanpassung, Abstand, Kurven, Überholen auf der Landstraße, Wild/Landwirtschaft/Radfahrer
- **Sonderfahrt Autobahn:** Einfädeln, Geschwindigkeitsanpassung, Abstand, Fahrstreifenwechsel, Überholen, Ausfädeln, Stau/Rettungsgasse
- **Sonderfahrt Dämmerung / Dunkelheit:** Standlicht, Abblendlicht, Fernlicht auf-/abblenden, Warnblinklicht,
  Nebelscheinwerfer/Nebelschlussleuchte, Blendung, Sehen und gesehen werden
- **Besonderheiten der Stadt:** leer – trägt der Fahrlehrer selbst ein

**Prüfungsvorbereitung**

- **Voraussetzungen** (Haken): Sehtest, Erste-Hilfe-Kurs, Antrag bei der Führerscheinstelle, Theorieprüfung bestanden
- **Sonderfahrten** (Zähler, je 45 Minuten, Klasse B): Überlandfahrt 5, Autobahnfahrt 4, Fahrt bei Dämmerung/Dunkelheit 3
- **Vorfahrt & Lichtzeichen** (Ampel): Stoppschild, Rechts vor links, Vorfahrt gewähren/Vorfahrtstraße, Rote Ampel –
  **rot = durchgefallen**
- **Fahraufgaben der Prüfung** (Ampel): Abfahrtkontrolle, Ein- und Ausfahren (Autobahn/Kraftfahrstraße), Fahrstreifenwechsel,
  Vorbeifahren und Überholen, Kreuzungen/Einmündungen/Kreisverkehre, Kurven, Annäherung an Fußgängerüberwege und Haltestellen
- **Fahrkompetenzen** (Ampel): Verkehrsbeobachtung, Fahrzeugpositionierung, Geschwindigkeitsanpassung, Kommunikation,
  Fahrzeugbedienung/umweltbewusste Fahrweise
- **Prüfungssimulation** (Haken): simulierte Prüfungsfahrt bestanden

Bitte vor dem Einsatz mit den aktuellen Vorgaben (Fahrschüler-Ausbildungsordnung, Prüfungsrichtlinie) abgleichen –
alle Punkte und Anzahlen sind in der App änderbar.

Die Vorgaben stehen in `karte.js` (`STANDARD_KATEGORIEN`) und gelten für neue Installationen.
Bestehende Daten werden beim Update automatisch übernommen: Daten der ersten Version bekommen die Prüfungskarte dazu;
bei der Umstellung auf die Ampel wird *beherrscht* zu **OK**, *geübt* zu **leicht**, *besprochen* zu „nicht geprüft“;
neue Standard-Kategorien (z. B. Verkehrsbeobachtung, Sonderfahrten, Vorfahrt & Lichtzeichen) werden ergänzt, eigene bleiben.

## Installieren (für die Fahrlehrer)

Ausführliche Schritt-für-Schritt-Anleitung zum Weitergeben an Kollegen:
**https://mohamedbelhedi.github.io/ausbildungskarte/anleitung.html** (auch in der App unten unter „Installieren“).

- **iPhone:** Link in **Safari** öffnen → *Teilen* → *Zum Home-Bildschirm*.
- **Android:** Link in Chrome öffnen → *App installieren* (oder Menü → *Zum Startbildschirm hinzufügen*).

## Datenschutz und Daten

Alle Daten bleiben **nur auf dem Gerät** (`localStorage` im Browser), es gibt keinen Server und kein Konto.
Der Server liefert nur die App-Dateien aus. Eine Sicherheitsregel (Content Security Policy in `index.html`)
verbietet dem Browser zusätzlich, Daten an fremde Server zu schicken.
Eine Sicherungsdatei verlässt das Gerät nur, wenn der Fahrlehrer sie selbst per Mail, Cloud o. Ä. teilt.
Wichtig: Wird die App gelöscht oder werden die Browserdaten gelöscht, sind die Einträge weg –
deshalb regelmäßig **Sicherung speichern**. Die Startseite zeigt das Datum der letzten Sicherung.

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | Grundgerüst, Dialog |
| `karte.js` | Datenmodell (ohne Oberfläche), auch in Node testbar |
| `pin.js` | PIN prüfen und Prüfwert erzeugen (Web Crypto) |
| `pdf.js` | Erzeugt die PDF-Datei selbst, ohne Bibliothek (Helvetica, A4) |
| `arabisch.js` | Arabische Übersetzungen der festen Texte für das zweisprachige Protokoll |
| `zweisprachig.js` | Zeichnet das Protokoll Deutsch / Arabisch auf dem Gerät und legt die Seiten ins PDF |
| `app.js` | Oberfläche, Sicherung, PDF, PIN-Sperre |
| `style.css` | Aussehen |
| `sw.js` | Service Worker für Offline-Betrieb |
| `manifest.webmanifest`, `icons/` | Installierbarkeit, App-Symbol |
| `impressum.html`, `datenschutz.html` | Rechtliche Seiten (Angaben des Betreibers eintragen) |
| `LICENSE` | MIT-Lizenz |
| `test/` | Tests: `node --test` in diesem Ordner |

Reines HTML/CSS/JavaScript, **kein Build-Schritt**. Lokal testen:

```bash
python3 -m http.server 8000     # dann http://localhost:8000/ öffnen
```

**Neue Version veröffentlichen:** in `sw.js` die Zahl in `CACHE` erhöhen (z. B. `ausbildungskarte-v2`),
sonst sehen installierte Apps weiter die alte Version.

## Veröffentlichen

Läuft auf jedem Webserver mit HTTPS, z. B. kostenlos über **GitHub Pages** in einem eigenen Repository.
