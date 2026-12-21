/** 缓存条目 */
interface CacheEntry {
    response: Response
    expiresAt: number
}

/** 默认缓存时间（秒），与 app.ts 的 CACHE_MAX_AGE 默认值保持一致 */
const DEFAULT_MAX_AGE = 300

/** 内存缓存最多保留的条目数，避免长期运行后占用过多内存 */
const MAX_ENTRIES = 500

/**
 * 基于 Map 的内存 Cache，实现 Hono cache 中间件所需的最小接口。
 * 只支持字符串 key 与 GET 请求（与本项目场景一致）。
 */
class MemoryCache {

    private readonly store = new Map<string, CacheEntry>()

    async match(request: RequestInfo | URL): Promise<Response | undefined> {
        const key = this.toKey(request)
        const entry = this.store.get(key)
        if (!entry) {
            return undefined
        }
        if (entry.expiresAt <= Date.now()) {
            this.store.delete(key)
            return undefined
        }
        return entry.response.clone()
    }

    async put(request: RequestInfo | URL, response: Response): Promise<void> {
        const key = this.toKey(request)
        const maxAge = this.getMaxAge(response.headers.get('cache-control'))
        this.store.set(key, {
            response: response.clone(),
            expiresAt: Date.now() + maxAge * 1000,
        })
        // 超出上限时淘汰最早写入的条目
        if (this.store.size > MAX_ENTRIES) {
            const oldest = this.store.keys().next().value
            if (oldest) {
                this.store.delete(oldest)
            }
        }
    }

    private toKey(request: RequestInfo | URL): string {
        if (typeof request === 'string') {
            return request
        }
        if (request instanceof URL) {
            return request.href
        }
        return request.url
    }

    private getMaxAge(cacheControl: string | null): number {
        const match = cacheControl?.match(/max-age=(\d+)/i)
        return match ? Math.max(parseInt(match[1]), 0) : DEFAULT_MAX_AGE
    }

}

/** 与 CacheStorage 兼容的内存实现 */
class MemoryCacheStorage {

    private readonly stores = new Map<string, MemoryCache>()

    async open(name: string): Promise<Cache> {
        let cache = this.stores.get(name)
        if (!cache) {
            cache = new MemoryCache()
            this.stores.set(name, cache)
        }
        return cache as unknown as Cache
    }

}

/**
 * 在缺少 Web Cache API 的环境（Node.js / Vercel）注入内存缓存。
 * Cloudflare Workers 已原生支持 caches，不会重复注入。
 */
export function installCachePolyfill(): void {
    if (!globalThis.caches) {
        globalThis.caches = new MemoryCacheStorage() as unknown as CacheStorage
    }
}
