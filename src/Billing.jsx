import { Usage } from "./Usage.jsx";
import React, { useState } from "react";
import {
  Database,
  FileText,
  CalendarDays,
  Wallet,
  Cloud,
  Search,
} from "lucide-react";
import { sumBy, breakdown, validReport } from "./billing.js";
const usd = (n) =>
  (n / 100).toLocaleString("it-IT", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + " USD";
export function Billing({ report, setReport, online = false, initial }) {
  const [q, query] = useState(""),
    [scope, filter] = useState("Tutti"),
    [error, fail] = useState("");
  async function load(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const obj = JSON.parse(await file.text());
      if (!validReport(obj)) throw Error();
      setReport(obj);
      query("");
      filter("Tutti");
      fail("");
    } catch {
      fail(
        "File non valido o importi incoerenti. Usa un report JSON di Cost Analysis.",
      );
    }
    e.target.value = "";
  }
  const invoices = report?.invoices || [];
  const matches = (r) =>
    [r.name, r.ref, ...(r.links || [])]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase()) &&
    (scope === "Tutti" ||
      (scope === "Condivisi"
        ? r.shared
        : scope === "Branch"
          ? r.branch
          : r.unknown));
  const sum = (k) => sumBy(invoices, k);
  return (
    <div className="billing">
      <section className="title">
        <h1>Supabase</h1>
        {report && <b>{report.period}</b>}
        {setReport && (
          <>
            <label className="upload">
              Apri report JSON
              <input type="file" accept=".json" onChange={load} />
            </label>
            {report && !online && (
              <button onClick={() => setReport(null)}>Chiudi report</button>
            )}
          </>
        )}
      </section>
      {error && <p role="alert">{error}</p>}
      {!report ? (
        <article>
          <h2>
            <Database />
            Fatture per ambiente
          </h2>
          <p>
            {online
              ? "Nessun report salvato in questo spazio. "
              : "Accedi per vedere il report del tuo spazio. "}
            Puoi anche aprire un report JSON per vedere piani, crediti, ore
            Micro e branch di ogni progetto. Il file rimane in memoria in questa
            scheda. Gli importi in USD restano separati dal registro in euro.
          </p>
        </article>
      ) : (
        <>
          <div className="metrics">
            {[
              ["Pagato", sum("paid"), Wallet, invoices.length + " fatture"],
              ["Canoni fissi", sum("plan"), FileText, "Piani Pro"],
              [
                "Consumi netti",
                sum("paid") - sum("plan"),
                Database,
                "Compute e branch, crediti inclusi",
              ],
              [
                "Prossime fatture",
                sum("forecast"),
                CalendarDays,
                "Previsione al " + report.asOf,
              ],
            ].map(([k, v, Icon, d]) => (
              <article key={k}>
                <div>
                  <Icon />
                  {k}
                </div>
                <strong>{usd(v)}</strong>
                <small>{d}</small>
              </article>
            ))}
          </div>
          {report.usage && <Usage report={report} initial={initial} />}
          <article className="summary">
            <h2>Fatture pagate per organizzazione</h2>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      "Organizzazione",
                      "Pro",
                      "Micro",
                      "Branch",
                      "Credito",
                      "Pagato",
                      "Proiezione",
                    ].map((k) => (
                      <th key={k}>{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((i) => (
                    <tr key={i.id}>
                      <td>
                        {i.org}
                        <small>
                          {i.date} · {i.id}
                        </small>
                      </td>
                      <td>{usd(i.plan)}</td>
                      <td>{usd(i.compute)}</td>
                      <td>{usd(breakdown(i).branch)}</td>
                      <td>−{usd(i.credit)}</td>
                      <td>
                        <strong>{usd(i.paid)}</strong>
                      </td>
                      <td>
                        {usd(i.forecast)}
                        <small>{i.next}</small>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <small>
              Il mese segue la data di pagamento. Il piano copre il ciclo
              successivo, i consumi quello appena chiuso. Le proiezioni possono
              cambiare. I totali in USD sono separati dai costi in euro.
            </small>
          </article>
          <section className="tools">
            <h2>Dettaglio ambienti</h2>
            <select
              aria-label="Tipo ambiente"
              value={scope}
              onChange={(e) => filter(e.target.value)}
            >
              {["Tutti", "Condivisi", "Branch", "Da identificare"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <label className="search">
              <Search />
              <input
                placeholder="Progetto o codice…"
                value={q}
                onChange={(e) => query(e.target.value)}
              />
            </label>
          </section>
          <small>
            I filtri agiscono sulle righe lorde. Nessun credito o costo
            condiviso è stato distribuito ai singoli clienti. I collegamenti a
            Todoist possono essere indicativi. Il punto interrogativo segnala i
            casi più incerti.
          </small>
          {invoices.map((i) => {
            let rows = i.rows.filter(matches);
            if (!rows.length) return null;
            let adj = breakdown(i).adjustment;
            return (
              <article className="summary" key={i.id}>
                <h2>
                  {i.org}
                  <em>{rows.length}</em>
                  <small>{i.period}</small>
                </h2>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        {[
                          "Ambiente Supabase",
                          "Tipo",
                          "Possibili progetti Todoist",
                          "Ore",
                          "Lordo",
                        ].map((k) => (
                          <th key={k}>{k}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.ref}>
                          <td>
                            {r.name}
                            <small>{r.ref}</small>
                          </td>
                          <td>
                            <span
                              className={"pill " + (r.unknown ? "warn" : "")}
                            >
                              {r.branch
                                ? "Branch"
                                : r.shared
                                  ? "Micro condiviso"
                                  : "Micro"}
                            </span>
                          </td>
                          <td>{r.links?.join(" · ") || "—"}</td>
                          <td>{r.hours}</td>
                          <td>
                            <strong>{usd(r.amount)}</strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {adj !== 0 && (
                  <small>
                    Rettifica di arrotondamento sull’intera fattura di{" "}
                    {usd(adj)}. Il totale usa il subtotale Micro del fornitore.
                  </small>
                )}
              </article>
            );
          })}
          {!invoices.some((i) => i.rows.some(matches)) && (
            <p>Nessun ambiente corrispondente.</p>
          )}
        </>
      )}
    </div>
  );
}
