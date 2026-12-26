import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1366, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).click();
    const field = (k, v) => page.locator("dialog [name=" + k + "]").fill(v);
    const fit = async () =>
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    await page.goto("http://127.0.0.1:5187");
    await click("Progetti");
    await fit();
    await click("Gestiquot");
    await page.screenshot({ path: "/tmp/portfolio-" + width + ".png" });
    await fit();
    await click("Entrate");
    await click("Nuova entrata");
    await field("name", "Saldo");
    await field("amount", "550");
    await click("Salva");
    await page.getByText("Saldo", { exact: true }).waitFor();
    await click("Diario");
    await click("Nuova nota");
    await field("name", "Test appunto");
    await field("notes", "Testo su due righe\nSeconda riga");
    await click("Salva");
    await page.getByText("Test appunto", { exact: true }).waitFor();
    await click("Anomalie");
    await click("Segnala anomalia");
    await field("name", "Test problema");
    await field("day", "2026-01-02");
    await click("Salva");
    await page.getByTitle("Modifica Test problema").click();
    await field("closed_on", "2026-01-03");
    await click("Salva");
    await click("Storia");
    await page.getByText(/Risoluzione/).waitFor();
    await fit();
    await click("Costi");
    await click("Nuova stima");
    await field("name", "Quota servizi");
    await field("amount", "15");
    await click("Salva");
    await page.getByText(/Quota servizi/).waitFor();
    await click("Obiettivi");
    await click("Obiettivo");
    await field("name", "Primo rilascio");
    await field("progress", "35");
    await click("Salva");
    await page.getByText("Primo rilascio").waitFor();
    await click("Attività");
    await click("Attività locale");
    await field("name", "Test progetto");
    await click("Salva");
    await page.getByText("Test progetto").waitFor();
    await click("Strumenti");
    await click("Strumento");
    await field("name", "Link");
    await field("url", "https://example.org");
    await click("Salva");
    await click("Cliente");
    await click("Nuovo cliente");
    await field("name", "Azienda");
    await click("Salva");
    await click("Associa o cambia cliente");
    await page.locator("[name=client]").selectOption("Azienda");
    await click("Salva");
    await page
      .locator(".pLine")
      .getByText("Azienda", { exact: true })
      .waitFor();
    await click("Tutti i progetti");
    await click("Da ripartire");
    await click("Ripartisci");
    await page.locator("dialog select").first().selectOption("Gestiquot");
    await click("Quota");
    await page.locator("dialog select").last().selectOption("Portale");
    await click("Parti uguali");
    await click("Salva");
    await page.getByText(/Gestiquot 50%/).waitFor();
    await page.locator("nav").getByText("Progetti", { exact: true }).click();
    if (process.argv[2]) {
      await page.goto(pathToFileURL(process.argv[2]).href);
      await page.locator(".project").first().waitFor();
      await fit();
      console.log(width, await page.locator(".project").count());
      await page
        .getByLabel("Filtra progetti")
        .selectOption({ label: "Todoist" });
      assert.equal(await page.locator(".project").count(), 65);
      await page
        .getByLabel("Filtra progetti")
        .selectOption({ label: "Con costi" });
      await page.locator(".project").first().click();
      await click("Costi");
      await fit();
      await click("Documenti");
      await fit();
    }
    if (process.argv[3]) {
      await page.goto(pathToFileURL(process.argv[3]).href);
      await page.getByRole("heading", { level: 1 }).waitFor();
      await fit();

      for (const tab of [
        "Storia",
        "Diario",
        "Anomalie",
        "Entrate",
        "Attività",
        "Documenti",
        "Costi",
      ]) {
        await page
          .locator("nav")
          .getByRole("button", { name: tab, exact: true })
          .click();
        await fit();
      }
      await click("Nuovo costo");
      await field("name", "Prova costo");
      await field("amount", "3.50");
      await click("Salva");
      await page
        .getByText(/Prova costo/)
        .first()
        .waitFor();
      await page.getByLabel("Valuta progetti").selectOption("USD");
      await page.locator(".journalRow").first().waitFor();
      await click("Diario");
      await click("Nuova nota");
      await field("name", "Test esportazione");
      await field("notes", "Testo </script> libero");
      await click("Salva");
      const dl = page.waitForEvent("download");
      await click("Scarica copia *");
      const copy = await dl;
      const source = await copy.createReadStream();
      let bytes = [];
      for await (const chunk of source) bytes.push(chunk);
      await page.setContent(Buffer.concat(bytes).toString());
      await click("Diario");
      await page.getByText("Testo </script> libero", { exact: true }).waitFor();
      await copy.delete();
      await fit();
    }
    assert.deepEqual(errors, []);
    console.log(width, "passed");
  }
} finally {
  await browser.close();
}
