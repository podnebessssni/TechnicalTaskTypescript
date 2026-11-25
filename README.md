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

The UI suite uses page objects in `tests/ui/pages/`; scenario tests focus on actions and expectations. The pre-refactor UI spec is preserved as `tests/ui/saucedemo.spec.before-pom.ts.txt` for comparison or manual restoration. It is a `.txt` file so Playwright does not execute it.

## CI

GitHub Actions runs on pushes and pull requests using Chromium. The HTML report and test results are uploaded as the `playwright-report` artifact even when a test fails.

## Scope and limitations

This is a focused happy-path and boundary suite, not exhaustive coverage. It does not test every Sauce Demo persona, responsive layout, browser matrix, accessibility conformance, performance, parallel booking contention, or every API schema/validation rule. It depends on third-party demo services and tests their current externally visible behavior; no local service stubs are used. API negative response codes can vary if the upstream API changes.

## Bug reports

See [BUGS.md](BUGS.md) for the bug reports and their current status.
