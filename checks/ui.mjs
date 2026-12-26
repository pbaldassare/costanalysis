import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1366, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(5000);
    page.on("pageerror", console.error);
    await page.goto("http://127.0.0.1:5187");
    await page.waitForSelector("tbody tr");
    await page.evaluate(() => document.fonts.ready);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({ path: "/tmp/cost-ui-" + width + ".png" });
    await page.getByText("Nuovo costo").click();
    for (const [name, value] of Object.entries({
      provider: "Test",
      category: "Cloud",
      amount: "7.25",
    }))
      await page.locator("[name=" + name + "]").fill(value);
    await page.getByText("Salva nella demo").click();
    await page.getByTitle("Modifica Test").click();
    await page.locator("[name=amount]").fill("8");
    await page.getByText("Salva nella demo").click();
    assert(
      (
        await page.locator("tr").filter({ hasText: "Test" }).innerText()
      ).includes("8,00"),
    );
    await page.getByTitle("Modifica Test").click();
    page.once("dialog", (d) => d.accept());
    await page.getByText("Elimina").click();
    await page.getByTitle("Modifica Test").waitFor({ state: "detached" });
    await page.getByTitle("Progetti", { exact: true }).click();
    await page.locator(".project").first().click();
    await page.getByText("Accedi", { exact: true }).click();
    await page.locator("[name=email]").waitFor();
    console.log(width, "ok");
  }
} finally {
  await browser.close();
}
