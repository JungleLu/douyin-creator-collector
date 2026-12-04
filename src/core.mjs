// Shared collection logic for the Douyin Creator Center work list.
//
// A driver only needs to provide:
//   goto(url, options)        open a page
//   fetchText(url)            same-origin fetch, returns { ok, status, text }
//   wait(ms)                  wait inside the browser session
//   url()                     current page URL

import fs from "node:fs/promises";
import path from "node:path";

export const API_URL =
  "https://creator.douyin.com/janus/douyin/creator/pc/work_list";
export const PAGE_URL =
  "https://creator.douyin.com/creator-micro/content/manage";

export const DEFAULT_OPTIONS = {
  outputDir: "output",
  baseDir: process.cwd(),
  count: 40,
  maxPages: 50,
  status: 0,
  keepRaw: true,
  accountSubdir: true,
  loginTimeoutSeconds: 300,
  interactiveLogin: true,
  tool: "playwright",
};

export class AuthError extends Error {
  constructor(message) {
    super(message);
    this.name = "AuthError";
  }
}

export function formatShanghai(timestampSeconds) {
  if (!timestampSeconds) return "";
  const date = new Date(Number(timestampSeconds) * 1000);
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
}

function formatStamp(date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type) => parts.find((part) => part.type === type)?.value || "00";
  return `${get("year")}${get("month")}${get("day")}-${get("hour")}${get("minute")}${get("second")}`;
}

function toNumber(value) {
  if (typeof value === "string" && /^-?\d+(?:\.\d+)?$/.test(value.trim())) {
    return Number(value);
  }
  return value;
}

function normalizeObject(object) {
  const result = {};
  for (const [key, value] of Object.entries(object || {})) {
    result[key] = toNumber(value);
  }
  return result;
}

// Douyin sends 19-digit ids as JSON numbers. Plain JSON.parse rounds them, so
// quote long numeric id fields before parsing to keep the exact value.
export function parseJsonPreserveIds(text) {
  const safeText = text.replace(
    /"(id|aweme_id|item_id|group_id|user_id|uid)"\s*:\s*(\d{16,})/g,
    '"$1":"$2"',
  );
  return JSON.parse(safeText);
}

function firstLine(text) {
  return String(text || "").split(/\r?\n/)[0].trim();
}

export function statusLabel(aweme) {
  const status = aweme?.status || {};
  if (status.is_delete) return "deleted";
  if (status.is_prohibited) return "prohibited";
  if (status.is_private) return "private";
  if (status.in_reviewing) return "reviewing";
  if (aweme?.timer?.status === 0 || aweme?.status_value === 140) {
    return "scheduled";
  }
  return "published";
}

const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

function sanitizeFolderName(value, fallback = "account", maxLength = 40) {
  let name = String(value ?? "")
    .normalize("NFC")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/\s+/g, " ")
    .replace(/^[.\s]+|[.\s]+$/g, "");
  const characters = Array.from(name);
  if (characters.length > maxLength) {
    name = characters.slice(0, maxLength).join("");
  }
  name = name.trim();
  if (!name) return fallback;
  return WINDOWS_RESERVED.test(name) ? `_${name}` : name;
}

export function accountFolderName(account) {
  if (!account) return "account-unknown";
  const id = String(account.unique_id || account.uid || "")
    .replace(/[^0-9A-Za-z_-]/g, "")
    .slice(0, 24);
  const nickname = sanitizeFolderName(account.nickname, "account", id ? 28 : 40);
  if (!id) return nickname;
  return `${nickname}-${id}`;
}

function csvCell(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") value = JSON.stringify(value);
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function buildRecord(id, aweme, item) {
  const metrics = normalizeObject(item?.metrics || {});
  const statistics = normalizeObject(aweme?.statistics || {});
  const createTime =
    Number(aweme?.create_time ?? item?.create_time ?? 0) || null;
  const status = aweme ? statusLabel(aweme) : "unknown";
  const description = aweme?.desc ?? item?.description ?? "";
  const durationMs =
    Number(
      aweme?.video?.duration ??
        aweme?.duration ??
        item?.video_info?.duration ??
        0,
    ) || null;

  return {
    aweme_id: String(id),
    title: aweme?.item_title || firstLine(description),
    description,
    create_time: createTime,
    publish_time: createTime ? formatShanghai(createTime) : "",
    is_scheduled: status === "scheduled",
    status,
    status_value: aweme?.status_value ?? null,
    review_status: item?.review?.status ?? null,
    is_private: Boolean(aweme?.status?.is_private),
    is_deleted: Boolean(aweme?.status?.is_delete),
    is_prohibited: Boolean(aweme?.status?.is_prohibited),
    is_reviewing: Boolean(aweme?.status?.in_reviewing),
    duration_ms: durationMs,
    duration_seconds: durationMs
      ? Math.round((durationMs / 1000) * 1000) / 1000
      : null,
    play_count: metrics.view_count ?? statistics.play_count ?? null,
    like_count: metrics.like_count ?? statistics.digg_count ?? null,
    comment_count: metrics.comment_count ?? statistics.comment_count ?? null,
    share_count: metrics.share_count ?? statistics.share_count ?? null,
    favorite_count: metrics.favorite_count ?? statistics.collect_count ?? null,
    forward_count: statistics.forward_count ?? null,
    completion_rate: metrics.completion_rate ?? null,
    completion_rate_5s: metrics.completion_rate_5s ?? null,
    bounce_rate_2s: metrics.bounce_rate_2s ?? null,
    avg_view_proportion: metrics.avg_view_proportion ?? null,
    avg_view_second: metrics.avg_view_second ?? null,
    cover_show: metrics.cover_show ?? null,
    subscribe_count: metrics.subscribe_count ?? null,
    unsubscribe_count: metrics.unsubscribe_count ?? null,
    homepage_visit_count: metrics.homepage_visit_count ?? null,
    fan_view_proportion: metrics.fan_view_proportion ?? null,
    like_rate: metrics.like_rate ?? null,
    comment_rate: metrics.comment_rate ?? null,
    share_rate: metrics.share_rate ?? null,
    favorite_rate: metrics.favorite_rate ?? null,
    share_url:
      aweme?.share_url ||
      (id ? `https://www.douyin.com/video/${id}` : ""),
    cover_url:
      aweme?.Cover?.url_list?.[0] ||
      aweme?.video?.cover?.url_list?.[0] ||
      item?.cover?.url_list?.[0] ||
      "",
    metrics,
    statistics,
  };
}

const CSV_COLUMNS = [
  "aweme_id",
  "title",
  "description",
  "publish_time",
  "create_time",
  "is_scheduled",
  "status",
  "status_value",
  "review_status",
  "is_private",
  "is_deleted",
  "is_prohibited",
  "is_reviewing",
  "duration_seconds",
  "play_count",
  "like_count",
  "comment_count",
  "share_count",
  "favorite_count",
  "forward_count",
  "completion_rate",
  "completion_rate_5s",
  "bounce_rate_2s",
  "avg_view_proportion",
  "avg_view_second",
  "cover_show",
  "subscribe_count",
  "unsubscribe_count",
  "homepage_visit_count",
  "fan_view_proportion",
  "like_rate",
  "comment_rate",
  "share_rate",
  "favorite_rate",
  "share_url",
  "cover_url",
];

export function buildCsv(works) {
  const lines = [CSV_COLUMNS.join(",")];
  for (const work of works) {
    lines.push(CSV_COLUMNS.map((column) => csvCell(work[column])).join(","));
  }
  return "﻿" + lines.join("\r\n") + "\r\n";
}

function buildApiUrl(options, cursor) {
  const url = new URL(API_URL);
  url.searchParams.set("status", String(options.status));
  url.searchParams.set("count", String(options.count));
  url.searchParams.set("max_cursor", String(cursor));
  url.searchParams.set("scene", "star_atlas");
  url.searchParams.set("device_platform", "android");
  url.searchParams.set("aid", "1128");
  return url.toString();
}

async function fetchWorkPage(driver, options, cursor) {
  const url = buildApiUrl(options, cursor);

  let response;
  try {
    response = await driver.fetchText(url);
  } catch (error) {
    throw new AuthError(
      `页面请求失败，可能在跳转或登录中：${error?.message || error}`,
    );
  }

  const text = response.text || "";

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  let json;
  try {
    json = parseJsonPreserveIds(text);
  } catch {
    throw new AuthError(
      `接口返回的不是 JSON，通常表示未登录或登录已失效。响应前 200 字：${text.slice(0, 200)}`,
    );
  }

  if (json.status_code !== 0) {
    throw new AuthError(
      `接口 status_code=${json.status_code}：${json.status_msg || "未登录或参数已变化"}`,
    );
  }

  return { json, text, url };
}

function isCreatorCenterUrl(url) {
  try {
    return new URL(url).hostname === "creator.douyin.com";
  } catch {
    return false;
  }
}

async function fetchWorkPageWithLogin(driver, options, cursor, log) {
  const deadline =
    options.interactiveLogin && options.loginTimeoutSeconds > 0
      ? Date.now() + options.loginTimeoutSeconds * 1000
      : 0;
  let announced = false;
  let attempts = 0;

  for (;;) {
    const currentUrl = await driver.url();
    if (isCreatorCenterUrl(currentUrl)) {
      try {
        return await fetchWorkPage(driver, options, cursor);
      } catch (error) {
        if (!(error instanceof AuthError)) throw error;
        if (!deadline || Date.now() >= deadline) throw error;
        if (!announced) {
          log("[collector] 未检测到创作者中心登录态。");
          log(
            `[collector] 请在打开的浏览器里完成登录，脚本会自动继续（最多等待 ${options.loginTimeoutSeconds} 秒）。`,
          );
          announced = true;
        }
      }
    } else if (!deadline || Date.now() >= deadline) {
      throw new AuthError(
        "当前不在创作者中心页面，登录可能尚未完成或已失效。",
      );
    } else if (!announced) {
      log("[collector] 等待浏览器完成登录跳转...");
      announced = true;
    }

    attempts += 1;
    if (attempts % 6 === 0) {
      const left = deadline
        ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
        : "∞";
      log(`[collector] 仍在等待登录，剩余 ${left} 秒...`);
    }
    await driver.wait(5000);
    if (deadline && Date.now() >= deadline) {
      throw new AuthError(
        `等待登录超时（${options.loginTimeoutSeconds} 秒）。请重新运行并在浏览器中登录创作者中心。`,
      );
    }
  }
}

export async function runCollection(driver, rawOptions = {}, log = console.log) {
  const options = { ...DEFAULT_OPTIONS, ...rawOptions };
  const baseOutputDir = path.isAbsolute(options.outputDir)
    ? options.outputDir
    : path.resolve(options.baseDir, options.outputDir);

  const stamp = formatStamp(new Date());

  log("[collector] opening creator center...");
  await driver.goto(PAGE_URL, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await driver.wait(3_000);
  log(`[collector] page: ${await driver.url()}`);

  const awemeById = new Map();
  const itemById = new Map();
  const itemByDescription = new Map();
  const rawTexts = [];

  let cursor = 0;
  let pageNo = 0;
  let hasMore = true;
  let totalReported = null;
  let previousCursor = null;

  while (hasMore && pageNo < options.maxPages) {
    pageNo += 1;
    log(`[collector] fetching page ${pageNo}, cursor=${cursor}`);

    const { json, text } = await fetchWorkPageWithLogin(
      driver,
      options,
      cursor,
      log,
    );

    if (options.keepRaw) {
      rawTexts.push({ pageNo, text });
    }

    const awemes = Array.isArray(json.aweme_list) ? json.aweme_list : [];
    const items = Array.isArray(json.items) ? json.items : [];

    for (const aweme of awemes) {
      const id = String(aweme.aweme_id || "");
      if (id) awemeById.set(id, aweme);
    }
    for (const item of items) {
      const id = String(item.id || "");
      if (id) itemById.set(id, item);
      if (item.description) {
        itemByDescription.set(`${item.description}|${item.create_time}`, item);
      }
    }

    if (json.total != null) totalReported = json.total;
    hasMore = Boolean(json.has_more);
    const nextCursor = Number(json.max_cursor || 0);

    log(
      `[collector] page ${pageNo}: aweme_list=${awemes.length}, items=${items.length}, has_more=${hasMore}, next_cursor=${nextCursor}`,
    );

    if (
      !hasMore ||
      awemes.length === 0 ||
      nextCursor === cursor ||
      nextCursor === previousCursor
    ) {
      break;
    }

    previousCursor = cursor;
    cursor = nextCursor;
    await driver.wait(400 + Math.floor(Math.random() * 400));
  }

  const works = [];
  const seen = new Set();

  for (const [id, aweme] of awemeById) {
    seen.add(id);
    const item =
      itemById.get(id) ||
      itemByDescription.get(`${aweme.desc}|${aweme.create_time}`) ||
      null;
    works.push(buildRecord(id, aweme, item));
  }

  for (const [id, item] of itemById) {
    if (seen.has(id)) continue;
    works.push(buildRecord(id, null, item));
  }

  works.sort((a, b) => (b.create_time || 0) - (a.create_time || 0));

  const firstAweme = awemeById.values().next().value || null;
  const account = firstAweme?.author
    ? {
        nickname: firstAweme.author.nickname || "",
        unique_id: String(firstAweme.author.unique_id || ""),
        uid: String(firstAweme.author.uid || firstAweme.author_user_id || ""),
      }
    : null;
  if (!account) {
    log(
      "[collector] 未能从作品列表识别账号（可能该账号没有作品），输出到 account-unknown。",
    );
  }

  const folderName = options.accountSubdir ? accountFolderName(account) : null;
  const outputDir = folderName
    ? path.join(baseOutputDir, folderName)
    : baseOutputDir;
  const rawDir = path.join(outputDir, "raw");
  await fs.mkdir(rawDir, { recursive: true });

  const rawPages = [];
  for (const { pageNo: rawPageNo, text } of rawTexts) {
    const rawPath = path.join(
      rawDir,
      `page-${String(rawPageNo).padStart(3, "0")}.json`,
    );
    await fs.writeFile(rawPath, text, "utf8");
    rawPages.push(rawPath);
  }

  const payload = {
    meta: {
      tool: options.tool,
      collected_at: formatShanghai(Math.floor(Date.now() / 1000)),
      api: API_URL,
      page_url: PAGE_URL,
      params: {
        status: options.status,
        count: options.count,
        max_pages: options.maxPages,
      },
      account,
      account_dir: folderName,
      total_reported: totalReported,
      pages: pageNo,
      works: works.length,
      published: works.filter((work) => work.status === "published").length,
      scheduled: works.filter((work) => work.status === "scheduled").length,
      private: works.filter((work) => work.status === "private").length,
      raw_pages: options.keepRaw ? rawPages : [],
    },
    works,
  };

  const jsonLatest = path.join(outputDir, "works-latest.json");
  const jsonStamped = path.join(outputDir, `works-${stamp}.json`);
  const csvLatest = path.join(outputDir, "works-latest.csv");
  const csvStamped = path.join(outputDir, `works-${stamp}.csv`);

  const jsonText = JSON.stringify(payload, null, 2);
  const csvText = buildCsv(works);

  await fs.writeFile(jsonLatest, jsonText, "utf8");
  await fs.writeFile(jsonStamped, jsonText, "utf8");
  await fs.writeFile(csvLatest, csvText, "utf8");
  await fs.writeFile(csvStamped, csvText, "utf8");

  log(
    `[collector] account: ${
      account
        ? `${account.nickname} (${account.unique_id || account.uid || "no id"})`
        : "unknown"
    }`,
  );
  log(`[collector] output: ${outputDir}`);
  log(
    `[collector] done: ${works.length} works in ${pageNo} pages (published=${payload.meta.published}, scheduled=${payload.meta.scheduled})`,
  );
  log(`[collector] JSON: ${jsonLatest}`);
  log(`[collector] CSV:  ${csvLatest}`);

  return {
    payload,
    files: {
      jsonLatest,
      jsonStamped,
      csvLatest,
      csvStamped,
      rawPages,
    },
  };
}
