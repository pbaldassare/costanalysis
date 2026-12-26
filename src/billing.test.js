import test from "node:test";
import assert from "node:assert/strict";
import { validReport, breakdown } from "./billing.js";
const row = { name: "Test", ref: "micro", amount: 501, hours: 10 };
const bill = {
  org: "Example",
  date: "01/02/2026",
  next: "01/03/2026",
  period: "Gennaio",
  id: "A",
  plan: 2500,
  credit: 1000,
  compute: 1001,
  forecast: 2500,
  paid: 2551,
  rows: [
    row,
    { ...row, ref: "micro2" },
    { ...row, ref: "branch", branch: true, amount: 50 },
  ],
};
const report = { period: "Febbraio", asOf: "Oggi", invoices: [bill] };
test("Usa il totale fatturato, includendo il branch una volta sola", () => {
  assert.deepEqual(breakdown(bill), { net: 51, adjustment: -1, branch: 50 });
  assert.ok(validReport(report));
});
test("Blocca doppioni e importi incoerenti", () => {
  assert.ok(!validReport({ ...report, invoices: [bill, bill] }));
  assert.ok(!validReport({ ...report, invoices: [{ ...bill, paid: 2600 }] }));
});
