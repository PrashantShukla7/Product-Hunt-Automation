import { expect, test } from "./fixtures";
import { openPage } from "./open-page";

test("the home page lists today's launches in ranked order", async ({ homePage }) => {
  await expect(homePage.heading).toBeVisible();
  await expect(homePage.launchLinks.nth(0)).toHaveText(/^1\. \S/);
  await expect(homePage.launchLinks.nth(1)).toHaveText(/^2\. \S/);
  await expect(homePage.voteButtons.first()).toHaveText(/^[\d,.]+K?$/);
});

test("opening a launch shows that launch's page", async ({ homePage, page }) => {
  const launch = homePage.launchLinks.first();
  const name = (await launch.innerText()).replace(/^\d+\. /, "").trim();

  await launch.click();

  await expect(page).toHaveURL(/\/products\//);
  // The name can appear twice: as the product and as its launch.
  await expect(page.getByRole("heading", { name, exact: true }).first()).toBeVisible();
});

test("a topic link opens that topic with its products", async ({ homePage, page }) => {
  const topic = homePage.topicLinks.first();
  const name = (await topic.innerText()).trim();

  // Topic links open in a new tab.
  const newTab = page.waitForEvent("popup");
  await topic.click();
  const topicPage = await newTab;

  await expect(topicPage).toHaveURL(/\/topics\//);
  await expect(topicPage.getByRole("heading", { level: 1, name, exact: true })).toBeVisible();
  const products = topicPage.getByRole("main").locator('a[href*="/products/"]');
  await expect(products.first()).toBeVisible();
});

test("search returns matching products", async ({ homePage, page }) => {
  await homePage.search("notion");

  await expect(page).toHaveURL(/\/search\?q=notion/);
  // Results are buttons, not links (finding 6).
  const firstResult = page.getByRole("main").getByRole("button").first();
  await expect(firstResult).toHaveAccessibleName(/notion/i);
});

test("an unknown page returns a 404 with a way back", async ({ page }) => {
  const response = await openPage(page, "/this-page-does-not-exist-qa");

  expect(response.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "We seem to have lost this page" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Go to the homepage" })).toBeVisible();
});
