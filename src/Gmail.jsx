import React, { useEffect, useState } from "react";
import { Wallet, FileText, Mail, Search, ArrowUpRight } from "lucide-react";
const human = (d) => d.split("-").reverse().join("/");
const amount = (cents, currency) =>
  cents == null
    ? "—"
    : (cents / 100).toLocaleString("it-IT", {
        style: "currency",
        currency,
        currencyDisplay: "code",
      });
const labels = {
  scope: "Ambito",
  project: "Progetto",
  status: "Stato",
  category: "Categoria",
  currency: "Valuta",
  kind: "Tipo",
};
const statuses = [
  "Pagato",
  "Fatturato",
  "Da verificare",
  "Proforma",
  "Rimborso",
  "Senza importo",
  "A zero",
  "Coperto da crediti",
];
export function GmailPage({ user, db, login }) {
  const [rows, set] = useState(null),
    [error, fail] = useState(false);
  useEffect(() => {
    if (!user || !db) return;
    let alive = true;
    db.rpc("cost_analysis_gmail_expenses").then(({ data, error }) => {
      if (alive) {
        if (error) fail(true);
        else set(data);
      }
    });
    return () => {
      alive = false;
    };
  }, [user, db]);
  if (!user)
    return (
      <article>
        <h2>
          <Mail /> Fatture Gmail
        </h2>
        <p>Accedi per consultare i documenti importati nel tuo account.</p>
        <button className="primary" onClick={login}>
          Accedi
        </button>
      </article>
    );
  if (error)
    return (
      <p role="alert">
        Lettura dei documenti non riuscita. Riprova aggiornando la pagina.
      </p>
    );
  return rows ? <MailReport rows={rows} /> : <p>Caricamento delle fatture…</p>;
}
function Source({ id, children }) {
  return (
    <a
      target="_blank"
      rel="noopener noreferrer"
      href={"https://mail.google.com/mail/u/0/#all/" + encodeURIComponent(id)}
    >
      {children}
      <ArrowUpRight />
    </a>
  );
}
export function MailReport({ rows }) {
  const [filters, set] = useState({}),
    [q, search] = useState("");
  const choices = (k) =>
    [...new Set(rows.map((r) => r[k]).filter(Boolean))].sort();
  const found = rows.filter(
    (r) =>
      Object.entries(filters).every(([k, v]) => !v || r[k] === v) &&
      [
        r.provider,
        r.description,
        r.project,
        r.suggestion,
        r.document_no,
        r.evidence,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const group = (status) => found.filter((r) => r.status === status);
  const sum = (status, cur) =>
    group(status)
      .filter((r) => r.currency === cur)
      .reduce((a, r) => a + r.cents, 0);
  const dates = choices("received_on");
  const cards = [
    [
      "Pagamenti EUR",
      amount(sum("Pagato", "EUR"), "EUR"),
      Wallet,
      "Prima dei rimborsi",
    ],
    [
      "Pagamenti USD",
      amount(sum("Pagato", "USD"), "USD"),
      Wallet,
      "Valuta originale",
    ],
    [
      "Fatture senza saldo",
      amount(sum("Fatturato", "EUR"), "EUR"),
      FileText,
      "Pagamento non verificato",
    ],
    [
      "Senza importo",
      group("Senza importo").length,
      Mail,
      "Prezzo da recuperare",
    ],
  ];
  return (
    <div className="gmail">
      <section className="title">
        <h1>Fatture Gmail</h1>
        {dates.length > 0 && (
          <small>
            Email ricevute dal {human(dates[0])} al {human(dates.at(-1))}
          </small>
        )}
      </section>
      <div className="metrics">
        {cards.map(([name, value, Icon, detail]) => (
          <article key={name}>
            <div>
              <Icon />
              {name}
            </div>
            <strong>{value}</strong>
            <small>{detail}</small>
          </article>
        ))}
      </div>
      <article className="list">
        <h2>
          Documenti{" "}
          <em>
            {found.length} / {rows.length}
          </em>
          <label className="search">
            <Search />
            <input
              placeholder="Cerca fornitore o voce…"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </label>
        </h2>
        <section className="tools">
          {Object.entries(labels).map(([k, label]) => (
            <select
              key={k}
              aria-label={label}
              value={filters[k] || ""}
              onChange={(e) => set({ ...filters, [k]: e.target.value })}
            >
              <option value="">{label}</option>
              {choices(k).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          ))}
          <button
            onClick={() => {
              set({});
              search("");
            }}
          >
            Azzera filtri
          </button>
        </section>
        <small className="legendText">
          Importazione separata dal registro manuale e dal report Supabase. Ogni
          riga rappresenta un documento o un pagamento. Apri il fornitore per
          vedere fonti, note e abbinamenti proposti.
        </small>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Data",
                  "Fornitore e fonti",
                  "Progetto o ambito",
                  "Categoria",
                  "Importo",
                  "Stato",
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {found.map((r) => (
                <tr key={r.message_id}>
                  <td>{human(r.document_on)}</td>
                  <td>
                    <details>
                      <summary>{r.provider}</summary>
                      <div className="notes">
                        {r.document_no && <b>{r.document_no}</b>}
                        {r.description}
                        <small>{r.evidence}</small>
                        <Source id={r.message_id}>
                          Email del {human(r.received_on)}
                        </Source>
                        {r.related_ids.map((id, i) => (
                          <Source key={id} id={id}>
                            Fonte collegata {i + 1}
                          </Source>
                        ))}
                      </div>
                    </details>
                  </td>
                  <td>
                    {r.project || r.scope}
                    {r.suggestion && <small>Ipotesi · {r.suggestion}</small>}
                  </td>
                  <td>
                    {r.category}
                    <small>{r.kind}</small>
                  </td>
                  <td>
                    <strong>{amount(r.cents, r.currency)}</strong>
                  </td>
                  <td>
                    <span
                      className={
                        "pill " +
                        (r.status === "Pagato"
                          ? "paid"
                          : r.status === "Fatturato"
                            ? ""
                            : "warn")
                      }
                    >
                      {r.status === "Fatturato"
                        ? "Saldo da verificare"
                        : r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!found.length && <p>Nessun documento con questi filtri.</p>}
      </article>
      <article className="totals">
        <h2>Riepilogo della selezione</h2>
        {statuses
          .filter((s) => group(s).length)
          .map((s) => (
            <section key={s}>
              <b>
                {s} · {group(s).length}
              </b>
              {["EUR", "USD"].map((c) => (
                <span key={c}>
                  {group(s).some((r) => r.currency === c)
                    ? amount(sum(s, c), c)
                    : "—"}
                </span>
              ))}
            </section>
          ))}
      </article>
    </div>
  );
}
