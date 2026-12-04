// Playwright driver: persistent browser profile, same-origin fetch, no ego
// dependency.

import { chromium } from "playwright";

function isMissingBrowserError(error) {
  const message = String(error?.message || error);
  return /Executable doesn't exist|is not found|Cannot find browser|not installed|channel .* (not found|is not installed)/i.test(
    message,
  );
}

function driverFromContext(context) {
  return (async () => {
    const pages = context.pages();
    const page = pages[0] || (await context.newPage());
    page.setDefaultTimeout(60_000);

    return {
      goto: (url, options) => page.goto(url, options),
      fetchText: (url) =>
        page.evaluate(async (target) => {
          const response = await fetch(target, { credentials: "include" });
          const text = await response.text();
          return { ok: response.ok, status: response.status, text };
        }, url),
      wait: (ms) => page.waitForTimeout(ms),
      url: () => page.url(),
      close: () => context.close(),
    };
  })();
}

export async function launchPlaywrightDriver({
  profileDir,
  headless = false,
  channel,
} = {}) {
  // Prefer the browser the user explicitly chose. Without one, try Playwright's
  // bundled Chromium first, then an installed Chrome/Edge, so the collector
  // works without `npx playwright install` on many machines.
  const attempts = channel
    ? [{ channel }]
    : [{}, { channel: "chrome" }, { channel: "msedge" }];

  let lastError = null;

  for (const attempt of attempts) {
    try {
      const context = await chromium.launchPersistentContext(profileDir, {
        headless,
        channel: attempt.channel,
        viewport: { width: 1440, height: 900 },
        locale: "zh-CN",
        timezoneId: "Asia/Shanghai",
      });
      return await driverFromContext(context);
    } catch (error) {
      lastError = error;
      if (!isMissingBrowserError(error)) throw error;
    }
  }

  throw new Error(
    `找不到可用的 Chromium/Chrome。请先运行 "npx playwright install chromium"，` +
      `或安装 Chrome 后用 --channel chrome 指定。原始错误：${lastError?.message || lastError}`,
  );
}
