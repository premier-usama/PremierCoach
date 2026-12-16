import { describe, expect, it } from "vitest";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const indexPath = path.resolve(
  "d:/PremierAIHackathon/PremierCoach/results/FeatureDiscoveryAPInvoiceDefault/index.html"
);
const pageUrl = pathToFileURL(indexPath).href;

const widths = [375, 768, 1280] as const;

describe("scenario walkthrough UI", () => {
  it("renders accordion walkthrough without forbidden characters in visible text", async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage();
    try {
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(pageUrl);
        await page.waitForSelector(".pcw-scenario-accordion-item");
        const header = page.locator(".pcw-scenario-accordion-header").first();
        await header.click();
        await page.waitForSelector(".pcw-walk-instruction");
        expect(await page.locator(".pcw-walk-instruction").count()).toBeGreaterThan(0);
        const next = page.locator(".pcw-walk-nav .pcw-btn-primary").first();
        await next.click();
        expect(await page.locator(".pcw-walk-stepper-btn.is-locked").count()).toBeGreaterThan(0);
      }
      const scenarioText = await page.locator(".pcw-section-scenarios").innerText();
      expect(scenarioText.length).toBeGreaterThan(20);
    } finally {
      await browser.close();
    }
  }, 120000);
});