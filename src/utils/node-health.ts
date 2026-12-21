import { NodeConfig } from './helper'

/**
 * 节点健康状态
 */
interface NodeHealthState {
    /** 连续失败次数 */
    failures: number
    /** 禁用截止时间（毫秒时间戳），0 表示未被禁用 */
    disabledUntil: number
}

/**
 * 节点健康状态表，按节点 URL 记录
 *
 * 这是进程内的被动健康状态：在 Node/Docker 单实例部署下跨请求生效；
 * 在 Vercel / Cloudflare Workers 等 serverless 环境下每个 isolate 独立维护，
 * 不跨实例共享，但无需依赖 KV / Redis 等额外基础设施。
 */
const nodeHealth = new Map<string, NodeHealthState>()

export interface NodeHealthOptions {
    /** 连续失败多少次后禁用节点 */
    failureThreshold: number
    /** 禁用时长（毫秒），到期后自动恢复 */
    cooldownMs: number
}

/**
 * 判断节点当前是否可用；冷却期结束时自动清除状态，让节点重新获得容错额度
 */
export function isNodeAvailable(url: string, now = Date.now()): boolean {
    const state = nodeHealth.get(url)
    if (!state || state.disabledUntil <= 0) {
        return true
    }
    if (state.disabledUntil > now) {
        return false
    }
    // 冷却期结束，重置状态，重新纳入节点池
    nodeHealth.delete(url)
    return true
}

/**
 * 过滤出当前可用的节点。
 * 若全部节点都被禁用，则回退到全量节点，避免节点池为空导致服务不可用。
 */
export function filterAvailableNodes(nodes: NodeConfig[], now = Date.now()): NodeConfig[] {
    const available = nodes.filter((node) => isNodeAvailable(node.url, now))
    return available.length > 0 ? available : nodes
}

/**
 * 节点请求成功：重置失败计数与禁用状态
 */
export function markNodeSuccess(url: string): void {
    nodeHealth.delete(url)
}

/**
 * 节点请求失败：累计失败次数，达到阈值后禁用一段时间
 */
export function markNodeFailure(url: string, options: NodeHealthOptions, now = Date.now()): void {
    const state = nodeHealth.get(url) ?? { failures: 0, disabledUntil: 0 }
    state.failures += 1
    if (state.failures >= options.failureThreshold) {
        state.disabledUntil = now + options.cooldownMs
    }
    nodeHealth.set(url, state)
}
