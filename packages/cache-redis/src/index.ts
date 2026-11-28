import Redis from 'ioredis'
import type { WarpCacheAdapter } from '@joai/warps'

const BIGINT_PREFIX = '$bigint:'
const DEFAULT_SCAN_COUNT = 500
const DELETE_BATCH_SIZE = 100

type RedisLike = {
  get(key: string): Promise<string | null>
  set(key: string, value: string, ...args: any[]): Promise<unknown>
  del(...keys: string[]): Promise<unknown>
  scan(cursor: string, ...args: any[]): Promise<[string, string[]]>
}

const valueReplacer = (_key: string, value: unknown): unknown => {
  if (typeof value === 'bigint') return BIGINT_PREFIX + value.toString()
  return value
}

const valueReviver = (_key: string, value: unknown): unknown => {
  if (typeof value === 'string' && value.startsWith(BIGINT_PREFIX)) {
    return BigInt(value.slice(BIGINT_PREFIX.length))
  }
  return value
}

export type RedisCacheAdapterOptions = {
  url?: string
  redis?: RedisLike
  keyPrefix: string
  scanCount?: number
}

class RedisCacheAdapter implements WarpCacheAdapter {
  private readonly redis: RedisLike
  private readonly keyPrefix: string
  private readonly scanCount: number

  constructor(options: RedisCacheAdapterOptions) {
    this.keyPrefix = normalizeKeyPrefix(options.keyPrefix)
    this.scanCount = Math.max(1, options.scanCount ?? DEFAULT_SCAN_COUNT)

    if (options.redis) {
      this.redis = options.redis
      return
    }

    if (!options.url) {
      throw new Error('Redis cache requires either redis client or url')
    }

    const client = new Redis(options.url, {
      connectionName: 'warps-cache',
      maxRetriesPerRequest: 2,
    })
    client.on('error', (error: Error) => console.error('RedisCacheAdapter:', error.message))
    this.redis = client
  }

  async get<T>(key: string): Promise<T | null> {
    const raw = await this.redis.get(this.getRemoteKey(assertCacheKey(key)))
    if (raw == null) return null

    try {
      return JSON.parse(raw, valueReviver) as T
    } catch {
      throw new Error(`Failed to deserialize cache entry for key "${key}"`)
    }
  }

  async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    const normalizedKey = this.getRemoteKey(assertCacheKey(key))
    const serialized = JSON.stringify(value, valueReplacer)
    if (ttlSeconds && ttlSeconds > 0) {
      await this.redis.set(normalizedKey, serialized, 'EX', ttlSeconds)
      return
    }
    await this.redis.set(normalizedKey, serialized)
  }

  async delete(key: string): Promise<void> {
    await this.redis.del(this.getRemoteKey(assertCacheKey(key)))
  }

  async keys(pattern = '*'): Promise<string[]> {
    const remoteKeys = await this.listRemoteKeys(assertCachePattern(pattern))
    return Array.from(new Set(remoteKeys.map((key) => this.toLocalKey(key)))).sort()
  }

  async clear(): Promise<void> {
    const keys = await this.listRemoteKeys('*')
    for (let index = 0; index < keys.length; index += DELETE_BATCH_SIZE) {
      const batch = keys.slice(index, index + DELETE_BATCH_SIZE)
      if (batch.length > 0) {
        await this.redis.del(...batch)
      }
    }
  }

  private getRemoteKey(key: string): string {
    return `${this.keyPrefix}${key}`
  }

  private toLocalKey(key: string): string {
    return key.startsWith(this.keyPrefix) ? key.slice(this.keyPrefix.length) : key
  }

  private async listRemoteKeys(pattern: string): Promise<string[]> {
    const match = this.getRemoteKey(pattern)
    const keys: string[] = []
    let cursor = '0'

    do {
      const [nextCursor, batch] = await this.redis.scan(cursor, 'MATCH', match, 'COUNT', this.scanCount)
      cursor = nextCursor
      keys.push(...batch)
    } while (cursor !== '0')

    return keys
  }
}

const normalizeKeyPrefix = (value: string): string => {
  const normalized = value.trim().replace(/^:+|:+$/g, '')
  if (!normalized) throw new Error('Redis cache keyPrefix is required')
  return `${normalized}:`
}

const assertCacheKey = (value: string): string => {
  if (!value || value.trim().length === 0) {
    throw new Error('Cache key must be a non-empty string')
  }
  if (value.includes('*')) {
    throw new Error('Cache key must not contain wildcard characters')
  }
  return value
}

const assertCachePattern = (value: string): string => {
  if (!value || value.trim().length === 0) return '*'
  return value
}

export const createRedisCacheAdapter = (options: RedisCacheAdapterOptions): WarpCacheAdapter => {
  return new RedisCacheAdapter(options)
}
