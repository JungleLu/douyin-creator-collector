#!/usr/bin/env node
// CLI entry for the Playwright-based collector.

import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import readline from "node:readline/promises";
import { DEFAULT_OPTIONS, runCollection } from "../src/core.mjs";
import { launchPlaywrightDriver } from "../src/playwright-driver.mjs";

const pkg = JSON.parse(
  await fs.readFile(new URL("../package.json", import.meta.url), "utf8"),
);

function usage() {
  return `抖音创作者中心作品采集器 v${pkg.version}

用法:
  douyin-creator-collector [选项]

选项:
  -o, --output <目录>        输出目录（默认 ./output）
      --count <数量>         每页数量（默认 40，服务端上限约 40）
      --max-pages <数量>     最多翻页数（默认 50）
      --status <状态>        0 = 全部作品（默认），其他值按接口筛选
      --profile <目录>       浏览器用户数据目录
                             （默认 ~/.douyin-creator-collector/profile）
      --channel <名称>       使用已安装的浏览器：chrome / msedge
      --headless             无头模式（首次登录建议不要用）
      --login-timeout <秒>   等待登录的时间（默认 300，0 = 不等待）
      --no-keep-raw          不保存每页原始 JSON
      --flat-output          不按账号建子目录，直接写到输出目录
      --keep-open            出错时保留浏览器窗口，按 Enter 再关闭
  -h, --help                 显示帮助
  -v, --version              显示版本

示例:
  npm start
  npm start -- --channel chrome -o ./data
  npm start -- --headless --max-pages 2

全局安装后也可以直接运行 douyin-creator-collector。

首次运行会打开浏览器，请在窗口中登录抖音创作者中心；登录状态会保存在
profile 目录里，之后可以直接复用。`;
}

function fail(message) {
  throw new Error(`${message}\n\n${usage()}`);
}

function readValue(argv, index, flag) {
  const value = argv[index];
  if (value === undefined || value.startsWith("-")) {
    fail(`${flag} 需要一个值`);
  }
  return value;
}

function readInt(argv, index, flag, { min = 0 } = {}) {
  const value = readValue(argv, index, flag);
  const number = Number(value);
  if (!Number.isInteger(number) || number < min) {
    fail(`${flag} 需要一个不小于 ${min} 的整数，收到：${value}`);
  }
  return number;
}

function parseArgs(argv) {
  const options = {
    ...DEFAULT_OPTIONS,
    baseDir: process.cwd(),
    tool: "playwright",
    profileDir: null,
    channel: undefined,
    headless: false,
    keepOpen: false,
    help: false,
    version: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    switch (arg) {
      case "-o":
      case "--output":
        options.outputDir = readValue(argv, ++index, arg);
        break;
      case "--count":
        options.count = readInt(argv, ++index, arg, { min: 1 });
        break;
      case "--max-pages":
        options.maxPages = readInt(argv, ++index, arg, { min: 1 });
        break;
      case "--status":
        options.status = readInt(argv, ++index, arg, { min: 0 });
        break;
      case "--profile":
        options.profileDir = readValue(argv, ++index, arg);
        break;
      case "--channel":
        options.channel = readValue(argv, ++index, arg);
        break;
      case "--headless":
        options.headless = true;
        break;
      case "--login-timeout":
        options.loginTimeoutSeconds = readInt(argv, ++index, arg, { min: 0 });
        break;
      case "--no-keep-raw":
        options.keepRaw = false;
        break;
      case "--flat-output":
        options.accountSubdir = false;
        break;
      case "--keep-open":
        options.keepOpen = true;
        break;
      case "-h":
      case "--help":
        options.help = true;
        break;
      case "-v":
      case "--version":
        options.version = true;
        break;
      default:
        fail(`未知参数：${arg}`);
    }
  }

  options.interactiveLogin = !options.headless;
  options.profileDir =
    options.profileDir ||
    path.join(os.homedir(), ".douyin-creator-collector", "profile");

  return options;
}

async function waitForEnter(message) {
  if (!process.stdin.isTTY) return;
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    await rl.question(message);
  } finally {
    rl.close();
  }
}

let options;
try {
  options = parseArgs(process.argv.slice(2));
} catch (error) {
  console.error(error?.message || error);
  process.exit(1);
}

if (options.help) {
  console.log(usage());
  process.exit(0);
}

if (options.version) {
  console.log(pkg.version);
  process.exit(0);
}

let driver = null;

try {
  console.log(`[collector] browser profile: ${options.profileDir}`);
  driver = await launchPlaywrightDriver({
    profileDir: options.profileDir,
    headless: options.headless,
    channel: options.channel,
  });

  const { payload } = await runCollection(driver, options, console.log);
  console.log(
    `[collector] 完成：${payload.meta.works} 条作品（已发布 ${payload.meta.published}，定时 ${payload.meta.scheduled}，私密 ${payload.meta.private}）`,
  );
} catch (error) {
  console.error(`[collector] failed: ${error?.message || error}`);
  if (error?.name === "AuthError") {
    console.error(
      options.headless
        ? "[collector] 首次使用请不要加 --headless，先在有窗口的模式下完成一次登录。"
        : "[collector] 请重新运行，并在打开的浏览器窗口中登录抖音创作者中心。",
    );
  }
  process.exitCode = 1;
  if (options.keepOpen && driver && !options.headless) {
    await waitForEnter("按 Enter 关闭浏览器...");
  }
} finally {
  if (driver) {
    try {
      await driver.close();
    } catch {
      // The browser may already be closed.
    }
  }
}
