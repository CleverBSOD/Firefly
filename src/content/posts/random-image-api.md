---
title: "随机图片 API"
published: 2026-08-30
updated: 2026-09-08
description: "基于 PHP、S3 兼容对象存储和数据库索引的随机图片/视频 API。支持 R2、MinIO、目录筛选、横竖图自动匹配、CDN 直链与私有 Bucket 签名，附 Docker / 1Panel 部署和接口用法。"
tags: [PHP, API, S3, 随机图片]
category: "默认分类"
slug: "random-image-api"
---

之前也写过一个随机图片 API，但文件攒多了之后，维护起来越来越烦，干脆推倒重写了一套——就是现在的 `random-image-api`。

目标很简单：图片和视频扔进 S3 兼容的对象存储，对外提供一个 `/random` 接口，按条件随机吐出一条媒体文件。

## 架构思路

底层是 **PHP + S3 兼容对象存储 + 数据库索引**。媒体文件依然待在 S3、Cloudflare R2 或 MinIO 里，数据库只存路径和元信息；API 请求打过来时直接查库随机挑一条，返回路径、完整 URL，或者用 HTTP 302 跳到实际文件。

```text
S3 / R2 / MinIO
       │
       │ ListObjectsV2
       ▼
   sync.php
       │
       │ 建立索引
       ▼
 SQLite / MySQL / PostgreSQL
       │
       │ 随机查询
       ▼
   /random API
       │
       ▼
 CDN / S3
```

## 准备与配置

先把代码拉到服务器上，复制一份环境变量配置：

```bash
git clone https://github.com/CleverBSOD/random-image-api.git
cd random-image-api
cp .env.example .env
chmod 600 .env
```

然后按自己的对象存储改 `.env`。

### 配置 S3

核心的几个变量：

```dotenv
S3_ENDPOINT=https://s3.example.com
S3_BUCKET=images
S3_REGION=us-east-1
S3_ACCESS_KEY=
S3_SECRET_KEY=
```

用 Cloudflare R2 的话可以这样写：

```dotenv
S3_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
S3_BUCKET=images
S3_REGION=auto
S3_ADDRESSING_STYLE=virtual
```

MinIO 则是：

```dotenv
S3_ENDPOINT=https://minio.example.com
S3_BUCKET=images
S3_REGION=us-east-1
S3_ADDRESSING_STYLE=path
```

`path` 和 `virtual` 两种寻址方式都支持。只用公开 Bucket 可以不填 Access Key；私有 Bucket 则需要配置：

```dotenv
S3_ACCESS_KEY=your_access_key
S3_SECRET_KEY=your_secret_key
```

程序会在需要时生成 Presigned URL。

### 限制同步目录

如果 Bucket 里还混着别的东西，建议指定前缀：

```dotenv
S3_PREFIX=wallpapers
```

这样同步时只会处理 `wallpapers/` 下面的对象，比如：

```text
wallpapers/
├── anime/
├── nature/
└── game/
```

既能省点同步时间，也免得无关文件混进随机池。

### 首次同步

改完配置后跑一下：

```bash
php sync.php
```

脚本会调 `ListObjectsV2` 拉对象列表，区分图片和视频、识别图片是横图/竖图还是正方形，写入数据库，顺带清掉已经不存在的旧索引。完成后大概会输出这样一行：

```text
同步完成：索引 1234 个对象，移除 12 条过期记录。
```

识别方向时不会把整张图下载下来。目前的实现只读对象前 256 KiB 数据，再用 `getimagesizefromstring()` 判尺寸。

## Docker 部署

项目带了 Docker Compose 配置，懒得手动搭环境的话，直接塞进 1Panel 里管比较省事。编排里包含三个服务：`web` 提供 HTTP API，`sync` 负责对象存储同步，`init-db` 负责初始化数据库。媒体文件仍留在 S3 / R2 / MinIO，Docker 卷只存数据库索引。

在 1Panel 里按 `容器 -> 编排 -> 创建编排` 走一遍，选中项目目录里的 `docker-compose.yml` 就行。Web 服务默认绑定 `127.0.0.1:8080`，端口冲突了就改 `.env` 里的：

```dotenv
HTTP_PORT=8080
```

## 域名、HTTPS 和测试

在 1Panel 建个网站（例如 `random.example.com`），反向代理到 `http://127.0.0.1:8080`，再申请 HTTPS 证书。

先测健康检查：

```bash
curl https://random.example.com/healthz
```

正常返回就说明服务起来了，接着测一下随机接口：

```bash
curl 'https://random.example.com/random?type=url&form=text'
```

或者直接按横图拉一张下来：

```bash
curl -L \
  'https://random.example.com/random?type=img&orientation=landscape' \
  -o random-image.jpg
```

## API 用法

最基础的调用就是 `GET /random`，默认返回随机图片。

返回 JSON：

```bash
curl 'https://example.com/random'
```

```json
{
  "url": "/wallpaper/example.jpg"
}
```

返回纯文本路径：

```bash
curl 'https://example.com/random?form=text'
```

返回完整 URL 纯文本：

```bash
curl 'https://example.com/random?type=url&form=text'
```

直接丢进 `<img>` 标签里用：

```html
<img
  src="https://example.com/random?type=img"
  alt="随机图片"
>
```

## FAQ

### 为什么不直接每次扫 S3，非要接个数据库？

请求本身只是随机挑一个对象，每次都去扫一遍 Bucket 没必要。扫描挪给后台同步脚本，数据库里只存 `object_key`、`content`、`orientation` 和 `random_token`，接口查库就能做目录筛选、类型筛选、方向筛选和随机选取，不用实时碰对象存储。

### SQLite 够用吗？

够用，也是默认最省事的方案。后面真有迁移需求的话，项目也支持 MySQL 和 PostgreSQL。

### 图片流量会走 PHP 吗？

不会。PHP 只负责挑记录、拼 URL、返回结果或者发 302；真正的图片和视频由 S3、R2、MinIO 或 CDN 直接吐出去，不拖累 PHP 这边的带宽。

### 刚传的新图为什么没有马上出现？

因为索引不是实时同步的，要等同步脚本重新扫一遍入库。

### 私有 Bucket 怎么用？

配置好 `S3_ACCESS_KEY` 和 `S3_SECRET_KEY`。在没配公共 URL 的情况下，程序会自动生成临时的 Presigned URL。

### 支持哪些对象存储？

走的是 S3 兼容接口，AWS S3、Cloudflare R2、MinIO 和其他实现兼容 S3 API 的服务都能用。

### 怎么重新识别所有图片方向？

```bash
php sync.php --refresh-orientation
```

会强制重读图片头部数据，更新数据库里的方向索引。

### 为什么 `/random?orientation=portrait` 返回 404？

手动指定方向走的是严格匹配，当前目录下没有符合条件的图就会直接返回 `404`。不想报错的话用 `orientation=auto`，没有对应方向会自动降级到任意方向。

### 怎么只随机某个目录？

传 `dir` 参数就行，比如 `/random?dir=wallpaper`，子目录则是 `/random?dir=wallpaper/anime`。这个参数会被限制在 `S3_PREFIX` 范围内，同时禁止 `..` 路径穿越。

---

整体分工大概就这样：文件存对象存储，索引存数据库，`sync.php` 管同步，API 管随机和跳转，传输丢给 CDN 或 S3。项目地址：[CleverBSOD/random-image-api](https://github.com/CleverBSOD/random-image-api)。