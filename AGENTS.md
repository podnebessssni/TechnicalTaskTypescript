# Test Project Instructions

## General
- Use Playwright Test with TypeScript.
- Prefer accessible selectors such as `getByRole()` and `getByLabel()`.
- Use stable test IDs (`data-testid` or application-specific `data-test`) when accessible selectors are unavailable or unsuitable.
- Avoid brittle selectors based on CSS structure, position, or implementation details.

## Test Design
- Keep tests independent and deterministic.
- Each test must verify a clearly defined scenario.
- Use explicit assertions for expected statuses, response payloads, and UI behavior.
- Avoid arbitrary timeouts and fixed delays; prefer Playwright's condition-based waiting.
- Do not rely on test execution order or shared mutable state.

## Test Design Techniques

- Apply appropriate test design techniques when creating and reviewing test scenarios.
- Consider the following techniques where relevant:
  - **Equivalence Partitioning** — divide input data into valid and invalid classes.
  - **Boundary Value Analysis** — test minimum, maximum, and values immediately around boundaries.
  - **Decision Table Testing** — cover combinations of conditions and expected outcomes.
  - **State Transition Testing** — verify valid and invalid transitions between application states.
  - **Negative Testing** — verify how the application handles invalid input, unauthorized requests, missing data, and unexpected conditions.
  - **Pairwise Testing** — reduce large combinations of input parameters while maintaining meaningful interaction coverage.
  - **Error Guessing** — consider likely failure scenarios based on application behavior and experience.
- Select techniques based on the functionality and risks being tested; do not apply every technique mechanically.
- Include positive, negative, and boundary scenarios where applicable.
- Document important assumptions and explain why specific scenarios are included.
- Avoid redundant test cases that verify the same behavior without adding meaningful coverage.

## API Testing
- Verify expected HTTP status codes and relevant response data.
- Create test data as part of the test when possible.
- Clean up resources created by a test whenever the API permits it.
- Ensure cleanup uses valid authentication and still runs when test assertions fail.
- Do not assume API behavior or response codes without verification.

## Security and Repository Hygiene
- Do not commit credentials, access tokens, secrets, or environment-specific configuration.
- Keep generated reports, test results, traces, and other temporary artifacts out of source control unless explicitly required.
- Use environment variables for sensitive configuration.

## CI and External Dependencies
- Keep CI commands consistent with the repository's package manager and lockfile.
- Document observed limitations and external-service instability.
- Do not hide external-service failures with broad retries.
- Distinguish application defects from test issues and third-party service limitations.
- Report only bugs that have been reproduced and supported by evidence.
