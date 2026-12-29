import { expect, test } from "bun:test";
import { requireToken, sendQuery } from "./client";

async function readRateLimit() {
  const { headers } = await sendQuery(
    "{ posts(first: 1) { edges { node { id } } } }",
    requireToken(),
  );
  // A missing header becomes NaN, which fails the checks below.
  const read = (name: string) => Number.parseInt(headers.get(`x-rate-limit-${name}`) ?? "", 10);
  return { limit: read("limit"), remaining: read("remaining"), reset: read("reset") };
}

test("each request uses up some of the rate limit", async () => {
  let before = await readRateLimit();
  let after = await readRateLimit();

  // `reset` counts down in seconds. If it went up, a new window started between
  // the two requests and the allowance was refilled, so measure again.
  if (after.reset > before.reset) {
    before = after;
    after = await readRateLimit();
  }

  expect(before.limit).toBeGreaterThan(0);
  expect(before.remaining).toBeLessThanOrEqual(before.limit);
  expect(before.reset).toBeGreaterThanOrEqual(0);
  expect(after.limit).toBe(before.limit);
  expect(after.remaining).toBeLessThan(before.remaining);
}, 30_000);
