import { expect, type Locator, type Page } from "@playwright/test";

export class InventoryPage {
  readonly productCards: Locator;
  readonly sortSelect: Locator;
  readonly cartLink: Locator;
  readonly cartBadge: Locator;
  readonly prices: Locator;

  constructor(private readonly page: Page) {
    this.productCards = page.getByTestId("inventory-item");
    this.sortSelect = page.getByTestId("product-sort-container");
    // Current Sauce Demo renders the cart control as a button, e.g. "Cart, empty".
    this.cartLink = page.getByRole("button", { name: /^Cart(?:,|$)/ });
    this.cartBadge = page.getByTestId("shopping-cart-badge");
    this.prices = page.getByTestId("inventory-item-price");
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/inventory\.html/);
    await expect(this.page.getByText("Products")).toBeVisible();
  }

  async openProduct(name: string) {
    await this.productCards
      .filter({ hasText: name })
      .getByTestId(/-title-link$/)
      .click();
  }

  async addProduct(name: string) {
    await this.productCards
      .filter({ hasText: name })
      .getByRole("button", { name: "Add to cart" })
      .click();
  }

  async sortByPriceAscending() {
    await this.sortSelect.selectOption("lohi");
  }

  async getPrices() {
    const prices = await this.prices.allTextContents();
    return prices.map((price) => Number(price.replace("$", "")));
  }

  async getProductPrice(name: string) {
    const priceText = await this.productCards
      .filter({ hasText: name })
      .getByTestId("inventory-item-price")
      .innerText();
    return Math.round(Number(priceText.replace("$", "")) * 100);
  }

  async openCart() {
    await this.cartLink.click();
  }

  async expectCartCount(count: number) {
    await expect(this.cartBadge).toHaveText(String(count));
  }
}
