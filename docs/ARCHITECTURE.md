# 架构说明

## 总览

```text
┌────────────────────┐
│  bin/cli.mjs       │  Playwright 命令行入口
│  collect.mjs       │  ego-browser 入口
└─────────┬──────────┘
          │ driver 接口
          ▼
┌────────────────────┐
│  src/core.mjs      │  登录等待、翻页、合并、输出
└─────────┬──────────┘
          │
          ├── src/playwright-driver.mjs
          │     持久化 profile + 页面内 fetch
          │
          └── collect.mjs 内的 ego driver
                taskSpace + page.fetch
```

核心逻辑不依赖具体浏览器。驱动只需要提供四个能力：

```js
{
  goto(url, options),   // 打开页面
  fetchText(url),       // 页面上下文 fetch，返回 { ok, status, text }
  wait(ms),             // 在浏览器会话内等待
  url()                 // 当前页面 URL（可能是 Promise）
}
```

这样 Playwright 和 ego-browser 可以共用同一套翻页、字段映射和输出逻辑。

## 为什么在页面里 fetch

创作者中心的接口依赖登录 Cookie，并且可能校验 `User-Agent`、`Referer`、`sec-ch-ua` 等请求头。直接在 Node 里发请求需要手动搬运 Cookie 和请求头，既容易过期，也容易触发风控。

在已登录页面里执行：

```js
fetch(url, { credentials: "include" })
```

浏览器会自动带上同源 Cookie 和正确的请求头，不需要导出或保存 Cookie。

## 登录流程

1. 打开 `https://creator.douyin.com/creator-micro/content/manage`。
2. 调用 `work_list`。如果返回 HTML 或 `status_code !== 0`，视为未登录。
3. 有窗口模式下，每 5 秒重试一次，默认最多等待 300 秒。
4. 登录成功后页面回到创作者中心，接口恢复，继续采集。
5. 无头模式或 `--login-timeout 0` 时不做等待，直接报错。

Playwright 使用 `launchPersistentContext`，登录态保存在 `~/.douyin-creator-collector/profile`。ego 版复用 ego 浏览器自己的登录态。

## 接口与分页

```text
GET https://creator.douyin.com/janus/douyin/creator/pc/work_list
```

参数：

| 参数 | 说明 |
| --- | --- |
| `status` | `0` 表示全部作品 |
| `count` | 每页数量，实测服务端上限约 40 |
| `max_cursor` | 翻页游标，首次为 `0` |
| `scene` | 固定为 `star_atlas` |
| `device_platform` | 固定为 `android` |
| `aid` | 固定为 `1128` |

响应关键字段：

- `aweme_list`：作品元信息、状态、基础统计
- `items`：数据指标，`items[].metrics` 包含完播率等
- `has_more`：是否还有下一页
- `max_cursor`：下一页游标
- `total`：服务端报告的作品总数

停止条件：`has_more` 为 false、当前页没有作品、游标没有前进，或达到 `maxPages`。页间随机等待 400–800ms。

## 数据合并

`aweme_list` 和 `items` 不是一一对应：定时作品通常只有 `aweme_list`，没有 `items`。

合并顺序：

1. 以 `aweme_list[].aweme_id` 建 Map。
2. 以 `items[].id` 建 Map。
3. 用 `items[].description + create_time` 作为兜底匹配。
4. 以作品 ID 合并；只在 `items` 里出现的记录也会保留。

作品按 `create_time` 倒序输出。

## 19 位 ID 精度

抖音的 `items[].id`、`aweme_id` 等在原始 JSON 里是 19 位数字。JavaScript 的 `Number` 只能安全表示 2^53，直接 `JSON.parse` 会把 ID 四舍五入。

处理方式：解析前用正则把长数字 ID 字段加引号：

```js
text.replace(
  /"(id|aweme_id|item_id|group_id|user_id|uid)"\s*:\s*(\d{16,})/g,
  '"$1":"$2"',
);
```

然后再 `JSON.parse`。CSV 里 ID 始终按字符串输出。

## 账号识别与输出目录

账号信息取自第一件作品的 `author`：

```js
{
  nickname,
  unique_id,   // 抖音号
  uid
}
```

目录名为 `<昵称>-<抖音号>`：

- 非法文件名字符替换为 `_`
- 昵称最多保留 28 个字符，抖音号作为后缀保留
- Windows 保留名（CON、NUL 等）加前缀 `_`
- 没有作品时无法识别账号，输出到 `account-unknown/`

`--flat-output` 或 `accountSubdir: false` 可以关闭分目录。

## 输出

每次采集写四个文件：

- `works-latest.json`
- `works-latest.csv`
- `works-YYYYMMDD-HHmmss.json`
- `works-YYYYMMDD-HHmmss.csv`

原始响应按页写入 `raw/page-XXX.json`，用于排查接口变化。

## 限制

- 这是内部接口，参数、字段和风控策略可能随时变化。
- 没有实现签名算法，也不应该去实现；只复用用户自己的登录态。
- 大量、高频采集可能触发风控，请保持默认的低频节奏。
- 账号零作品时无法识别账号目录。
