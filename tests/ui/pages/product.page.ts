import { expect, type Locator, type Page } from "@playwright/test";

export class ProductPage {
  readonly page: Page;
  readonly productTitle: Locator;
  readonly addToCartButton: Locator;
  readonly productName: string;

  constructor(page: Page, name: string) {
    this.page = page;
    this.productName = name;
    // Sauce Demo renders the detail title as a labeled container, not a heading.
    this.productTitle = page.locator('//*[@data-test="inventory-item-name"]');
    this.addToCartButton = page.getByRole("button", { name: "Add to cart" });
  }

  async expectProduct() {
    await expect(this.page).toHaveURL(/inventory-item\.html/);
    await expect(this.productTitle).toHaveText(this.productName);
    await expect(this.addToCartButton).toBeVisible();
  }
}
