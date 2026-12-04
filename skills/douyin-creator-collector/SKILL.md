---
name: douyin-creator-collector
description: 导出抖音创作者中心的作品列表、播放/互动/完播等数据，输出按账号分开的 JSON/CSV。Use when the user wants to export their own Douyin creator works, refresh work analytics, or troubleshoot this collector.
---

# 抖音创作者中心作品采集

用已登录的浏览器会话调用创作者中心自己的 `work_list` 接口，导出作品和数据指标。只处理用户本人有权限查看的账号。

## 先确认

- 用户要采集的是**自己的**抖音创作者中心账号。
- 仓库已经克隆，并执行过 `npm install`。
- 首次运行需要有窗口的浏览器，让用户扫码登录。
- 不要向用户索要 Cookie、sessionid、passport 或 msToken。

如果当前目录不是项目根目录（没有 `package.json` 且 `name` 不是 `douyin-creator-collector`），先问用户仓库路径，或按 README 克隆。

## 运行

在项目根目录：

```bash
npm start
```

首次运行会打开浏览器窗口。提示用户扫码登录创作者中心；脚本会自动继续，默认最多等 300 秒。

已经登录过、需要无头运行时：

```bash
npm start -- --headless
```

常用参数：

```bash
npm start -- -o ./data                 # 指定输出目录
npm start -- --channel chrome          # 使用系统 Chrome
npm start -- --max-pages 2             # 只拉前两页
npm start -- --flat-output             # 不按账号分目录
```

等待登录时间不够时：

```bash
npm start -- --login-timeout 600
```

## 输出

```text
<输出目录>/<昵称>-<抖音号>/
├── works-latest.json
├── works-latest.csv
├── works-YYYYMMDD-HHmmss.json
├── works-YYYYMMDD-HHmmss.csv
└── raw/page-001.json
```

优先把 `works-latest.json` 或 CSV 的路径告诉用户，并说明账号目录名。字段含义见仓库的 `docs/FIELDS.md`。

## 常见问题

- **`status_code=8` 或提示未登录**：登录未完成或已过期。重新运行，并在窗口里扫码；首次不要用 `--headless`。
- **`Executable doesn't exist`**：运行 `npx playwright install chromium`，或安装 Chrome 后加 `--channel chrome`。
- **输出到 `account-unknown/`**：账号没有作品，接口里没有作者信息。
- **定时作品指标为空**：正常，定时发布还没有数据。
- **接口失败**：内部接口可能变化。先看 `raw/page-001.json`，不要把完整响应或 Cookie 发到公开 Issue。

## 安全边界

- 只采集用户本人或明确授权的账号。
- 不实现签名破解、不绕过登录、不做批量抓取。
- 不把 `output*/`、`raw/`、浏览器 profile 提交到 git。
- 展示日志前先去掉本机绝对路径和账号隐私信息。
