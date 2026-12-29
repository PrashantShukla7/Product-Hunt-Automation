import { expect, type Locator, type Page } from "@playwright/test";
import { openPage } from "../open-page";

export class HomePage {
  readonly heading: Locator;
  /** Today's launches, named "1. Product", "2. Product" and so on. Ads have no number. */
  readonly launchLinks: Locator;
  readonly topicLinks: Locator;
  /** Found by test ID because the button's accessible name is only a number (finding 3). */
  readonly voteButtons: Locator;
  readonly loginPrompt: Locator;
  /**
   * The header box, which only opens the real search field. Its placeholder starts as
   * "Search" and becomes "Search ( ctrl + k )", or "Search ( ⌘ + k )" on a Mac, once the
   * box responds to clicks. Matching the longer text makes Playwright wait for that.
   */
  readonly searchBox: Locator;

  constructor(private readonly page: Page) {
    const today = page.getByTestId("homepage-section-today");
    this.heading = page.getByRole("heading", { level: 1, name: /top products/i });
    this.launchLinks = today.getByRole("link", { name: /^\d+\. / });
    this.topicLinks = today.locator('a[href^="/topics/"]');
    this.voteButtons = today.getByTestId("vote-button");
    // The prompt has no dialog role (finding 2), so we look for its heading.
    this.loginPrompt = page.getByRole("heading", { name: "Sign up to vote" });
    this.searchBox = page.locator("//input[starts-with(@placeholder, 'Search (')]");
  }

  async open() {
    await openPage(this.page, "/");
    await this.waitUntilInteractive();
  }

  /**
   * The server sends buttons that are visible before React has attached their click
   * handlers, so an early click is silently lost. React adds a "__reactProps..." key
   * to each element it takes over. That is an internal detail of React, but the page
   * offers no public signal, and a fixed wait would be slower and still unreliable.
   */
  private async waitUntilInteractive() {
    await expect
      .poll(() =>
        this.voteButtons
          .first()
          .evaluate((button) => Object.keys(button).some((key) => key.startsWith("__reactProps"))),
      )
      .toBe(true);
  }

  async search(text: string) {
    await this.searchBox.click();
    const field = this.page.getByPlaceholder("Search for products, launches, or people...");
    await field.fill(text);
    await field.press("Enter");
  }
}
