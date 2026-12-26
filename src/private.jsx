import React from "react";
import { createRoot } from "react-dom/client";
import { Billing } from "./Billing.jsx";
import "./style.css";
import { MailReport } from "./Gmail.jsx";
const report = JSON.parse(document.getElementById("data").textContent);
createRoot(document.getElementById("root")).render(
  <main className="offline">
    {Array.isArray(report) ? (
      <MailReport rows={report} />
    ) : (
      <Billing report={report} />
    )}
  </main>,
);
