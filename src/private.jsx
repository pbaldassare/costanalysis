import { month } from "./costs.js";
import { Portfolio } from "./Portfolio.jsx";
import React from "react";
import { createRoot } from "react-dom/client";
import { Billing } from "./Billing.jsx";
import "./style.css";
import { MailReport } from "./Gmail.jsx";
const report = JSON.parse(document.getElementById("data").textContent);
function PrivatePortfolio() {
  const last = report.projects
    .map((p) => p.todoist_checked_at)
    .filter(Boolean)
    .sort()
    .at(-1);
  const [m, setM] = React.useState(month(last || new Date().toISOString()));
  return (
    <>
      <section className="demo">
        Copia privata · Sola lettura
        {last && " · Todoist al " + last.slice(0, 10).split("-").reverse().join("/")}
        {" · Per le modifiche usa il gestionale."}
      </section>
      <Portfolio data={report} readonly m={m} setM={setM} />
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
