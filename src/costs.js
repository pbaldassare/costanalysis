export const month = (d) =>
  Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7)) - 1;
export const date = (m) =>
  Math.floor(m / 12) + "-" + String((m % 12) + 1).padStart(2, "0") + "-01";
export const total = (rows) => rows.reduce((a, r) => a + r.cents, 0);
export function due(rows, m) {
  return rows
    .flatMap((r) => {
      const diff = m - month(r.starts);
      if (
        diff < 0 ||
        (diff &&
          (r.cadence === "Una tantum" ||
            (r.cadence === "Annuale" && diff % 12)))
      )
        return [];
      const day = Math.min(
        Number(r.starts.slice(-2)),
        new Date(Math.floor(m / 12), (m % 12) + 1, 0).getDate(),
      );
      const charge = date(m).slice(0, 8) + String(day).padStart(2, "0");
      return r.ends && r.ends < charge ? [] : [{ ...r, charge }];
    })
    .sort((a, b) => b.cents - a.cents);
}
export function sample(m) {
  return [
    ["Supabase", "Gestiquot", "Database", 4900, 6, 2],
    ["Cloudflare", "Sito web", "Hosting", 2000, 5, 8],
    ["OpenAI", "Gestiquot", "Intelligenza artificiale", 3450, 4, 12],
    ["GitHub", "Generale", "Sviluppo", 1000, 7, 16],
    ["Supabase", "Portale", "Database", 2500, 2, 20],
    ["Vercel", "Portale", "Hosting", 2000, 1, 25],
    ["Figma", "Generale", "Design", 1600, 5, 9],
    [
      "OpenAI",
      "Portale",
      "Intelligenza artificiale",
      1800,
      0,
      14,
      "Una tantum",
    ],
    ["Aruba", "Sito web", "Domini", 2900, 3, 7, "Annuale"],
  ].map(
    (
      [provider, project, category, cents, ago, day, cadence = "Mensile"],
      i,
    ) => ({
      id: String(i),
      kind:
        provider === "Supabase"
          ? "Da analizzare"
          : provider === "OpenAI"
            ? "Variabile"
            : "Fisso",
      provider,
      project,
      category,
      cents,
      starts: date(m - ago).slice(0, 8) + String(day).padStart(2, "0"),
      cadence,
      ends: null,
    }),
  );
}
