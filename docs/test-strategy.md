# Test strategy

Product Hunt works only if people trust the ranking and can find, open and vote on launches. We test
those paths first, and accept less coverage elsewhere.

## What matters most

| Priority | Risk                                        | Why it matters                                | Covered today                                      |
| -------- | ------------------------------------------- | --------------------------------------------- | -------------------------------------------------- |
| 1        | Votes or ranking are wrong                  | Trust in the ranking is the product           | E2E: ranked feed, logged-out vote. API: vote order |
| 2        | Visitors cannot browse launches             | Most value is delivered without logging in    | E2E: feed, launch page, topic, search, 404         |
| 3        | Login fails or excludes people              | Voting, commenting and launching depend on it | E2E: login prompt appears. Real login: gap         |
| 4        | The API returns wrong data that looks right | Integrations fail without noticing            | API: structure, pagination, single post, errors    |
| 5        | Access control or tokens fail               | Harms users and is hard to undo               | API: authentication. Roles and permissions: gap    |

Exploration supports this order: the clearest bug we found is in voting, where a logged-out upvote
looks counted. See [findings](findings.md).

## How we test

- **API tests** carry the data rules. They are fast and precise, so a rule goes here whenever it can.
- **E2E tests** cover a few journeys that need a real browser. We keep this suite small because it is
  slower and depends on more moving parts.
- **Exploratory testing** covers what scripts miss: accessibility, confusing states and security
  headers. A bug worth guarding against becomes an automated test.

Data is live, so tests check structure and relationships ("sorted by votes"), not exact values. A flaky
test is treated as a bug: we find the cause instead of adding retries or fixed waits.

## When tests run

| When               | What                   | Blocks the merge?                    |
| ------------------ | ---------------------- | ------------------------------------ |
| Every pull request | Lint, types, API tests | Yes                                  |
| Every pull request | E2E tests              | Not yet: Cloudflare may challenge CI |

A Cloudflare challenge is reported as blocked, never as a pass. Once we have a staging site, E2E should
block merges too.

## Not covered, and why

- **Logged-in journeys** (real votes, comments, launching a product): they would affect real users and
  rankings. This is our largest gap.
- **Load and intrusive security testing:** not safe or appropriate against the live site.
- **Other browsers and full mobile testing:** left out to keep the first suite small.

## What we would do next

1. Get a staging site with test accounts, then cover voting from start to finish: one vote per user,
   removing a vote, and the effect on ranking.
2. Test permissions, such as editing another maker's launch, and vote manipulation defences.
3. Add automated accessibility checks, starting with the login prompt.
4. Monitor feed, search and voting in production, because some failures appear only there.
