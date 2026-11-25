import { expect, type Locator, type Page } from "@playwright/test";

export class CheckoutPage {
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly postalCode: Locator;
  readonly errorMessage: Locator;

  constructor(private readonly page: Page) {
    this.firstName = page.getByLabel("First Name");
    this.lastName = page.getByLabel("Last Name");
    this.postalCode = page.getByLabel("Zip/Postal Code");
    this.errorMessage = page.locator('//*[@data-test="error"]');
  }

  async continue(firstName?: string, lastName?: string, postalCode?: string) {
    if (firstName !== undefined) await this.firstName.fill(firstName);
    if (lastName !== undefined) await this.lastName.fill(lastName);
    if (postalCode !== undefined) await this.postalCode.fill(postalCode);
    await this.page.getByRole("button", { name: "Continue" }).click();
  }

  async expectRequiredFirstNameError() {
    await expect(this.errorMessage).toContainText("First Name is required");
  }

  async expectSummary() {
    await expect(this.page.locator("//*[@class='summary_info']")).toContainText(
      "Total:",
    );
  }

  async finish() {
    await this.page.getByRole("button", { name: "Finish" }).click();
    await expect(
      this.page.getByRole("heading", { name: "Thank you for your order!" }),
    ).toBeVisible();
  }

  async cancel() {
    await this.page.getByRole("button", { name: "Cancel" }).click();
  }
}
