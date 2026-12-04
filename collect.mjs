// Douyin Creator Center work-list collector for ego-browser.
// Run through ego-browser, replacing <repo> with this folder's absolute path:
//   ego-browser nodejs -e "await import('file:///<repo>/collect.mjs')"
//
// It reuses the ego browser's logged-in profile, opens the creator center, and
// calls the same work_list endpoint the page itself uses. The shared logic
// lives in src/core.mjs; the Playwright entry is bin/cli.mjs.

const fs = await import("node:fs/promises");
const path = await import("node:path");
const { fileURLToPath } = await import("node:url");
const { runCollection } = await import("./src/core.mjs");

const HERE = path.dirname(fileURLToPath(import.meta.url));

const DEFAULT_CONFIG = {
  outputDir: "output",
  count: 40,
  maxPages: 50,
  status: 0,
  keepRaw: true,
  loginTimeoutSeconds: 300,
};

const config = { ...DEFAULT_CONFIG };
try {
  const raw = await fs.readFile(path.join(HERE, "config.json"), "utf8");
  Object.assign(config, JSON.parse(raw));
} catch (err) {
  if (err.code !== "ENOENT") throw err;
}

let task = null;

async function main() {
  task = await taskSpace(`douyin-creator-collector-${Date.now()}`);
  const page = task.page("p1");

  const driver = {
    goto: (url, options) => page.goto(url, options),
    fetchText: async (url) => {
      const response = await page.fetch(url, { timeout: 30_000 });
      const text =
        typeof response.body === "string"
          ? response.body
          : Buffer.from(response.body || "").toString("utf8");
      return { ok: response.ok, status: response.status, text };
    },
    wait: (ms) => page.waitForTimeout(ms),
    url: async () => page.url(),
  };

  await runCollection(
    driver,
    { ...config, baseDir: HERE, tool: "ego", interactiveLogin: true },
    (line) => console.error(line),
  );

  await task.finish({ keep: [] });
}

main().catch(async (error) => {
  console.error(`[collector] failed: ${error?.message || error}`);
  if (task) {
    try {
      if (error?.name === "AuthError") {
        await task.handOff();
      } else {
        await task.finish({ keep: [] });
      }
    } catch {
      // The space may already be closed or unavailable.
    }
  }
  if (error?.name === "AuthError") {
    console.error(
      "[collector] 浏览器已交给你。请在创作者中心完成登录后重新运行本脚本。",
    );
  }
  process.exitCode = 1;
});
