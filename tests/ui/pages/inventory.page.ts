import { expect, type Locator, type Page } from "@playwright/test";

export class InventoryPage {
  readonly productCards: Locator;
  readonly sortSelect: Locator;
  readonly cartLink: Locator;
  readonly cartBadge: Locator;
  readonly prices: Locator;

  constructor(private readonly page: Page) {
    this.productCards = page.locator("//*[@class='inventory_item']");
    this.sortSelect = page.locator('//*[@data-test="product-sort-container"]');
    // Current Sauce Demo renders the cart control as a button, e.g. "Cart, empty".
    this.cartLink = page.getByRole("button", { name: /^Cart(?:,|$)/ });
    this.cartBadge = page.locator("//*[@class='shopping_cart_badge']");
    this.prices = page.locator("//*[@class='inventory_item_price']");
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/inventory\.html/);
    await expect(this.page.getByText("Products")).toBeVisible();
  }

  async openProduct(name: string) {
    // Product names are buttons with an accessible "View details for …" name.
    await this.page
      .locator("//*[@class='inventory_item_description']")
      .getByRole("button", { name: `View details for ${name}` })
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
      .locator('[data-test="inventory-item-price"]')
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
