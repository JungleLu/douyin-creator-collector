# 抖音创作者中心作品采集器

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](https://nodejs.org/)
[![Playwright](https://img.shields.io/badge/playwright-%3E%3D1.49-2EAD33.svg)](https://playwright.dev/)
[![CI](https://github.com/JungleLu/douyin-creator-collector/actions/workflows/ci.yml/badge.svg)](https://github.com/JungleLu/douyin-creator-collector/actions/workflows/ci.yml)

[简体中文](README.md) | [English](README.en.md)

复用你已登录的浏览器会话，调用抖音创作者中心页面自己使用的 `work_list` 接口，导出全部作品及每篇作品的数据指标。结果同时输出 JSON 和 CSV，并按账号自动分目录。

> 仅用于采集你自己有权限查看的账号数据。本项目不绕过登录、不破解签名、不采集他人数据。抖音内部接口可能随时变化。

## 功能

- 拉取全部作品：已发布、私密、审核中、定时发布
- 基础指标：播放、点赞、评论、分享、收藏、转发
- 深度指标：完播率、5 秒完播率、2 秒跳出率、平均观看时长、涨粉/掉粉、主页访问等
- 游标翻页、自动去重、页间随机停顿
- 处理 19 位作品 ID，避免 JavaScript 数字精度丢失
- 按“昵称-抖音号”分目录，多账号互不覆盖
- 两种入口：Playwright（推荐）和 ego-browser（可选）
- CSV 带 UTF-8 BOM，可直接用 Excel 打开

## 环境要求

- Node.js 20 或更高版本
- Windows、macOS 或 Linux
- 本机安装 Chrome 或 Edge，或安装 Playwright 自带的 Chromium
- 一个可以正常登录抖音创作者中心的账号

## 快速开始

```bash
git clone https://github.com/JungleLu/douyin-creator-collector.git
cd douyin-creator-collector
npm install
```

如果本机没有 Chrome 或 Edge，再安装 Playwright 的 Chromium：

```bash
npx playwright install chromium
```

运行：

```bash
npm start
```

首次运行会打开浏览器窗口，请在窗口里扫码登录抖音创作者中心。登录状态保存在 `~/.douyin-creator-collector/profile`，之后运行不需要再次登录。

采集完成后输出到：

```text
output/<昵称>-<抖音号>/
```

## 使用示例

```bash
# 指定输出目录
npm start -- -o ./data

# 使用系统安装的 Chrome，不下载 Chromium
npm start -- --channel chrome

# 只拉前 2 页，适合快速检查
npm start -- --max-pages 2

# 已经登录过，可以无头运行
npm start -- --headless

# 不按账号分目录
npm start -- --flat-output
```

## 命令行参数

| 参数 | 说明 | 默认值 |
| --- | --- | --- |
| `-o, --output <目录>` | 输出目录 | `./output` |
| `--count <数量>` | 每页数量，服务端上限约 40 | `40` |
| `--max-pages <数量>` | 最多翻页数 | `50` |
| `--status <状态>` | `0` 表示全部作品，其他值按接口筛选 | `0` |
| `--profile <目录>` | 浏览器用户数据目录 | `~/.douyin-creator-collector/profile` |
| `--channel <名称>` | 使用已安装的 `chrome` 或 `msedge` | 自动尝试 |
| `--headless` | 无头模式，首次登录不要使用 | 关闭 |
| `--login-timeout <秒>` | 等待登录的时间，`0` 表示不等待 | `300` |
| `--no-keep-raw` | 不保存每页原始 JSON | 保存 |
| `--flat-output` | 不按账号建子目录 | 关闭 |
| `--keep-open` | 出错时保留浏览器窗口 | 关闭 |
| `-h, --help` | 显示帮助 | - |
| `-v, --version` | 显示版本 | - |

## 输出

默认按账号分子目录：

```text
output/<昵称>-<抖音号>/
├── works-latest.json
├── works-latest.csv
├── works-YYYYMMDD-HHmmss.json
├── works-YYYYMMDD-HHmmss.csv
└── raw/
    ├── page-001.json
    └── ...
```

- `works-latest.*`：最新一次采集结果
- `works-YYYYMMDD-HHmmss.*`：按时间归档的结果
- `raw/page-*.json`：每页原始响应，便于接口变化时排查，可用 `--no-keep-raw` 关闭

账号信息取自作品列表的 `author` 字段。如果账号一个作品都没有，无法识别账号，会写入 `account-unknown/`。

JSON 结构：

```json
{
  "meta": {
    "tool": "playwright",
    "collected_at": "2026-12-04 16:13:04",
    "api": "https://creator.douyin.com/janus/douyin/creator/pc/work_list",
    "account": {
      "nickname": "示例账号",
      "unique_id": "12345678901",
      "uid": "123456789012345"
    },
    "account_dir": "示例账号-12345678901",
    "total_reported": 143,
    "pages": 4,
    "works": 143,
    "published": 106,
    "scheduled": 6,
    "private": 31
  },
  "works": []
}
```

完整字段说明见 [docs/FIELDS.md](docs/FIELDS.md)。

## ego-browser 入口（可选）

如果你日常使用 [ego lite](https://ego.app/)，可以直接复用里面的登录态，不需要 Playwright。此入口仅在仓库内使用：

```powershell
.\run-collector.ps1
```

如果 PowerShell 执行策略拦截：

```powershell
powershell -ExecutionPolicy Bypass -File .\run-collector.ps1
```

CMD：

```bat
run-collector.cmd
```

直接调用时，把 `<repo>` 换成仓库的绝对路径：

```powershell
ego-browser nodejs -e "await import('file:///<repo>/collect.mjs')"
```

ego 版配置在 `config.json`：

```json
{
  "outputDir": "output",
  "count": 40,
  "maxPages": 50,
  "status": 0,
  "keepRaw": true,
  "accountSubdir": true
}
```

`outputDir` 相对于仓库目录解析；`accountSubdir` 设为 `false` 可关闭按账号分目录。

## 工作原理

1. Playwright 以持久化 profile 启动 Chromium/Chrome，打开 `creator.douyin.com`。
2. 在页面上下文里用 `fetch(..., { credentials: "include" })` 调用 `work_list` 接口，复用浏览器自己的登录 Cookie。
3. 用 `max_cursor` 和 `has_more` 翻页，页间随机等待 400–800ms。
4. 合并 `aweme_list` 元数据与 `items[].metrics` 指标，按作品 ID 对齐。
5. 写入按账号分开的 JSON/CSV。

更细的说明见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。

## 常见问题

**一直提示未登录 / `status_code=8`**

浏览器窗口里没有完成登录，或登录已过期。重新运行，在窗口里扫码登录。首次使用不要加 `--headless`。

**提示 `Executable doesn't exist`**

没有可用的 Chromium。运行 `npx playwright install chromium`，或安装 Chrome 后加 `--channel chrome`。

**输出到了 `account-unknown/`**

该账号没有作品，接口里没有作者信息，无法识别账号。确认登录的是有作品的账号即可。

**定时发布的作品指标是空的**

正常现象。定时作品会出现在列表里，但还没有 `items` 指标。

**接口突然失败**

这是创作者中心内部接口，抖音可能调整参数、字段或增加签名校验。先看 `raw/page-001.json` 的实际响应，再提 issue，注意不要粘贴 Cookie 或账号隐私数据。

## 隐私与合规

- 只用于采集你自己有权限查看的账号数据。
- 不导出、不上传 Cookie；登录态只保存在本机浏览器 profile 里。
- 输出文件包含账号昵称、作品标题和指标，属于个人数据，不要提交到公开仓库。`.gitignore` 已默认忽略 `output*/`。
- 请控制采集频率，默认页间停顿就是为了避免请求过于密集。
- 本项目与抖音官方无关。

## Claude Code skill

仓库自带一个 skill，安装到用户级 skills 目录后可以直接让 Claude 执行采集：

```bash
mkdir -p ~/.claude/skills
cp -r skills/douyin-creator-collector ~/.claude/skills/
```

Windows PowerShell：

```powershell
Copy-Item -Recurse .\skills\douyin-creator-collector "$HOME\.claude\skills\"
```

安装后可以直接说“采集我的抖音创作者中心作品”，Claude 会按 skill 里的步骤运行。

## 开发

```bash
npm install
npm run check
```

项目结构：

```text
bin/cli.mjs                 Playwright 命令行入口
src/core.mjs                翻页、字段映射、JSON/CSV 输出
src/playwright-driver.mjs   Playwright 持久化浏览器驱动
collect.mjs                 ego-browser 入口
skills/                     Claude Code skill
docs/                       架构与字段文档
```

欢迎提交 Issue 和 PR，详见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可证

[MIT](LICENSE)
