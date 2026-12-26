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
    await page.getByLabel("Chiudi").click();
    await page.getByTitle("I miei costi").click();
    await page.getByRole("button", { name: /Costi fissi/ }).click();
    assert.equal(
      await page.locator("tbody tr").filter({ hasNotText: "Fisso" }).count(),
      0,
    );
    await page.getByText("Registro completo").click();
    await page.getByText("Fatture Supabase").click();
    await page.getByTitle("Gmail", { exact: true }).click();
    await page.getByText("Fatture Gmail", { exact: true }).waitFor();
    assert.equal(await page.locator(".gmail tbody tr").count(), 0);
    await page.getByTitle("Supabase", { exact: true }).click();
    if (process.argv[2]) {
      await page.locator("input[type=file]").setInputFiles(process.argv[2]);
      await page.locator(".billing tbody tr").first().waitFor();
      await page.getByLabel("Tipo ambiente").selectOption({ label: "Branch" });
      assert((await page.locator(".summary").count()) > 1);
      await page.goto(
        new URL(
          "../" + process.argv[2].replace(".json", ".html"),
          import.meta.url,
        ).href,
      );
      await page.locator(".billing tbody tr").first().waitFor();
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      console.log(await page.locator(".metrics strong").allTextContents());
    }
    if (process.argv[3]) {
      await page.goto(new URL("../" + process.argv[3], import.meta.url).href);
      await page.locator(".gmail tbody tr").first().waitFor();
      console.log(await page.locator(".metrics strong").allTextContents());
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      const n = await page.locator("tbody tr").count();
      await page
        .getByLabel("Progetto", { exact: true })
        .selectOption({ index: 1 });
      assert((await page.locator("tbody tr").count()) < n);
      await page.getByText("Azzera filtri").click();
      await page.locator("summary").first().click();
      await page.locator(".notes a").first().waitFor();
      assert.equal(await page.locator("tbody tr").count(), n);
      console.log(n, "records");
    }
    console.log(width, "ok");
  }
} finally {
  await browser.close();
}
