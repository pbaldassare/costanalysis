import { localChange } from "./portfolio.js";
import { month } from "./costs.js";
import { Portfolio } from "./Portfolio.jsx";
import React from "react";
import { createRoot } from "react-dom/client";
import { Billing } from "./Billing.jsx";
import "./style.css";
import { MailReport } from "./Gmail.jsx";
const report = JSON.parse(document.getElementById("data").textContent);
// Reuse only the bundled script and the original style, never the rendered form contents.
const bundle = document.getElementById("app")?.textContent;
const styles = document.querySelector("style")?.textContent;
function downloadCopy(data) {
  const json = JSON.stringify(data).replaceAll("<", "\\u003c");
  const html = `<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'"><title>Cost Analysis · Copia privata</title><style>${styles}</style><body><div id="root"></div><script type="application/json" id="data">${json}</script><script id="app">${bundle}</script></body></html>`;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([html], { type: "text/html;charset=utf-8" }),
  );
  link.download =
    "Progetto-" + data.projects[0].name.replace(/[^a-z0-9]+/gi, "-") + ".html";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
function PrivatePortfolio() {
  const [data, setData] = React.useState(report);
  const editable = !!report.focus && report.projects.length === 1 && !!bundle;
  const [dirty, setDirty] = React.useState(false);
  function change(entity, action, row) {
    setData(localChange(data, entity, action, row));
    setDirty(true);
  }
  React.useEffect(() => {
    function warn(e) {
      e.preventDefault();
      e.returnValue = true;
    }
    if (dirty) window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const last = report.projects
    .map((p) => p.todoist_checked_at)
    .filter(Boolean)
    .sort()
    .at(-1);
  const [m, setM] = React.useState(month(last || new Date().toISOString()));
  return (
    <>
      <section className="demo privateBanner">
        <span>
          Copia privata{" "}
          {last &&
            " · Todoist al " + last.slice(0, 10).split("-").reverse().join("/")}
          {editable
            ? " · Le modifiche restano in questa pagina. Scarica una copia prima di chiudere. Nessuna sincronizzazione con il gestionale."
            : " · Sola lettura"}
        </span>
        {editable && (
          <button
            onClick={() => {
              downloadCopy(data);
              setDirty(false);
            }}
          >
            Scarica copia{dirty ? " *" : ""}
          </button>
        )}
      </section>
      <Portfolio
        data={data}
        readonly={!editable}
        change={change}
        m={m}
        setM={setM}
      />
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <main className="offline">
    {report.projects ? (
      <PrivatePortfolio />
    ) : Array.isArray(report) ? (
      <MailReport rows={report} />
    ) : (
      <Billing report={report} />
    )}
  </main>,
);
