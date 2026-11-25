import { expect, type Locator, type Page } from "@playwright/test";

export class LoginPage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorMessage: Locator;

  constructor(private readonly page: Page) {
    this.usernameInput = page.getByPlaceholder("Username");
    this.passwordInput = page.getByPlaceholder("Password");
    this.loginButton = page.getByRole("button", { name: "Login" });
    this.errorMessage = page.locator('//*[@data-test="error"]');
  }

  async open() {
    await this.page.goto("/");
  }

  async login(
    username = process.env.SAUCE_USERNAME ?? "standard_user",
    password = process.env.SAUCE_PASSWORD ?? "secret_sauce",
  ) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  async expectLoginError(message: string) {
    await expect(this.errorMessage).toContainText(message);
  }

  async expectInventoryNotOpened() {
    await expect(this.page).not.toHaveURL(/inventory\.html/);
  }
}
