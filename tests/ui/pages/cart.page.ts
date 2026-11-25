import { expect, type Locator, type Page } from "@playwright/test";

export class CartPage {
  readonly items: Locator;

  constructor(private readonly page: Page) {
    this.items = page.locator("//*[@class='cart_item']");
  }

  async expectProduct(name: string) {
    await expect(this.items).toContainText(name);
  }

  async removeFirstItem() {
    await this.items.first().getByRole("button", { name: "Remove" }).click();
  }

  async checkout() {
    await this.page.getByRole("button", { name: "Checkout" }).click();
  }

  async expectEmpty() {
    await expect(this.items).toHaveCount(0);
  }

  async expectCurrentPage() {
    await expect(this.page).toHaveURL(/cart\.html/);
  }
}
