export const counters = [
  "http",
  "functions",
  "outgoing",
  "sized",
  "errors",
  "failures",
  "ms",
  "files",
  "rest",
];
export function activity(days, length) {
  if (
    !length ||
    days?.length !== length ||
    !days.every(
      (d) => d && counters.every((k) => Number.isFinite(d[k]) && d[k] >= 0),
    )
  )
    return null;
  const sum = Object.fromEntries(
    counters.map((k) => [k, days.reduce((a, d) => a + d[k], 0)]),
  );
  return {
    ...sum,
    latest:
      days
        .map((d) => d.latest)
        .filter(Boolean)
        .sort()
        .at(-1) || null,
  };
}
export function environments(report) {
  if (!report?.usage) return [];
  return report.invoices.flatMap((bill) =>
    bill.rows.map((row) => {
      const info = report.usage.environments[row.ref];
      const days = info?.days;
      const totals = activity(days, report.usage.dates.length);
      const idle =
        !!totals &&
        totals.http <= 2 &&
        totals.functions === 0 &&
        info.signed === 0 &&
        info.sessions === 0;
      return { ...row, org: bill.org, period: bill.period, info, totals, idle };
    }),
  );
}
export function score(row, key) {
  if (key === "amount") return row.amount;
  if (key === "sqlDaily") {
    const m = row.info;
    const duration = (Date.parse(m?.ts) - Date.parse(m?.sql_reset)) / 86400000;
    return duration >= 1 && m.calls != null
      ? Math.round(m.calls / duration)
      : null;
  }
  if (key === "outgoing" && !row.totals?.sized) return null;
  return (counters.includes(key) ? row.totals : row.info)?.[key] ?? null;
}
export function bySpace(schemas, amount) {
  const groups = new Map();
  for (const s of schemas) {
    const label = s.group || s.name;
    groups.set(label, (groups.get(label) || 0) + s.bytes);
  }
  const total = Array.from(groups.values()).reduce((a, b) => a + b, 0);
  if (!total) return [];
  let assigned = 0,
    bytes = 0;
  return Array.from(groups)
    .sort((a, b) => b[1] - a[1])
    .map(([label, size]) => {
      bytes += size;
      const target = Math.round(amount * (bytes / total)),
        cents = target - assigned;
      assigned = target;
      return { label, size, cents, pct: (size * 100) / total };
    });
}
export function validUsage(u) {
  const str = (s) => typeof s === "string";
  const counter = (x) => Number.isSafeInteger(x) && x >= 0;
  return (
    u == null ||
    (Array.isArray(u.dates) &&
      u.dates.length === 7 &&
      u.dates.every(str) &&
      str(u.window) &&
      str(u.endHour) &&
      u.environments &&
      typeof u.environments === "object" &&
      !Array.isArray(u.environments) &&
      Object.values(u.environments).every(
        (m) =>
          m &&
          [
            "flag",
            "driver",
            "last_file",
            "last_login",
            "sql_reset",
            "ts",
          ].every((k) => m[k] == null || str(m[k])) &&
          ["bytes", "storage", "accounts", "signed", "sessions", "calls"].every(
            (k) => counter(m[k]),
          ) &&
          Array.isArray(m.schemas) &&
          m.schemas.every(
            (s) =>
              s &&
              str(s.name) &&
              counter(s.bytes) &&
              (s.group == null || str(s.group)),
          ) &&
          Array.isArray(m.buckets) &&
          m.buckets.every((b) => b && str(b.bucket) && counter(b.bytes)) &&
          (m.days == null ||
            (Array.isArray(m.days) &&
              m.days.length === u.dates.length &&
              m.days.every(
                (d) =>
                  d &&
                  counters.every((k) => counter(d[k])) &&
                  d.sized <= d.http &&
                  (d.latest == null || str(d.latest)),
              ))),
      ))
  );
}
