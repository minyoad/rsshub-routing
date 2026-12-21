export type Bindings = {
    NODE_ENV: string
    PORT: string
    LOGFILES: string
    LOG_LEVEL: string
    TIMEOUT: string
    MAX_BODY_SIZE: string
    RSSHUB_NODE_URLS: string
    CACHE_MAX_AGE: string
    AUTH_KEY: string
    // 响应体大小上限（字节），默认 10MB
    MAX_RESPONSE_SIZE: string
    // 允许跨 host 重定向的目标，英文逗号分隔
    ALLOW_REDIRECT_HOSTS: string
    // 是否允许跨 host 重定向到回环/内网地址，true/false
    ALLOW_PRIVATE_REDIRECTS: string
    // 运行模式：负载均衡/自动容灾/快速响应
    MODE: 'loadbalance' | 'failover' | 'quickresponse'
    MAX_NODE_NUM: string
    // 节点连续失败多少次后被临时禁用，默认 2
    NODE_FAILURE_THRESHOLD: string
    // 节点禁用时长（毫秒），到期后自动恢复，默认 300000（5 分钟）
    NODE_COOLDOWN_MS: string
    // 是否自动从官方文档拉取公共实例，默认 true（仅 false 时关闭）
    AUTO_UPDATE_NODES: string
    // 官方实例列表缓存时间（秒），默认 3600
    NODE_LIST_CACHE_TTL: string
    // 是否探测官方实例的 /healthz 以过滤失效节点，默认 true（仅 false 时关闭）
    NODE_PROBE_HEALTH: string
}
