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

import {
  activity,
  bySpace,
  environments,
  score,
  counters,
  validUsage,
} from "./usage.js";
const day = Object.fromEntries(counters.map((k) => [k, 0]));
const info = {
  accounts: 1,
  signed: 0,
  sessions: 0,
  calls: 120,
  storage: 0,
  bytes: 4200,
  schemas: [],
  buckets: [],
  days: Array(7).fill(day),
  ts: "2026-03-03T00:00:00Z",
  sql_reset: "2026-03-01T00:00:00Z",
};
const usage = {
  dates: Array(7).fill("2026-03-01"),
  window: "Settimana",
  endHour: "00:00",
  environments: { micro: info },
};
test("Esclude i log mancanti dai candidati inattivi e non scambia dimensioni mancanti per zeri", () => {
  assert.ok(validUsage(usage));
  const [a, b] = environments({ ...report, usage });
  assert.equal(a.idle, true);
  assert.equal(b.idle, false);
  assert.equal(score(a, "http"), 0);
  assert.equal(score(b, "http"), null);
  assert.equal(score(a, "outgoing"), null);
  assert.equal(score(a, "sqlDaily"), 60);
  assert.equal(activity([day], 7), null);
  assert.equal(
    validUsage({ ...usage, environments: { micro: { ...info, days: [day] } } }),
    false,
  );
});
test("API ed Edge sono contatori distinti, gli errori restano inclusi nelle chiamate", () => {
  const d = activity(
    [
      { ...day, http: 22, functions: 13, failures: 4 },
      { ...day, http: 12, functions: 5 },
    ],
    2,
  );
  assert.equal(d.http, 34);
  assert.equal(d.functions, 18);
  assert.equal(d.failures, 4);
});
test("Ripartizione simulata in base allo spazio. Gli schemi associati allo stesso progetto sono raggruppati", () => {
  const result = bySpace(
    [
      { name: "a", bytes: 1 },
      { name: "b", group: "a", bytes: 1 },
      { name: "public", bytes: 1 },
    ],
    100,
  );
  assert.deepEqual(
    result.map((r) => r.cents),
    [67, 33],
  );
  assert.equal(result[1].label, "public");
  assert.deepEqual(bySpace([], 100), []);
});
