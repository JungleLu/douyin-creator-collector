# Douyin Creator Center Collector

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](https://nodejs.org/)
[![Playwright](https://img.shields.io/badge/playwright-%3E%3D1.49-2EAD33.svg)](https://playwright.dev/)

[简体中文](README.md) | English

A small tool that reuses your logged-in browser session to export the work list and analytics from Douyin Creator Center (`creator.douyin.com`) as JSON and CSV. Outputs are grouped into a folder per account.

> Use it only for accounts you own or are authorized to access. It does not bypass login, defeat signatures, or collect other people's data. The internal API may change without notice.

## Features

- Export published, private, under-review, and scheduled works
- Basic metrics: plays, likes, comments, shares, favorites, forwards
- Detailed metrics: completion rate, 5-second completion, 2-second bounce, average watch time, subscriptions, homepage visits, and more
- Cursor pagination with deduplication and randomized delays
- Preserves 19-digit work IDs (avoids JavaScript number precision loss)
- Per-account output directories
- Two entry points: Playwright (recommended) and ego-browser (optional)
- CSV files use a UTF-8 BOM so Excel opens them correctly

## Requirements

- Node.js 20+
- Windows, macOS, or Linux
- Chrome, Edge, or Playwright's bundled Chromium
- A Douyin account that can access Creator Center

## Quick start

```bash
git clone https://github.com/JungleLu/douyin-creator-collector.git
cd douyin-creator-collector
npm install
```

If you do not have Chrome or Edge installed:

```bash
npx playwright install chromium
```

Then run:

```bash
npm start
```

The first run opens a browser window. Scan the QR code to log in to Douyin Creator Center. The session is stored in `~/.douyin-creator-collector/profile`, so later runs skip the login step.

Output goes to:

```text
output/<nickname>-<douyin-id>/
```

## Usage examples

```bash
npm start -- -o ./data
npm start -- --channel chrome
npm start -- --max-pages 2
npm start -- --headless
npm start -- --flat-output
```

Run `npm start -- --help` for all options.

## Output

```text
output/<nickname>-<douyin-id>/
├── works-latest.json
├── works-latest.csv
├── works-YYYYMMDD-HHmmss.json
├── works-YYYYMMDD-HHmmss.csv
└── raw/
    └── page-001.json
```

Each work record includes metadata, status, basic statistics, and detailed analytics. See [docs/FIELDS.md](docs/FIELDS.md) for the full field list.

## Privacy and compliance

- Only collect data from accounts you own or are authorized to access.
- Cookies are never exported or uploaded; the login session stays in the local browser profile.
- Output files contain personal account data. Do not commit them to a public repository. `output*/` is ignored by default.
- Keep the request rate low. The built-in delays are intentional.
- This project is not affiliated with Douyin.

## Development

```bash
npm install
npm run check
```

See [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

[MIT](LICENSE)
