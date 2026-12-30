# Findings

Exploratory and security review of Product Hunt, 29 December 2026.

**Scope:** the public website (logged out, Chromium, desktop, plus a brief mobile layout check) and the
public GraphQL API. Testing was read-only and low volume. Nothing was voted on, posted or scanned.

| #   | Finding                                                             | Area     | Severity |
| --- | ------------------------------------------------------------------- | -------- | -------- |
| 1   | A logged-out upvote is shown as counted                             | Voting   | Medium   |
| 2   | The login prompt is hard to use with a keyboard or screen reader    | Login    | Medium   |
| 3   | Vote and comment buttons are announced only as numbers              | Voting   | Low      |
| 4   | API lists leave out posts older than a month unless a date is given | API      | Low      |
| 5   | The API accepts invalid input without an error                      | API      | Low      |
| 6   | Search results are buttons, not links                               | Search   | Low      |
| 7   | Browser security headers are missing or weak                        | Security | Low      |
| 8   | API errors come in two different formats                            | API      | Low      |

## 1. A logged-out upvote is shown as counted (Medium)

**Steps:** while logged out, open the home page, click the upvote button on any product, then press
Escape to close the login prompt.

**Expected:** the count does not change, because no vote was cast.
**Actual:** the count goes up by one and the button looks voted. It stays that way until the page is reloaded.

| Product position | Before | 3 s later, no click | Prompt open | Prompt closed | After reload  |
| ---------------- | ------ | ------------------- | ----------- | ------------- | ------------- |
| 6th button       | 92     | 92                  | 93, voted   | 93, voted     | 92, not voted |
| 10th button      | 76     | 76                  | 77, voted   | 77, voted     | 76, not voted |

**Impact:** visitors can believe they voted when they did not, and may leave without signing up. Votes
are the core of the product. The server is not affected: the extra vote disappears on reload.
**Suggested fix:** update the count only for logged-in users, or undo it when the prompt is closed.

## 2. The login prompt is hard to use with a keyboard or screen reader (Medium)

**Steps:** while logged out, move focus to an upvote button, press Enter, then press Tab repeatedly.
Reproduced on the home page; the first and third points also on a product page, using "Sign in".

- The prompt has no `dialog` role or `aria-modal`, so assistive technology is not told that it opened.
- On the home page, focus stays behind the prompt. After 12 presses of Tab it had still not reached a login button.
- The Google, Facebook and Apple buttons contain only an icon and have no accessible name.

**Expected:** focus moves into the prompt and stays there, and every button has a name (WCAG 2.4.3, 4.1.2).
Escape does close the prompt correctly.
**Impact:** some users cannot tell which login option they are choosing, or that a prompt appeared.
**Suggested fix:** use a native `<dialog>` with `showModal()`, or an accessible dialog component, and add labels such as
`aria-label="Sign in with Google"`.

## 3. Vote and comment buttons are announced only as numbers (Low)

**Steps:** inspect the accessibility tree of the home page feed.

**Expected:** a name such as "Upvote Notion, 149 votes".
**Actual:** each product has two buttons whose names are just numbers, for example "5" and "149". The icons
make the meaning clear on screen, but they have no text description, so a screen reader user is not told
which button votes or which product it belongs to (WCAG 4.1.2).
**Impact:** limited to people who use assistive technology. The buttons still work.
**Suggested fix:** add a descriptive `aria-label`, and `aria-pressed` for the voted state. This also gives
tests a stable selector.

## 4. API lists leave out posts older than a month unless a date is given (Low)

This default is documented: the description of `postedAfter` says it "Defaults to 1 month ago to improve
performance". So this is a usability concern, not a defect.

**Steps:** compare `totalCount` for these two queries (31 December 2026).

| Query                                            | `totalCount` | Highest vote count |
| ------------------------------------------------ | ------------ | ------------------ |
| `posts(first: 1, order: VOTES)`                  | 43,021       | 784                |
| Same, with `postedAfter: "2025-01-01T00:00:00Z"` | 366,179      | 1,832              |

**Expected:** the response shows that a default date filter was applied.
**Actual:** nothing in the response shows it, and the note is only on the `postedAfter` argument, not on `posts`.
**Impact:** an integration asking for the most voted posts can get last month's, without noticing.
**Suggested fix:** mention the default in the description of `posts` itself.

## 5. The API accepts invalid input without an error (Low)

Each case gave the same result on two different days. None returned any `errors`, and the page size limit
is not in the API reference.

| Query                     | Actual        | Expected                             |
| ------------------------- | ------------- | ------------------------------------ |
| `posts(first: 100)`       | 20 posts      | An error, or a documented maximum    |
| `posts(first: -1)`        | An empty list | A validation error                   |
| `post` with no ID or slug | `null`        | An error saying that one is required |

**Impact:** client mistakes look like missing data and are slow to debug.
**Suggested fix:** return a validation error, and document the page size limit.

## 6. Search results are buttons, not links (Low)

**Steps:** search for "notion" and inspect a result on `/search?q=notion`.

**Expected:** each result is a link to its product.
**Actual:** each result is a `<button>` with no link inside or around it. Clicking does open the product.
**Impact:** visitors cannot open results in a new tab or copy their address, and screen readers do not list them as links.
**Suggested fix:** render each result as `<a href="/products/...">`.

## 7. Browser security headers are missing or weak (Low)

Checked on the home page and on product pages. These are hardening gaps, not proven vulnerabilities.

| Header                      | Observed                                      | Suggested                                                                                   |
| --------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `Content-Security-Policy`   | Missing                                       | Start with `Content-Security-Policy-Report-Only`, then enforce                              |
| `Strict-Transport-Security` | `max-age=2592000; includeSubDomains; preload` | `max-age` of at least 31536000: browser preload lists require one year, and this is 30 days |
| `Referrer-Policy`           | Missing                                       | `strict-origin-when-cross-origin`, to make the browser default explicit                     |

A policy matters here because the site shows a lot of user-written content: it would limit the damage of
any future script injection. Separately, `/.well-known/security.txt` returns 404, so researchers have no
standard place to find a security contact.

## 8. API errors come in two different formats (Low)

Authentication and rate-limit errors use `error` and `error_description`. Query errors use `message` and
`locations`. The GraphQL specification requires `message` on every error, so standard clients may show an
empty message when a token expires.
**Suggested fix:** add `message` to all errors and keep the current fields for compatibility.

## What works well

- The API rejects missing and invalid tokens with 401, does not repeat the token back, and checks it before the query.
- API pagination, vote ordering and rate-limit headers behave consistently.
- Unknown pages and unknown products return a real HTTP 404 with a helpful page.
- `X-Frame-Options` and `X-Content-Type-Options` are set.
- No sideways scrolling on the three pages checked at mobile width.

## Not covered

Logged-in features (real voting, comments, launching a product), other browsers, performance, and any
intrusive security testing. These need a staging site and test accounts.

Cloudflare allowed most automated visits but challenged one, when three browser sessions ran at the same time.
We did not try to get around it.
