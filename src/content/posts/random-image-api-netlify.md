---
title: "随机图片 API（Netlify 版）"
published: 2026-10-10
updated: 2026-10-10
description: "基于 Netlify Functions、Scheduled Functions 和 Netlify Blobs 的无数据库随机图片/视频 API。支持 S3 兼容对象存储、每 10 分钟增量同步、横竖图自动识别与快照回退，适合不想自己维护服务器的场景。"
tags: [Netlify, Serverless, API, S3, 随机图片]
category: "默认分类"
slug: "random-image-api-netlify"
---

之前写的 `random-image-api` 是 PHP + 数据库的方案，功能齐全，但总归要自己维护一台服务器、配数据库和定时任务。如果手里没闲置机器，或者只是想挂个轻量的随机图接口，还是 serverless 省事。

所以又顺手撸了个 Netlify 版本：`random-image-api-netlify`。数据源同样是任意 S3 兼容对象存储（Cloudflare R2、AWS S3、MinIO、雨云对象存储等），只是把索引和运行环境搬到了 Netlify 上，省掉数据库运维。

> 需要 PHP + SQLite/MySQL/PostgreSQL + Docker / 1Panel 自建版本的话，可以看之前的 [CleverBSOD/random-image-api](https://github.com/CleverBSOD/random-image-api)。

## 整体思路

整个项目靠 **Netlify Functions + Scheduled Functions + Netlify Blobs** 撑起来，没有传统数据库：

```text
构建阶段 (netlify/build.mjs)
  └─ ListObjectsV2 + 读取前 256 KiB 识别方向 ─→ netlify/catalog.json (打包进 Function)

定时同步 (netlify/functions/sync-media.mjs，每 10 分钟)
  └─ 增量扫描桶 + 每轮最多补齐 24 张新图方向 ─→ Netlify Blobs (rainyun-media / catalog-v1)

请求处理 (netlify/functions/random.mjs)
  └─ GET /random ─→ 读取 Blobs 最新索引（失败则回退快照）─→ 返回 JSON / 文本 / 302 跳转
```

几个核心设计：

- **零数据库运维**：构建时先扫一遍桶，生成初始快照 `netlify/catalog.json` 打包进 Function；线上由 Scheduled Function 每 10 分钟增量同步一次，写入 Netlify Blobs（Store：`rainyun-media`，Key：`catalog-v1`）。
- **流量不走 Function**：接口只返回相对路径、直链 / 签名 URL，或者直接 302 跳转，图片和视频本身由对象存储或 CDN 传输。
- **复用历史方向**：并发读取图片前 256 KiB 解析宽高（横图 `landscape`、竖图 `portrait`、方图 `square`）。只要图片 ETag 没变且已经识别过，就不会重复下载头部数据。
- **安全回退**：列举对象失败时会保留上次成功的索引；就算 Netlify Blobs 临时不可用，请求也会自动回退到构建时的快照文件。

## 部署到 Netlify

1. 把仓库导入 Netlify，基础目录保持根目录，构建命令（`pnpm run build`）和发布目录（`public`）沿用 `netlify.toml` 里的默认配置就行。
2. **首次构建前**，去 `Project configuration -> Environment variables` 配好 `S3_*` 环境变量，记得同时勾选 **Builds** 和 **Functions** 两个作用域。
3. 触发部署。首次构建会拉取指定前缀下的对象生成初始索引。部署完成后验证这几个地址：
   - `/healthz`：静态健康检查是否正常
   - `/random?type=url`：索引和返回链接是否正常
   - `/random?type=img`：302 跳转和图片加载是否正常

排查状态可以直接看 `/random` 的响应头：

- `X-Index-Updated`：当前索引的更新时间（ISO 8601）
- `X-Index-Source`：`sync` 表示来自 Netlify Blobs 定时同步，`build` 表示回退到了构建快照

权限方面，构建和定时同步需要对象的 `ListBucket` 和图片 `GetObject` 权限。如果是公开桶且不需要生成临时签名链接，可以不填 `S3_ACCESS_KEY` 和 `S3_SECRET_KEY`。

## 环境变量

| 变量 | 必需 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `S3_ENDPOINT` | 是 | — | S3 API Endpoint（如 `https://<account-id>.r2.cloudflarestorage.com`），不要带路径。 |
| `S3_BUCKET` | 是 | — | Bucket 名称。 |
| `S3_REGION` | 否 | `us-east-1` | SigV4 Region（Cloudflare R2 通常设为 `auto`）。 |
| `S3_ACCESS_KEY` | 私有桶是 | — | 访问密钥 ID，需与 `S3_SECRET_KEY` 成对配置。 |
| `S3_SECRET_KEY` | 私有桶是 | — | 访问密钥 Secret，需与 `S3_ACCESS_KEY` 成对配置。 |
| `S3_SESSION_TOKEN` | 否 | — | 使用 STS 临时凭证时填写。 |
| `S3_ADDRESSING_STYLE` | 否 | `path` | `path`（`endpoint/bucket/key`）或 `virtual`（`bucket.endpoint/key`）。 |
| `S3_PREFIX` | 否 | — | 限定索引的对象前缀（如 `wallpapers`），建议设置以缩小扫描范围。 |
| `S3_PUBLIC_BASE_URL` | 否 | — | 公共桶或 CDN 基址（如 `https://img.example.com`）。留空时私有桶返回临时签名 URL。 |
| `S3_PRESIGN_TTL` | 否 | `3600` | 临时签名 URL 有效期（秒），范围 `1`–`604800`。 |
| `S3_LIST_MAX_PAGES` | 否 | `20` | 单次同步最多拉取的列表页数（每页 1000 对象），超限会中止构建/同步。 |
| `S3_REQUEST_TIMEOUT` | 否 | `15` | 单个 S3 请求超时时间（秒）。 |

## API 用法

- 随机接口：`GET /random`（或 `/random/`）
- 健康检查：`GET /healthz`
- 根路径默认行为：`GET /` -> `302 /random`

### 查询参数

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `content` | string | `image` | `image`、`video`，多选用逗号分隔（如 `image,video`）。 |
| `type` | string | `path` | `path` 返回相对路径；`url` 返回完整 CDN / 签名 URL；`img` 返回 302 跳转。 |
| `form` | string | `json` | `json`（`{"url": "..."}`）或 `text`（纯文本）；`type=img` 时忽略。 |
| `dir` | string | — | `S3_PREFIX` 下的相对子目录路径，禁止 `.` 和 `..`。 |
| `orientation` | string | — | `landscape`、`portrait`、`square` 或 `auto`。 |

关于方向匹配的几个细节：

- `orientation=auto` 会优先读 Client Hints（`Sec-CH-Viewport-Width` / `Height`），没有的话再根据 `User-Agent` 区分移动端/桌面端；实在找不到匹配方向就降级到任意方向。
- 手动指定 `landscape` / `portrait` / `square` 且没有对应图片时，会直接返回 `404`。
- 没识别出尺寸的图片以及视频，只参与无方向限制或 `orientation=auto` 的回退查询。

### 请求示例

```bash
# 获取完整 URL（纯文本）
curl 'https://your-site.netlify.app/random?type=url&form=text'

# 指定子目录与竖图（JSON）
curl 'https://your-site.netlify.app/random?dir=wallpaper&orientation=portrait'

# 直接 302 下载横图
curl -L 'https://your-site.netlify.app/random?type=img&orientation=landscape' -o random-image.jpg
```

直接放进 HTML 里用：

```html
<img src="https://your-site.netlify.app/random?type=img&orientation=auto" alt="随机背景">
```

## 本地开发与测试

环境要求 Node.js 22.14+ 和 pnpm（`pnpm@11.25.0`）。

```bash
# 安装依赖
pnpm install --frozen-lockfile

# 运行单元测试（内置 mock S3 与 Blobs，无需真实凭证）
pnpm test

# 导出 S3_* 环境变量后生成本地索引快照
pnpm run build

# 启动 Netlify 本地开发服务器（需安装 netlify-cli）
netlify dev
```

`netlify/catalog.json` 是构建产物，已经被 `.gitignore` 忽略，别误提交到仓库或者放进 `public/`。

项目地址：[CleverBSOD/random-image-api-netlify](https://github.com/CleverBSOD/random-image-api-netlify)