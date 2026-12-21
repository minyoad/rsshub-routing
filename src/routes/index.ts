import { Hono } from 'hono'
import { env } from 'hono/adapter'
import { StatusCode } from 'hono/utils/http-status'
import { HTTPException } from 'hono/http-exception'
import { Bindings } from '../types'
import { constantTimeEqual, createAuthCode, NodeConfig, parseNodeUrls, weightedRandomPick } from '@/utils/helper'
import { DEFAULT_MAX_RESPONSE_SIZE, proxyFetch, ProxyFetchOptions, ProxyFetchResult } from '@/utils/proxy-fetch'
import { filterAvailableNodes, markNodeFailure, markNodeSuccess, NodeHealthOptions } from '@/utils/node-health'
import { fetchOfficialNodes } from '@/utils/official-nodes'
import logger from '@/middlewares/logger'

// 官方实例，默认加入节点池
const DEFAULT_NODE: NodeConfig = { url: 'https://rsshub.app', weight: 1 }

// 浏览器可执行/可渲染的文档类型，透传到代理域后会造成 XSS，非首页一律拒绝
const BLOCKED_MEDIA_TYPES = new Set([
    'text/html',
    'application/xhtml+xml',
    'image/svg+xml',
])

// 透传内容的 CSP：禁止脚本执行，保留样式、图片等静态资源
const PROXY_CONTENT_SECURITY_POLICY = 'script-src \'none\'; object-src \'none\'; base-uri \'none\'; frame-ancestors \'none\''

/**
 * 取出 Content-Type 的媒体类型部分并归一化
 */
function getMediaType(contentType: string) {
    return (contentType.split(';')[0] ?? '').trim().toLowerCase()
}

const app = new Hono<{ Bindings: Bindings }>()

app.get('*', async (c) => {
    const { RSSHUB_NODE_URLS, AUTH_KEY, MODE = 'loadbalance' } = env(c)
    const MAX_NODE_NUM = Math.max(parseInt(env(c).MAX_NODE_NUM) || 6, 1) // 最大节点数
    const path = c.req.path
    const query = c.req.query()
    const { authKey, authCode, ...otherQuery } = query
    // 出站请求统一策略：超时中止、响应体上限、重定向校验
    const proxyOptions: ProxyFetchOptions = {
        signal: AbortSignal.timeout(parseInt(env(c).TIMEOUT) || 60000),
        maxBytes: parseInt(env(c).MAX_RESPONSE_SIZE) || DEFAULT_MAX_RESPONSE_SIZE,
        allowedRedirectHosts: (env(c).ALLOW_REDIRECT_HOSTS || '').split(','),
        allowPrivateRedirects: env(c).ALLOW_PRIVATE_REDIRECTS === 'true',
    }
    // 节点健康策略：连续失败达到阈值后临时禁用，冷却期结束后自动恢复
    const nodeHealthOptions: NodeHealthOptions = {
        failureThreshold: Math.max(parseInt(env(c).NODE_FAILURE_THRESHOLD) || 2, 1),
        cooldownMs: Math.max(parseInt(env(c).NODE_COOLDOWN_MS) || 300000, 1000),
    }
    if (AUTH_KEY) {
        if (!authKey && !authCode) {
            throw new HTTPException(403, { message: 'Auth key or auth code is required' })
        }
        if (authKey && !constantTimeEqual(authKey, AUTH_KEY)) { // 支持通过 authKey 验证
            throw new HTTPException(403, { message: 'Auth key is invalid' })
        }
        const code = createAuthCode(path, AUTH_KEY)
        if (authCode && !constantTimeEqual(authCode, code)) { // 支持通过 authCode 验证
            throw new HTTPException(403, { message: 'Auth code is invalid' })
        }
    }

    const parsedNodes = parseNodeUrls(RSSHUB_NODE_URLS)
    // 若用户未显式配置默认节点，则自动添加到节点池
    const hasDefaultNode = parsedNodes.some((n) => n.url === DEFAULT_NODE.url)
    const localNodes = hasDefaultNode ? parsedNodes : [DEFAULT_NODE, ...parsedNodes]

    // 自动从官方文档拉取公共实例，按 URL 去重后合并（本地配置优先）
    const autoUpdate = env(c).AUTO_UPDATE_NODES !== 'false'
    const cacheTtl = Math.max(parseInt(env(c).NODE_LIST_CACHE_TTL) || 3600, 1)
    const probeHealth = env(c).NODE_PROBE_HEALTH !== 'false'
    const officialNodes = autoUpdate ? await fetchOfficialNodes(cacheTtl, probeHealth) : []
    const seenUrls = new Set(localNodes.map((n) => n.url))
    const allNodes = [...localNodes]
    for (const node of officialNodes) {
        if (!seenUrls.has(node.url)) {
            seenUrls.add(node.url)
            allNodes.push(node)
        }
    }

    // 自动排除处于禁用期的节点；全部被禁用时回退到全量节点
    const availableNodes = filterAvailableNodes(allNodes)

    // 将 NodeConfig 转换为带路径和查询参数的完整 URL
    const makeUrl = (node: NodeConfig) => {
        try {
            const _url = new URL(node.url)
            _url.pathname = path
            _url.search = new URLSearchParams(otherQuery).toString()
            return _url.toString()
        } catch (error) {
            logger.error(`Invalid RSSHub node url: ${node.url}`)
            logger.error(error instanceof Error ? (error.stack || error.message) : String(error))
            return null
        }
    }

    // 非首页返回可执行文档类型时视为节点失败，避免代理成为第三方页面的容器
    const isFailedResponse = (contentType: string) => path !== '/' && BLOCKED_MEDIA_TYPES.has(getMediaType(contentType))

    // 统一回填上游响应，并附加 CSP 兜底，防止首页 HTML 或遗漏的可执行类型执行脚本
    const respondWithUpstream = (res: ProxyFetchResult) => {
        c.header('Content-Type', res.contentType)
        c.header('Content-Security-Policy', PROXY_CONTENT_SECURITY_POLICY)
        c.status(res.status as StatusCode)
        return c.body(res.body)
    }

    // 统一请求节点并反馈健康状态：成功重置、失败累计
    const fetchNode = async (node: NodeConfig, nodeUrl: string): Promise<ProxyFetchResult> => {
        try {
            const res = await proxyFetch(nodeUrl, proxyOptions)
            if (isFailedResponse(res.contentType)) {
                throw new HTTPException(500, { message: 'RSSHub node is failed' })
            }
            markNodeSuccess(node.url)
            return res
        } catch (error) {
            markNodeFailure(node.url, nodeHealthOptions)
            throw error
        }
    }

    // 节点池：按权重抽样，且总数不超过 MAX_NODE_NUM
    const poolNodes = weightedRandomPick(availableNodes, Math.min(availableNodes.length, MAX_NODE_NUM))

    if (MODE === 'loadbalance') {
        // 负载均衡模式：从可用节点中按权重随机选择一个节点
        const selectedNode = weightedRandomPick(availableNodes, 1)[0]
        if (!selectedNode) {
            throw new HTTPException(500, { message: 'No RSSHub nodes available' })
        }
        const nodeUrl = makeUrl(selectedNode)
        if (!nodeUrl) {
            throw new HTTPException(500, { message: 'No valid RSSHub nodes available' })
        }
        const res = await fetchNode(selectedNode, nodeUrl)
        return respondWithUpstream(res)
    }
    if (MODE === 'failover') {
        // 自动容灾：按权重随机顺序依次尝试节点（不放回）
        const orderedNodes = poolNodes
        for (const node of orderedNodes) {
            const nodeUrl = makeUrl(node)
            if (!nodeUrl) {
                continue
            }
            try {
                const res = await fetchNode(node, nodeUrl)
                return respondWithUpstream(res)
            } catch (error) {
                logger.error(error instanceof Error ? (error.stack || error.message) : String(error))
                // 忽略错误，继续请求下一个节点
                continue
            }
        }
        // 所有节点都失败
        throw new HTTPException(500, { message: 'All RSSHub nodes are failed' })
    }

    if (MODE === 'quickresponse') {
        // 快速响应：并发请求节点池中的所有节点，返回最快的成功响应
        if (poolNodes.length === 0) {
            throw new HTTPException(500, { message: 'No RSSHub nodes available' })
        }
        // 每个请求独立反馈健康状态，失败节点会被临时排除，不依赖 Promise.any 的结果
        const res = await Promise.any(poolNodes.map(async (node) => {
            const nodeUrl = makeUrl(node)
            if (!nodeUrl) {
                throw new Error('Invalid RSSHub node url')
            }
            return fetchNode(node, nodeUrl)
        }))
        return respondWithUpstream(res)
    }
    // 未指定模式
    throw new HTTPException(500, { message: 'Invalid mode' })
})

export default app
