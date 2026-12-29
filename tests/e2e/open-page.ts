import type { Page, Response } from "@playwright/test";

/** True if Cloudflare answered with a challenge instead of Product Hunt. */
export function isChallenge(response: Response): boolean {
  return response.headers()["cf-mitigated"] === "challenge";
}

export function blockedError(url: string): Error {
  return new Error(
    `BLOCKED by bot protection: Cloudflare challenged ${url}. ` +
      "This is an access problem, not a product bug.",
  );
}

/**
 * Opens a page and fails with a clear message if Cloudflare answers instead of
 * Product Hunt. We detect the challenge; we never try to get around it.
 */
export async function openPage(page: Page, path: string): Promise<Response> {
  const response = await page.goto(path);
  if (!response) throw new Error(`No response for ${path}`);
  if (isChallenge(response)) throw blockedError(path);
  return response;
}
