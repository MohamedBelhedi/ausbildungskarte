// Ausführen: node --test
const test = require("node:test");
const assert = require("node:assert");
const { karteAlsPdf, umbrechen, textbreite } = require("../pdf.js");

const beispiel = (anzahl) => ({
  titel: "Ausbildungsdiagrammkarte – Jörg Müller",
  info: "Stand: 14.12.2026",
  spalten: ["besprochen", "geübt", "beherrscht"],
  abschnitte: [{ name: "Grundaufgaben", punkte: Array.from({ length: anzahl }, (_, i) => ({ name: `Punkt (${i}) „Straße“`, stufe: i % 4 })) }],
});

test("Gültiger PDF-Aufbau mit korrekter Querverweistabelle", () => {
  const pdf = Buffer.from(karteAlsPdf(beispiel(5))).toString("latin1");
  assert.ok(pdf.startsWith("%PDF-1.4"));
  assert.ok(pdf.trimEnd().endsWith("%%EOF"));
  const startxref = Number(pdf.match(/startxref\n(\d+)/)[1]);
  assert.ok(pdf.slice(startxref).startsWith("xref"));
  // Jeder Eintrag zeigt genau auf "n 0 obj"
  const eintraege = [...pdf.slice(startxref).matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
  eintraege.forEach((pos, i) => assert.ok(pdf.startsWith(`${i + 1} 0 obj`, pos), `Objekt ${i + 1}`));
});

test("Umlaute als Windows-1252 und Klammern maskiert", () => {
  const pdf = Buffer.from(karteAlsPdf(beispiel(1))).toString("latin1");
  assert.ok(pdf.includes("J\xf6rg M\xfcller"));
  assert.ok(pdf.includes("Punkt \\(0\\) \x84Stra\xdfe\x93"));
});

test("Viele Punkte ergeben mehrere Seiten", () => {
  const pdf = Buffer.from(karteAlsPdf(beispiel(80))).toString("latin1");
  const seiten = Number(pdf.match(/\/Count (\d+)/)[1]);
  assert.ok(seiten >= 3, `Seiten: ${seiten}`);
});

test("Umbruch hält die Breite ein", () => {
  const text = "Doppeltes Abbiegen von zwei Fahrstreifen an der Ampel in der Innenstadt";
  for (const zeile of umbrechen(text, "normal", 10, 120)) assert.ok(textbreite(zeile, "normal", 10) <= 120);
  assert.deepStrictEqual(umbrechen("", "normal", 10, 100), [""]);
});
