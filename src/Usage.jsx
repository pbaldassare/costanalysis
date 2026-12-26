import React, { useState } from "react";
import { ArrowRight, ArrowLeft, ChevronRight, Database } from "lucide-react";
import { environments, score, bySpace } from "./usage.js";
const num = (n) => (n == null ? "—" : n.toLocaleString("it-IT"));
const usd = (n) =>
  (n / 100).toLocaleString("it-IT", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + " USD";
const size = (n) =>
  n == null
    ? "—"
    : n === 0
      ? "0 B"
      : n < 1000
        ? n + " B"
        : n >= 1e9
          ? num(+(n / 1e9).toFixed(2)) + " GB"
          : n >= 1e6
            ? num(+(n / 1e6).toFixed(1)) + " MB"
            : num(+(n / 1e3).toFixed(1)) + " kB";
const date = (s) => (!s ? "—" : s.slice(0, 10).split("-").reverse().join("/"));
const metrics = {
  http: "Richieste API",
  functions: "Invocazioni Edge",
  failures: "Errori Edge 5xx",
  storage: "Spazio file",
  bytes: "Database",
  signed: "Utenti con accesso",
  sessions: "Utenti con sessioni aggiornate",
  sqlDaily: "Query SQL al giorno ≈",
  outgoing: "Risposte con dimensione nota",
  amount: "Costo lordo",
};
const value = (n, key) =>
  key === "amount"
    ? usd(n)
    : ["storage", "bytes", "outgoing"].includes(key)
      ? size(n)
      : num(n);
const notes = {
  http: "Chiamate al gateway, incluse quelle automatiche. Le invocazioni Edge sono un contatore separato.",
  failures:
    "Risposte con codice 500 o superiore dalle funzioni durante la settimana. Tentativi ripetuti possono aumentare il totale.",
  functions:
    "Invocazioni registrate nei log delle funzioni. Possono includere tentativi ripetuti e processi programmati.",
  outgoing:
    "Somma parziale dei Content-Length disponibili. La copertura varia molto tra ambienti. Non equivale al traffico fatturato.",
  sqlDaily:
    "Media indicativa delle chiamate SQL dei ruoli API dalla data di azzeramento di ciascun database. I contatori possono perdere le query meno frequenti.",
  signed:
    "Account Supabase Auth con ultimo accesso negli ultimi 30 giorni. Le sessioni già aperte possono rimanere attive senza un nuovo accesso.",
  sessions:
    "Utenti distinti con una sessione ancora presente aggiornata negli ultimi 30 giorni. Sono inclusi i rinnovi automatici.",
  storage:
    "Somma delle dimensioni dichiarate dagli oggetti di Storage, in unità decimali.",
  bytes:
    "Spazio PostgreSQL, inclusi indici e schemi di sistema. I file Storage sono conteggiati separatamente.",
  amount:
    "Singole righe di calcolo delle fatture, prima dei crediti. I canoni restano a livello di organizzazione.",
};
function Detail({ row: r, usage, back }) {
  const m = r.info,
    t = r.totals,
    alloc = bySpace(m?.schemas || [], r.amount);
  return (
    <article className="usageCard">
      <button className="usageBack" onClick={back}>
        <ArrowLeft />
        Tutti gli ambienti
      </button>
      <h2>{r.name}</h2>
      <div className="usageHint">
        {r.org} · {r.period} · {num(r.hours)} ore · <b>{usd(r.amount)} lordi</b>
      </div>
      {r.links?.length > 0 && (
        <div className="usageHint">
          Progetti associati o suggeriti · {r.links.join(" · ")}
        </div>
      )}
      {m?.flag && <div className="usageFlag">{m.flag}</div>}
      {r.idle && (
        <div className="usageFlag">
          Da verificare · Al massimo due chiamate API e nessuna invocazione Edge
          nella settimana e nessun accesso o rinnovo di sessione rilevato nei 30
          giorni. Controlla anche servizi esterni e connessioni dirette.
        </div>
      )}
      {!m ? (
        <p>Solo dati di fatturazione. Nessuna metrica disponibile.</p>
      ) : (
        <>
          <div className="usageFacts">
            {[
              ["Richieste API · 7 gg", num(t?.http)],
              ["Invocazioni Edge · 7 gg", num(t?.functions)],
              ["Database", size(m.bytes)],
              ["File Storage", size(m.storage)],
              ["Account registrati", num(m.accounts)],
              ["Accessi distinti · 30 gg", num(m.signed)],
              ["Utenti con sessioni aggiornate · 30 gg", num(m.sessions)],
              ["Ultimo accesso Auth", date(m.last_login)],
              ["Ultimo file aggiornato", date(m.last_file)],
              [
                "Ultima richiesta API o Edge · UTC",
                t?.latest ? date(t.latest) + " " + t.latest.slice(11, 16) : "—",
              ],
              ["Chiamate SQL registrate", num(m.calls)],
              ["Ultimo reset SQL", date(m.sql_reset)],
              ["Query al giorno ≈", num(score(r, "sqlDaily"))],
              [
                "Errori 5xx · API / Edge",
                num(t?.errors) + " / " + num(t?.failures),
              ],
            ].map(([label, v]) => (
              <div key={label}>
                <small>{label}</small>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
          <small>
            {notes.sqlDaily}{" "}
            {m.evictions > 0
              ? "In questo ambiente alcuni contatori sono stati rimossi."
              : ""}
          </small>
          {t ? (
            <>
              <h3>Traffico e funzioni · {usage.window}</h3>
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      {[
                        "Fine finestra",
                        "API",
                        "REST",
                        "Storage",
                        "Edge",
                        "Risposte misurate",
                      ].map((s) => (
                        <th key={s}>{s}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...m.days, t].map((d, i) => (
                      <tr key={i}>
                        <td>
                          {usage.dates[i] ? date(usage.dates[i]) : "Totale"}
                        </td>
                        <td>{num(d.http)}</td>
                        <td>{num(d.rest)}</td>
                        <td>{num(d.files)}</td>
                        <td>{num(d.functions)}</td>
                        <td>
                          {d.sized ? size(d.outgoing) : "—"} · {num(d.sized)}/
                          {num(d.http)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <small>
                Finestre da 24 ore chiuse alle {usage.endHour} UTC. REST e
                Storage sono inclusi nelle API. {notes.outgoing}
              </small>
            </>
          ) : (
            <p>
              Log della settimana non disponibili. I valori mancanti restano
              separati dagli zeri.
            </p>
          )}
          {m.driver && <div className="usageFlag">{m.driver}</div>}
          <div className="usageSplit">
            <div>
              <h3>Spazio delle applicazioni</h3>
              {alloc.map((a) => (
                <div className="usageItem" key={a.label}>
                  <span>{a.label}</span>
                  <strong>
                    {size(a.size)} · {num(+a.pct.toFixed(1))}%
                  </strong>
                  {r.shared && <small>≈ {usd(a.cents)}</small>}
                </div>
              ))}
              <small>
                Solo tabelle e indici degli schemi applicativi.{" "}
                {r.shared
                  ? "Simulazione del costo lordo in proporzione allo spazio. Lo schema public può servire più applicazioni. Queste quote non sono addebitate ai progetti."
                  : ""}
              </small>
            </div>
            <div>
              <h3>Principali raccolte di file</h3>
              {m.buckets?.length ? (
                m.buckets.map((b) => (
                  <div className="usageItem" key={b.bucket}>
                    <span>{b.bucket}</span>
                    <strong>{size(b.bytes)}</strong>
                  </div>
                ))
              ) : (
                <small>
                  {m.storage
                    ? "Dettaglio non disponibile."
                    : "Nessun file misurato."}
                </small>
              )}
            </div>
          </div>
        </>
      )}
    </article>
  );
}
export function Usage({ report, initial }) {
  const [metric, setMetric] = useState("http"),
    [filter, search] = useState(""),
    [focus, select] = useState(initial),
    [onlyIdle, setIdle] = useState(false);
  const rows = environments(report),
    u = report.usage;
  const api = rows.reduce((n, r) => n + (r.totals?.http || 0), 0);
  const functions = rows.reduce((n, r) => n + (r.totals?.functions || 0), 0);
  const current = rows.find((r) => r.ref === focus);
  const visible = rows
    .filter(
      (r) =>
        (!onlyIdle || r.idle) &&
        [
          r.name,
          r.ref,
          r.org,
          ...(r.links || []),
          ...(r.info?.schemas || []).flatMap((s) => [s.name, s.group]),
        ]
          .join(" ")
          .toLowerCase()
          .includes(filter.trim().toLowerCase()),
    )
    .sort((a, b) => (score(b, metric) ?? -1) - (score(a, metric) ?? -1));
  const max = visible.length ? score(visible[0], metric) : 0;
  if (current)
    return (
      <Detail
        row={current}
        usage={u}
        back={() => {
          select(null);
          if (location.hash.startsWith("#supabase/"))
            location.hash = "supabase";
        }}
      />
    );
  return (
    <article className="usageCard">
      <h2>
        <Database />
        Consumi per ambiente
      </h2>
      <div className="usageHint">
        {u.window} · Log di {rows.filter((x) => x.totals).length} ambienti ·
        Database e file di {rows.filter((x) => x.info).length} ambienti al{" "}
        {report.asOf} · {rows.length} righe fatturate
        <br />
        {num(api)} richieste API · {num(functions)} invocazioni Edge · Dati
        aggregati, aggiornamento manuale
      </div>
      <div className="usageLeaders">
        {["http", "functions", "storage", "failures"].map((k) => {
          const lead = rows
            .filter((r) => score(r, k) != null)
            .sort((a, b) => score(b, k) - score(a, k))[0];
          return lead ? (
            <button
              key={k}
              onClick={() => {
                setMetric(k);
                search("");
                setIdle(false);
              }}
            >
              <small>{metrics[k]} · 1°</small>
              <strong>{value(score(lead, k), k)}</strong>
              <span>{lead.name}</span>
            </button>
          ) : null;
        })}
      </div>
      <div className="usageTools">
        <select
          aria-label="Ordina consumi"
          value={metric}
          onChange={(e) => setMetric(e.target.value)}
        >
          {Object.entries(metrics).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
        <input
          aria-label="Cerca ambiente"
          placeholder="Cerca progetto o schema"
          value={filter}
          onChange={(e) => search(e.target.value)}
        />
        <button aria-pressed={onlyIdle} onClick={() => setIdle(!onlyIdle)}>
          Attività da verificare · {rows.filter((r) => r.idle).length}
        </button>
      </div>
      <small>
        {notes[metric]} Apri un ambiente per vedere dettaglio, fonti e
        ripartizione. Il trattino indica un dato assente.
      </small>
      {onlyIdle && (
        <div className="usageFlag">
          Al massimo due chiamate API e nessuna invocazione Edge nella settimana
          e nessun segnale Auth negli ultimi 30 giorni. Verifica prima di
          intervenire.
        </div>
      )}
      <div className="usageList">
        {visible.map((r, i) => {
          const v = score(r, metric);
          return (
            <button
              key={r.ref}
              onClick={() => {
                select(r.ref);
                window.requestAnimationFrame(() =>
                  document
                    .querySelector(".usageBack")
                    ?.scrollIntoView({ block: "start" }),
                );
              }}
            >
              <small>{v === null ? "—" : i + 1}</small>
              <span>
                {r.name}
                <small>
                  {r.branch ? "Branch" : r.shared ? "Condiviso" : r.org} ·{" "}
                  {usd(r.amount)} lordi{r.idle ? " · Da verificare" : ""}
                </small>
              </span>
              <span className="usageBar">
                <i
                  style={{
                    width:
                      !max || !v ? "0" : Math.max(0.7, (v / max) * 100) + "%",
                  }}
                />
              </span>
              <strong>{value(v, metric)}</strong>
              <ChevronRight />
            </button>
          );
        })}
        {!visible.length && <p>Nessun ambiente corrispondente.</p>}
      </div>
    </article>
  );
}
export function ProjectUsage({ report, tools }) {
  const rows = environments(report).filter((r) =>
    tools.some(
      (t) => t.url === "https://supabase.com/dashboard/project/" + r.ref,
    ),
  );
  if (!rows.length) return null;
  return (
    <div className="projectUsage">
      {rows.map((r) => (
        <a href={"#supabase/" + r.ref} key={r.ref}>
          Supabase · {r.name} · {usd(r.amount)} lordi{" "}
          {r.shared ? "condivisi" : ""}{" "}
          {r.totals
            ? " · " + num(r.totals.http) + " richieste in 7 giorni"
            : ""}
          <ArrowRight />
        </a>
      ))}
    </div>
  );
}
