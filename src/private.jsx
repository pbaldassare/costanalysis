import React from "react";
import { createRoot } from "react-dom/client";
import { Billing } from "./Billing.jsx";
import "./style.css";
createRoot(document.getElementById("root")).render(
  <main className="offline">
    <Billing report={JSON.parse(document.getElementById("data").textContent)} />
  </main>,
);
