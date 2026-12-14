// Ausführen im Ordner fahrlehrer-app: node --test
const test = require("node:test");
const assert = require("node:assert");
const { pinGueltig, pinErstellen, pinPruefen, wartezeitMs } = require("../pin.js");

test("PIN-Format", () => {
  assert.ok(pinGueltig("1234"));
  assert.ok(pinGueltig("12345678"));
  assert.ok(!pinGueltig("123"));
  assert.ok(!pinGueltig("123456789"));
  assert.ok(!pinGueltig("12a4"));
});

test("PIN wird nicht im Klartext gespeichert und richtig geprüft", async () => {
  const gespeichert = await pinErstellen("4711");
  assert.ok(!JSON.stringify(gespeichert).includes("4711"));
  assert.strictEqual(await pinPruefen("4711", gespeichert), true);
  assert.strictEqual(await pinPruefen("4712", gespeichert), false);
  assert.strictEqual(await pinPruefen("4711", null), false);
});

test("Gleiche PIN ergibt dank Salz unterschiedliche Prüfwerte", async () => {
  const a = await pinErstellen("1234");
  const b = await pinErstellen("1234");
  assert.notStrictEqual(a.pruefwert, b.pruefwert);
});

test("Wartezeit nach Fehlversuchen", () => {
  assert.strictEqual(wartezeitMs(4), 0);
  assert.strictEqual(wartezeitMs(5), 30000);
  assert.strictEqual(wartezeitMs(6), 60000);
  assert.strictEqual(wartezeitMs(20), 15 * 60000);
});

test("Ungültige PIN kann nicht erstellt werden", async () => {
  await assert.rejects(pinErstellen("12"), /4 bis 8 Ziffern/);
});
