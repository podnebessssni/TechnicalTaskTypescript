import { expect, test } from "@playwright/test";
import { CartPage } from "./pages/cart.page";
import { CheckoutPage } from "./pages/checkout.page";
import { InventoryPage } from "./pages/inventory.page";
import { LoginPage } from "./pages/login.page";
import { ProductPage } from "./pages/product.page";

const backpack = "Sauce Labs Backpack";
const itemsCount = 6;

test.describe("Sauce Demo", () => {
  let login: LoginPage;
  let inventory: InventoryPage;
  test.beforeEach(async ({ page }) => {
    login = new LoginPage(page);
    inventory = new InventoryPage(page);
  });

  test("standard user can log in and see the inventory", async ({ page }) => {
    await login.open();
    await login.login();
    await inventory.expectLoaded();
    await expect(inventory.productCards).toHaveCount(itemsCount);
  });

  test("product detail opens from the catalog", async ({ page }) => {
    const product = new ProductPage(page, backpack);

    await login.open();
    await login.login();
    await inventory.openProduct(backpack);
    await product.expectProduct();
  });

  test("sorts products by price, low to high", async ({ page }) => {
    await login.open();
    await login.login();
    await inventory.sortByPriceAscending();
    const priceTexts = await inventory.prices.allTextContents();
    const prices = priceTexts.map((price) => Number(price.replace("$", "")));
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  test("adds and removes an item from the cart", async ({ page }) => {
    const cart = new CartPage(page);

    await login.open();
    await login.login();
    await inventory.addProduct(backpack);
    await inventory.expectCartCount(1);
    await inventory.openCart();
    await cart.expectProduct(backpack);
    await cart.removeFirstItem();
    await cart.expectEmpty();
  });

  test("completes checkout and shows order confirmation", async ({ page }) => {
    const cart = new CartPage(page);
    const checkout = new CheckoutPage(page);

    await login.open();
    await login.login();
    const backpackPriceCents = await inventory.getProductPrice(backpack);
    await inventory.addProduct(backpack);
    await inventory.openCart();
    await cart.checkout();
    await checkout.continue("Test", "User", "10001");
    await checkout.expectSummary(backpackPriceCents);
    await checkout.finish();
  });

  test("shows an error for invalid credentials", async ({ page }) => {
    await login.open();
    await login.login("invalid_user", "wrong_password");
    await login.expectLoginError("Username and password do not match");
    await login.expectInventoryNotOpened();
  });

  test("requires checkout contact details", async ({ page }) => {
    const cart = new CartPage(page);
    const checkout = new CheckoutPage(page);

    await login.open();
    await login.login();
    await inventory.addProduct("Sauce Labs Bike Light");
    await inventory.openCart();
    await cart.checkout();
    await checkout.continue();
    await checkout.expectRequiredFirstNameError();
  });

  test("returns to the cart when checkout is cancelled", async ({ page }) => {
    const cart = new CartPage(page);
    const checkout = new CheckoutPage(page);

    await login.open();
    await login.login();
    await inventory.addProduct("Sauce Labs Bike Light");
    await inventory.openCart();
    await cart.checkout();
    await checkout.cancel();
    await cart.expectCurrentPage();
  });
});
