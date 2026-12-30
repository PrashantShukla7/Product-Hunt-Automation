import { expect, test } from "./fixtures";

test("upvoting while logged out asks the visitor to log in", async ({ homePage, page }) => {
  await homePage.voteButtons.first().click();

  await expect(homePage.loginPrompt).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in with GitHub" })).toBeVisible();
});

test("a logged-out upvote does not change the vote count (known bug, expected to fail)", {
  tag: "@known-bug",
}, async ({ homePage, page }) => {
  const voteButton = homePage.voteButtons.first();
  const countBefore = await voteButton.innerText();

  await voteButton.click();
  await expect(homePage.loginPrompt).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(homePage.loginPrompt).toBeHidden();

  // Marked here, not at the top, so only the check below may fail. A Cloudflare
  // block or a broken prompt still fails the test. Once the bug is fixed, Playwright
  // reports "Expected to fail, but passed": then delete this line.
  test.fail(true, "Known bug, finding 1: the count goes up although no vote was cast");
  await expect(voteButton).toHaveText(countBefore);
});
