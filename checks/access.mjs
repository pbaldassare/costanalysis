import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { empty } from "../src/portfolio.js";
const report = process.argv[2]
  ? JSON.parse(readFileSync(process.argv[2], "utf8"))
  : null;
const browser = await chromium.launch({ channel: "chrome" });
const id = "00000000-0000-4000-8000-000000000033";
const name = "Cliente prova";
const email = "test@example.invalid";
const data = {
  ...empty(),
  isWorkspaceAdmin: true,
  projects: [{ id, name, status: "Attivo" }],
  items: [
    {
      kind: "event",
      name: "Rilascio",
      project: name,
      id: "event",
      day: "2026-10-10",
    },
  ],
};
try {
  for (const width of [1366, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(4500);
    const errors = [];
    let requested = 0,
      loggedIn = 0;
    page.on("pageerror", (err) => errors.push(err.message));
    // Only the local Vite server and synthetic responses are allowed.
    await page.route("**/*", (route) => {
      const req = route.request(),
        u = new URL(req.url());
      if (u.origin === "http://127.0.0.1:5187") return route.continue();
      if (req.method() === "OPTIONS")
        return route.fulfill({
          status: 200,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "*",
            "Access-Control-Allow-Methods": "POST,GET",
          },
        });
      const respond = (json) =>
        route.fulfill({
          json,
          headers: { "Access-Control-Allow-Origin": "*" },
        });
      if (u.pathname === "/auth/v1/resend") {
        const body = req.postDataJSON();
        assert.equal(body.type, "signup");
        assert.equal(body.email, email);
        assert(!body.password);
        requested++;
        return respond({});
      }
      if (u.pathname === "/auth/v1/token") {
        loggedIn++;
        return respond({
          access_token: "test-only",
          refresh_token: "dummy",
          expires_in: 3600,
          token_type: "bearer",
          user: { id: "example", email },
        });
      }
      if (u.pathname === "/rest/v1/rpc/cost_analysis_usage")
        return respond(report);
      if (u.pathname === "/rest/v1/rpc/cost_analysis_portfolio")
        return respond(data);
      return route.abort();
    });
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    await page.goto("http://127.0.0.1:5187/#progetto/" + id);
    await page.locator(".accessCard").waitFor();
    assert.equal(await page.locator(".demo").count(), 0);
    assert.equal(requested, 0);
    await page.locator('[name="email"]').fill(email);
    await click("Richiedi conferma");
    await page.getByText(/Richiesta ricevuta/).waitFor();
    assert.equal(requested, 1);
    assert.equal(loggedIn, 0);
    await page.locator('[name="password"]').fill("synthetic-test");
    await page.locator(".access .primary").click();
    await page.getByRole("heading", { name, exact: true }).waitFor();
    await click("Admin");
    await page.getByLabel("Password attuale").waitFor();
    await click("Chiudi");
    await click("Tutti i progetti");
    await page.locator(".recentProjects button").click();
    await page.getByRole("heading", { name, exact: true }).waitFor();
    assert.equal(new URL(page.url()).hash, "#progetto/" + id);
    await page.getByTitle("Progetti", { exact: true }).click();
    await page.locator(".recentProjects button").waitFor();
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (report) {
      await page.goto("http://127.0.0.1:5187/#supabase");
      await page.locator(".usageList button").first().waitFor();
      const fit = async () =>
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      await fit();
      assert.equal(
        await page.locator(".usageList button").count(),
        report.invoices.flatMap((x) => x.rows).length,
      );
      await page.getByLabel("Ordina consumi").selectOption("storage");
      await page.locator(".usageList button").first().click();
      await page.locator(".usageSplit").waitFor();
      await fit();
      await click("Tutti gli ambienti");
      await page
        .getByRole("button", { name: /Attività da verificare/ })
        .click();
      assert.equal(await page.locator(".usageList button").count(), 2);
      await page.goto(
        "http://127.0.0.1:5187/#supabase/" + report.invoices[0].rows[1].ref,
      );
      await page.locator(".usageSplit").waitFor();
      await fit();
    }
    assert.equal(loggedIn, 1);
    assert.deepEqual(errors, []);
    console.log(width, "access passed");
    await page.close();
  }
} finally {
  await browser.close();
}
