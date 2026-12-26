import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import {
  Mail,
  ChartNoAxesCombined,
  LayoutDashboard,
  ReceiptText,
  FolderOpen,
  LogIn,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Plus,
  CalendarDays,
  Wallet,
  Repeat2,
  Database,
  Layers,
  Search,
  Pencil,
  X,
  Trash2,
  Cloud,
  Boxes,
  ArrowUpRight,
} from "lucide-react";
import "@fontsource-variable/lexend";
import "@fontsource-variable/jetbrains-mono";
import "./style.css";
import { AccessForm, AdminAccount } from "./AccessForm.jsx";
import { Portfolio } from "./Portfolio.jsx";
import { empty, localChange, demoPortfolio } from "./portfolio.js";
import { GmailPage } from "./Gmail.jsx";
import { Billing } from "./Billing.jsx";
const kinds = ["Fisso", "Variabile", "Da analizzare"];
import { date, total, due, sample } from "./costs";
const env = import.meta.env;
const db =
  env.VITE_SUPABASE_KEY &&
  createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_KEY, {
    auth: { storageKey: "cost-analysis-session", detectSessionInUrl: false },
  });
const now = new Date(),
  current = now.getFullYear() * 12 + now.getMonth();
const money = (n) =>
  (n / 100).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
const label = (m) =>
  new Date(Math.floor(m / 12), m % 12).toLocaleString("it-IT", {
    month: "long",
    year: "numeric",
  });
const palette = ["#2563eb", "#14b8a6", "#8b5cf6", "#f59e0b", "#94a3b8"];
const nav = [
  ["Panoramica", LayoutDashboard],
  ["I miei costi", ReceiptText],
  ["Progetti", FolderOpen],
  ["Supabase", Database],
  ["Gmail", Mail],
];
const unique = (rows, key) => [...new Set(rows.map((r) => r[key]))].sort();
function Charts({ rows, m, setM, active }) {
  const series = Array.from({ length: 6 }, (_, i) =>
    total(due(rows, m - 5 + i)),
  );
  const step = Math.ceil(Math.max(10000, ...series) / 4000) * 1000;
  const groups = unique(active, "provider")
    .map((p) => [p, total(active.filter((r) => r.provider === p))])
    .sort((a, b) => b[1] - a[1]);
  if (groups.length > 5)
    groups.splice(4, Infinity, [
      "Altri",
      groups.slice(4).reduce((a, r) => a + r[1], 0),
    ]);
  let end = 0;
  const colors = groups.map(([, v], i) => {
    const start = end;
    end += (v / total(active)) * 100;
    return palette[i] + " " + start + "% " + end + "%";
  });
  return (
    <div className="charts">
      <article>
        <h2>
          Andamento dei costi <small>Ultimi 6 mesi</small>
        </h2>
        <div className="plot">
          {[4, 3, 2, 1, 0].map((i) => (
            <div key={i} style={{ top: (4 - i) * 25 + "%" }}>
              <span>{(i * step) / 100} €</span>
            </div>
          ))}
          {series.map((v, i) => (
            <button
              key={i}
              title={label(m + i - 5) + " · " + money(v)}
              onClick={() => setM(m + i - 5)}
            >
              <i style={{ height: (v / step) * 25 + "%" }} />
              <span>{label(m + i - 5).slice(0, 3)}</span>
            </button>
          ))}
        </div>
      </article>
      <article>
        <h2>Spesa per fornitore</h2>
        <div className="breakdown">
          <div
            className="ring"
            style={{
              background: end
                ? "conic-gradient(" + colors.join(",") + ")"
                : "#eaf0f6",
            }}
          >
            <div>
              <small>Totale</small>
              <strong>{money(total(active))}</strong>
            </div>
          </div>
          <div className="legend">
            {groups.map(([p, v], i) => (
              <div key={i}>
                <b style={{ background: palette[i] }} />
                {p}
                <strong>{money(v)}</strong>
              </div>
            ))}
            {!end && "Nessun addebito"}
          </div>
        </div>
      </article>
    </div>
  );
}
const usageLink = (hash) => /^#supabase(?:\/[a-z0-9]{20})?$/.test(hash);
const projectLink = () =>
  usageLink(location.hash) || /^#progetto\/[a-f0-9-]{36}$/.test(location.hash);
function App() {
  const [route, setRoute] = useState(location.hash);
  const [projectVisit, resetProjects] = useState(0);
  const direct = usageLink(route) || /^#progetto\/[a-f0-9-]{36}$/.test(route);
  const [loadedFor, setLoadedFor] = useState(null);
  const [user, setUser] = useState(null),
    [demo, setDemo] = useState(() => ({
      ...demoPortfolio(current),
      entries: sample(current),
    })),
    [cloud, setCloud] = useState(empty),
    [page, setPage] = useState(0),
    [m, setM] = useState(current),
    [project, setProject] = useState(""),
    [q, setQ] = useState(""),
    [modal, open] = useState(null),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const [kind, setKind] = useState(""),
    [category, setCategory] = useState(""),
    [report, setReport] = useState(null),
    [savedUsage, setSavedUsage] = useState(null),
    [ledger, setLedger] = useState(false);
  const portfolio = user ? cloud : demo;
  const rows = portfolio.entries;
  const projects = [
    ...new Set([
      ...unique(rows, "project"),
      ...portfolio.projects.map((p) => p.name),
    ]),
  ].sort();
  const filter = projects.includes(project) ? project : "";
  const selected = rows.filter((r) => !filter || r.project === filter);
  const active = due(selected, m),
    sum = total(active),
    prev = total(due(selected, m - 1));
  const categories = unique(rows, "category");
  const visible = (page === 1 && ledger ? selected : active)
    .filter(
      (r) =>
        page !== 1 ||
        ((!kind || r.kind === kind) &&
          (!categories.includes(category) || r.category === category)),
    )
    .filter((r) =>
      [r.provider, r.category, r.project]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
    );
  function navigate(n, keepLink = false) {
    if (n === 2 && !keepLink) resetProjects((i) => i + 1);
    if (!keepLink && (projectLink() || direct)) {
      window.history.replaceState(
        null,
        "",
        location.pathname + location.search,
      );
      setRoute("");
    }
    setPage(n);
    setKind("");
    setCategory("");
    setLedger(false);
    setQ("");
    setProject("");
  }
  function show(value) {
    fail("");
    open(value);
  }
  useEffect(() => {
    function onRoute() {
      setRoute(location.hash);
      if (projectLink()) {
        navigate(usageLink(location.hash) ? 3 : 2, true);
        show(null);
      }
    }
    window.addEventListener("hashchange", onRoute);
    if (!db) return () => window.removeEventListener("hashchange", onRoute);
    const { data } = db.auth.onAuthStateChange((event, session) =>
      setUser(session?.user.id ?? null),
    );
    return () => {
      data.subscription.unsubscribe();
      window.removeEventListener("hashchange", onRoute);
    };
  }, []);
  useEffect(() => {
    let alive = true;
    setCloud(empty());
    setReport(null);
    setSavedUsage(null);
    setLoadedFor(null);
    navigate(
      usageLink(location.hash) ? 3 : user || projectLink() ? 2 : 0,
      true,
    );
    show(null);
    if (user) {
      wait(true);
      db.rpc("cost_analysis_usage").then(({ data, error }) => {
        if (alive) setSavedUsage({ user, report: data, error: !!error });
      });
      db.rpc("cost_analysis_portfolio").then(({ data, error }) => {
        if (alive) {
          wait(false);
          if (error) fail("Lettura fallita. Riprova aggiornando la pagina.");
          else {
            setCloud(data);
            setLoadedFor(user);
          }
        }
      });
    }
    return () => {
      alive = false;
    };
  }, [user]);
  async function change(entity, action, item) {
    if (user) {
      const { data, error } = await db.rpc("cost_analysis_portfolio", {
        entity,
        action,
        item,
      });
      if (error) throw error;
      setCloud(data);
    } else {
      const updated = localChange(demo, entity, action, item);
      if (
        entity === "entries" &&
        action !== "delete" &&
        !updated.projects.some((p) => p.name === item.project)
      )
        updated.projects = [
          ...updated.projects,
          { name: item.project, id: crypto.randomUUID(), status: "Attivo" },
        ];
      setDemo(updated);
    }
  }
  async function save(action, item) {
    wait(true);
    fail("");
    try {
      await change("entries", action, item);
      if (action === "add") {
        setKind("");
        setCategory("");
        setProject("");
        setQ("");
        setM(
          Number(item.starts.slice(0, 4)) * 12 +
            Number(item.starts.slice(5, 7)) -
            1,
        );
      }
      show(null);
    } catch {
      fail("Operazione non riuscita. Controlla i dati e riprova.");
    } finally {
      wait(false);
    }
  }
  const login = modal === "login";
  function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.target));

    const { amount, ...item } = values;
    for (const k of ["provider", "project", "category"])
      if (!(item[k] = item[k].trim()))
        return fail("Completa tutti i campi obbligatori.");
    item.ends = item.cadence === "Una tantum" ? null : item.ends || null;
    if (item.ends && item.ends < item.starts)
      return fail("La data finale precede quella iniziale.");
    save(modal.id ? "edit" : "add", {
      ...item,
      id: modal.id,
      cents: Math.round(Number(amount) * 100),
    });
  }
  const metrics = [
    [
      "Spesa del mese",
      sum,
      Wallet,
      prev
        ? (sum === prev
            ? "Invariata"
            : (sum > prev ? "+" : "") + money(sum - prev)) + " vs mese scorso"
        : "Nessun costo il mese scorso",
    ],
    [
      "Ricorrenti",
      total(active.filter((r) => r.cadence !== "Una tantum")),
      Repeat2,
      "Mensili e annuali",
    ],
    [
      "Supabase",
      total(active.filter((r) => r.provider.toLowerCase() === "supabase")),
      Database,
      "Costi del fornitore",
    ],
    [
      "Una tantum",
      total(active.filter((r) => r.cadence === "Una tantum")),
      Layers,
      "Spese non ricorrenti",
    ],
  ];
  return (
    <>
      <aside>
        <div className="logo">
          <ChartNoAxesCombined />
        </div>
        {nav.map(([title, Icon], i) => (
          <button
            key={i}
            className={page === i ? "on" : ""}
            onClick={() => navigate(i)}
            title={title}
            aria-label={title}
          >
            <Icon />
            <span>
              {title === "I miei costi"
                ? "Costi"
                : title === "Panoramica"
                  ? "Home"
                  : title}
            </span>
          </button>
        ))}
      </aside>
      <header>
        <strong>Cost Analysis</strong>
        <span>/</span>
        {nav[page][0]}
        {user && loadedFor === user && cloud.isWorkspaceAdmin && (
          <button className="adminAccount" onClick={() => show("admin")}>
            Admin
          </button>
        )}
        <button
          disabled={busy}
          onClick={() =>
            user
              ? db.auth.signOut({ scope: "local" })
              : direct
                ? document.querySelector(".access input")?.focus()
                : show("login")
          }
        >
          {user ? (
            <>
              <LogOut />
              Esci
            </>
          ) : (
            <>
              <LogIn />
              Accedi
            </>
          )}
        </button>
      </header>
      <main>
        {!user && !direct && page < 3 && (
          <section className="demo">
            <Cloud />
            Demo · Dati di esempio. Le modifiche si perdono al ricaricamento.
            <button onClick={() => show("login")}>
              Accedi per salvare <ArrowUpRight />
            </button>
          </section>
        )}
        {error && !modal && <p role="alert">{error}</p>}
        {direct && !user ? (
          <article className="accessCard">
            <AccessForm db={db} direct usage={usageLink(route)} />
          </article>
        ) : user && loadedFor !== user ? (
          !error && <p role="status">Apertura dei tuoi progetti…</p>
        ) : page === 2 ? (
          <Portfolio
            key={(user || "demo") + route + projectVisit}
            personal={!!user}
            usageReport={
              user && savedUsage?.user === user ? savedUsage.report : null
            }
            data={portfolio}
            m={m}
            setM={setM}
            change={change}
            editCost={show}
          />
        ) : page === 4 ? (
          <GmailPage
            key={user || "visitor"}
            user={user}
            db={db}
            login={() => show("login")}
          />
        ) : page === 3 ? (
          user && savedUsage?.user !== user ? (
            <p role="status">Lettura dei consumi…</p>
          ) : (
            <>
              {user && savedUsage?.error && (
                <p role="alert">
                  Caricamento dei consumi non riuscito. Riprova aggiornando la
                  pagina.
                </p>
              )}
              <Billing
                key={route + (report ? "file" : "online")}
                report={report || (user ? savedUsage?.report : null)}
                setReport={setReport}
                online={!report && !!user}
                initial={usageLink(route) ? route.split("/")[1] : null}
              />
            </>
          )
        ) : (
          <>
            <section className="title">
              <h1>{page === 0 ? "Panoramica costi manuali" : nav[page][0]}</h1>
              {page === 0 && (
                <button onClick={() => navigate(2)}>
                  <FolderOpen />
                  Analisi progetti
                </button>
              )}
              {page !== 2 && (
                <select
                  aria-label="Progetto"
                  value={filter}
                  onChange={(e) => setProject(e.target.value)}
                >
                  <option value="">Tutti i progetti</option>
                  {projects.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              )}
              {(page !== 1 || !ledger) && (
                <div className="month">
                  <button
                    aria-label="Mese precedente"
                    onClick={() => setM(m - 1)}
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    title="Torna al mese corrente"
                    onClick={() => setM(current)}
                  >
                    <CalendarDays />
                    {label(m)}
                  </button>
                  <button
                    aria-label="Mese successivo"
                    onClick={() => setM(m + 1)}
                  >
                    <ChevronRight />
                  </button>
                </div>
              )}
              <button
                className="primary"
                disabled={busy}
                onClick={() =>
                  show({ project: filter || "Generale", starts: date(m) })
                }
              >
                <Plus />
                Nuovo costo
              </button>
            </section>
            {page === 0 && (
              <>
                <div className="metrics">
                  {metrics.map(([name, value, Icon, detail], i) => (
                    <article key={name}>
                      <div>
                        <Icon />
                        {name}
                      </div>
                      <strong>{money(value)}</strong>
                      <small>{detail}</small>
                    </article>
                  ))}
                </div>
                <Charts {...{ rows: selected, m, setM, active }} />
              </>
            )}
            {page === 1 && (
              <>
                <div className="metrics kinds">
                  {[
                    ["Totale mese", "", Wallet],
                    ["Costi fissi", "Fisso", Repeat2],
                    ["Variabili", "Variabile", Layers],
                    ["Da analizzare", "Da analizzare", Search],
                  ].map(([name, value, Icon]) => {
                    const subset = active.filter(
                      (r) => !value || r.kind === value,
                    );
                    return (
                      <article
                        key={name}
                        className={kind === value ? "selected" : ""}
                      >
                        <button
                          aria-pressed={kind === value}
                          onClick={() => setKind(value)}
                        >
                          <div>
                            <Icon />
                            {name}
                          </div>
                          <strong>{money(total(subset))}</strong>
                          <small>
                            {subset.length} addebiti · {label(m)}
                          </small>
                        </button>
                      </article>
                    );
                  })}
                </div>
                <section className="tools">
                  <button
                    className={!ledger ? "on" : ""}
                    onClick={() => setLedger(false)}
                  >
                    Mese
                  </button>
                  <button
                    className={ledger ? "on" : ""}
                    onClick={() => setLedger(true)}
                  >
                    Registro completo
                  </button>
                  <select
                    aria-label="Categoria"
                    value={categories.includes(category) ? category : ""}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option value="">Tutte le categorie</option>
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  <button onClick={() => navigate(3)}>
                    <Database />
                    Fatture Supabase
                  </button>
                </section>
                {!ledger && (
                  <div className="categories">
                    {unique(visible, "category").map((c) => (
                      <button
                        key={c}
                        onClick={() => setCategory(category === c ? "" : c)}
                      >
                        {c}{" "}
                        <b>
                          {money(
                            total(visible.filter((r) => r.category === c)),
                          )}
                        </b>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
            <article className="list">
              <h2>
                {page && ledger ? "Registro dei costi" : "Costi del mese"}{" "}
                <em>{visible.length}</em>
                {page === 1 && !ledger && (
                  <strong>{money(total(visible))}</strong>
                )}
                <label className="search">
                  <Search />
                  <input
                    placeholder="Cerca costi…"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                  />
                </label>
              </h2>
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      {[
                        "Fornitore",
                        "Progetto",
                        "Categoria",
                        "Tipo",
                        "Frequenza",
                        page && ledger ? "Inizio" : "Addebito",
                        "Importo",
                        "",
                      ].map((c) => (
                        <th key={c}>{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <div>
                            <span className="icon">
                              {r.provider.toLowerCase() === "supabase" ? (
                                <Database />
                              ) : (
                                <Boxes />
                              )}
                            </span>
                            {r.provider}
                          </div>
                        </td>
                        <td>{r.project}</td>
                        <td>{r.category}</td>
                        <td>
                          <span
                            className={
                              r.kind === "Da analizzare" ? "pill warn" : "pill"
                            }
                          >
                            {r.kind}
                          </span>
                        </td>
                        <td>
                          <span className="pill">{r.cadence}</span>
                        </td>
                        <td>
                          {(r.charge || r.starts)
                            .split("-")
                            .reverse()
                            .join("/")}
                        </td>
                        <td>
                          <strong>{money(r.cents)}</strong>
                        </td>
                        <td>
                          <button
                            title={"Modifica " + r.provider}
                            onClick={() => show(r)}
                          >
                            <Pencil />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!visible.length && (
                <p>
                  {busy
                    ? "Caricamento…"
                    : q
                      ? "Nessun risultato."
                      : "Nessun costo da mostrare."}
                </p>
              )}
            </article>
          </>
        )}{" "}
      </main>
      {modal && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={(e) => {
            e.preventDefault();
            if (!busy) show(null);
          }}
        >
          {modal === "admin" ? (
            <AdminAccount db={db} close={() => show(null)} />
          ) : login ? (
            <AccessForm db={db} close={() => show(null)} />
          ) : (
            <form onSubmit={submit}>
              <h2>
                {modal.id ? "Modifica costo" : "Nuovo costo"}
                <button
                  disabled={busy}
                  type="button"
                  aria-label="Chiudi"
                  onClick={() => show(null)}
                >
                  <X />
                </button>
              </h2>
              <>
                {!user && <small>Modalità demo · Modifiche temporanee</small>}
                {[
                  [
                    "provider",
                    "Fornitore",
                    ["Supabase", "OpenAI", "Cloudflare"],
                  ],
                  ["project", "Progetto", projects],
                  [
                    "category",
                    "Categoria",
                    [
                      "Database",
                      "Hosting",
                      "Software",
                      "Domini",
                      "Intelligenza artificiale",
                      "Marketing",
                      "Collaboratori",
                      "Ufficio",
                      "Commissioni",
                      "Altro",
                    ],
                  ],
                ].map(([k, name, options]) => (
                  <label key={k}>
                    {name}
                    <input
                      required
                      maxLength={k === "category" ? 60 : 80}
                      name={k}
                      defaultValue={modal[k]}
                      list={k}
                    />
                    <datalist id={k}>
                      {[...new Set([...options, ...unique(rows, k)])].map(
                        (o) => (
                          <option key={o}>{o}</option>
                        ),
                      )}
                    </datalist>
                  </label>
                ))}
                <section>
                  <label>
                    Tipo di costo
                    <select
                      name="kind"
                      defaultValue={modal.kind || "Da analizzare"}
                    >
                      {kinds.map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Importo (€)
                    <input
                      type="number"
                      min=".01"
                      max="21474836.47"
                      step=".01"
                      name="amount"
                      required
                      defaultValue={modal.cents / 100 || ""}
                    />
                  </label>
                </section>
                <section>
                  <label>
                    Frequenza
                    <select
                      name="cadence"
                      defaultValue={modal.cadence}
                      onChange={(e) =>
                        open({ ...modal, cadence: e.target.value })
                      }
                    >
                      <option>Mensile</option>
                      <option>Annuale</option>
                      <option>Una tantum</option>
                    </select>
                  </label>
                </section>
                <section>
                  <label>
                    Primo addebito
                    <input
                      type="date"
                      name="starts"
                      required
                      defaultValue={modal.starts}
                    />
                  </label>
                  {modal.cadence !== "Una tantum" && (
                    <label>
                      Fine (facoltativa)
                      <input
                        type="date"
                        name="ends"
                        defaultValue={modal.ends || ""}
                      />
                    </label>
                  )}
                </section>
                {modal.id && (
                  <small>Le modifiche si applicano a tutta la serie.</small>
                )}
              </>
              {error && <p role="alert">{error}</p>}
              <section>
                {modal.id && (
                  <button
                    type="button"
                    disabled={busy}
                    className="danger"
                    onClick={() =>
                      confirm("Eliminare il costo e tutti i suoi addebiti?") &&
                      save("delete", { id: modal.id })
                    }
                  >
                    <Trash2 />
                    Elimina
                  </button>
                )}
                <button disabled={busy} className="primary">
                  {user ? "Salva costo" : "Salva nella demo"}
                </button>
              </section>
            </form>
          )}
        </dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
