import { test as base } from "@playwright/test";
import { blockedError, isChallenge } from "./open-page";
import { HomePage } from "./pages/home-page";

interface Fixtures {
  homePage: HomePage;
  explainBlocks: undefined;
}

export const test = base.extend<Fixtures>({
  /** The home page, already open. */
  homePage: async ({ page }, use) => {
    const homePage = new HomePage(page);
    await homePage.open();
    await use(homePage);
  },

  /**
   * openPage() only sees the first page load. If a later click is challenged, the
   * test would fail with a confusing "element not found", so this adds the reason.
   */
  explainBlocks: [
    async ({ context }, use, testInfo) => {
      let blockedUrl: string | undefined;
      context.on("response", (response) => {
        if (isChallenge(response)) blockedUrl = response.url();
      });

      await use(undefined);

      const failed = testInfo.status !== testInfo.expectedStatus;
      const explained = testInfo.errors.some((error) => error.message?.includes("BLOCKED"));
      if (blockedUrl && failed && !explained) throw blockedError(blockedUrl);
    },
    { auto: true },
  ],
});

export { expect } from "@playwright/test";
