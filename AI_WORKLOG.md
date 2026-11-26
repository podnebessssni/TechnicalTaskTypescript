# AI-assisted work log

## Agent instructions

The repository guidance is in [AGENTS.md](AGENTS.md): use typed Playwright tests, prefer accessible selectors, keep tests independent, avoid committing credentials/artifacts, clean up created API data, and document external-service limitations.

## Key prompts used

1. “Create a Playwright + TypeScript project for Sauce Demo UI scenarios and Restful Booker API CRUD/auth scenarios, with GitHub Actions and a README.”
2. “Use the Page Object Model when creating the Playwright UI tests: keep page locators and page interactions in page classes, and let tests describe the scenarios.”
3. “Review the scenarios for coverage gaps, nondeterministic selectors, expected statuses, and cleanup of test-created data.”
4. “Document only bugs actually reproduced; distinguish unverified assumptions and third-party service limitations.”
5. “Add a text-to-test pipeline that asks an LLM for a constrained scenario plan, compiles it into a Playwright test using the existing Page Objects, and runs that generated test.”

## Agent mistakes caught during review

1. The first API negative-update draft attempted cleanup with an invalid token, which would leave a booking behind. Self-review caught the cleanup/auth mismatch; it now obtains a valid token after the expected 403 and deletes the created booking.
2. I initially selected the sort control with a guessed accessible name (`sort`). Since that name was not confirmed against the live page, review replaced it with Sauce Demo's stable `data-test` selector.
3. The first CI draft used `npm ci` but the repository had no lockfile. Review caught that mismatch; CI and the setup instructions now use `npm install` until a lockfile is generated.
4. The first page objects assumed the older Sauce Demo markup, where product names and the cart were links. The supplied Playwright error context showed the live page exposes product detail as a button named `View details for …` and the cart as a button named `Cart, empty`. I updated those two selectors to match the observed accessible names.
5. The initial `AGENTS.md` did not give the agent explicit test-design guidance. It was expanded to include techniques such as equivalence partitioning, boundary value analysis, decision tables, state transitions, negative testing, pairwise testing, and error guessing.
6. A direct “LLM writes TypeScript source” design would let model output execute arbitrary code. The pipeline instead validates a restricted JSON action/assertion plan and compiles it locally from fixed templates.

## Validation status

The UI test suite has not been rerun after the latest locator fixes. The generation script passes Node's syntax check, but has not been invoked against a configured LLM endpoint or live Sauce Demo in this workspace; the three sample inputs are provided for that run. Product defect reports are listed separately in `BUGS.md` with their reported evidence/status.

## UI page object structure

The UI scenarios use `LoginPage`, `InventoryPage`, `ProductPage`, `CartPage`, and `CheckoutPage` under `tests/ui/pages/`. This is a small project, so assertions currently live in the page objects alongside the UI checks. If the project grows, assertion logic can move into a separate assertion layer.
