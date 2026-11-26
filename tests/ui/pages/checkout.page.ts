import { expect, type Locator, type Page } from "@playwright/test";

export class CheckoutPage {
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly postalCode: Locator;
  readonly errorMessage: Locator;
  readonly summarySubtotal: Locator;
  readonly summaryTax: Locator;
  readonly summaryTotal: Locator;

  constructor(private readonly page: Page) {
    this.firstName = page.getByLabel("First Name");
    this.lastName = page.getByLabel("Last Name");
    this.postalCode = page.getByLabel("Zip/Postal Code");
    this.errorMessage = page.locator('//*[@data-test="error"]');
    this.summarySubtotal = page.getByTestId("subtotal-label");
    this.summaryTax = page.getByTestId("tax-label");
    this.summaryTotal = page.getByTestId("total-label");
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

  async expectSummary(subtotalCents: number) {
    const taxCents = Math.round(subtotalCents * 0.08);
    const totalCents = subtotalCents + taxCents;
    await expect(this.summarySubtotal).toHaveText(`Item total: ${this.formatPrice(subtotalCents)}`);
    await expect(this.summaryTax).toHaveText(`Tax: ${this.formatPrice(taxCents)}`);
    await expect(this.summaryTotal).toHaveText(`Total: ${this.formatPrice(totalCents)}`);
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

  private formatPrice(cents: number) {
    return `$${(cents / 100).toFixed(2)}`;
  }
}
