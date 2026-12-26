import { build } from "vite";
import { readFile, writeFile } from "node:fs/promises";
import { validReport } from "../src/billing.js";
const file = process.argv[2];
if (!/^imports\/[\w-]+\.json$/.test(file))
  throw Error("Usa un file nella cartella imports");
const report = JSON.parse(await readFile(file, "utf8"));
const portfolio = file.startsWith("imports/Progetti-");
const gmail = file.startsWith("imports/Gmail-");
if (
  portfolio
    ? !Array.isArray(report.projects)
    : gmail
      ? !Array.isArray(report)
      : !validReport(report)
)
  throw Error("Report non valido");
const [{ output }] = await build({
  configFile: false,
  build: {
    write: false,
    lib: { entry: "src/private.jsx", formats: ["iife"], name: "PrivateReport" },
  },
  define: { "process.env.NODE_ENV": '"production"' },
});
const css = output.find((x) => x.fileName.endsWith(".css")).source;
const js = output.find((x) => x.type === "chunk").code;
const html = `<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'"><title>Cost Analysis · ${portfolio ? "Progetti" : gmail ? "Gmail" : "Supabase"}</title><style>${css}</style><body><div id="root"></div><script type="application/json" id="data">${JSON.stringify(report).replaceAll("<", "\\u003c")}</script><script id="app">${js.replaceAll("</script", "<\\/script")}</script></body></html>`;
await writeFile(file.replace(".json", ".html"), html, { mode: 0o600 });
