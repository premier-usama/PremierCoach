import fs from "node:fs/promises";
import path from "node:path";
import { redactSecrets } from "../utils/redact.js";

export interface CaptureScreensInput {
  featureDir: string;
  url?: string;
  user?: string;
  password?: string;
  clientId?: string;
}

export interface CaptureScreensResult {
  ok: boolean;
  captured: string[];
  message: string;
}

export async function captureScreens(input: CaptureScreensInput): Promise<CaptureScreensResult> {
  const { featureDir, url, user, password, clientId } = input;
  const screensDir = path.join(featureDir, "screens");
  await fs.mkdir(screensDir, { recursive: true });

  if (!url || !user || !password || !clientId) {
    const notePath = path.join(screensDir, "README.txt");
    await fs.writeFile(
      notePath,
      "Screens not captured: supply --url, --user, --password, and --client-id (or PREMIER_COACH_* env vars).\n",
      "utf8"
    );
    return {
      ok: true,
      captured: [],
      message: "Missing credentials; wrote screens/README.txt placeholder only.",
    };
  }

  try {
    const playwright = await import("playwright");
    const browser = await playwright.chromium.launch({ headless: true });
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 120_000 });

    const loginSelectors = [
      'input[name="UserName"]',
      'input[name="userName"]',
      "#UserName",
      'input[type="email"]',
    ];
    for (const sel of loginSelectors) {
      if (await page.locator(sel).count()) {
        await page.locator(sel).first().fill(user);
        break;
      }
    }
    const passSel = ['input[name="Password"]', "#Password", 'input[type="password"]'];
    for (const sel of passSel) {
      if (await page.locator(sel).count()) {
        await page.locator(sel).first().fill(password);
        break;
      }
    }
    const clientSel = [
      'input[name="ClientId"]',
      'input[name="clientId"]',
      "#ClientId",
    ];
    for (const sel of clientSel) {
      if (await page.locator(sel).count()) {
        await page.locator(sel).first().fill(clientId);
        break;
      }
    }
    const submit = page.locator('button[type="submit"], input[type="submit"]').first();
    if (await submit.count()) {
      await submit.click();
    }
    await page.waitForTimeout(3000);

    const shot = path.join(screensDir, "01-after-login.png");
    await page.screenshot({ path: shot, fullPage: true });
    await browser.close();

    return {
      ok: true,
      captured: [shot],
      message: "Captured login landing screen. Extend navigation in scenario-specific capture as needed.",
    };
  } catch (error) {
    const msg = redactSecrets(
      error instanceof Error ? error.message : String(error),
      password ? [password] : []
    );
    const notePath = path.join(screensDir, "capture-error.txt");
    await fs.writeFile(
      notePath,
      `Screen capture failed. Install Playwright browsers (npx playwright install chromium) and retry.\n${msg}\n`,
      "utf8"
    );
    return {
      ok: true,
      captured: [],
      message: `Playwright unavailable or login failed; see screens/capture-error.txt (${msg}).`,
    };
  }
}