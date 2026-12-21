import { NodeConfig } from './helper'
import logger from '@/middlewares/logger'

/**
 * 官方实例列表的数据源文件。
 * instances.md 中的列表已迁移到该 Vue 组件的 instances 数组中。
 */
export const OFFICIAL_INSTANCES_URL = 'https://raw.githubusercontent.com/RSSNext/rsshub-docs/main/.vitepress/theme/components/InstanceList.vue'

/** 备源：jsdelivr CDN， GitHub raw 不可达时（如国内网络）使用 */
const OFFICIAL_INSTANCES_FALLBACK_URL = 'https://cdn.jsdelivr.net/gh/RSSNext/rsshub-docs@main/.vitepress/theme/components/InstanceList.vue'

/** 拉取超时时间（毫秒） */
const FETCH_TIMEOUT = 10000

/** 拉取失败后的缓存时间（秒），避免每次请求都重试 */
const FAILURE_CACHE_TTL = 60

/** 健康探测超时时间（毫秒） */
const PROBE_TIMEOUT = 5000

/** 健康探测并发数，限制对官方实例的压力 */
const PROBE_CONCURRENCY = 6

interface CachedResult {
    nodes: NodeConfig[]
    expiresAt: number
}

let cache: CachedResult | null = null
let inFlight: Promise<NodeConfig[]> | null = null

/**
 * 从 Vue 组件源码中解析 instances 数组里的 url 字段。
 * 只匹配 `url: '...'`，避免把 maintainerUrl 等字段误判为实例地址。
 */
export function parseOfficialInstances(source: string): NodeConfig[] {
    const block = source.match(/const\s+instances\s*=\s*\[([\s\S]*?)\]/)?.[1]
    if (!block) {
        return []
    }
    const urlRegex = /(?:^|[,{\s])url:\s*['"](https?:\/\/[^'"]+)['"]/g
    const seen = new Set<string>()
    const result: NodeConfig[] = []
    let match: RegExpExecArray | null
    while ((match = urlRegex.exec(block)) !== null) {
        const url = match[1].replace(/\/+$/, '')
        if (seen.has(url)) {
            continue
        }
        seen.add(url)
        result.push({ url, weight: 1 })
    }
    return result
}

async function fetchOne(url: string): Promise<NodeConfig[]> {
    const response = await fetch(url, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT),
        headers: { 'User-Agent': 'rsshub-never-die' },
    })
    if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
    }
    const nodes = parseOfficialInstances(await response.text())
    if (nodes.length === 0) {
        throw new Error('No instances parsed from source')
    }
    return nodes
}

/**
 * 探测单个节点的 /healthz，返回是否可用。
 * RSSHub 标准实例提供该端点（官方文档也用它显示在线状态）。
 */
async function probeNode(node: NodeConfig): Promise<boolean> {
    try {
        const url = new URL(node.url)
        url.pathname = `${url.pathname.replace(/\/$/, '')}/healthz`
        url.search = ''
        url.hash = ''
        const response = await fetch(url, {
            signal: AbortSignal.timeout(PROBE_TIMEOUT),
            headers: { 'User-Agent': 'rsshub-never-die' },
        })
        if (response.body) {
            await response.body.cancel().catch(() => undefined)
        }
        return response.ok
    } catch {
        return false
    }
}

/** 分批并发探测节点，只保留响应正常的实例 */
async function filterHealthyNodes(nodes: NodeConfig[]): Promise<NodeConfig[]> {
    const healthy: NodeConfig[] = []
    for (let i = 0; i < nodes.length; i += PROBE_CONCURRENCY) {
        const batch = nodes.slice(i, i + PROBE_CONCURRENCY)
        const results = await Promise.all(batch.map(async (node) => ({
            node,
            ok: await probeNode(node),
        })))
        for (const { node, ok } of results) {
            if (ok) {
                healthy.push(node)
            }
        }
    }
    return healthy
}

async function doFetch(probeHealth: boolean): Promise<NodeConfig[]> {
    let nodes: NodeConfig[]
    try {
        nodes = await fetchOne(OFFICIAL_INSTANCES_URL)
    } catch (error) {
        logger.error(error instanceof Error ? (error.message || String(error)) : String(error))
        nodes = await fetchOne(OFFICIAL_INSTANCES_FALLBACK_URL)
    }
    if (!probeHealth) {
        return nodes
    }
    const healthy = await filterHealthyNodes(nodes)
    logger.info(`Official instances: ${healthy.length}/${nodes.length} healthy`)
    return healthy
}

/**
 * 获取官方实例列表，带内存缓存与并发去重。
 * 可并发探测 /healthz 过滤失效节点；拉取失败时返回空数组并短暂缓存，
 * 由调用方回退到本地配置。
 */
export function fetchOfficialNodes(cacheTtlSeconds: number, probeHealth = true): Promise<NodeConfig[]> {
    const now = Date.now()
    if (cache && cache.expiresAt > now) {
        return Promise.resolve(cache.nodes)
    }
    if (inFlight) {
        return inFlight
    }
    inFlight = doFetch(probeHealth)
        .then((nodes) => {
            cache = {
                nodes,
                expiresAt: Date.now() + Math.max(cacheTtlSeconds, 1) * 1000,
            }
            return nodes
        })
        .catch((error) => {
            logger.error(error instanceof Error ? (error.stack || error.message) : String(error))
            cache = {
                nodes: [],
                expiresAt: Date.now() + FAILURE_CACHE_TTL * 1000,
            }
            return [] as NodeConfig[]
        })
        .finally(() => {
            inFlight = null
        })
    return inFlight
}
