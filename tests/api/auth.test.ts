import { describe, expect, test } from "bun:test";
import { type ApiResult, sendQuery } from "./client";
import type { AuthError } from "./types";

const VALID_QUERY = "{ posts(first: 1) { edges { node { id } } } }";
const UNKNOWN_FIELD_QUERY = "{ thisFieldDoesNotExist }";
const FAKE_TOKEN = "not-a-real-token";
const TIMEOUT_MS = 15_000;

function expectRejected({ status, body }: ApiResult<unknown, AuthError>) {
  expect(status).toBe(401);
  expect(body.data).toBeNull();
  expect(body.errors).toHaveLength(1);
  expect(body.errors?.[0]?.error).toBe("invalid_oauth_token");
  expect(body.errors?.[0]?.error_description).toContain("valid access token");
}

describe("API authentication", () => {
  test(
    "rejects a request with no token",
    async () => {
      expectRejected(await sendQuery(VALID_QUERY));
    },
    TIMEOUT_MS,
  );

  test(
    "rejects an invalid token without echoing it back",
    async () => {
      const result = await sendQuery<unknown, AuthError>(VALID_QUERY, FAKE_TOKEN);

      expectRejected(result);
      expect(JSON.stringify(result.body)).not.toContain(FAKE_TOKEN);
    },
    TIMEOUT_MS,
  );

  test(
    "checks the token before the query, so schema details do not leak",
    async () => {
      const result = await sendQuery<unknown, AuthError>(UNKNOWN_FIELD_QUERY);

      expectRejected(result);
      expect(JSON.stringify(result.body)).not.toContain("thisFieldDoesNotExist");
    },
    TIMEOUT_MS,
  );
});
