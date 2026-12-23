import { expect, type Page, test } from "@playwright/test";
import { type Server, serve } from "auxsrv";

class Playground {
  readonly page: Page;
  constructor(page: Page) {
    this.page = page;
  }
  async reloadItems() {
    await this.page.getByRole("button", { name: "Reload items" }).click();
  }
  async hasActiveReloadButton() {
    await expect(
      this.page.getByRole("button", { name: "Reload items" }),
    ).toBeEnabled();
  }
  async hasInactiveReloadButton() {
    await expect(
      this.page.getByRole("button", { name: "Reload items" }),
    ).toBeDisabled();
  }
  async showsLoadingStatus() {
    await expect(
      this.page.locator("p", { hasText: "Loading..." }),
    ).toBeVisible();
  }
  async showsItemList() {
    await expect(this.page.locator("li", { hasText: "Item #1" })).toBeVisible();
  }
  async showsStatus(value: string) {
    await expect(
      this.page.locator("p", { hasText: `Status: ${value}` }),
    ).toBeVisible();
  }
}

let server: Server;

test.beforeAll(async () => {
  server = await serve({ path: import.meta.url });
});

test.afterAll(() => {
  server.close();
});

test("async action status", async ({ page }) => {
  let p = new Playground(page);

  await page.goto("/");
  await p.showsLoadingStatus();
  await p.showsStatus("⏳ Busy");
  await p.hasInactiveReloadButton();
  await p.showsItemList();
  await p.showsStatus("✔️ OK");
  await p.hasActiveReloadButton();

  await p.reloadItems();
  await p.showsLoadingStatus();
  await p.showsStatus("⏳ Busy");
  await p.hasInactiveReloadButton();
  await p.showsItemList();
  await p.showsStatus("✔️ OK");
  await p.hasActiveReloadButton();
});
