# 贡献指南

感谢你愿意改进这个项目。提交前请先读一遍下面的约定。

## 可以贡献什么

- 修复 bug、改进错误提示
- 补充文档、字段说明和示例
- 适配接口字段变化
- 改进跨平台兼容性
- 新增经过讨论的实用功能

不接受的方向：

- 绕过登录、破解签名、规避风控
- 批量采集他人账号或做大规模抓取
- 提交真实账号的 Cookie、profile、作品数据或原始响应

## 开发环境

- Node.js 20+
- npm
- Windows、macOS 或 Linux
- 一个你可以合法登录的抖音创作者中心账号，用于手动测试

```bash
git clone https://github.com/JungleLu/douyin-creator-collector.git
cd douyin-creator-collector
npm install
npm run check
```

需要真实采集时：

```bash
npm start
```

## 代码约定

- 使用 ESM 和原生 `node:` 模块，不引入不必要的依赖。
- 核心逻辑放在 `src/core.mjs`，浏览器差异放在 driver 里。
- 不要硬编码本机路径、账号信息或密钥。
- 新增配置项要有默认值，并在 README 和 `--help` 里说明。
- 保持现有的低频请求节奏，不要去掉页间等待。
- 面向用户的报错尽量说明“发生了什么”和“下一步怎么做”。

## 提交 PR

1. Fork 仓库并从 `main` 建分支。
2. 修改代码或文档。
3. 运行：

   ```bash
   npm run check
   ```

4. 如果改动涉及采集流程，用你自己的账号手动跑一次，确认 JSON/CSV 正常。
5. 确认 `git status` 里没有 `output*/`、`node_modules/`、`raw/`、Cookie、profile 或真实账号数据。
6. 提交 PR，说明改动内容、测试方式和可能的影响。

提交信息建议使用 Conventional Commits，例如：

```text
feat: add per-account output directories
fix: handle async page URL in ego driver
docs: add field reference
```

## 报告问题

提交 Issue 时请提供：

- 操作系统和 Node.js 版本
- 运行命令（去掉本机绝对路径）
- 错误信息
- 脱敏后的接口响应片段

不要粘贴：

- Cookie、`sessionid`、`passport`、`msToken` 等登录凭证
- 完整原始响应
- 账号昵称、抖音号、uid
- 含个人信息的截图

## 安全问题

请不要用公开 Issue 报告安全问题，按 [SECURITY.md](SECURITY.md) 的流程私下联系维护者。
