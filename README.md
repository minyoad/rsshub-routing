<h1 align="center">rsshub-never-die </h1>
<p>
  <img alt="Version" src="https://img.shields.io/github/package-json/v/minyoad/rsshub-routing.svg" />
  <a href="https://hub.docker.com/r/minyoad/rsshub-routing" target="_blank">
    <img alt="Docker Pulls" src="https://img.shields.io/docker/pulls/minyoad/rsshub-routing">
  </a>
  <a href="../../actions/workflows/docker.yml" target="_blank">
    <img alt="GitHub Workflow Status" src="../../actions/workflows/docker.yml/badge.svg">
  </a>
  <img src="https://img.shields.io/badge/node-%3E%3D22.23.4-blue.svg" />
  <a href="https://github.com/minyoad/rsshub-routing#readme" target="_blank">
    <img alt="Documentation" src="https://img.shields.io/badge/documentation-yes-brightgreen.svg" />
  </a>
  <a href="https://github.com/minyoad/rsshub-routing/graphs/commit-activity" target="_blank">
    <img alt="Maintenance" src="https://img.shields.io/badge/Maintained%3F-yes-green.svg" />
  </a>
  <a href="https://github.com/minyoad/rsshub-routing/blob/master/LICENSE" target="_blank">
    <img alt="License: MIT" src="https://img.shields.io/github/license/minyoad/rsshub-routing?color=yellow" />
  </a>
</p>


> 一个基于 hono 的 RSSHub 代理服务。支持自动负载均衡、自动容错和反向代理 RSSHub 实例，支持 Node.js/Docker/Vercel/Cloudflare Workers 等方式部署。
> 
> 项目名称来自《Legends Never Die》

## 🏠 主页

[https://github.com/minyoad/rsshub-routing#readme](https://github.com/minyoad/rsshub-routing#readme)


## 📦 依赖要求


- node >=22.23.4

## 🚀 部署

> 你可以在这里找到[更多公共实例](https://docs.rsshub.app/zh/guide/instances#公共实例)

### Cloudflare Workers 部署

#### 一键部署

点击下方按钮一键部署到 Cloudflare Workers

[![Deploy to Cloudflare Workers](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/minyoad/rsshub-routing)

#### 手动部署

1. 修改 `wrangler.toml` 配置文件。

```toml
name = "rsshub-never-die"
main = "dist/app.mjs"
minify = true
compatibility_date = "2024-10-20"
compatibility_flags = ["nodejs_compat"]

[vars]
# 超时时间(ms)
TIMEOUT = 60000
# 最大请求体大小(字节)，默认 64KB
# 服务只代理 GET 请求，无需放宽该值
MAX_BODY_SIZE = 65536
# 响应体大小上限(字节)，默认 10MB
MAX_RESPONSE_SIZE = 10485760
# 允许跨 host 重定向的目标，英文逗号分隔，默认只允许跳转到同源地址
ALLOW_REDIRECT_HOSTS = ''
# 是否允许跨 host 重定向到回环/内网地址，默认 false（同源不受限制）
ALLOW_PRIVATE_REDIRECTS = 'false'
# 缓存时间(秒)
CACHE_MAX_AGE = 300
# RSSHub 实例 的 URL 地址，使用英文逗号分隔。
# 官方实例 https://rsshub.app 不用列出，默认添加。
# 每个实例可以通过竖线(|)分隔的参数进行配置：
#   |weight=N  - 设置权重（默认为 1，数字越大被选中的概率越高）
#   旧版 |priority / |backup 标记会被忽略，仅用于兼容历史配置
RSSHUB_NODE_URLS = 'https://rsshub.rssforever.com, https://hub.slarker.me, https://rsshub.pseudoyu.com, https://rsshub.ktachibana.party, https://rsshub.woodland.cafe, https://rss.owo.nz, https://yangzhi.app, https://rsshub.henry.wang, https://rss.peachyjoy.top, https://rsshub.speednet.icu'
# 最大实例节点数，默认为 6
MAX_NODE_NUM=6
# 访问码，注意和 RSSHub 的 ACCESS_KEY 不是同一个。
# 留空则不做限制
# 公网部署必须设置，否则任何人都可以借用本服务访问节点池
# 启用后，请在 url 中提供 authKey 参数，或提供 authCode 参数。
# authCode 的计算方式为 HMAC-SHA256(path, AUTH_KEY) 的十六进制字符串。
# authCode 不会过期，泄露后请及时更换 AUTH_KEY。
# 访问码会出现在请求 URL 中，请使用足够随机的值；服务日志不会记录查询串，
# 但反向代理、浏览器历史与 CDN 仍可能记录完整 URL。
AUTH_KEY=''
# 运行模式，有三种模式，负载均衡、自动容灾、快速响应模式
# 三种模式在非首页收到 HTML/XHTML/SVG 等可执行文档类型时都会视为节点失败，不会透传给客户端。
# 默认为负载均衡模式
# 可选值：loadbalance, failover, quickresponse
MODE = 'loadbalance'

```

2. 构建并部署到 `Cloudflare Workers`

```sh
npm run build && npm run deploy:wrangler
```

### Vercel 部署

点击下方按钮一键部署到 Vercel。

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FCaoMeiYouRen%2Frsshub-never-die.git)

### Docker 镜像

支持两种注册表：

- Docker Hub: [`minyoad/rsshub-routing`](https://hub.docker.com/r/minyoad/rsshub-routing)
- GitHub: [`ghcr.io/minyoad/rsshub-routing`](https://github.com/minyoad/rsshub-routing/pkgs/container/rsshub-routing)

支持以下架构：

- `linux/amd64`
- `linux/arm64`

有以下几种 tags：

| Tag            | 描述     | 举例          |
| :------------- | :------- | :------------ |
| `latest`       | 最新     | `latest`      |
| `{YYYY-MM-DD}` | 特定日期 | `2024-06-07`  |
| `{sha-hash}`   | 特定提交 | `sha-0891338` |
| `{version}`    | 特定版本 | `1.2.3`       |

### Docker Compose 部署

下载 [docker-compose.yml](https://github.com/minyoad/rsshub-routing/blob/master/docker-compose.yml)

```sh
wget https://raw.githubusercontent.com/minyoad/rsshub-routing/refs/heads/master/docker-compose.yml
```

检查有无需要修改的配置

```sh
vim docker-compose.yml  # 也可以是你喜欢的编辑器
```
> 在 `docker-compose.yml` 文件中修改 `RSSHUB_NODE_URLS` 字段即可修改 RSSHub 实例地址。

启动

```sh
docker-compose up -d
```

在浏览器中打开 `http://{Server IP}:3000` 即可查看结果

### Node.js 部署

确保本地已安装 Node.js 和 pnpm。

```sh
# 下载源码
git clone https://github.com/minyoad/rsshub-routing.git  --depth=1
cd rsshub-never-die
# 复制本地配置（不要直接提交 .env）
cp .env.example .env
# 安装依赖
pnpm i --frozen-lockfile
# 构建项目
pnpm build
# 启动项目
pnpm start
```

在浏览器中打开 `http://{Server IP}:3000` 即可查看结果。

> 修改本地 `.env`（由 `.env.example` 复制而来）中的 `RSSHUB_NODE_URLS` 字段即可修改 RSSHub 实例地址。`.env` 已加入 `.gitignore`，请勿提交。

### 安全部署建议

- 公网部署**必须**设置 `AUTH_KEY`，否则任何人都可以借用本服务访问节点池。
- 建议在反向代理或 WAF 层增加速率限制，避免代理被用于放大流量。
- 非首页的 HTML/XHTML/SVG 等可执行文档类型会被拒绝，透传内容还会附加禁止脚本执行的 CSP。
- `ALLOW_REDIRECT_HOSTS` 只填写自有域名；`ALLOW_PRIVATE_REDIRECTS` 仅在确有内网节点时开启。
- Docker 镜像默认以非 root 用户运行，构建时不要把 `.env` 带入镜像。

## 👨‍💻 使用

直接将原本的 `rsshub.app` 域名替换为部署的域名即可。

例如：

如果基础路径为 `https://example.vercel.app`，则原本

 `https://rsshub.app/github/activity/CaoMeiYouRen` 

路由的地址就是

`https://example.vercel.app/github/activity/CaoMeiYouRen`

### 配置项

```ini
# 运行端口
PORT=3000

# 超时时间(ms)
# 如果在 vercel 中运行，则还要修改 vercel.json 中的 maxDuration 字段(单位：秒)
TIMEOUT=60000

NODEJS_HELPERS=0
# 是否写入日志到文件
LOGFILES=false

# 日志级别
# LOG_LEVEL=http

# 最大请求体大小(字节)，默认 64KB
# 服务只代理 GET 请求，无需放宽该值
# MAX_BODY_SIZE=65536

# 响应体大小上限(字节)，默认 10MB
# 超过上限的上游响应会被中断，避免被无限流打爆内存
# MAX_RESPONSE_SIZE=10485760

# 允许跨 host 重定向的目标，英文逗号分隔，默认只允许跳转到同源地址
# ALLOW_REDIRECT_HOSTS=''

# 是否允许跨 host 重定向到回环/内网地址，默认 false（同源不受限制）
# 开启后，被控节点可以借代理访问内网，仅在确有内网节点时使用
# ALLOW_PRIVATE_REDIRECTS=false

# RSSHub 实例 的 URL 地址，使用英文逗号分隔。
# 官方实例 https://rsshub.app 不用列出，默认添加。
# 每个实例可以通过竖线(|)分隔的参数进行配置：
#   |weight=N  - 设置权重（默认为 1，数字越大被选中的概率越高）
#   旧版 |priority / |backup 标记会被忽略，仅用于兼容历史配置
# 示例：
# RSSHUB_NODE_URLS='https://rsshub.rssforever.com|weight=2, https://hub.slarker.me|weight=3, https://rsshub.pseudoyu.com'
RSSHUB_NODE_URLS='https://rsshub.rssforever.com, https://hub.slarker.me, https://rsshub.pseudoyu.com, https://rsshub.ktachibana.party, https://rsshub.woodland.cafe, https://rss.owo.nz, https://yangzhi.app, https://rsshub.henry.wang, https://rss.peachyjoy.top, https://rsshub.speednet.icu'

# 最大实例节点数，默认为 6
# Cloudflare Workers 平台限制 fetch 一次最多并发 6 个，总计 50 个子请求。所以快速响应模式下最多 6 个节点，其他模式最多 50 个节点。
# 其他平台没有限制，以实际情况为准。
MAX_NODE_NUM=6

# 节点健康策略：节点连续失败达到阈值后会被临时排除，冷却期结束后自动恢复。
# 连续失败次数阈值，默认 2
# NODE_FAILURE_THRESHOLD=2
# 禁用时长(毫秒)，默认 300000（5 分钟）
# NODE_COOLDOWN_MS=300000

# 是否自动从 RSSHub 官方文档拉取公共实例并合并到节点池，默认 true
# 数据源：https://github.com/RSSNext/rsshub-docs 的 InstanceList.vue
# 拉取失败时自动回退到 RSSHUB_NODE_URLS 中配置的节点
# 本地配置的节点优先，按 URL 去重
# AUTO_UPDATE_NODES=true
# 官方实例列表缓存时间(秒)，默认 3600（1 小时）
# NODE_LIST_CACHE_TTL=3600
# 是否并发探测官方实例的 /healthz，只保留响应正常的节点，默认 true
# 探测失败的节点会被直接过滤，不进入节点池
# 若网络环境导致大量误判，可设为 false 关闭探测
# NODE_PROBE_HEALTH=true

# 缓存时间(秒)
CACHE_MAX_AGE=300

# 访问码，注意和 RSSHub 的 ACCESS_KEY 不是同一个。
# 留空则不做限制
# 公网部署必须设置，否则任何人都可以借用本服务访问节点池
# 启用后，请在 url 中提供 authKey 参数，或提供 authCode 参数。
# authCode 的计算方式为 HMAC-SHA256(path, AUTH_KEY) 的十六进制字符串。
# authCode 不会过期，泄露后请及时更换 AUTH_KEY。
# 访问码会出现在请求 URL 中，请使用足够随机的值；服务日志不会记录查询串，
# 但反向代理、浏览器历史与 CDN 仍可能记录完整 URL。
AUTH_KEY=''

# 运行模式，有三种模式，负载均衡、自动容灾、快速响应模式
# 负载均衡：按权重随机选择一个 RSSHub 实例进行请求。
# 自动容灾：先按权重随机顺序（不放回）选择最多 MAX_NODE_NUM 个节点，依次尝试直到成功。
# 在自动容灾模式下，由于重新请求需要时间，会增加整体的请求时间。
# 快速响应：按权重随机选择多个 RSSHub 实例并发请求，并返回最快的成功响应。如果全部失败，则返回错误。
# 快速响应模式下，会增加背后实例的负载。
# 三种模式在非首页收到 HTML/XHTML/SVG 等可执行文档类型时都会视为节点失败，不会透传给客户端。
# 默认为负载均衡模式
# 可选值：loadbalance, failover, quickresponse
MODE = 'loadbalance'
```

### 自动排除不可访问节点

服务会记录每个节点的健康状态：请求失败（网络错误、超时、非 2xx 响应，或非首页返回 HTML/XHTML/SVG 等可执行文档类型）时累计连续失败次数，达到 `NODE_FAILURE_THRESHOLD`（默认 2 次）后，该节点会被临时排除出节点池，不再参与后续请求；经过 `NODE_COOLDOWN_MS`（默认 5 分钟）冷却期后自动恢复。请求成功会立即重置该节点的失败计数。

若所有节点都被临时排除，服务会回退到全量节点继续尝试，避免节点池为空导致服务不可用。

> 该状态为进程内维护：在 Node/Docker 单实例部署下跨请求生效；在 Vercel / Cloudflare Workers 等 serverless 环境下每个实例独立维护，不跨实例共享。

### 自动更新公共实例

服务默认会从 [RSSHub 官方文档](https://github.com/RSSNext/rsshub-docs) 的 `InstanceList.vue` 拉取公共实例列表，自动合并到节点池，无需手动维护 `RSSHUB_NODE_URLS`。

- 本地配置的节点优先，按 URL 去重，避免重复请求。
- 拉取后会并发探测每个实例的 `/healthz`（RSSHub 标准健康检查端点，官方文档也用它显示在线状态），只保留响应正常的节点，**失效节点在加入节点池前就被过滤掉**，不会浪费失败请求。探测结果随列表一起缓存。
- 列表缓存 `NODE_LIST_CACHE_TTL`（默认 1 小时），避免每次请求都访问 GitHub。
- 拉取失败（网络错误、超时、文件结构变化）时自动回退到 `RSSHUB_NODE_URLS` 中的静态节点，不影响服务可用性。
- 设置 `NODE_PROBE_HEALTH=false` 可关闭健康探测；设置 `AUTO_UPDATE_NODES=false` 可完全关闭自动更新，仅使用静态配置。
- 若你的网络环境探测官方实例大量超时造成误判，可关闭探测，改由下方的「自动排除不可访问节点」机制在实际请求失败后再临时排除。

> 官方文档的 `instances.md` 已改版，实例列表实际存放在 `.vitepress/theme/components/InstanceList.vue` 的 `instances` 数组中，因此本功能直接读取该文件。

## 📚FAQ

### 1. 在什么情况下应该使用本项目？

**适用情况：**

- **负载均衡：** 有多个 RSSHub 实例节点，需要将请求随机转发到某个实例时。使用 **负载均衡** 模式即可实现该需求。
- **自动容灾：** 有多个 RSSHub 实例节点，希望在某个节点失效时自动将请求转发到下一个实例。使用 **自动容灾** 模式即可实现该需求。
- **快速响应：** 有多个 RSSHub 实例节点，希望并发请求，并返回最快成功的那个。使用 **快速响应** 模式即可实现该需求。在 **快速响应** 模式下，本项目会按权重随机挑选最多 `MAX_NODE_NUM` 个节点并发请求，并返回最快 **成功** 的那个响应。即便有部分实例失效，也可以从其他正常实例返回结果。
- **不需要配置项的路由：** 对于所有不需要配置项的路由，均可以正常访问。
- **反向代理：** 由于一些原因，你可能无法访问部分 RSSHub 实例，通过本项目作为代理，你可以正常访问到有效的 RSSHub 实例（需要准备一个有效的域名）。

### 2. 在什么情况下本项目不适用？

**不适用情况：**

- **需要配置项的路由：** 对于部分需要配置项才能正常工作的路由，由于公共实例并未提供相关配置，故这些路由均无法正常工作。

## 🛠️ 开发

```sh
pnpm run dev
```

## 🔧 编译

```sh
pnpm run build
```

## 🔍 Lint

```sh
pnpm run lint
```

## 💾 Commit

```sh
pnpm run commit
```


## 👤 作者


**CaoMeiYouRen**

* Website: [https://blog.cmyr.ltd/](https://blog.cmyr.ltd/)

* GitHub: [@CaoMeiYouRen](https://github.com/CaoMeiYouRen)


## 🤝 贡献

欢迎 贡献、提问或提出新功能！<br />如有问题请查看 [issues page](https://github.com/minyoad/rsshub-routing/issues). <br/>贡献或提出新功能可以查看[contributing guide](https://github.com/minyoad/rsshub-routing/blob/master/CONTRIBUTING.md).

## 💰 支持

如果觉得这个项目有用的话请给一颗⭐️，非常感谢。

如需商业版支持、定制开发或赞助等，请通过 [爱发电](https://afdian.com/a/CaoMeiYouRen) 联系（可直接下单）。

<a href="https://afdian.com/@CaoMeiYouRen">
  <img src="https://oss.cmyr.dev/images/202306192324870.png" width="312px" height="78px" alt="在爱发电支持我">
</a>

## 🌟 Star History

[![Star History Chart](https://api.star-history.com/svg?repos=minyoad/rsshub-routing&type=Date)](https://star-history.com/#minyoad/rsshub-routing&Date)

## 📝 License

Copyright © 2024 [CaoMeiYouRen](https://github.com/CaoMeiYouRen).<br />
This project is [MIT](https://github.com/minyoad/rsshub-routing/blob/master/LICENSE) licensed.

***
_This README was generated with ❤️ by [cmyr-template-cli](https://github.com/CaoMeiYouRen/cmyr-template-cli)_
