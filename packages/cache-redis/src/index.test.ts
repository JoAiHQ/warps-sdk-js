import { createRedisCacheAdapter } from './index'

class FakeRedis {
  readonly store = new Map<string, { value: string; expiresAt: number | null }>()
  readonly ttls: Array<number | null> = []
  delCalls = 0

  constructor(private readonly pageSize = 500) {}

  async get(key: string): Promise<string | null> {
    const entry = this.store.get(key)
    if (!entry) return null
    if (entry.expiresAt !== null && entry.expiresAt <= Date.now()) {
      this.store.delete(key)
      return null
    }
    return entry.value
  }

  async set(key: string, value: string, ...args: any[]): Promise<'OK'> {
    const ttl = args[0] === 'EX' ? Number(args[1]) : null
    this.ttls.push(ttl)
    this.store.set(key, { value, expiresAt: ttl ? Date.now() + ttl * 1000 : null })
    return 'OK'
  }

  async del(...keys: string[]): Promise<number> {
    this.delCalls++
    return keys.filter((key) => this.store.delete(key)).length
  }

  async scan(cursor: string, ...args: any[]): Promise<[string, string[]]> {
    const match = String(args[args.indexOf('MATCH') + 1])
    const regex = new RegExp(`^${globToRegExp(match)}$`)
    const keys = Array.from(this.store.entries())
      .filter(([, entry]) => entry.expiresAt === null || entry.expiresAt > Date.now())
      .map(([key]) => key)
      .filter((key) => regex.test(key))
      .sort()
    const start = Number(cursor)
    const page = keys.slice(start, start + this.pageSize)
    return [start + this.pageSize >= keys.length ? '0' : String(start + this.pageSize), page]
  }
}

const globToRegExp = (pattern: string): string => pattern.split('*').map(escapeRegExp).join('.*')
const escapeRegExp = (value: string): string => value.replace(/[|\\{}()[\]^$+?.]/g, '\\$&')

describe('@joai/warps-cache-redis', () => {
  let redis: FakeRedis

  beforeEach(() => {
    redis = new FakeRedis()
  })

  it('stores and retrieves values through the Redis adapter', async () => {
    const cache = createRedisCacheAdapter({ keyPrefix: 'warps:test', redis })

    await cache.set('foo', { value: 'bar', nested: { list: [1, 2, 3] } }, 60)

    await expect(cache.get('foo')).resolves.toEqual({ value: 'bar', nested: { list: [1, 2, 3] } })
  })

  it('round-trips primitives and bigint values', async () => {
    const cache = createRedisCacheAdapter({ keyPrefix: 'warps:test', redis })

    await cache.set('string', 'text')
    await cache.set('number', 42)
    await cache.set('boolean', true)
    await cache.set('bigint', { amount: 12345678901234567890n })

    await expect(cache.get('string')).resolves.toBe('text')
    await expect(cache.get('number')).resolves.toBe(42)
    await expect(cache.get('boolean')).resolves.toBe(true)
    await expect(cache.get<{ amount: bigint }>('bigint')).resolves.toEqual({ amount: 12345678901234567890n })
  })

  it('applies the ttl as EX seconds and keeps entries without ttl', async () => {
    const cache = createRedisCacheAdapter({ keyPrefix: 'warps:test', redis })

    await cache.set('with-ttl', 'a', 60)
    await cache.set('without-ttl', 'b')
    await cache.set('zero-ttl', 'c', 0)

    expect(redis.ttls).toEqual([60, null, null])
  })

  it('deletes values', async () => {
    const cache = createRedisCacheAdapter({ keyPrefix: 'warps:test', redis })

    await cache.set('foo', 'bar', 60)
    await cache.delete('foo')

    await expect(cache.get('foo')).resolves.toBeNull()
  })

  it('lists and clears prefixed keys only', async () => {
    const cache = createRedisCacheAdapter({ keyPrefix: 'warps:test', redis })
    const other = createRedisCacheAdapter({ keyPrefix: 'warps:other', redis })

    await cache.set('alpha', 'a', 60)
    await cache.set('beta', 'b', 60)
    await other.set('gamma', 'c', 60)

    await expect(cache.keys()).resolves.toEqual(['alpha', 'beta'])

    await cache.clear()

    await expect(cache.keys('*')).resolves.toEqual([])
    await expect(other.get('gamma')).resolves.toBe('c')
  })

  it('filters keys by pattern', async () => {
    const cache = createRedisCacheAdapter({ keyPrefix: 'warps:test', redis })

    await cache.set('state:room-1:competition', { active: true })
    await cache.set('state:room-2:competition', { active: false })

    await expect(cache.keys('state:room-1:*')).resolves.toEqual(['state:room-1:competition'])
  })

  it('walks every scan page', async () => {
    redis = new FakeRedis(5)
    const cache = createRedisCacheAdapter({ keyPrefix: 'warps:test', redis, scanCount: 5 })

    for (let index = 0; index < 12; index++) {
      await cache.set(`key-${String(index).padStart(2, '0')}`, index)
    }

    await expect(cache.keys()).resolves.toHaveLength(12)
  })

  it('clears large key sets in batches', async () => {
    const cache = createRedisCacheAdapter({ keyPrefix: 'warps:test', redis })

    for (let index = 0; index < 250; index++) {
      await cache.set(`key-${index}`, index)
    }

    await cache.clear()

    await expect(cache.keys()).resolves.toEqual([])
    expect(redis.delCalls).toBeGreaterThan(1)
  })

  it('normalizes prefixes and rejects invalid config', async () => {
    const cache = createRedisCacheAdapter({ keyPrefix: '  warps:test  ', redis })

    await cache.set('foo', 'bar')

    expect(() => createRedisCacheAdapter({ keyPrefix: '   ', redis })).toThrow('keyPrefix')
    expect(() => createRedisCacheAdapter({ keyPrefix: 'warps:test' })).toThrow('client or url')
    await expect(cache.keys()).resolves.toEqual(['foo'])
  })

  it('rejects wildcard cache keys for direct reads and writes', async () => {
    const cache = createRedisCacheAdapter({ keyPrefix: 'warps:test', redis })

    await expect(cache.set('bad*key', 'x', 60)).rejects.toThrow('wildcard')
    await expect(cache.get('bad*key')).rejects.toThrow('wildcard')
  })
})
