import test from "node:test";
import assert from "node:assert/strict";
import { empty, periodData, distribute, localChange } from "./portfolio.js";
import { month } from "./costs.js";
const day = "2026-12-01",
  m = month(day);
const doc = {
  id: "a",
  document_on: day,
  cents: 105,
  currency: "EUR",
  project: "A",
  status: "Pagato",
};
const rows = {
  ...empty(),
  gmail: [doc],
  income: [
    { project: "A", day, cents: 1000, currency: "EUR", status: "Incassato" },
    { project: "A", day, cents: 300, currency: "EUR", status: "Da incassare" },
  ],
};
test("Ripartizione senza doppio conteggio, anche sui centesimi", () => {
  const shares = ["A", "B"].map((project) => ({
    project,
    basis: 5000,
    expense: "a",
  }));
  assert.deepEqual(
    distribute(doc, shares).map((s) => s.cents),
    [53, 52],
  );
  const p = periodData({ ...rows, shares }, m, false, "EUR");
  assert.equal(p.numbers("A").net, 947);
  assert.equal(p.numbers("B").net, null);
  assert.equal(p.numbers("A").expected, 300);
  assert.equal(p.numbers("A").costs + p.numbers("B").costs, 105);
});
test("Separazione valute, fatture e periodi", () => {
  const data = {
    ...rows,
    entries: [
      { project: "A", starts: "2026-01-01", cents: 100, cadence: "Mensile" },
    ],
    gmail: [
      doc,
      { ...doc, id: "b", currency: "USD" },
      { ...doc, id: "c", status: "Da verificare" },
      { ...doc, id: "d", status: "Fatturato" },
    ],
  };
  assert.equal(periodData(data, m, true, "EUR").numbers("A").costs, 1410);
  assert.equal(periodData(data, m, false, "USD").numbers("A").costs, 105);
  assert.equal(periodData(data, m - 1, false, "EUR").numbers("A").costs, 100);
  assert.equal(periodData(data, m, false, "EUR").numbers("A").pending, 105);
});
test("La rimozione delle quote ripristina il progetto originale", () => {
  const set = localChange(rows, "shares", "edit", {
    expense: "a",
    shares: [{ project: "B", basis: 10000 }],
  });
  assert.equal(periodData(set, m, false, "EUR").numbers("B").costs, 105);
  const cleared = localChange(set, "shares", "delete", { expense: "a" });
  assert.equal(periodData(cleared, m, false, "EUR").numbers("A").costs, 105);
});
