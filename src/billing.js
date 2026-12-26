import { validUsage } from "./usage.js";
export const sumBy = (rows, key) => rows.reduce((a, r) => a + r[key], 0);
export function breakdown(i) {
  const branch = sumBy(
    i.rows.filter((r) => r.branch),
    "amount",
  );
  const adjustment = i.compute + branch - sumBy(i.rows, "amount");
  return { branch, adjustment, net: i.compute + branch - i.credit };
}
export function validReport(r) {
  const str = (s) => typeof s === "string" && s.length > 0;
  const pos = (n) => Number.isSafeInteger(n) && n >= 0;
  return (
    str(r?.period) &&
    validUsage(r.usage) &&
    str(r.asOf) &&
    Array.isArray(r.invoices) &&
    r.invoices.length > 0 &&
    new Set(r.invoices.map((i) => i?.id)).size === r.invoices.length &&
    r.invoices.every(
      (i) =>
        i &&
        [i.id, i.org, i.date, i.next, i.period].every(str) &&
        [i.compute, i.credit, i.plan, i.paid, i.forecast].every(pos) &&
        Array.isArray(i.rows) &&
        i.rows.every(
          (x) =>
            x &&
            str(x.name) &&
            str(x.ref) &&
            pos(x.hours) &&
            pos(x.amount) &&
            (!x.links || (Array.isArray(x.links) && x.links.every(str))),
        ) &&
        i.plan + breakdown(i).net === i.paid &&
        Math.abs(breakdown(i).adjustment) <= Math.ceil(i.rows.length / 2),
    )
  );
}
