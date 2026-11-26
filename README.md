# UI and API test automation

Playwright + TypeScript coverage for [Sauce Demo](https://www.saucedemo.com) and the [Restful Booker API](https://restful-booker.herokuapp.com/apidoc).

## Requirements and setup

- Node.js 22 (Node 20+ should also work)
- npm

```bash
npm install
npx playwright install chromium
npm test
```

To run one suite, use `npm run test:ui` or `npm run test:api`. For a visible browser, use `npm run test:headed`. After a run, open the HTML report with `npm run report`.

Sauce Demo defaults to `standard_user` / `secret_sauce`. Override with `SAUCE_USERNAME`, `SAUCE_PASSWORD`, or `SAUCEDEMO_URL`. Restful Booker defaults to its documented demo credentials (`admin` / `password123`); override with `BOOKER_USERNAME`, `BOOKER_PASSWORD`, or `BOOKER_API_URL`. These public demo services are shared and may be unavailable or rate limited. Do not use real credentials.

## Coverage

### UI

- Login and inventory visibility
- Product detail navigation
- Price ascending sort
- Cart add/remove
- Checkout completion
- Invalid login, required checkout field, and checkout cancellation

### API

- Authenticate, create a booking, read it, update it, delete it, and verify the deleted booking returns 404
- Invalid credentials, incomplete booking payload, and update without authentication

The API flow uses a unique last name per run and cleans up the booking created by the unauthenticated-update case after asserting the authorization failure.

The UI suite uses page objects in `tests/ui/pages/`; scenario tests focus on actions and expectations.

## CI

GitHub Actions runs on pushes and pull requests using Chromium. The HTML report and test results are uploaded as the `playwright-report` artifact even when a test fails.

## Scope and limitations

This is a focused happy-path and boundary suite, not exhaustive coverage. It does not test every Sauce Demo persona, responsive layout, browser matrix, accessibility conformance, performance, parallel booking contention, or every API schema/validation rule. It depends on third-party demo services and tests their current externally visible behavior; no local service stubs are used. API negative response codes can vary if the upstream API changes.

## Bug reports

See [BUGS.md](BUGS.md) for the bug reports and their current status.

## Bonus: text-to-Playwright pipeline

The generator accepts a plain-text Sauce Demo UI case, asks an OpenAI-compatible chat-completions endpoint for a constrained JSON plan, compiles that plan into TypeScript using the existing Page Objects, and runs the generated test. The model does not return executable source code; the local compiler only supports a fixed list of actions and assertions. Unsupported cases are rejected instead of being guessed.

Configure a model and API key in the shell. Do not commit the key:

```powershell
$env:LLM_MODEL = "your-model-name"
$env:LLM_API_KEY = "your-api-key"
# Optional for a compatible provider or local model server:
$env:LLM_BASE_URL = "https://your-provider.example/v1"
npm run generate:test -- examples/test-cases/checkout-required-first-name.txt
```

`LLM_BASE_URL` defaults to `https://api.openai.com/v1`. The script uses Node's built-in `fetch`, so it adds no model SDK dependency. For a local OpenAI-compatible server on `localhost`, the API key can be omitted. The configured endpoint must support `POST /chat/completions`.

For Bash, export the same variables with `export LLM_MODEL=...` and `export LLM_API_KEY=...` before running the npm command.

The script writes both `generated-tests/<case-name>.spec.ts` and the model's validated plan as `generated-tests/<case-name>.plan.json`. It then runs only that spec using `playwright.generated.config.ts`; generated specs do not run as part of the regular `npm test` suite. Their HTML report is written under `playwright-report/generated` and can be opened with `npx playwright show-report playwright-report/generated`.

### Example cases

Sample inputs are in `examples/test-cases/`:

- `invalid-login.txt` — invalid credentials and login error
- `checkout-required-first-name.txt` — empty required checkout field
- `sort-prices-ascending.txt` — catalog sort behavior

Each invocation produces the generated plan, TypeScript test, and actual Playwright pass/fail result. These examples have not been generated or run in this workspace because doing so requires an LLM endpoint/key and access to Sauce Demo. Do not mark them passed until the generated test has run successfully; record any manual changes and rerun result alongside that example.
