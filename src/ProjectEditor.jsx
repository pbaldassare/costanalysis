import React, { useState } from "react";
import { X, Trash2, Plus } from "lucide-react";
import { totalBasis } from "./portfolio.js";
const names = {
  clients: "cliente",
  projects: "progetto",
  income: "entrata",
  tasks: "attività",
  goal: "obiettivo",
  tool: "strumento",
  shares: "ripartizione",
  budget: "stima mensile",
  issue: "anomalia",
  note: "nota",
  document: "documento",
  charge: "costo singolo",
};
export function ProjectEditor({ form, data, close, change }) {
  const { type, row } = form;
  const entity = [
    "tool",
    "goal",
    "issue",
    "note",
    "document",
    "charge",
    "budget",
  ].includes(type)
    ? "items"
    : type;
  const [error, setError] = useState(""),
    [busy, wait] = useState(false);
  const existing = data.shares.filter((s) => s.expense === row.id);
  const [parts, setParts] = useState(
    existing.length
      ? existing.map((s) => ({ project: s.project, pct: s.basis / 100 }))
      : [{ project: row.project || form.preferred || "", pct: 100 }],
  );
  const split = type === "shares";
  function field(label, name, input = "text", required = true, extra = {}) {
    return (
      <label>
        {label}
        {Array.isArray(input) ? (
          <select
            name={name}
            defaultValue={row[name] || ""}
            required={required}
          >
            {input.map((v) => (
              <option key={v} value={v}>
                {v || "Nessuno"}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={input}
            name={name}
            required={required}
            maxLength={200}
            defaultValue={row[name] ?? ""}
            {...extra}
          />
        )}
      </label>
    );
  }
  async function send(action, item) {
    wait(true);
    try {
      await change(entity, action, item);
      close();
    } catch (e) {
      setError(
        e.message === "Nome già utilizzato"
          ? "Nome già utilizzato"
          : "Salvataggio non riuscito. Verifica campi e nomi duplicati.",
      );
      wait(false);
    }
  }
  function submit(e) {
    e.preventDefault();
    if (split) {
      const shares = parts.map((s) => ({
        project: s.project,
        basis: Math.round(Number(s.pct) * 100),
      }));
      if (
        totalBasis(shares) !== 10000 ||
        new Set(shares.map((s) => s.project)).size !== shares.length
      )
        return setError(
          "Scegli progetti diversi con quote che sommano al 100%.",
        );
      return send("edit", { expense: row.id, shares });
    }
    let values = Object.fromEntries(new FormData(e.target));
    values.name = values.name.trim();
    if (!values.name) return setError("Inserisci un nome.");
    if (values.amount) {
      values.cents = Math.round(Number(values.amount) * 100);
      delete values.amount;
    }
    if (type === "income") {
      values.tax = Math.round(Number(values.vat || 0) * 100);
      delete values.vat;
      if (values.tax >= values.cents)
        return setError("L’IVA deve essere inferiore al totale.");
    }
    if (type === "budget" && values.deadline && values.deadline < values.day)
      return setError("La fine precede l’inizio.");
    if (values.closed_on && values.closed_on < values.day)
      return setError("La chiusura precede la segnalazione.");
    for (let k of ["client", "deadline", "url", "closed_on", "day"])
      if (values[k] === "") values[k] = null;
    if (values.url && !values.url.startsWith("https://"))
      return setError("Inserisci un link HTTPS.");
    if (entity === "items") values.kind = type;
    send(row.id ? "edit" : "add", { ...row, ...values });
  }
  function setPart(i, patch) {
    setParts(parts.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  }
  return (
    <dialog
      ref={(d) => {
        if (d && !d.open) d.showModal();
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form onSubmit={submit}>
        <h2>
          {split
            ? "Ripartisci costo"
            : (row.id ? "Modifica " : "Aggiungi ") + names[type]}
          <button
            type="button"
            aria-label="Chiudi"
            disabled={busy}
            onClick={close}
          >
            <X />
          </button>
        </h2>
        {split ? (
          <>
            <strong>
              {row.provider} · {row.description}
            </strong>
            <small>
              La ripartizione sostituisce l’attribuzione iniziale nel riepilogo
              dei progetti. La fonte Gmail resta invariata.
            </small>
            {parts.map((p, i) => (
              <section key={i}>
                <label style={{ flex: 2 }}>
                  Progetto
                  <select
                    required
                    value={p.project}
                    onChange={(e) => setPart(i, { project: e.target.value })}
                  >
                    <option value="">Scegli…</option>
                    {data.projects.map((x) => (
                      <option key={x.id}>{x.name}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Quota %
                  <input
                    required
                    type="number"
                    step=".01"
                    min=".01"
                    max="100"
                    value={p.pct}
                    onChange={(e) => setPart(i, { pct: e.target.value })}
                  />
                </label>
                {parts.length > 1 && (
                  <button
                    type="button"
                    title="Rimuovi quota"
                    onClick={() => setParts(parts.filter((_, j) => i !== j))}
                  >
                    <X />
                  </button>
                )}
              </section>
            ))}
            <section>
              <button
                type="button"
                onClick={() => setParts([...parts, { project: "", pct: "" }])}
              >
                <Plus />
                Quota
              </button>
              <button
                type="button"
                onClick={() => {
                  const unit = Math.floor(10000 / parts.length);
                  setParts(
                    parts.map((p, i) => ({
                      ...p,
                      pct: (unit + (i < 10000 % parts.length ? 1 : 0)) / 100,
                    })),
                  );
                }}
              >
                Parti uguali
              </button>
              <b>{parts.reduce((a, s) => a + Number(s.pct), 0).toFixed(2)}%</b>
            </section>
          </>
        ) : (
          <>
            {field(
              type === "income" ? "Descrizione" : "Nome",
              "name",
              "text",
              true,
              {
                maxLength:
                  type === "projects"
                    ? 80
                    : type === "clients"
                      ? 120
                      : type === "tasks"
                        ? 2000
                        : 200,
                readOnly: type === "projects" && !!row.id,
              },
            )}
            {type === "projects" && (
              <>
                {field("Stato", "status", ["Attivo", "In pausa", "Completato"])}
                {field(
                  "Cliente",
                  "client",
                  ["", ...data.clients.map((c) => c.name)],
                  false,
                )}
              </>
            )}
            {type === "clients" && (
              <>
                {field("Email", "email", "email", false)}
                {field("Telefono", "phone", "tel", false)}
              </>
            )}
            {type === "tasks" && (
              <>
                <section>
                  {field("Priorità", "priority", ["P1", "P2", "P3", "P4"])}
                  {field("Stato", "status", [
                    "Da fare",
                    "In corso",
                    "Completata",
                  ])}
                </section>
                {field("Scadenza", "deadline", "date", false)}
              </>
            )}
            {["income", "charge", "budget"].includes(type) && (
              <>
                <section>
                  {field(
                    type === "income" ? "Importo IVA inclusa" : "Importo",
                    "amount",
                    "number",
                    true,
                    {
                      min: 0.01,
                      max: 21474836.47,
                      step: 0.01,
                      defaultValue: row.cents / 100 || "",
                    },
                  )}
                  {field("Valuta", "currency", ["EUR", "USD"])}
                </section>
              </>
            )}
            {type === "income" && (
              <>
                {field("IVA compresa nell’importo", "vat", "number", false, {
                  min: 0,
                  step: 0.01,
                  defaultValue: (row.tax || 0) / 100,
                })}
                {field("Stato", "status", [
                  "Incassato",
                  "Da incassare",
                  "Da verificare",
                ])}
                {field("Data effettiva o prevista", "day", "date")}
              </>
            )}
            {type === "goal" && (
              <>
                {field("Avanzamento %", "progress", "number", true, {
                  min: 0,
                  max: 100,
                })}
                {field("Scadenza", "deadline", "date", false)}
              </>
            )}
            {["issue", "note", "document", "charge", "budget"].includes(type) &&
              field(
                type === "issue"
                  ? "Data segnalazione"
                  : type === "budget"
                    ? "Inizio stima"
                    : "Data",
                "day",
                "date",
                type !== "document",
              )}
            {type === "budget" &&
              field("Fine stima", "deadline", "date", false)}
            {type === "issue" &&
              field(
                "Risolta il · lascia vuoto se aperta",
                "closed_on",
                "date",
                false,
              )}
            {["tool", "document", "issue", "note", "charge", "budget"].includes(
              type,
            ) && field("Link HTTPS", "url", "url", type === "document")}
            <label>
              Note
              <textarea
                name="notes"
                rows="4"
                maxLength={5000}
                defaultValue={row.notes || ""}
              />
            </label>
          </>
        )}
        {error && <small role="alert">{error}</small>}
        <section>
          {(split
            ? existing.length > 0
            : row.id && !["projects", "clients"].includes(type)) && (
            <button
              className="danger"
              type="button"
              disabled={busy}
              onClick={() =>
                confirm(
                  split
                    ? "Ripristinare l’attribuzione originale?"
                    : "Eliminare questa voce?",
                ) &&
                send("delete", split ? { expense: row.id } : { id: row.id })
              }
            >
              <Trash2 />
              {split ? "Ripristina" : "Elimina"}
            </button>
          )}
          <button disabled={busy} className="primary">
            Salva
          </button>
        </section>
      </form>
    </dialog>
  );
}
