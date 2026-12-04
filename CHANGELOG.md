# Changelog

本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 和 [语义化版本](https://semver.org/lang/zh-CN/)。

## [0.2.0] - 2026-12-04

### Added

- 按账号自动分目录：`<输出目录>/<昵称>-<抖音号>/`
- `--flat-output` 参数和 `accountSubdir` 配置，可关闭分目录
- JSON `meta` 增加 `account`、`account_dir`
- Playwright 入口、共享采集核心和 ego-browser 适配层
- 架构文档、字段文档、贡献指南、安全策略、行为准则
- Claude Code skill
- GitHub Actions 语法检查

### Changed

- `config.json` 的 `outputDir` 改为相对仓库目录
- 默认输出按账号隔离，避免多账号互相覆盖
- 运行环境要求调整为 Node.js 20+（Playwright 当前版本要求）

### Fixed

- ego 版 `page.url()` 为异步方法时导致的登录等待死循环

## [0.1.0] - 2026-12-04

### Added

- 初始版本
- 复用已登录浏览器会话采集创作者中心作品列表
- 游标翻页、19 位 ID 精度处理、JSON/CSV 输出
- ego-browser 入口
