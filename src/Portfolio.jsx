import { ProjectUsage } from "./Usage.jsx";
import { Journal } from "./Journal.jsx";
import React, { useState } from "react";
import {
  Plus,
  ArrowUpRight,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Wallet,
  Target,
  TrendingUp,
  ReceiptText,
  Search,
  Pencil,
  CheckCircle2,
  Circle,
  FolderOpen,
} from "lucide-react";
import { total, date, month } from "./costs.js";
import { periodData, distribute } from "./portfolio.js";
import { ProjectEditor } from "./ProjectEditor.jsx";
const fmt = (d) => (d ? d.split("-").reverse().join("/") : "Senza data");
const todo = (type, source) =>
  "https://app.todoist.com/app/" +
  type +
  "/" +
  encodeURIComponent(source.split(":")[1]);
const active = (t) => t.status !== "Completata";
const sortTasks = (a, b) =>
  Number(active(b)) - Number(active(a)) ||
  (a.deadline || "9999").localeCompare(b.deadline || "9999") ||
  a.priority.localeCompare(b.priority);
function External({ href, children }) {
  return (
    <a target="_blank" rel="noopener noreferrer" href={href}>
      {children}
      <ArrowUpRight />
    </a>
  );
}
function Tile({ name, value, info, icon: Icon, color }) {
  return (
    <article>
      <div>
        <Icon />
        {name}
      </div>
      <strong className={color}>{value}</strong>
      <small>{info}</small>
    </article>
  );
}
function Line({ name, info, children }) {
  return (
    <section className="pLine">
      <div>
        <b>{name}</b>
        <small>{info}</small>
      </div>
      {children}
    </section>
  );
}
export function Portfolio({
  data,
  change,
  m,
  setM,
  editCost,
  personal = false,
  usageReport,
  readonly = false,
}) {
  const [id, select] = useState(() =>
      readonly || data.focus
        ? data.focus
        : location.hash.match(/^#progetto\/([a-f0-9-]{36})$/)?.[1],
    ),
    [tab, view] = useState("Sintesi"),
    [q, search] = useState(""),
    [mode, modeSet] = useState("Tutti"),
    [year, annual] = useState(!!data.focus || !!id),
    [currency, unit] = useState("EUR"),
    [form, open] = useState(null),
    [phase, setPhase] = useState("Aperte"),
    [error, fail] = useState("");
  const now = new Date(),
    today =
      date(now.getFullYear() * 12 + now.getMonth()).slice(0, 8) +
      String(now.getDate()).padStart(2, "0");
  const money = (n) =>
    n == null
      ? "—"
      : (n / 100).toLocaleString("it-IT", { style: "currency", currency });
  const { projects, items, tasks, clients, shares } = data;
  const p = projects.find((x) => x.id === id);
  const period = periodData(data, m, year, currency);
  const label = year
    ? String(Math.floor(m / 12))
    : new Date(Math.floor(m / 12), m % 12).toLocaleDateString("it-IT", {
        month: "long",
        year: "numeric",
      });
  const match = (...v) =>
    v.join(" ").toLowerCase().includes(q.trim().toLowerCase());
  const all = projects.map((row) => ({
    ...row,
    ...period.numbers(row.name),
    openCount: tasks.filter((t) => t.project === row.name && active(t)).length,
  }));
  const displayed = all.filter(
    (x) =>
      match(x.name, x.client, x.status) &&
      (mode === "Tutti" ||
        (mode === "Todoist"
          ? x.source?.startsWith("Todoist:")
          : mode === "Con costi"
            ? x.costs > 0
            : mode === "Con attività"
              ? x.openCount > 0
              : mode === "In perdita"
                ? x.net < 0
                : x.net == null)),
  );
  const recent = new Map();
  if (personal && !p) {
    for (const row of items) {
      if (["note", "issue", "event", "charge"].includes(row.kind) && row.day) {
        const last = row.closed_on || row.day;
        if (!recent.has(row.project) || recent.get(row.project) < last)
          recent.set(row.project, last);
      }
    }
  }
  const highlights = displayed
    .filter((r) => recent.has(r.name))
    .sort((a, b) => recent.get(b.name).localeCompare(recent.get(a.name)))
    .slice(0, 3);
  const stats = p ? all.find((x) => x.id === id) : null;
  const subset = p ? [stats] : displayed;
  const value = (k) => subset.reduce((a, x) => a + x[k], 0);
  const collected = value("received") - value("tax");
  const net = collected ? collected - value("costs") : null;
  const own = (t) => t.project === p?.name;
  const work = tasks.filter(own).sort(sortTasks),
    pending = work.filter(active);
  const goals = items.filter((x) => own(x) && x.kind === "goal"),
    tools = items.filter((x) => own(x) && x.kind === "tool");
  const journal = items.filter(
    (x) =>
      own(x) &&
      ["note", "event", "charge", "issue", "document"].includes(x.kind),
  );
  const issues = journal.filter((x) => x.kind === "issue");
  const openIssues = issues.filter((x) => !x.closed_on);
  const documents = journal.filter((x) => x.kind === "document");
  const history = [
    ...journal,
    ...issues
      .filter((x) => x.closed_on)
      .map((x) => ({ ...x, day: x.closed_on, kind: "resolved", notes: null })),
    ...data.income.filter(own).map((x) => ({ ...x, kind: "income" })),
    ...data.entries.filter(own).map((x) => ({
      ...x,
      name: x.provider,
      kind: "entry",
      day: x.starts,
      status: x.cadence,
    })),
    ...data.gmail
      .flatMap((x) => distribute(x, shares))
      .filter(own)
      .map((x) => ({
        ...x,
        day: x.document_on,
        kind: "expense",
        name: x.provider,
        notes: x.description,
        url:
          "https://mail.google.com/mail/u/0/#all/" +
          encodeURIComponent(x.message_id),
      })),
  ];
  const other = currency === "EUR" ? "USD" : "EUR";
  const foreign = p && periodData(data, m, year, other).numbers(p.name);
  const unpaid = data.income.filter(
    (r) =>
      own(r) && r.status === "Da incassare" && !stats?.revenues.includes(r),
  );
  const expectedTax =
    stats?.revenues
      .filter((r) => r.status === "Da incassare")
      .reduce((n, r) => n + (r.tax || 0), 0) || 0;
  const customer = clients.find((x) => x.name === p?.client);
  const changeView = (t) => {
    view(t);
    search("");
    fail("");
  };
  function go(row) {
    window.scrollTo(0, 0);
    select(row?.id || null);
    if (!readonly && (!row || /^[a-f0-9-]{36}$/.test(row.id)))
      window.history.replaceState(
        null,
        "",
        location.pathname +
          location.search +
          (row ? "#progetto/" + row.id : ""),
      );
    changeView("Sintesi");
    setPhase("Aperte");
  }
  function edit(type, row = {}) {
    open({ type, row, preferred: p?.name });
  }
  const add = (type, label, defaults = {}) =>
    !readonly && (
      <button
        className="primary"
        onClick={() => edit(type, { project: p?.name, ...defaults })}
      >
        <Plus />
        {label}
      </button>
    );
  const pen = (type, row) =>
    !readonly && (
      <button title={"Modifica " + row.name} onClick={() => edit(type, row)}>
        <Pencil />
      </button>
    );
  const newCost =
    currency === "USD" || !editCost
      ? add("charge", "Nuovo costo", {
          day: month(today) === m ? today : date(m),
          currency,
        })
      : !readonly && (
          <button
            onClick={() => editCost({ project: p.name, starts: date(m) })}
          >
            <Plus />
            Nuovo costo
          </button>
        );
  const input = (
    <label className="search">
      <Search />
      <input
        placeholder="Cerca…"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
    </label>
  );
  const menu = p
    ? [
        "Sintesi",
        "Storia",
        "Diario",
        "Anomalie",
        "Attività",
        "Entrate",
        "Costi",
        "Obiettivi",
        "Strumenti",
        "Documenti",
        "Cliente",
      ]
    : ["Progetti", "Da ripartire", "Clienti"];
  const selected = p ? tab : tab === "Sintesi" ? "Progetti" : tab;
  const statement = (
    <>
      Incassi al netto dell’IVA indicata meno costi del periodo. Sono inclusi
      costi singoli, consumi attribuiti, costi manuali previsti, documenti Gmail
      pagati e fatture con saldo da verificare. Rimborsi e spese senza progetto
      restano separati. Le date Gmail sono quelle del documento. Le valute
      restano separate. Le entrate da verificare sono escluse. Controlla
      eventuali doppioni fra fonti.
    </>
  );
  const alloc = (r) =>
    !readonly && (
      <button
        onClick={() =>
          edit(
            "shares",
            data.gmail.find((x) => x.id === r.id),
          )
        }
      >
        Ripartisci
      </button>
    );
  const listTask = (t) => (
    <Line
      key={t.id}
      name={t.name}
      info={
        <>
          <span
            className={
              active(t) && t.deadline && t.deadline < today ? "late" : ""
            }
          >
            {fmt(t.deadline)}
          </span>{" "}
          · {t.priority} · {t.status}
        </>
      }
    >
      {t.source?.startsWith("Todoist:") ? (
        <External href={todo("task", t.source)}>Todoist</External>
      ) : (
        !readonly && (
          <>
            <button
              title={active(t) ? "Completa" : "Riapri"}
              onClick={async () => {
                try {
                  await change("tasks", "edit", {
                    ...t,
                    status: active(t) ? "Completata" : "Da fare",
                  });
                } catch {
                  fail("Modifica non riuscita");
                }
              }}
            >
              {active(t) ? <Circle /> : <CheckCircle2 />}
            </button>
            {pen("tasks", t)}
          </>
        )
      )}
    </Line>
  );
  const goal = (g) => (
    <Line
      key={g.id}
      name={g.name}
      info={
        <>
          {fmt(g.deadline)} · {g.progress}% {g.notes}
          <progress value={g.progress} max={100} />
        </>
      }
    >
      {pen("goal", g)}
    </Line>
  );
  const bill = (r) => (
    <Line
      key={r.id}
      name={r.provider}
      info={
        <>
          {fmt(r.document_on)} · {r.description} · {r.status}{" "}
          {r.basis ? " · " + r.basis / 100 + "%" : ""}
        </>
      }
    >
      <strong>{money(r.cents)}</strong>
      {r.message_id && (
        <External
          href={
            "https://mail.google.com/mail/u/0/#all/" +
            encodeURIComponent(r.message_id)
          }
        >
          Gmail
        </External>
      )}
      {alloc(r)}
    </Line>
  );
  const docs = period.docs.filter(
    (r) =>
      r.scope !== "Altre spese" &&
      ["Fatturato", "Pagato"].includes(r.status) &&
      match(r.provider, r.description, r.project, r.suggestion),
  );
  const empty = <p>Nessuna voce da mostrare.</p>;
  return (
    <div className="portfolio">
      {p && !data.focus && (
        <button className="back" onClick={() => go(null)}>
          <ArrowLeft />
          Tutti i progetti
        </button>
      )}
      <section className="title">
        <h1>{p?.name || "Progetti"}</h1>
        {p?.source?.startsWith("Todoist:") && (
          <External href={todo("project", p.source)}>Apri Todoist</External>
        )}
        {p && pen("projects", p)}
        <div className="month">
          <button
            title="Periodo precedente"
            onClick={() => setM(m - (year ? 12 : 1))}
          >
            <ChevronLeft />
          </button>
          <button title="Oggi" onClick={() => setM(month(today))}>
            {label}
          </button>
          <button
            title="Periodo successivo"
            onClick={() => setM(m + (year ? 12 : 1))}
          >
            <ChevronRight />
          </button>
        </div>
        <select
          aria-label="Periodo"
          value={year ? "Anno" : "Mese"}
          onChange={(e) => annual(e.target.value === "Anno")}
        >
          <option>Mese</option>
          <option>Anno</option>
        </select>
        <select
          aria-label="Valuta progetti"
          value={currency}
          onChange={(e) => unit(e.target.value)}
        >
          <option>EUR</option>
          <option>USD</option>
        </select>
        {!p && add("projects", "Nuovo progetto")}
      </section>
      {p && (
        <>
          {p.notes && <p className="projectIntro">{p.notes}</p>}
          <div className="connections">
            <span>{p.client || p.status}</span>
            {tools
              .filter((r) => r.url?.startsWith("https://"))
              .map((r) => (
                <a
                  key={r.id}
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={r.notes || r.name}
                  className={
                    /incerto|proposto/i.test(r.notes) ? "unconfirmed" : ""
                  }
                >
                  {r.name}
                  {/incerto|proposto/i.test(r.notes) ? " · da verificare" : ""}
                  <ArrowUpRight />
                </a>
              ))}
          </div>
        </>
      )}
      {p && usageReport && <ProjectUsage report={usageReport} tools={tools} />}
      <div className="metrics">
        <Tile
          name="Incassato"
          icon={Wallet}
          value={money(value("received"))}
          info={
            money(value("expected")) +
            " da incassare" +
            (value("unverified")
              ? " · " + money(value("unverified")) + " da verificare"
              : "") +
            (value("tax") ? " · IVA incassata " + money(value("tax")) : "")
          }
        />
        <Tile
          name="Costi attribuiti"
          icon={ReceiptText}
          value={money(value("costs"))}
          info={money(value("pending")) + " con saldo da verificare"}
        />
        <Tile
          name="Risultato stimato"
          icon={TrendingUp}
          value={money(net)}
          info={
            net === null
              ? "Incassi non registrati"
              : "Margine " +
                ((net / collected) * 100).toLocaleString("it-IT", {
                  maximumFractionDigits: 1,
                }) +
                "%"
          }
          color={net < 0 ? "late" : net > 0 ? "positive" : ""}
        />
        <Tile
          name="Attività aperte"
          icon={Target}
          value={value("openCount")}
          info={
            p
              ? "Obiettivi aperti · " +
                goals.filter((g) => g.progress < 100).length
              : subset.length + " progetti nella selezione"
          }
        />
      </div>
      {p && (
        <div className="funds">
          {(foreign.costs > 0 ||
            foreign.forecast > 0 ||
            foreign.received > 0 ||
            foreign.expected > 0 ||
            foreign.unverified > 0) && (
            <button
              onClick={() => {
                unit(other);
                changeView(
                  foreign.costs || foreign.forecast ? "Costi" : "Entrate",
                );
              }}
            >
              Vedi {other} ·{" "}
              {foreign.costs
                ? (foreign.costs / 100).toLocaleString("it-IT", {
                    minimumFractionDigits: 2,
                  }) + " di costi"
                : foreign.forecast
                  ? "Stime"
                  : "Entrate"}
              <ChevronRight />
            </button>
          )}
          {unpaid.length > 0 && (
            <button
              className="attention"
              onClick={() => {
                let r = unpaid[0];
                setM(month(r.day));
                unit(r.currency);
                changeView("Entrate");
              }}
            >
              Da incassare fuori periodo · {unpaid.length} <ChevronRight />
            </button>
          )}
          {stats.estimates.map((r) => (
            <button key={r.id} onClick={() => changeView("Costi")}>
              {money(r.cents)}/mese stimati · {money(r.cents * r.months)} nel
              periodo <ChevronRight />
            </button>
          ))}
          {openIssues.length > 0 && (
            <button
              className="attention"
              onClick={() => changeView("Anomalie")}
            >
              Anomalie aperte · {openIssues.length}
              <ChevronRight />
            </button>
          )}
          {data.income.some((r) => own(r) && r.status === "Da verificare") && (
            <button
              className="attention"
              onClick={() => {
                let r = data.income.find(
                  (r) => own(r) && r.status === "Da verificare",
                );
                setM(month(r.day));
                unit(r.currency);
                changeView("Entrate");
              }}
            >
              Verifica incassi <ChevronRight />
            </button>
          )}
        </div>
      )}
      <details className="method">
        <summary>Come viene calcolato il risultato?</summary>
        {statement}
      </details>
      <nav>
        {menu.map((t) => (
          <button
            key={t}
            className={selected === t ? "chosen" : ""}
            onClick={() => changeView(t)}
          >
            {t}
          </button>
        ))}
      </nav>
      {error && <p role="alert">{error}</p>}
      {!p && selected === "Progetti" && (
        <>
          {personal && id && (
            <p role="alert">
              Il progetto richiesto non è disponibile per questo account.
            </p>
          )}
          {highlights.length > 0 && (
            <article className="recentProjects">
              <h2>Progetti aggiornati di recente</h2>
              <div>
                {highlights.map((row) => (
                  <button
                    key={row.id}
                    onClick={() => {
                      annual(true);
                      go(row);
                    }}
                  >
                    <FolderOpen />
                    <span>
                      <b>{row.name}</b>
                      <small>
                        {[
                          row.client,
                          fmt(recent.get(row.name)),
                          row.openCount + " attività aperte",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </span>
                    <ChevronRight />
                  </button>
                ))}
              </div>
            </article>
          )}
          <section className="notice">
            <button onClick={() => changeView("Da ripartire")}>
              {money(total(period.unassigned))} da attribuire <ChevronRight />
            </button>
            <small>
              Spese senza progetto, escluse le spese personali.{" "}
              {currency === "EUR"
                ? "Consulta anche USD."
                : "I costi manuali sono in EUR."}
            </small>
          </section>
          <article>
            <h2>
              Elenco progetti <em>{displayed.length}</em>
              {input}
              <select
                aria-label="Filtra progetti"
                value={mode}
                onChange={(e) => modeSet(e.target.value)}
              >
                {[
                  "Tutti",
                  "Todoist",
                  "Con costi",
                  "Con attività",
                  "In perdita",
                  "Senza incassi",
                ].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </h2>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      "Progetto",
                      "Attività",
                      "Incassato",
                      "Costi",
                      "Risultato",
                    ].map((k) => (
                      <th key={k}>{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {displayed.map((x) => (
                    <tr key={x.id}>
                      <td>
                        <button className="project" onClick={() => go(x)}>
                          <FolderOpen />
                          {x.name}
                          <ChevronRight />
                        </button>
                        <small>
                          {x.client || x.status} {x.source ? " · Todoist" : ""}
                        </small>
                      </td>
                      <td>{x.openCount}</td>
                      <td>{money(x.received)}</td>
                      <td>{money(x.costs)}</td>
                      <td
                        className={
                          x.net < 0 ? "late" : x.net > 0 ? "positive" : ""
                        }
                      >
                        {money(x.net)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!displayed.length && empty}
          </article>
        </>
      )}
      {!p && selected === "Da ripartire" && (
        <article>
          <h2>Attribuzione delle spese Gmail {input}</h2>
          <p>
            Le quote valgono per il singolo documento. Apri Ripartisci per
            assegnare o modificare le percentuali.
          </p>
          {docs.map((r) => (
            <Line
              key={r.id}
              name={r.provider + " · " + money(r.cents)}
              info={
                <>
                  {fmt(r.document_on)} · {r.description} · {r.status}
                  <br />
                  {distribute(r, shares)
                    .map(
                      (x) => x.project + " " + (x.basis || 10000) / 100 + "%",
                    )
                    .join(", ") || "Da assegnare"}{" "}
                  {r.suggestion ? " · Ipotesi: " + r.suggestion : ""}
                </>
              }
            >
              {alloc(r)}
            </Line>
          ))}
          {!docs.length && empty}
        </article>
      )}
      {!p && selected === "Clienti" && (
        <article>
          <h2>Clienti {add("clients", "Nuovo cliente")}</h2>
          {clients.map((c) => (
            <Line
              key={c.id}
              name={c.name}
              info={[
                c.email,
                c.phone,
                ...projects
                  .filter((x) => x.client === c.name)
                  .map((x) => x.name),
              ]
                .filter(Boolean)
                .join(" · ")}
            >
              {pen("clients", c)}
            </Line>
          ))}
          {!clients.length && empty}
        </article>
      )}
      {p && (
        <>
          {tab === "Sintesi" && (
            <>
              <section className="notice">
                <b>
                  {stats.received
                    ? net < 0
                      ? "I costi superano gli incassi"
                      : "Incassi registrati nel periodo"
                    : stats.expected
                      ? "Da incassare " +
                        money(stats.expected) +
                        (expectedTax
                          ? " · Imponibile " +
                            money(stats.expected - expectedTax) +
                            " · IVA " +
                            money(expectedTax)
                          : "")
                      : "Registra gli incassi per valutare il risultato"}
                </b>
                {stats.expected > 0 && (
                  <button onClick={() => changeView("Entrate")}>
                    Vedi entrate <ChevronRight />
                  </button>
                )}
                {newCost}
                {add("income", "Nuova entrata", { day: date(m), currency })}
              </section>
              <div className="pGrid journalSummary">
                <article>
                  <h2>
                    Ultime novità{" "}
                    <button onClick={() => changeView("Storia")}>
                      Storia <ChevronRight />
                    </button>
                    {add("note", "Nuova nota", { day: today })}
                  </h2>
                  <Journal
                    records={history.filter(
                      (r) => r.kind !== "issue" || r.closed_on,
                    )}
                    preview
                    edit={edit}
                    readonly={readonly}
                  />
                </article>
                <article>
                  <h2>
                    Anomalie aperte{" "}
                    {add("issue", "Segnala anomalia", { day: today })}
                  </h2>
                  {openIssues.length ? (
                    <Journal
                      records={openIssues}
                      preview
                      edit={edit}
                      readonly={readonly}
                    />
                  ) : (
                    <p>Nessuna anomalia aperta.</p>
                  )}
                </article>
              </div>
              <div className="pGrid">
                <article>
                  <h2>
                    Prossime attività{" "}
                    <button onClick={() => changeView("Attività")}>
                      Tutte <ChevronRight />
                    </button>
                  </h2>
                  {pending.slice(0, 5).map(listTask)}
                  {!pending.length && empty}
                </article>
                <div>
                  <article>
                    <h2>
                      Obiettivi {add("goal", "Obiettivo", { progress: 0 })}
                    </h2>
                    {goals.slice(0, 3).map(goal)}
                    {!goals.length && empty}
                  </article>
                  <article>
                    <h2>Spese principali</h2>
                    {[
                      ...stats.entries,
                      ...stats.services.map((x) => ({
                        ...x,
                        provider: x.name,
                        status: fmt(x.day),
                      })),
                      ...stats.bills.filter((r) =>
                        ["Pagato", "Fatturato"].includes(r.status),
                      ),
                    ]
                      .sort((a, b) => b.cents - a.cents)
                      .slice(0, 4)
                      .map((r) => (
                        <Line
                          key={r.id + (r.charge || "")}
                          name={r.provider}
                          info={r.status || r.cadence}
                        >
                          <strong>{money(r.cents)}</strong>
                        </Line>
                      ))}
                    {!stats.costs && empty}
                  </article>
                </div>
              </div>
            </>
          )}
          {["Storia", "Diario", "Anomalie"].includes(tab) && (
            <article>
              <h2>
                {tab} {input}
                {tab !== "Anomalie" &&
                  add("note", "Nuova nota", { day: today })}
                {tab !== "Diario" &&
                  add("issue", "Segnala anomalia", { day: today })}
              </h2>
              <p className="infoText">
                Tutto lo storico del progetto, indipendentemente dal periodo e
                dalla valuta selezionati.
                {tab === "Anomalie"
                  ? " Per chiudere una segnalazione inserisci la data di risoluzione."
                  : ""}
              </p>
              <Journal
                records={
                  tab === "Storia"
                    ? history
                    : tab === "Diario"
                      ? journal.filter((x) => x.kind === "note")
                      : issues
                }
                edit={edit}
                readonly={readonly}
                query={q}
              />
            </article>
          )}
          {tab === "Attività" && (
            <article>
              <h2>
                Attività <em>{work.length}</em>
                {input}
                <select
                  aria-label="Stato attività"
                  value={phase}
                  onChange={(e) => setPhase(e.target.value)}
                >
                  <option>Aperte</option>
                  <option>Completate</option>
                  <option>Tutte</option>
                </select>
                {add("tasks", "Attività locale", { priority: "P3" })}
              </h2>
              <p>
                {p.todoist_checked_at
                  ? "Attività aperte importate da Todoist il " +
                    new Date(p.todoist_checked_at).toLocaleDateString("it-IT") +
                    ". Modificale in Todoist. "
                  : ""}
                Le attività locali rimangono nel gestionale.
              </p>
              {work
                .filter(
                  (t) =>
                    match(t.name, t.priority) &&
                    (phase === "Tutte" || active(t) === (phase === "Aperte")),
                )
                .map(listTask)}
              {!work.length && empty}
            </article>
          )}
          {tab === "Entrate" && (
            <article>
              <h2>
                Entrate · {label}
                {add("income", "Nuova entrata", { day: date(m), currency })}
              </h2>
              <p className="infoText">
                Per registrare un pagamento modifica l’entrata, scegli Incassato
                e inserisci la data effettiva. Il risultato esclude l’IVA
                indicata.
              </p>
              {stats.revenues.map((r) => (
                <Line
                  key={r.id}
                  name={r.name}
                  info={[
                    fmt(r.day),
                    r.status,
                    r.tax
                      ? "IVA " +
                        money(r.tax) +
                        " · Netto " +
                        money(r.cents - r.tax)
                      : null,
                    r.notes,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                >
                  <strong>{money(r.cents)}</strong>
                  {pen("income", r)}
                </Line>
              ))}
              {!stats.revenues.length && empty}
            </article>
          )}
          {tab === "Costi" && (
            <article>
              <h2>
                Costi · {label}
                {newCost}
              </h2>
              {stats.services.length > 0 && (
                <Journal
                  records={stats.services}
                  edit={edit}
                  readonly={readonly}
                />
              )}
              {stats.entries.map((r) => (
                <Line
                  key={r.id + r.charge}
                  name={r.provider}
                  info={fmt(r.charge) + " · " + r.kind + " · " + r.cadence}
                >
                  <strong>{money(r.cents)}</strong>
                  {!readonly && editCost && (
                    <button title="Modifica costo" onClick={() => editCost(r)}>
                      <Pencil />
                    </button>
                  )}
                </Line>
              ))}
              {stats.bills
                .filter((r) => ["Pagato", "Fatturato"].includes(r.status))
                .map(bill)}
              {!stats.costs && (
                <p>Nessun costo attribuito in {currency} nel periodo.</p>
              )}
              <h2>
                Stime mensili{" "}
                {add("budget", "Nuova stima", { day: date(m), currency })}
              </h2>
              <p className="infoText">
                Le stime coprono i mesi inclusi nelle date indicate. Restano
                separate dai costi attribuiti e dal risultato.
              </p>
              {stats.estimates.map((r) => (
                <Line
                  key={r.id}
                  name={r.name + " · " + money(r.cents) + "/mese"}
                  info={[
                    fmt(r.day) +
                      " – " +
                      (r.deadline ? fmt(r.deadline) : "in corso"),
                    r.months + " mesi nel periodo",
                    r.notes,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                >
                  <strong>{money(r.cents * r.months)}</strong>
                  {r.url?.startsWith("https://") && (
                    <External href={r.url}>Fonte</External>
                  )}
                  {pen("budget", r)}
                </Line>
              ))}
            </article>
          )}
          {tab === "Documenti" && (
            <article>
              <h2>
                Archivio del progetto{" "}
                {add("document", "Collega documento", { day: today })}
              </h2>
              <Journal records={documents} edit={edit} readonly={readonly} />
              <h2>Documenti Gmail · {label}</h2>
              {stats.bills.map(bill)}
              {!stats.bills.length && empty}
            </article>
          )}
          {tab === "Obiettivi" && (
            <article>
              <h2>Obiettivi {add("goal", "Obiettivo", { progress: 0 })}</h2>
              {goals.map(goal)}
              {!goals.length && empty}
            </article>
          )}
          {tab === "Strumenti" && (
            <article>
              <h2>Strumenti {add("tool", "Strumento")}</h2>
              {tools.map((r) => (
                <Line key={r.id} name={r.name} info={r.notes}>
                  {r.url?.startsWith("https://") && (
                    <External href={r.url}>Apri</External>
                  )}
                  {pen("tool", r)}
                </Line>
              ))}
              {!tools.length && empty}
            </article>
          )}
          {tab === "Cliente" && (
            <article>
              <h2>Cliente {add("clients", "Nuovo cliente")}</h2>
              {customer && (
                <Line
                  name={customer.name}
                  info={[customer.email, customer.phone, customer.notes]
                    .filter(Boolean)
                    .join(" · ")}
                >
                  {pen("clients", customer)}
                </Line>
              )}
              {!readonly && (
                <button onClick={() => edit("projects", p)}>
                  Associa o cambia cliente
                </button>
              )}
            </article>
          )}
        </>
      )}
      {form && (
        <ProjectEditor
          form={form}
          data={data}
          change={change}
          close={() => open(null)}
        />
      )}
    </div>
  );
}
