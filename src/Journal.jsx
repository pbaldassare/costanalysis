import React from "react";
import {
  ArrowUpRight,
  Pencil,
  BookOpen,
  CircleAlert,
  History,
  FileText,
  CheckCircle2,
} from "lucide-react";

const labels = {
  note: "Diario",
  issue: "Anomalia",
  event: "GitHub",
  charge: "Costo",
  document: "Documento",
  income: "Entrata",
  expense: "Fattura",
  entry: "Costo manuale",
  resolved: "Risoluzione",
};
const icons = {
  note: BookOpen,
  issue: CircleAlert,
  resolved: CheckCircle2,
  event: History,
};
const format = (d) => (d ? d.split("-").reverse().join("/") : "Senza data");
const money = (r) =>
  (r.cents / 100).toLocaleString("it-IT", {
    style: "currency",
    currency: r.currency || "EUR",
  });
export function Journal({
  records,
  edit,
  readonly,
  query = "",
  preview = false,
}) {
  const rows = records
    .filter((r) =>
      [
        r.name,
        r.notes,
        labels[r.kind],
        r.status,
        r.kind === "issue" ? (r.closed_on ? "risolta" : "aperta") : "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => (b.day || "").localeCompare(a.day || ""));
  if (!rows.length)
    return <p>{query ? "Nessun risultato." : "Nessuna voce da mostrare."}</p>;
  return (
    <div className="journal">
      {(preview ? rows.slice(0, 3) : rows).map((r) => {
        const Icon = icons[r.kind] || FileText;
        const editable = ["note", "issue", "document", "charge"].includes(
          r.kind,
        );
        return (
          <div key={r.kind + r.id} className="journalRow">
            <span
              className={
                "stamp " + (r.kind === "issue" && !r.closed_on ? "warn" : "")
              }
            >
              <Icon />
            </span>
            <div>
              <small>
                {format(r.day)} · {labels[r.kind]}
                {r.kind === "issue"
                  ? r.closed_on
                    ? " · Risolta il " + format(r.closed_on)
                    : " · Aperta"
                  : ""}
                {r.status && " · " + r.status}
              </small>
              <b>
                {r.name}
                {r.cents != null && " · " + money(r)}
              </b>
              {r.notes && <div className="details">{r.notes}</div>}
              {r.url?.startsWith("https://") && (
                <a href={r.url} target="_blank" rel="noopener noreferrer">
                  {r.kind === "event" ? "Vedi commit" : "Apri fonte"}{" "}
                  <ArrowUpRight />
                </a>
              )}
            </div>
            {!readonly && editable && (
              <button
                title={"Modifica " + r.name}
                onClick={() => edit(r.kind, r)}
              >
                <Pencil />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
