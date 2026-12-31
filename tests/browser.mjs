import { chromium } from "playwright";
import assert from "node:assert/strict";
import snapshot from "../public/data/products-list.json" with { type: "json" };
const browser = await chromium.launch({ channel: "msedge" });
try {
  for (const width of [390, 768, 1366, 1920]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(8500);
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e);
      console.error(e.message);
    });
    await page.route("**/*", (r) =>
      r.request().url().startsWith("http://127.0.0.1:5173/")
        ? r.fulfill({
            path:
              "dist" +
              (new URL(r.request().url()).pathname === "/"
                ? "/index.html"
                : new URL(r.request().url()).pathname),
          })
        : r.abort(),
    );
    if (width === 768) {
      const item = snapshot.productos.find((p) => p.id === 1122);
      const baseline = {
        ...snapshot,
        productos: snapshot.productos.filter((p) => p.id !== item.id),
        total: snapshot.total - 1,
      };
      await page.route("**/data/products-list.json", (r) =>
        r.fulfill({ json: baseline }),
      );
      await page.route("https://elpalmar.mr-cloud.online/products-list", (r) =>
        r.fulfill({
          json: snapshot,
          headers: { "access-control-allow-origin": "*" },
        }),
      );
    }
    await page.goto("http://127.0.0.1:5173/");
    if (width === 768) {
      await page.locator('[data-sync="live"]').waitFor();
      assert.equal(await page.locator(".sync").isVisible(), false);
      await page.route(
        "https://elpalmar.mr-cloud.online/products-list",
        (r) => r.fulfill({ status: 530, body: "offline" }),
        { times: 1 },
      );
      await page.reload();
      await page.locator('[data-sync="offline"]').waitFor();
      await page.locator(".inspect").first().waitFor();
      assert.equal(
        await page.getByText(/Sin conexi|Confirma precios/).count(),
        0,
      );
      await page.evaluate(() => window.dispatchEvent(new Event("online")));
      await page.locator('[data-sync="live"]').waitFor();
    }
    await page.locator(".inspect").first().waitFor();
    await page.locator('[data-palette="avena"] .creamTiles.explorar').waitFor();
    assert.equal(await page.locator(".designTrigger").count(), 0);
    assert.equal(await page.locator("#products-section,.facets").count(), 0);
    await page.locator(".aboutPalmar").waitFor();
    assert.equal(await page.locator(".explorar button").count(), 6);
    await page.locator(".catalogHelp summary").click();
    await page.locator(".catalogHelp video").waitFor();
    assert.equal(await page.locator(".catalogHelp li").count(), 3);
    await page.locator(".catalogHelp summary").click();
    await page.locator(".deliveryLink").click();
    await page.locator(".ficha [data-delivery]").waitFor();
    await page.keyboard.press("Escape");
    await page.screenshot({ path: "qa-output/home" + width + ".png" });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.locator(".search-box input").fill("coca cola");
    await page.locator(".search-suggestion").first().waitFor();
    await page.keyboard.press("Escape");
    const first = page.locator(".inspect").first();
    await first.click();
    await page.locator(".choices").waitFor();
    await page.screenshot({ path: "qa-output/detail" + width + ".png" });
    assert.ok(page.url().includes("id="));
    await page.goBack();
    await page.locator(".choices").waitFor({ state: "hidden" });
    await page.locator(".product-grid .product-info button").first().click();
    assert.equal(await page.locator(".product-image-modal").count(), 0);
    await page.locator(".cart-open").waitFor();
    assert.equal(errors.length, 0);
    console.log(width, "OK");
    if (width === 390 || width === 1366) {
      await page.goto("http://127.0.0.1:5173/?c=BEBIDAS&b=Coca-Cola&id=1122");
      const variant = page
        .locator(".choices label")
        .filter({ hasText: "Variante" })
        .locator("select");
      for (const choice of ["zero", "light"]) {
        await variant.selectOption(choice);
        await page.waitForURL(choice === "zero" ? /id=1425/ : /id=5387/);
        await variant.selectOption({ label: "Original" });
        await page.waitForURL(/id=1122/);
      }
      const select = page
        .locator(".choices label")
        .filter({ hasText: /Formato|Tama\u00f1o/ })
        .locator("select");
      await select.selectOption("1500ml");
      await page.waitForURL(/id=1120/);
      const item = snapshot.productos.find((p) => p.id === 1120);
      assert.equal(
        (
          await page.locator(".product-image-modal-title strong").innerText()
        ).toUpperCase(),
        item.nombre,
      );
      assert.equal(
        Number(
          (
            await page.locator(".product-image-modal-price span").innerText()
          ).replace(/\D/g, ""),
        ),
        item.precio,
      );
      await page.keyboard.press("Escape");
      await page.locator(".choices").waitFor({ state: "hidden" });
      const view = (id) => page.locator('[data-browse="' + id + '"]').waitFor();
      await view("vitrina");
      await page.getByRole("button", { name: "Lista", exact: true }).click();
      await page.reload();
      await view("lista");
      await page.getByRole("button", { name: "Filtros", exact: true }).click();
      assert.equal(
        await page.locator('.browseFilters [aria-label="Marca"]').inputValue(),
        "Coca-Cola",
      );
      await page
        .locator(".product-grid .smart")
        .first()
        .scrollIntoViewIfNeeded();
      await page.screenshot({ path: "qa-output/cards" + width + ".png" });
      await page
        .locator(".topTabs button")
        .filter({ hasText: "Vinos" })
        .click();
      await page.waitForURL(/c=VINOS/);
      await view("lista");
      await page.getByRole("button", { name: "Marcas", exact: true }).click();
      await page.locator("#catalog-sort-select").selectOption("BEST_SELLERS");
      await page.goBack();
      await page.goBack();
      await page.waitForURL(/b=Coca-Cola/);
      await page.reload();
      await view("marcas");
      await page.getByRole("button", { name: "Vitrina", exact: true }).click();
      await view("vitrina");
      assert.equal(errors.length, 0);
    }
    if (width === 390 || width === 1366) {
      const home = "http://127.0.0.1:5173/";
      await page.goto(home);
      const section = page.locator(".selection .showcase");
      await section.waitFor();
      assert.equal(await section.locator(".smart").count(), 4);
      await section.locator(".heartPin").first().click();
      await page.reload();
      await page.getByLabel("Favoritos", { exact: true }).click();
      await page.locator(".libraryRow").waitFor();
      await page.screenshot({ path: "qa-output/fav" + width + ".png" });
      await page.locator(".libraryRow .libAction").click();
      await page.locator(".cart-open .rememberOrder").click();
      await page.reload();
      await page.getByLabel("Repetir pedido", { exact: true }).click();
      await page.locator(".libraryBox .libAction").click();
      await page.locator(".cart-open .rememberOrder").waitFor();
      assert.equal(errors.length, 0);
      console.log(width, "favoritos y pedido OK");
    }
    await page.close();
  }
} finally {
  await browser.close();
}
