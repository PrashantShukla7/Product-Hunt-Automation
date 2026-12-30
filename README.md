# Product Hunt QA

API and end-to-end tests for [Product Hunt](https://www.producthunt.com), with a test strategy and an
exploratory testing report.

- [Test strategy](docs/test-strategy.md): what matters most, and why
- [Findings](docs/findings.md): bugs, inconsistencies and security observations

## Setup

Requires [Bun](https://bun.sh) 1.4.5 or later.

```bash
bun install
bunx playwright install chromium
cp .env.example .env
```

Then create a developer token at https://www.producthunt.com/v2/oauth/applications and set
`PRODUCT_HUNT_TOKEN` in `.env`. Only the API tests need it. `.env` is git-ignored.

## Run

| Command            | What it does                                                 |
| ------------------ | ------------------------------------------------------------ |
| `bun run test:api` | 10 API tests against the public GraphQL API, about 6 seconds |
| `bun run test:e2e` | 8 Playwright tests, headless, about 35 seconds               |
| `bun run check`    | Lint and type check                                          |
| `bun run format`   | Fix formatting                                               |

To run one test, use `bun test ./tests/api -t "sorted"` or `bun run test:e2e -g "search"`. After an E2E
run, `bunx playwright show-report` opens the report.

**Reading the results**

- **One E2E test is expected to fail.** It covers a known bug (finding 1), so it is marked `x` while the
  suite still passes. In the report it has a `known-bug` label; run it alone with
  `bun run test:e2e -g "@known-bug"`. When the bug is fixed, the suite fails with "Expected to fail, but passed" as a
  reminder to remove the marker.
- **`BLOCKED by bot protection`** means Cloudflare challenged the browser. It is not a product bug.
- **`RATE LIMITED`** means the API allowance is used up. It resets within 15 minutes, and allows about
  four full API runs in that time.

## Summary of findings

| #   | Finding                                                             | Severity |
| --- | ------------------------------------------------------------------- | -------- |
| 1   | A logged-out upvote is shown as counted until the page is reloaded  | Medium   |
| 2   | The login prompt is hard to use with a keyboard or screen reader    | Medium   |
| 3   | Vote and comment buttons are announced only as numbers              | Low      |
| 4   | API lists leave out posts older than a month unless a date is given | Low      |
| 5   | The API accepts invalid input without an error                      | Low      |
| 6   | Search results are buttons, not links                               | Low      |
| 7   | Browser security headers are missing or weak                        | Low      |
| 8   | API errors come in two different formats                            | Low      |

Steps, evidence and suggested fixes are in the [full report](docs/findings.md).

## Structure

```
docs/             test strategy and findings
tests/api/        GraphQL client, types and tests
tests/e2e/        Playwright tests and fixtures
tests/e2e/pages/  page objects
.github/          CI workflow
```

## Architecture decisions

- **Plain `fetch` for the API, no GraphQL library.** One small typed function is enough, and tests can
  see the real status codes and headers. The types are written by hand, so tests also check the values.
- **A fixed past day for post lists.** New launches cannot change the list during a test. Tests check
  relationships, such as sort order, instead of exact values.
- **A page object only for the home page.** It is the only page that several tests share.
- **Role-based selectors first.** Test IDs or CSS are used only where the page offers nothing better,
  for example where a button's name is just a number (finding 3).
- **No fixed waits.** Product Hunt shows its buttons shortly before they respond, so early clicks are
  lost. The home page object waits until the vote button is live. This relies on an internal detail of
  React, which is the most fragile part of the suite.
- **One browser at a time.** This keeps traffic to the live site low. The only Cloudflare challenge we
  saw came while three sessions were running at once.
- **E2E does not block CI yet.** A Cloudflare challenge would otherwise block unrelated changes. Lint,
  types and API tests do block.

## Limitations

- Everything runs against the live site, so tests are read-only and logged out. Real voting, commenting
  and launching are not covered.
- Cloudflare may challenge the E2E tests on some machines, including CI runners. We detect this and
  never try to bypass it. The real fix is a staging site or an allowlisted runner.
- Only Chromium on desktop is automated.

## With more time

1. Cover voting from start to finish on a staging site with test accounts: one vote per user, removing
   a vote, and the effect on ranking.
2. Test permissions, such as editing another maker's launch.
3. Add automated accessibility checks, starting with the login prompt.
4. Generate the API types from the GraphQL schema, so that schema changes are caught by the type check.
5. Add Firefox, WebKit and mobile once a staging site removes the traffic limit.

## CI

[The workflow](.github/workflows/ci.yml) runs on every pull request and every push to `main`. The API
tests need a repository secret named `PRODUCT_HUNT_TOKEN`. The Playwright report is saved for 7 days.
