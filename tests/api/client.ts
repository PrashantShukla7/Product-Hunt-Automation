import type { GraphQLResponse } from "./types";

const API_URL = "https://api.producthunt.com/v2/api/graphql";

export interface ApiResult<TData, TError> {
  status: number;
  headers: Headers;
  body: GraphQLResponse<TData, TError>;
}

/**
 * Sends one GraphQL request. It does not throw on HTTP errors, so tests can
 * assert on them. The one exception is 429: with the rate limit used up, no test
 * result means anything, so we stop with a clear message. Leave `token` out to send no Authorization header.
 *
 * TData and TError describe the expected body; they are not checked at runtime,
 * so tests must still assert on the values they rely on.
 */
export async function sendQuery<TData, TError>(
  query: string,
  token?: string,
): Promise<ApiResult<TData, TError>> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(API_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({ query }),
    signal: AbortSignal.timeout(10_000),
  });

  if (response.status === 429) {
    const seconds = response.headers.get("x-rate-limit-reset") ?? "unknown";
    throw new Error(`RATE LIMITED: the API allowance is used up. It resets in ${seconds} seconds.`);
  }

  return {
    status: response.status,
    headers: response.headers,
    body: (await response.json()) as GraphQLResponse<TData, TError>,
  };
}

/** Reads the token from the environment. Bun loads `.env` automatically. */
export function requireToken(): string {
  const token = process.env.PRODUCT_HUNT_TOKEN;
  if (!token) throw new Error("PRODUCT_HUNT_TOKEN is not set. See .env.example.");
  return token;
}
