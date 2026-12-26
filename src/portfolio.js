import { date, month, due, total } from "./costs.js";
export const empty = () => ({
  projects: [],
  clients: [],
  income: [],
  items: [],
  tasks: [],
  gmail: [],
  shares: [],
  entries: [],
});
export function demoPortfolio(m) {
  const day = date(m);
  return {
    ...empty(),
    projects: ["Gestiquot", "Generale", "Sito web", "Portale"].map((name) => ({
      name,
      status: "Attivo",
      id: name,
    })),
    tasks: [
      "Verificare il preventivo",
      "Rivedere i costi del database",
      "Organizzare la consegna",
    ].map((name, i) => ({
      name,
      id: "t" + i,
      project: i === 2 ? "Portale" : "Gestiquot",
      deadline: day,
      status: i === 1 ? "In corso" : "Da fare",
      priority: "P" + (i + 1),
    })),
    income: [
      {
        id: "i1",
        project: "Gestiquot",
        day,
        name: "Acconto",
        status: "Incassato",
        currency: "EUR",
        cents: 100000,
      },
      {
        id: "i2",
        project: "Portale",
        day,
        name: "Consegna",
        status: "Da incassare",
        currency: "EUR",
        cents: 65000,
      },
    ],
    items: [
      {
        id: "g1",
        project: "Gestiquot",
        kind: "goal",
        name: "Concludere il collaudo",
        progress: 65,
      },
      {
        id: "g2",
        project: "Gestiquot",
        kind: "tool",
        name: "Supabase",
        url: "https://supabase.com/",
      },
    ],
    gmail: [
      {
        id: "mail1",
        provider: "Cloud demo",
        currency: "EUR",
        cents: 4000,
        document_on: day,
        description: "Servizio condiviso",
        status: "Pagato",
        scope: "Generali",
      },
    ],
  };
}
export function localChange(data, entity, action, item) {
  if (entity === "shares")
    return {
      ...data,
      shares: [
        ...data.shares.filter((s) => s.expense !== item.expense),
        ...(action === "delete"
          ? []
          : item.shares.map((s) => ({ ...s, expense: item.expense }))),
      ],
    };
  const rows = data[entity];
  if (
    ["projects", "clients"].includes(entity) &&
    rows.some((r) => r.id !== item.id && r.name === item.name)
  )
    throw Error("Nome già utilizzato");
  return {
    ...data,
    [entity]:
      action === "add"
        ? [{ ...item, id: crypto.randomUUID() }, ...rows]
        : action === "delete"
          ? rows.filter((r) => r.id !== item.id)
          : rows.map((r) => (r.id === item.id ? { ...r, ...item } : r)),
  };
}
// Round cumulative shares so the sum stays exact even for a single cent.
export function distribute(doc, shares) {
  const parts = shares.filter((s) => s.expense === doc.id);
  if (!parts.length) return doc.project ? [doc] : [];
  if (totalBasis(parts) !== 10000) return [];
  let acc = 0,
    previous = 0;
  return parts.map((s) => {
    acc += s.basis;
    const end = Math.round((doc.cents * acc) / 10000);
    const amount = doc.cents == null ? null : end - previous;
    previous = end;
    return { ...doc, cents: amount, project: s.project, basis: s.basis };
  });
}
export const totalBasis = (parts) => parts.reduce((a, s) => a + s.basis, 0);
export function periodData(data, m, year, currency) {
  const start = year ? Math.floor(m / 12) * 12 : m;
  const months = Array.from({ length: year ? 12 : 1 }, (_, i) => start + i);
  const contains = (d) => months.includes(month(d));
  const docs = data.gmail.filter(
    (r) => contains(r.document_on) && (!r.currency || r.currency === currency),
  );
  const linked = docs.flatMap((r) => distribute(r, data.shares));
  const manual =
    currency === "EUR" ? months.flatMap((n) => due(data.entries, n)) : [];
  const income = data.income.filter(
    (r) => contains(r.day) && r.currency === currency,
  );
  const charges = data.items.filter(
    (r) => r.kind === "charge" && r.currency === currency && contains(r.day),
  );
  const budgets = data.items
    .filter((r) => r.kind === "budget" && r.currency === currency)
    .map((r) => ({
      ...r,
      months: months.filter(
        (n) => month(r.day) <= n && (!r.deadline || month(r.deadline) >= n),
      ).length,
    }))
    .filter((r) => r.months);
  const numbers = (name) => {
    const match = (r) => r.project === name;
    const bills = linked.filter(match),
      entries = manual.filter(match),
      services = charges.filter(match),
      estimates = budgets.filter(match),
      revenues = income.filter(match);
    const received = total(revenues.filter((r) => r.status === "Incassato")),
      expected = total(revenues.filter((r) => r.status === "Da incassare")),
      unverified = total(revenues.filter((r) => r.status === "Da verificare")),
      tax = revenues
        .filter((r) => r.status === "Incassato")
        .reduce((n, r) => n + (r.tax || 0), 0);
    const paid = total(bills.filter((r) => r.status === "Pagato")),
      pending = total(bills.filter((r) => r.status === "Fatturato"));
    const costs = paid + pending + total(entries) + total(services);
    return {
      bills,
      services,
      tax,
      unverified,
      estimates,
      forecast: estimates.reduce((sum, r) => sum + r.months * r.cents, 0),
      entries,
      revenues,
      received,
      expected,
      paid,
      pending,
      costs,
      net: received ? received - tax - costs : null,
    };
  };
  return {
    numbers,
    docs,
    unassigned: docs.filter(
      (r) =>
        !distribute(r, data.shares).length &&
        r.scope !== "Altre spese" &&
        ["Pagato", "Fatturato"].includes(r.status),
    ),
  };
}
