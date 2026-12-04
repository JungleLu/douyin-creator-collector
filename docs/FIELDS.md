# 字段说明

`works-latest.json` 的 `works[]` 和 `works-latest.csv` 使用同一套字段。CSV 共 36 列。

## 基础信息

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `aweme_id` | string | 作品 ID，19 位数字按字符串保存 |
| `title` | string | 作品标题，取 `item_title` 或描述首行 |
| `description` | string | 完整作品描述，可能包含换行和话题 |
| `publish_time` | string | 发布时间，上海时区，格式 `YYYY-MM-DD HH:mm:ss` |
| `create_time` | number | 发布时间戳（秒） |
| `is_scheduled` | boolean | 是否为定时发布 |
| `status` | string | `published` / `scheduled` / `private` / `reviewing` / `deleted` / `prohibited` / `unknown` |
| `status_value` | number \| null | 接口原始状态值 |
| `review_status` | number \| null | 审核状态原始值 |
| `is_private` | boolean | 是否私密 |
| `is_deleted` | boolean | 是否已删除 |
| `is_prohibited` | boolean | 是否被下架/禁止 |
| `is_reviewing` | boolean | 是否审核中 |
| `duration_seconds` | number \| null | 视频时长（秒），保留 3 位小数 |
| `share_url` | string | 作品分享链接 |
| `cover_url` | string | 封面图 URL |

## 互动指标

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `play_count` | number \| null | 播放量 |
| `like_count` | number \| null | 点赞数 |
| `comment_count` | number \| null | 评论数 |
| `share_count` | number \| null | 分享数 |
| `favorite_count` | number \| null | 收藏数 |
| `forward_count` | number \| null | 转发数 |

## 深度指标

这些字段来自 `items[].metrics`，定时发布或未产生数据的作品可能为 `null`。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `completion_rate` | number \| null | 完播率，通常为 0–1 的小数 |
| `completion_rate_5s` | number \| null | 5 秒完播率 |
| `bounce_rate_2s` | number \| null | 2 秒跳出率 |
| `avg_view_proportion` | number \| null | 平均观看比例 |
| `avg_view_second` | number \| null | 平均观看时长（秒） |
| `cover_show` | number \| null | 封面曝光/展示数据，含义以接口为准 |
| `subscribe_count` | number \| null | 新增关注数 |
| `unsubscribe_count` | number \| null | 取消关注数 |
| `homepage_visit_count` | number \| null | 主页访问数 |
| `fan_view_proportion` | number \| null | 粉丝观看占比 |
| `like_rate` | number \| null | 点赞率 |
| `comment_rate` | number \| null | 评论率 |
| `share_rate` | number \| null | 分享率 |
| `favorite_rate` | number \| null | 收藏率 |

## 原始对象

JSON 里额外保留两个原始对象，CSV 不输出：

| 字段 | 说明 |
| --- | --- |
| `metrics` | `items[].metrics` 原始内容，键名已做数字转换 |
| `statistics` | `aweme_list[].statistics` 原始内容，键名已做数字转换 |

接口新增字段时，可以先从这两个对象里找，再决定是否提升为正式字段。

## meta

| 字段 | 说明 |
| --- | --- |
| `tool` | `playwright` 或 `ego` |
| `collected_at` | 采集时间，上海时区 |
| `api` | 使用的接口地址 |
| `account` | `{ nickname, unique_id, uid }`，无法识别时为 `null` |
| `account_dir` | 账号输出子目录名，关闭分目录时为 `null` |
| `total_reported` | 接口报告的 `total` |
| `pages` | 实际翻页数 |
| `works` | 实际输出作品数 |
| `published` / `scheduled` / `private` | 各状态数量 |
| `raw_pages` | 原始响应文件路径列表 |

## 注意

- 指标是采集时刻的快照，会随时间变化。
- 接口字段含义可能调整，以 `raw/page-*.json` 的实际响应为准。
- 百分比字段是小数形式，例如 `0.069767` 表示约 6.98%。
