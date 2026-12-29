import { expect, test } from "bun:test";
import { requireToken, sendQuery } from "./client";
import type { QueryError } from "./types";

test("an unknown field gives an error that names the field", async () => {
  const { status, body } = await sendQuery<unknown, QueryError>(
    "{ thisFieldDoesNotExist }",
    requireToken(),
  );

  // GraphQL reports query errors in the body, so HTTP 200 is expected here.
  expect(status).toBe(200);
  expect(body.data).toBeUndefined();
  expect(body.errors).toHaveLength(1);
  expect(body.errors?.[0]?.message).toContain("thisFieldDoesNotExist");
  expect(body.errors?.[0]?.extensions?.code).toBe("undefinedField");
  expect(body.errors?.[0]?.locations[0]).toEqual({ line: 1, column: 3 });
}, 15_000);
