import { expect, test } from "@playwright/test";
import { openPage } from "./open-page";

test("the home page is reachable from this machine", async ({ page }) => {
  const response = await openPage(page, "/");

  expect(response.status()).toBe(200);
  await expect(page).toHaveTitle(/Product Hunt/);
});
