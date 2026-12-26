import test from "node:test";
import assert from "node:assert/strict";
import { due, month, total } from "./costs.js";
const row = { starts: "2024-01-31", cadence: "Mensile", cents: 100 };
test("Fine mese e termine incluso", () => {
  assert.equal(due([row], month("2024-02"))[0].charge, "2024-02-29");
  assert.equal(
    total(due([{ ...row, ends: "2025-02-27" }], month("2025-02"))),
    0,
  );
  assert.equal(
    total(due([{ ...row, ends: "2025-02-28" }], month("2025-02"))),
    100,
  );
});
test("Addebiti annuali e singoli", () => {
  const rows = [
    row,
    { ...row, cadence: "Annuale" },
    { ...row, cadence: "Una tantum" },
  ];
  assert.deepEqual(
    [-1, 0, 1, 12].map((i) => total(due(rows, month(row.starts) + i))),
    [0, 300, 100, 200],
  );
});
