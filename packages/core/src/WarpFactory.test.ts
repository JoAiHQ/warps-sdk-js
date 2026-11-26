import { WarpChainName, WarpConstants } from './constants'
import { getNextInfo, getNextInfoForStatus } from './helpers'
import { createMockAdapter, createMockConfig, createMockWarp } from './test-utils/sharedMocks'
import { TransformRunner, WarpAction, WarpChainInfo, WarpClientConfig, WarpContractAction, WarpMcpAction } from './types'
import { WarpFactory } from './WarpFactory'
import { WarpInterpolator } from './WarpInterpolator'

const testConfig: WarpClientConfig = {
  env: 'devnet',
  user: { wallets: { multiversx: 'erd1...' } },
  clientUrl: 'https://devnet.usewarp.to',
  currentUrl: 'https://devnet.usewarp.to',
}

describe('getNextInfo', () => {
  it('returns info for a basic warp', () => {
    const warp = {
      ...createMockWarp(),
      next: 'mywarp',
    }
    const adapter = createMockAdapter()
    const result = getNextInfo(testConfig, [adapter], warp, 0, {})
    expect(result?.[0].url).toBe('https://devnet.usewarp.to/%40mywarp')
  })

  it('returns info for a warp with next', () => {
    const warp = {
      ...createMockWarp(),
      next: 'next-warp',
    }
    const adapter = createMockAdapter()
    const result = getNextInfo(testConfig, [adapter], warp, 0, {})
    expect(result?.[0].url).toBe('https://devnet.usewarp.to/%40next-warp')
  })

  it('returns info for a warp with hash', () => {
    const warp = {
      ...createMockWarp(),
      next: 'hash:123',
    }
    const adapter = createMockAdapter()
    const result = getNextInfo(testConfig, [adapter], warp, 0, {})
    expect(result?.[0].url).toBe('https://devnet.usewarp.to/%40123')
  })

  it('returns info for a warp with query params', () => {
    const warp = {
      ...createMockWarp(),
      next: 'mywarp?param1=value1&param2=value2',
    }
    const adapter = createMockAdapter()
    const result = getNextInfo(testConfig, [adapter], warp, 0, {})
    expect(result?.[0].url).toBe('https://devnet.usewarp.to/%40mywarp?param1=value1&param2=value2')
  })

  it('returns info for multiple results', () => {
    const warp = {
      ...createMockWarp(),
      next: 'mywarp?address={{address[]}}',
    }
    const adapter = createMockAdapter()
    const result = getNextInfo(testConfig, [adapter], warp, 0, { address: ['ABC', 'DEF'] })
    expect(result).toEqual([
      { identifier: 'mywarp?address=ABC', url: 'https://devnet.usewarp.to/%40mywarp?address=ABC' },
      { identifier: 'mywarp?address=DEF', url: 'https://devnet.usewarp.to/%40mywarp?address=DEF' },
    ])
  })

  it('returns info for a super client', () => {
    const config = { ...testConfig, clientUrl: 'https://usewarp.to', currentUrl: 'https://usewarp.to' }
    const warp = {
      ...createMockWarp(),
      next: 'mywarp?param1=value1&param2=value2',
    }
    const adapter = createMockAdapter()
    const result = getNextInfo(config, [adapter], warp, 0, {})
    expect(result?.[0].url).toBe('https://usewarp.to/%40mywarp?param1=value1&param2=value2')
  })

  // --- Object next config: success path ---

  it('resolves success path from object next config', () => {
    const warp = {
      ...createMockWarp(),
      next: { success: 'success-warp', error: 'error-warp' },
    }
    const adapter = createMockAdapter()
    const result = getNextInfo(testConfig, [adapter], warp, 0, {})
    expect(result?.[0].identifier).toBe('success-warp')
  })

  it('resolves success path with query params from object next config', () => {
    const warp = {
      ...createMockWarp(),
      next: { success: 'next-warp?token={{TOKEN}}', error: 'error-warp' },
    }
    const adapter = createMockAdapter()
    const result = getNextInfo(testConfig, [adapter], warp, 0, { TOKEN: 'abc123' })
    expect(result?.[0].identifier).toBe('next-warp?token=abc123')
  })

  it('resolves success path URL from object next config', () => {
    const warp = {
      ...createMockWarp(),
      next: { success: 'https://example.com/done', error: 'error-warp' },
    }
    const adapter = createMockAdapter()
    const result = getNextInfo(testConfig, [adapter], warp, 0, {})
    expect(result?.[0]).toEqual({ identifier: null, url: 'https://example.com/done' })
  })

  it('returns null for success when object next has only error', () => {
    const warp = {
      ...createMockWarp(),
      next: { error: 'error-warp' },
    }
    const adapter = createMockAdapter()
    const result = getNextInfo(testConfig, [adapter], warp, 0, {})
    expect(result).toBeNull()
  })

  it('resolves success via getNextInfoForStatus', () => {
    const warp = {
      ...createMockWarp(),
      next: { success: 'success-warp', error: 'error-warp' },
    }
    const adapter = createMockAdapter()
    const result = getNextInfoForStatus(testConfig, [adapter], warp, 0, {}, 'success')
    expect(result?.[0].identifier).toBe('success-warp')
  })

  // --- Object next config: error path ---

  it('returns null for error path on string next', () => {
    const warp = {
      ...createMockWarp(),
      next: 'success-only-warp',
    }
    const adapter = createMockAdapter()
    const result = getNextInfoForStatus(testConfig, [adapter], warp, 0, {}, 'error')
    expect(result).toBeNull()
  })

  it('resolves error path from object next config', () => {
    const warp = {
      ...createMockWarp(),
      next: { success: 'success-warp', error: 'error-warp' },
    }
    const adapter = createMockAdapter()
    const result = getNextInfoForStatus(testConfig, [adapter], warp, 0, {}, 'error')
    expect(result?.[0].identifier).toBe('error-warp')
  })

  it('resolves error path with query params and placeholders', () => {
    const warp = {
      ...createMockWarp(),
      next: { error: 'settings-open?pane={{PANE}}' },
    }
    const adapter = createMockAdapter()
    const result = getNextInfoForStatus(testConfig, [adapter], warp, 0, { PANE: 'Privacy_AllFiles' }, 'error')
    expect(result?.[0].identifier).toBe('settings-open?pane=Privacy_AllFiles')
  })

  it('returns null for error when object next has only success', () => {
    const warp = {
      ...createMockWarp(),
      next: { success: 'success-warp' },
    }
    const adapter = createMockAdapter()
    const result = getNextInfoForStatus(testConfig, [adapter], warp, 0, {}, 'error')
    expect(result).toBeNull()
  })

  // --- Backward compatibility ---

  it('string next still works via getNextInfoForStatus with success', () => {
    const warp = {
      ...createMockWarp(),
      next: 'legacy-next-warp',
    }
    const adapter = createMockAdapter()
    const result = getNextInfoForStatus(testConfig, [adapter], warp, 0, {}, 'success')
    expect(result?.[0].identifier).toBe('legacy-next-warp')
  })

  it('unhandled status resolves success path', () => {
    const warp = {
      ...createMockWarp(),
      next: { success: 'success-warp', error: 'error-warp' },
    }
    const adapter = createMockAdapter()
    const result = getNextInfoForStatus(testConfig, [adapter], warp, 0, {}, 'unhandled')
    expect(result?.[0].identifier).toBe('success-warp')
  })
})

describe('WarpFactory', () => {
  const config = createMockConfig({
    user: { wallets: { multiversx: 'erd1testwallet' } },
    currentUrl: 'https://example.com?foo=bar',
  })
  const chain: WarpChainInfo = {
    name: WarpChainName.Multiversx,
    displayName: 'MultiversX',
    chainId: 'D',
    blockTime: 6000,
    addressHrp: 'erd',
    defaultApiUrl: 'https://api',
    logoUrl: 'https://example.com/multiversx.png',
    nativeToken: {
      chain: WarpChainName.Multiversx,
      identifier: 'EGLD',
      name: 'MultiversX',
      symbol: 'EGLD',
      decimals: 18,
      logoUrl: 'https://example.com/egld-logo.png',
    },
  }

  beforeEach(() => {
    // No mocking needed for these tests
  })
  afterEach(() => {
    // No cleanup needed
  })

  it('createExecutable returns expected structure', async () => {
    const factory = new WarpFactory(config, [createMockAdapter()])
    const warp: any = {
      meta: { hash: 'abc' },
      actions: [
        {
          type: 'transfer',
          label: 'Test',
          address: 'erd1dest',
          value: '42',
          inputs: [
            { name: 'receiver', type: 'address', position: 'arg:1', source: 'field' },
            { name: 'amount', type: 'biguint', position: 'value', source: 'field' },
          ],
        },
      ],
    }
    const result = await factory.createExecutable(warp, 1, ['address:erd1dest', 'biguint:123'])
    expect(result.destination).toBe('erd1dest')
    expect(result.value).toBe(BigInt(123))
    expect(result.args.length).toBeGreaterThan(0)
  })

  it('interpolates input variables in contract action address', async () => {
    const factory = new WarpFactory(config, [createMockAdapter()])
    const warp: any = {
      meta: { hash: 'abc' },
      actions: [
        {
          type: 'contract',
          label: 'Test Contract',
          address: '{{CONTRACT_ADDRESS}}',
          func: 'transfer',
          args: [],
          gasLimit: 1000000,
          inputs: [{ name: 'Contract Address', as: 'CONTRACT_ADDRESS', type: 'address', source: 'field' }],
        } as WarpContractAction,
      ],
    }
    const result = await factory.createExecutable(warp, 1, ['address:erd1contract123'])
    expect(result.destination).toBe('erd1contract123')
  })

  it('interpolates input variables in transfer action address', async () => {
    const factory = new WarpFactory(config, [createMockAdapter()])
    const warp: any = {
      meta: { hash: 'abc' },
      actions: [
        {
          type: 'transfer',
          label: 'Test Transfer',
          address: '{{RECIPIENT}}',
          value: '0',
          inputs: [{ name: 'Recipient', as: 'RECIPIENT', type: 'address', source: 'field' }],
        },
      ],
    }
    const result = await factory.createExecutable(warp, 1, ['address:erd1recipient456'])
    expect(result.destination).toBe('erd1recipient456')
  })

  it('interpolates input variables by name when as field is not present', async () => {
    const factory = new WarpFactory(config, [createMockAdapter()])
    const warp: any = {
      meta: { hash: 'abc' },
      actions: [
        {
          type: 'transfer',
          label: 'Test Transfer',
          address: '{{Recipient}}',
          value: '0',
          inputs: [{ name: 'Recipient', type: 'address', source: 'field' }],
        },
      ],
    }
    const result = await factory.createExecutable(warp, 1, ['address:erd1recipient456'])
    expect(result.destination).toBe('erd1recipient456')
  })

  it('interpolates input variables with lowercase as field', async () => {
    const factory = new WarpFactory(config, [createMockAdapter()])
    const warp: any = {
      meta: { hash: 'abc' },
      actions: [
        {
          type: 'transfer',
          label: 'Test Transfer',
          address: '{{recipient}}',
          value: '0',
          inputs: [{ name: 'Recipient', as: 'recipient', type: 'address', source: 'field' }],
        },
      ],
    }
    const result = await factory.createExecutable(warp, 1, ['address:erd1recipient456'])
    expect(result.destination).toBe('erd1recipient456')
  })

  it('getResolvedInputs resolves query and user wallet', async () => {
    const adapter = createMockAdapter()
    const factory = new WarpFactory(config, [adapter])
    const interpolator = new WarpInterpolator(config, adapter, [adapter])
    const action: WarpAction = {
      type: 'transfer',
      label: 'Test',
      address: 'erd1dest',
      value: '0',
      inputs: [
        { name: 'foo', type: 'string', source: 'query' } as any,
        { name: 'wallet', type: 'address', source: WarpConstants.Source.UserWallet } as any,
      ],
    }
    const result = await factory.getResolvedInputs(WarpChainName.Multiversx, action, ['string:ignored', 'address:ignored'], interpolator)
    expect(result[0].value).toBe('string:ignored')
    expect(result[1].value).toBe('address:erd1testwallet')
  })

  it('getResolvedInputs treats empty input args as not provided', async () => {
    const adapter = createMockAdapter()
    const factory = new WarpFactory(config, [adapter])
    const interpolator = new WarpInterpolator(config, adapter, [adapter])
    const action: WarpAction = {
      type: 'collect',
      label: 'Test',
      destination: { url: 'https://api.example.com', method: 'PUT' },
      inputs: [
        { name: 'title', type: 'string', source: 'field' },
        { name: 'team', type: 'string', source: 'field', default: 'flora' },
        { name: 'body', type: 'string', source: 'field' },
      ],
    }
    const typed = factory.getStringTypedInputs(action, ['', '', 'string:'])
    const result = await factory.getResolvedInputs(WarpChainName.Multiversx, action, typed, interpolator)
    expect(result.map((r) => r.value)).toEqual([null, 'string:flora', 'string:'])
  })

  describe('getStringTypedInputs prefix validation', () => {
    const collectAction = (inputs: any[]): any => ({ type: 'collect', label: 'Submit', inputs })
    const anliegen = { name: 'anliegen', type: 'string', source: 'field', options: { mitgliedschaft: { de: 'Mitgliedschaft' } } }

    it('throws when a known prefix does not match the input type', () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const action = collectAction([{ name: 'age', type: 'uint64', source: 'field' }])
      expect(() => factory.getStringTypedInputs(action, ['string:12'])).toThrow("Input 'age' expects type 'uint64' but received a value typed as 'string'")
    })

    it('throws when an options input carries an unknown type prefix', () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      expect(() => factory.getStringTypedInputs(collectAction([anliegen]), ['select:mitgliedschaft'])).toThrow("Input 'anliegen' received a value with unknown type 'select'")
    })

    it('accepts matching prefixes, raw option keys and bool/boolean equivalence', () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const action = collectAction([anliegen, { name: 'consent', type: 'boolean', source: 'field' }, { name: 'note', type: 'string', source: 'field' }])
      expect(factory.getStringTypedInputs(action, ['string:mitgliedschaft', 'bool:true', 'https://example.com'])).toEqual([
        'string:mitgliedschaft',
        'bool:true',
        'string:https://example.com',
      ])
      expect(factory.getStringTypedInputs(action, ['mitgliedschaft', '', ''])).toEqual(['string:mitgliedschaft', '', ''])
    })

    it('accepts serializer aliases (number↔decimal, integer↔uint32, text↔string)', () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const action = collectAction([
        { name: 'Price', type: 'number', source: 'field' },
        { name: 'Count', type: 'integer', source: 'field' },
        { name: 'Note', type: 'text', source: 'field' },
      ])
      // Approval replay re-serializes via nativeToString, which emits canonical prefixes.
      expect(factory.getStringTypedInputs(action, ['decimal:99', 'uint32:3', 'string:hello'])).toEqual([
        'decimal:99',
        'uint32:3',
        'string:hello',
      ])
      expect(factory.getStringTypedInputs(action, ['number:99', 'integer:3', 'text:hello'])).toEqual([
        'number:99',
        'integer:3',
        'text:hello',
      ])
    })
  })

  it('getStringTypedInputs keeps empty contract args in their slot', () => {
    const factory = new WarpFactory(config, [createMockAdapter()])
    const action: WarpAction = {
      type: 'contract',
      label: 'Test',
      address: 'erd1contract',
      func: 'propose',
      gasLimit: 1000000,
      inputs: [
        { name: 'gasLimit', type: 'uint64', position: 'arg:1', source: 'field' },
        { name: 'data', type: 'string', position: 'arg:2', source: 'field' },
      ],
    }
    expect(factory.getStringTypedInputs(action, ['', 'string:call'])).toEqual(['uint64:', 'string:call'])
  })

  it('getResolvedInputs falls back to query params when no input args provided', async () => {
    const configWithQuery = createMockConfig({
      user: { wallets: { multiversx: 'erd1testwallet' } },
      currentUrl: 'https://example.com?RECIPIENT=erd1recipient&amount=100',
    })
    const adapter = createMockAdapter()
    const factory = new WarpFactory(configWithQuery, [adapter])
    const interpolator = new WarpInterpolator(configWithQuery, adapter, [adapter])
    const action: WarpAction = {
      type: 'transfer',
      label: 'Test',
      address: 'erd1dest',
      value: '0',
      inputs: [
        { name: 'Recipient', as: 'RECIPIENT', type: 'address', source: 'field' } as any,
        { name: 'amount', type: 'string', source: 'field' } as any,
      ],
    }
    const result = await factory.getResolvedInputs(WarpChainName.Multiversx, action, [], interpolator)
    expect(result[0].value).toBe('address:erd1recipient')
    expect(result[1].value).toBe('string:100')
  })

  it('getResolvedInputs does not double-prefix already typed hidden defaults', async () => {
    const config = createMockConfig()
    const adapter = createMockAdapter()
    const factory = new WarpFactory(config, [adapter])
    const interpolator = new WarpInterpolator(config, adapter, [adapter])
    const action: WarpAction = {
      type: 'collect',
      label: 'Send',
      inputs: [{ name: 'Message', as: 'message', type: 'string', source: 'hidden', default: 'string:Hallo Jasmin' } as any],
    }
    const result = await factory.getResolvedInputs(WarpChainName.Multiversx, action, [], interpolator)
    expect(result[0].value).toBe('string:Hallo Jasmin')
  })

  describe('getResolvedInputs hidden default placeholders', () => {
    const setup = () => {
      const config = createMockConfig()
      const adapter = createMockAdapter()
      return { factory: new WarpFactory(config, [adapter]), interpolator: new WarpInterpolator(config, adapter, [adapter]) }
    }
    const hidden = (as: string, def: string) => ({ name: as, as, type: 'string', source: 'hidden', default: def }) as any
    const field = (as: string, extras: Record<string, any> = {}) => ({ name: as, as, type: 'string', source: 'field', ...extras }) as any
    const collect = (inputs: any[]): WarpAction => ({ type: 'collect', label: 'Submit', inputs })

    it('fills hidden defaults from same-step inputs', async () => {
      const { factory, interpolator } = setup()
      const action = collect([field('date'), hidden('date2', '{{date}}')])
      const result = await factory.getResolvedInputs(WarpChainName.Multiversx, action, ['string:2026-10-15'], interpolator)
      expect(result[1].value).toBe('string:2026-10-15')
    })

    it('fills hidden defaults from query values', async () => {
      const { factory, interpolator } = setup()
      const result = await factory.getResolvedInputs(WarpChainName.Multiversx, collect([hidden('date', '{{date}}')]), [], interpolator, {
        date: '2026-10-15',
      })
      expect(result[0].value).toBe('string:2026-10-15')
    })

    it('prefers same-step input values over query values when names overlap', async () => {
      const { factory, interpolator } = setup()
      const action = collect([field('date'), hidden('copy', '{{date}}')])
      const result = await factory.getResolvedInputs(
        WarpChainName.Multiversx,
        action,
        ['string:from-input'],
        interpolator,
        { date: 'from-query' }
      )
      expect(result[0].value).toBe('string:from-input')
      expect(result[1].value).toBe('string:from-input')
    })

    it('resolves an unset placeholder-only hidden default to null instead of literal text', async () => {
      const { factory, interpolator } = setup()
      const action = collect([hidden('date', '{{date}}'), hidden('pair', '{{a}} {{b}}')])
      const result = await factory.getResolvedInputs(WarpChainName.Multiversx, action, [], interpolator)
      expect(result[0].value).toBeNull()
      expect(result[1].value).toBeNull()
    })

    it('resolves a hidden default to null when the referenced same-step input is empty', async () => {
      const { factory, interpolator } = setup()
      const action = collect([field('date'), hidden('date2', '{{date}}')])
      const result = await factory.getResolvedInputs(WarpChainName.Multiversx, action, [''], interpolator)
      expect(result[1].value).toBeNull()
    })

    it('fills known parts of mixed text and keeps unknown placeholders for downstream use', async () => {
      const { factory, interpolator } = setup()
      const action = collect([field('id'), hidden('link', 'item?id={{id}}&email={{email}}')])
      const result = await factory.getResolvedInputs(WarpChainName.Multiversx, action, ['string:42'], interpolator)
      expect(result[1].value).toBe('string:item?id=42&email={{email}}')
    })

    it('uses the resolved default as fallback for empty non-hidden inputs and never a literal placeholder', async () => {
      const { factory, interpolator } = setup()
      const action = collect([
        field('base'),
        field('copy', { default: '{{base}}' }),
        field('missing', { default: '{{unknown}}' }),
      ])
      const result = await factory.getResolvedInputs(WarpChainName.Multiversx, action, ['string:abc', '', ''], interpolator)
      expect(result[1].value).toBe('string:abc')
      expect(result[2].value).toBeNull()
    })

    it('keeps plain literal defaults unchanged', async () => {
      const { factory, interpolator } = setup()
      const action = collect([hidden('mode', 'net'), field('qty', { default: '1' })])
      const result = await factory.getResolvedInputs(WarpChainName.Multiversx, action, [], interpolator)
      expect(result[0].value).toBe('string:net')
      expect(result[1].value).toBe('string:1')
    })
  })

  it('getResolvedInputs uses input args over query params when provided', async () => {
    const configWithQuery = createMockConfig({
      user: { wallets: { multiversx: 'erd1testwallet' } },
      currentUrl: 'https://example.com?RECIPIENT=erd1fromquery',
    })
    const adapter = createMockAdapter()
    const factory = new WarpFactory(configWithQuery, [adapter])
    const interpolator = new WarpInterpolator(configWithQuery, adapter, [adapter])
    const action: WarpAction = {
      type: 'transfer',
      label: 'Test',
      address: 'erd1dest',
      value: '0',
      inputs: [{ name: 'Recipient', as: 'RECIPIENT', type: 'address', source: 'field' } as any],
    }
    const result = await factory.getResolvedInputs(WarpChainName.Multiversx, action, ['address:erd1fromargs'], interpolator)
    expect(result[0].value).toBe('address:erd1fromargs')
  })

  it('getResolvedInputs interpolates globals in input values', async () => {
    const config = createMockConfig()
    const adapter = createMockAdapter()
    const factory = new WarpFactory(config, [adapter])
    const interpolator = new WarpInterpolator(config, adapter, [adapter])
    const action: WarpAction = {
      type: 'transfer',
      label: 'Test',
      address: 'erd1dest',
      value: '0',
      inputs: [{ name: 'wallet', type: 'address', source: 'field' } as any],
    }

    const result = await factory.getResolvedInputs(WarpChainName.Multiversx, action, ['address:{{USER_WALLET}}'], interpolator)
    expect(result[0].value).toBe('address:erd1kc7v0lhqu0sclywkgeg4um8ea5nvch9psf2lf8t96j3w622qss8sav2zl8')
  })

  it('getResolvedInputs interpolates USER_WALLET from wallet details', async () => {
    const config = createMockConfig({
      user: {
        wallets: {
          multiversx: {
            provider: 'gaupa',
            address: 'erd1walletdetails',
          },
        },
      },
    })
    const adapter = createMockAdapter()
    const factory = new WarpFactory(config, [adapter])
    const interpolator = new WarpInterpolator(config, adapter, [adapter])
    const action: WarpAction = {
      type: 'transfer',
      label: 'Test',
      address: 'erd1dest',
      value: '0',
      inputs: [{ name: 'wallet', type: 'address', source: 'field' } as any],
    }

    const result = await factory.getResolvedInputs(WarpChainName.Multiversx, action, ['address:{{USER_WALLET}}'], interpolator)
    expect(result[0].value).toBe('address:erd1walletdetails')
  })

  it('getResolvedInputs preserves unknown placeholders in input values', async () => {
    const config = createMockConfig()
    const adapter = createMockAdapter()
    const factory = new WarpFactory(config, [adapter])
    const interpolator = new WarpInterpolator(config, adapter, [adapter])
    const action: WarpAction = {
      type: 'transfer',
      label: 'Test',
      address: 'erd1dest',
      value: '0',
      inputs: [{ name: 'payload', type: 'string', source: 'field' } as any],
    }

    const result = await factory.getResolvedInputs(
      WarpChainName.Multiversx,
      action,
      ['string:joai-campaign-send-contact?campaign_id=M9AWqkYP&email={{email}}'],
      interpolator
    )
    expect(result[0].value).toBe('string:joai-campaign-send-contact?campaign_id=M9AWqkYP&email={{email}}')
  })

  it('getModifiedInputs applies scale modifier', async () => {
    const factory = new WarpFactory(config, [createMockAdapter()])
    const inputs = [{ input: { name: 'amount', type: 'biguint', modifier: 'scale:2' }, value: 'biguint:5' }]
    const result = await factory.getModifiedInputs(inputs as any)
    expect(result[0].value).toBe('biguint:500')
  })

  describe('getModifiedInputs with transform modifier', () => {
    const createMockTransformRunner = (): TransformRunner => ({
      run: async (code: string, args: any[]) => {
        const fn = eval(code)
        return typeof fn === 'function' ? fn(...args) : fn
      },
    })

    it('applies transform modifier for simple math multiplication', async () => {
      const transformRunner = createMockTransformRunner()
      const configWithTransform = createMockConfig({ transform: { runner: transformRunner } })
      const factory = new WarpFactory(configWithTransform, [createMockAdapter()])

      const inputs = [
        {
          input: { name: 'Value', type: 'uint256', modifier: 'transform:(value) => value * 3n' },
          value: 'uint256:10',
        },
      ]

      const result = await factory.getModifiedInputs(inputs as any)
      expect(result[0].value).toBe('uint256:30')
    })

    it('applies transform modifier to asset input', async () => {
      const transformRunner = createMockTransformRunner()
      const configWithTransform = createMockConfig({ transform: { runner: transformRunner } })
      const factory = new WarpFactory(configWithTransform, [createMockAdapter()])

      const inputs = [
        {
          input: {
            name: 'Asset',
            as: 'asset',
            type: 'asset',
            modifier:
              'transform:(value) => value?.identifier === "ETH" ? {identifier: "0x0000000000000000000000000000000000000000", amount: value.amount} : value',
          },
          value: 'asset:ETH|1000000000000000000',
        },
      ]

      const result = await factory.getModifiedInputs(inputs as any)
      expect(result[0].value).toBe('asset:0x0000000000000000000000000000000000000000|1000000000000000000')
    })

    it('applies transform modifier accessing all named inputs', async () => {
      const transformRunner = createMockTransformRunner()
      const configWithTransform = createMockConfig({ transform: { runner: transformRunner } })
      const factory = new WarpFactory(configWithTransform, [createMockAdapter()])

      const inputs = [
        {
          input: {
            name: 'Multiplier',
            type: 'uint256',
            modifier: 'transform:(value, inputs) => inputs.Amount && inputs.Memo === null ? inputs.Amount * value : 1n',
          },
          value: 'uint256:5',
        },
        {
          input: { name: 'Amount', type: 'uint256' },
          value: 'uint256:100',
        },
        {
          input: { name: 'Memo', type: 'string', required: false },
          value: null,
        },
      ]

      const result = await factory.getModifiedInputs(inputs as any)
      expect(result[0].value).toBe('uint256:500')
    })

    it('preserves asset decimals through an identity transform', async () => {
      const transformRunner = createMockTransformRunner()
      const configWithTransform = createMockConfig({ transform: { runner: transformRunner } })
      const factory = new WarpFactory(configWithTransform, [createMockAdapter()])
      const inputs = [
        {
          input: { name: 'Asset', type: 'asset', modifier: 'transform:(value) => value' },
          value: 'asset:USDC-123|1000000|6',
        },
      ]

      const result = await factory.getModifiedInputs(inputs as any)
      expect(result[0].value).toBe('asset:USDC-123|1000000|6')
    })

    it('applies transform modifier to non-ETH asset without modification', async () => {
      const transformRunner = createMockTransformRunner()
      const configWithTransform = createMockConfig({ transform: { runner: transformRunner } })
      const factory = new WarpFactory(configWithTransform, [createMockAdapter()])

      const inputs = [
        {
          input: {
            name: 'Asset',
            as: 'asset',
            type: 'asset',
            modifier:
              'transform:(value) => value?.identifier === "ETH" ? {identifier: "0x0000000000000000000000000000000000000000", amount: value.amount} : value',
          },
          value: 'asset:USDC-123|1000000',
        },
      ]

      const result = await factory.getModifiedInputs(inputs as any)
      expect(result[0].value).toBe('asset:USDC-123|1000000')
    })

    it('throws error when transform modifier is used without transform runner', async () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const inputs = [
        {
          input: { name: 'Asset', type: 'asset', modifier: 'transform:(value) => value' },
          value: 'asset:ETH|1000000000000000000',
        },
      ]

      await expect(factory.getModifiedInputs(inputs as any)).rejects.toThrow(
        'Transform modifier is defined but no transform runner is configured'
      )
    })

    it('applies transform modifier accessing asset token property', async () => {
      const transformRunner = createMockTransformRunner()
      const configWithTransform = createMockConfig({ transform: { runner: transformRunner } })
      const factory = new WarpFactory(configWithTransform, [createMockAdapter()])

      const inputs = [
        {
          input: { name: 'Asset', as: 'asset', type: 'asset' },
          value: 'asset:ETH|1000000000000000000',
        },
        {
          input: {
            name: 'TokenAddress',
            type: 'address',
            modifier:
              'transform:(value, inputs) => inputs["asset.token"] === "ETH" ? "0x0000000000000000000000000000000000000000" : value',
          },
          value: 'address:0x123',
        },
      ]

      const result = await factory.getModifiedInputs(inputs as any)
      expect(result[1].value).toBe('address:0x0000000000000000000000000000000000000000')
    })
  })

  describe('getModifiedInputs with crypto modifier', () => {
    const mockDigest = jest.fn()
    const mockFetch = jest.fn()

    beforeEach(() => {
      mockDigest.mockReset()
      mockFetch.mockReset()
      Object.defineProperty(globalThis, 'crypto', {
        value: { subtle: { digest: mockDigest } },
        configurable: true,
      })
      global.fetch = mockFetch
    })

    afterEach(() => {
      jest.restoreAllMocks()
    })

    it('computes sha256 hash from source file input', async () => {
      const fileContent = new Uint8Array([0x25, 0x50, 0x44, 0x46])
      const hashBytes = new Uint8Array([0xab, 0xcd, 0xef, 0x01])
      mockFetch.mockResolvedValue({ arrayBuffer: async () => fileContent.buffer })
      mockDigest.mockResolvedValue(hashBytes.buffer)

      const factory = new WarpFactory(config, [createMockAdapter()])
      const inputs = [
        { input: { name: 'Document Hash', as: 'documentHash', type: 'string', source: 'hidden', modifier: 'crypto:sha256:document' }, value: null },
        { input: { name: 'Document', as: 'document', type: 'file', source: 'field' }, value: 'file:https://example.com/doc.pdf' },
      ]

      const result = await factory.getModifiedInputs(inputs as any)
      expect(mockFetch).toHaveBeenCalledWith('https://example.com/doc.pdf')
      expect(mockDigest).toHaveBeenCalledWith('SHA-256', fileContent.buffer)
      expect(result[0].value).toBe('string:abcdef01')
    })

    it('leaves hash input unchanged when source field is missing', async () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const inputs = [
        { input: { name: 'Document Hash', as: 'documentHash', type: 'string', source: 'hidden', modifier: 'crypto:sha256:document' }, value: null },
      ]

      const result = await factory.getModifiedInputs(inputs as any)
      expect(mockFetch).not.toHaveBeenCalled()
      expect(result[0].value).toBeNull()
    })

    it('leaves hash input unchanged when source field has no value', async () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const inputs = [
        { input: { name: 'Document Hash', as: 'documentHash', type: 'string', source: 'hidden', modifier: 'crypto:sha256:document' }, value: null },
        { input: { name: 'Document', as: 'document', type: 'file', source: 'field' }, value: null },
      ]

      const result = await factory.getModifiedInputs(inputs as any)
      expect(mockFetch).not.toHaveBeenCalled()
      expect(result[0].value).toBeNull()
    })

    it('passes through unmodified inputs alongside crypto inputs', async () => {
      const fileContent = new Uint8Array([0x25])
      const hashBytes = new Uint8Array([0xff])
      mockFetch.mockResolvedValue({ arrayBuffer: async () => fileContent.buffer })
      mockDigest.mockResolvedValue(hashBytes.buffer)

      const factory = new WarpFactory(config, [createMockAdapter()])
      const inputs = [
        { input: { name: 'Title', as: 'title', type: 'string', source: 'field' }, value: 'string:My Doc' },
        { input: { name: 'Document Hash', as: 'documentHash', type: 'string', source: 'hidden', modifier: 'crypto:sha256:document' }, value: null },
        { input: { name: 'Document', as: 'document', type: 'file', source: 'field' }, value: 'file:https://example.com/doc.pdf' },
      ]

      const result = await factory.getModifiedInputs(inputs as any)
      expect(result[0].value).toBe('string:My Doc')
      expect(result[1].value).toBe('string:ff')
      expect(result[2].value).toBe('file:https://example.com/doc.pdf')
    })
  })

  it('preprocessInput returns input as-is for non-asset', async () => {
    const factory = new WarpFactory(config, [createMockAdapter()])
    const result = await factory.preprocessInput(WarpChainName.Multiversx, 'biguint:123')
    expect(result).toBe('biguint:123')
  })

  describe('preprocessInput for assets', () => {
    it('should return input as-is when existing decimals are provided', async () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const input = 'asset:TOKEN-123|100|18'
      const result = await factory.preprocessInput(WarpChainName.Multiversx, input)
      expect(result).toBe(input)
    })

    it('should fetch asset decimals and scale amount when no existing decimals', async () => {
      const mockAdapter = createMockAdapter()
      mockAdapter.dataLoader.getAsset = jest.fn().mockResolvedValue({
        chain: WarpChainName.Multiversx,
        identifier: 'TOKEN-123',
        name: 'Test Token',
        symbol: 'TEST',
        amount: 0n,
        decimals: 6, // USDC-like token with 6 decimals
        logoUrl: 'https://example.com/token.png',
      })
      const factory = new WarpFactory(config, [mockAdapter])

      const result = await factory.preprocessInput(WarpChainName.Multiversx, 'asset:TOKEN-123|100')
      expect(result).toBe('asset:TOKEN-123|100000000|6')
    })

    it('should handle zero amount correctly', async () => {
      const mockAdapter = createMockAdapter()
      mockAdapter.dataLoader.getAsset = jest.fn().mockResolvedValue({
        chain: WarpChainName.Multiversx,
        identifier: 'TOKEN-123',
        name: 'Test Token',
        symbol: 'TEST',
        amount: 0n,
        decimals: 18,
        logoUrl: 'https://example.com/token.png',
      })
      const factory = new WarpFactory(config, [mockAdapter])

      const result = await factory.preprocessInput(WarpChainName.Multiversx, 'asset:TOKEN-123|0')
      expect(result).toBe('asset:TOKEN-123|0|18')
    })

    it('should handle decimal amounts correctly', async () => {
      const mockAdapter = createMockAdapter()
      mockAdapter.dataLoader.getAsset = jest.fn().mockResolvedValue({
        chain: WarpChainName.Multiversx,
        identifier: 'TOKEN-123',
        name: 'Test Token',
        symbol: 'TEST',
        amount: 0n,
        decimals: 2,
        logoUrl: 'https://example.com/token.png',
      })
      const factory = new WarpFactory(config, [mockAdapter])

      const result = await factory.preprocessInput(WarpChainName.Multiversx, 'asset:TOKEN-123|1.50')
      expect(result).toBe('asset:TOKEN-123|150|2')
    })
  })

  describe('getStringTypedInputs', () => {
    it('types inputs based on action input definitions', () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const action: WarpAction = {
        type: 'transfer',
        label: 'Test',
        address: 'erd1dest',
        value: '0',
        inputs: [
          { name: 'receiver', type: 'address', position: 'arg:1', source: 'field' },
          { name: 'amount', type: 'biguint', position: 'value', source: 'field' },
          { name: 'message', type: 'string', position: 'arg:2', source: 'field' },
        ],
      }

      const inputs = ['erd1receiver', '1000000000000000000', 'Hello World']
      const result = factory.getStringTypedInputs(action, inputs)

      expect(result).toEqual(['address:erd1receiver', 'biguint:1000000000000000000', 'string:Hello World'])
    })

    it('returns inputs as-is when already typed', () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const action: WarpAction = {
        type: 'transfer',
        label: 'Test',
        address: 'erd1dest',
        value: '0',
        inputs: [{ name: 'receiver', type: 'address', position: 'arg:1', source: 'field' }],
      }

      const inputs = ['address:erd1receiver']
      const result = factory.getStringTypedInputs(action, inputs)

      expect(result).toEqual(['address:erd1receiver'])
    })

    it('handles inputs without corresponding action input definitions', () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const action: WarpAction = {
        type: 'transfer',
        label: 'Test',
        address: 'erd1dest',
        value: '0',
        inputs: [{ name: 'receiver', type: 'address', position: 'arg:1', source: 'field' }],
      }

      const inputs = ['erd1receiver', 'extra-input']
      const result = factory.getStringTypedInputs(action, inputs)

      expect(result).toEqual(['address:erd1receiver', 'extra-input'])
    })

    it('handles actions with no input definitions', () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const action: WarpAction = {
        type: 'transfer',
        label: 'Test',
        address: 'erd1dest',
        value: '0',
      }

      const inputs = ['some-input', 'another-input']
      const result = factory.getStringTypedInputs(action, inputs)

      expect(result).toEqual(['some-input', 'another-input'])
    })

    it('correctly types a URL string input without treating the URL colon as a type separator', () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const action: WarpAction = {
        type: 'collect',
        label: 'Test',
        destination: { url: 'https://api.example.com', method: 'POST' },
        inputs: [{ name: 'sourceUrl', type: 'string', position: 'arg:1', source: 'field' }],
      } as any

      const result = factory.getStringTypedInputs(action, ['https://storage.googleapis.com/sample/video.mp4'])

      expect(result).toEqual(['string:https://storage.googleapis.com/sample/video.mp4'])
    })

    it('passes through an already-typed URL string without double-prefixing', () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const action: WarpAction = {
        type: 'collect',
        label: 'Test',
        destination: { url: 'https://api.example.com', method: 'POST' },
        inputs: [{ name: 'sourceUrl', type: 'string', position: 'arg:1', source: 'field' }],
      } as any

      const result = factory.getStringTypedInputs(action, ['string:https://storage.googleapis.com/sample/video.mp4'])

      expect(result).toEqual(['string:https://storage.googleapis.com/sample/video.mp4'])
    })

    it('correctly types a plain message string containing a colon', () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const action: WarpAction = {
        type: 'collect',
        label: 'Test',
        destination: { url: 'https://api.example.com', method: 'POST' },
        inputs: [{ name: 'message', type: 'string', position: 'arg:1', source: 'field' }],
      } as any

      const result = factory.getStringTypedInputs(action, ['Note: this is a message'])

      expect(result).toEqual(['string:Note: this is a message'])
    })

    it('passes through already-typed array inputs without double-serializing', () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const action: WarpAction = {
        type: 'transfer',
        label: 'Test',
        address: 'erd1dest',
        value: '0',
        inputs: [
          { name: 'ids', type: 'string[]', source: 'field' },
        ],
      }

      const result = factory.getStringTypedInputs(action, ['string[]:["a","b"]'])

      expect(result).toEqual(['string[]:["a","b"]'])
    })
  })

  describe('input reference interpolation via envs', () => {
    it('interpolates env values in action args', async () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const warp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'contract',
            label: 'Approve',
            address: 'erd1token',
            func: 'approve',
            args: ['address:{{BRIDGE}}', '{{AMOUNT}}'],
            gasLimit: 200000,
          } as WarpContractAction,
        ],
        vars: { BRIDGE: 'erd1bridge' },
      }
      const result = await factory.createExecutable(warp, 1, [], { envs: { AMOUNT: '1000' } })
      expect(result.args[0]).toBe('address:erd1bridge')
      expect(result.args[1]).toBe('1000')
    })

    it('interpolates env values in action address', async () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const warp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'contract',
            label: 'Approve',
            address: '{{TOKEN}}',
            func: 'approve',
            args: ['address:{{BRIDGE}}', '{{AMOUNT}}'],
            gasLimit: 200000,
          } as WarpContractAction,
        ],
        vars: { BRIDGE: 'erd1bridge' },
      }
      const result = await factory.createExecutable(warp, 1, [], { envs: { TOKEN: 'erd1token', AMOUNT: '1000' } })
      expect(result.destination).toBe('erd1token')
      expect(result.args[0]).toBe('address:erd1bridge')
      expect(result.args[1]).toBe('1000')
    })

    it('interpolates env values in action value', async () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const warp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'transfer',
            label: 'Pre-transfer',
            address: 'erd1dest',
            value: '{{AMOUNT}}',
          },
        ],
      }
      const result = await factory.createExecutable(warp, 1, [], { envs: { AMOUNT: '500' } })
      expect(result.value).toBe(BigInt(500))
    })

    it('action resolves its own inputs', async () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const warp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'contract',
            label: 'Deposit',
            address: '{{BRIDGE}}',
            func: 'deposit',
            args: [],
            gasLimit: 200000,
            inputs: [{ name: 'Amount', as: 'AMOUNT', type: 'uint256', position: 'arg:1', source: 'field' }],
          } as WarpContractAction,
        ],
        vars: { BRIDGE: 'erd1bridge' },
      }
      const result = await factory.createExecutable(warp, 1, ['uint256:1000'])
      expect(result.args[0]).toBe('uint256:1000')
      expect(result.destination).toBe('erd1bridge')
    })

    it('interpolates multiple env references in the same arg', async () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const warp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'contract',
            label: 'Approve',
            address: 'erd1token',
            func: 'approve',
            args: ['{{TOKEN}}-{{AMOUNT}}'],
            gasLimit: 200000,
          } as WarpContractAction,
        ],
      }
      const result = await factory.createExecutable(warp, 1, [], { envs: { TOKEN: 'abc', AMOUNT: '1000' } })
      expect(result.args[0]).toBe('abc-1000')
    })

    it('interpolates nested asset properties from envs', async () => {
      const factory = new WarpFactory(config, [createMockAdapter()])
      const warp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'contract',
            label: 'Approve',
            address: '{{asset.token}}',
            func: 'approve',
            args: ['address:{{BRIDGE}}', 'uint256:{{asset.amount}}'],
            gasLimit: 200000,
          } as WarpContractAction,
        ],
        vars: { BRIDGE: 'erd1bridge' },
      }
      const result = await factory.createExecutable(warp, 1, [], {
        envs: { 'asset.token': 'EGLD', 'asset.amount': '1000000000000000000' },
      })
      expect(result.destination).toBe('EGLD')
      expect(result.args[0]).toBe('address:erd1bridge')
      expect(result.args[1]).toBe('uint256:1000000000000000000')
    })
  })


  describe('mcp actions', () => {
    it('resolves inputs for mcp actions', async () => {
      const factory = new WarpFactory(testConfig, [createMockAdapter()])
      const warp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'transfer',
            label: 'Transfer',
            address: 'erd1dest',
            value: '0',
          },
          {
            type: 'mcp',
            label: 'MCP Tool',
            destination: {
              url: 'https://mcp.example.com',
              tool: 'test_tool',
            },
            inputs: [
              { name: 'Name', type: 'string', position: 'payload:name', source: 'field' },
              { name: 'Quantity', type: 'uint256', position: 'payload:quantity', source: 'field' },
            ],
          } as WarpMcpAction,
        ],
      }
      const result = await factory.createExecutable(warp, 2, ['string:Product', 'uint256:5'])

      expect(result.resolvedInputs).toHaveLength(2)
      expect(result.resolvedInputs[0].input.name).toBe('Name')
      expect(result.resolvedInputs[0].input.position).toBe('payload:name')
      expect(result.resolvedInputs[0].value).toBe('string:Product')
      expect(result.resolvedInputs[1].input.name).toBe('Quantity')
      expect(result.resolvedInputs[1].input.position).toBe('payload:quantity')
      expect(result.resolvedInputs[1].value).toBe('uint256:5')
    })

    it('allows mcp actions without destination requirement', async () => {
      const factory = new WarpFactory(testConfig, [createMockAdapter()])
      const warp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'mcp',
            label: 'MCP Tool',
            destination: {
              url: 'https://mcp.example.com',
              tool: 'test_tool',
            },
            inputs: [],
          } as WarpMcpAction,
        ],
      }
      const result = await factory.createExecutable(warp, 1, [])

      expect(result.destination).toBe('https://mcp.example.com')
      expect(result.resolvedInputs).toEqual([])
    })

    it.each(['compute', 'state', 'mount', 'unmount'] as const)('allows %s actions without a destination', async (type) => {
      const factory = new WarpFactory(testConfig, [createMockAdapter()])
      const warp: any = {
        meta: { hash: 'abc' },
        actions: [{ type, label: type, inputs: [] }],
      }
      await expect(factory.createExecutable(warp, 1, [])).resolves.not.toThrow()
    })
  })
})

describe('getChainInfoForAction', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('uses chain from input when chain position is specified', async () => {
    const mockGetChainInfo = jest.fn().mockResolvedValue({
      name: 'mainnet',
      displayName: 'Mainnet',
      chainId: '1',
      blockTime: 6000,
      addressHrp: 'erd',
      defaultApiUrl: 'https://api.multiversx.com',
      explorerUrl: 'https://explorer.multiversx.com',
      nativeToken: {
        chain: WarpChainName.Multiversx,
        identifier: 'EGLD',
        name: 'MultiversX',
        symbol: 'EGLD',
        decimals: 18,
        logoUrl: 'https://example.com/egld-logo.png',
      },
    })
    const adapter = createMockAdapter()
    adapter.chain = 'mainnet' as any
    adapter.chainInfo = {
      name: 'mainnet' as any,
      displayName: 'Mainnet',
      chainId: '1',
      blockTime: 6000,
      addressHrp: 'erd',
      defaultApiUrl: 'https://api.multiversx.com',
      logoUrl: 'https://example.com/multiversx.png',
      nativeToken: {
        chain: WarpChainName.Multiversx,
        identifier: 'EGLD',
        name: 'MultiversX',
        symbol: 'EGLD',
        decimals: 18,
        logoUrl: 'https://example.com/egld-logo.png',
      },
    }
    adapter.registry.getChainInfo = mockGetChainInfo
    const factory = new WarpFactory(testConfig, [adapter])
    const warp = {
      ...createMockWarp(),
      actions: [
        {
          type: 'contract',
          label: 'test',
          description: 'test',
          address: 'erd1kc7v0lhqu0sclywkgeg4um8ea5nvch9psf2lf8t96j3w622qss8sav2zl8',
          func: 'testFunc',
          args: [],
          gasLimit: 1000000,
          inputs: [
            { name: 'targetChain', type: 'string', position: 'chain', source: 'field' },
            { name: 'amount', type: 'biguint', position: 'value', source: 'field' },
          ],
        } as WarpContractAction,
      ],
    }
    const chainInfo = await factory.getChainInfoForWarp(warp, ['string:mainnet', 'biguint:1000000000000000000'])
    expect(chainInfo.name).toBe('mainnet')
  })

  it('uses default chain when no chain position is specified', async () => {
    const warp = {
      ...createMockWarp(),
      actions: [
        {
          type: 'contract',
          label: 'test',
          description: 'test',
          address: 'erd1kc7v0lhqu0sclywkgeg4um8ea5nvch9psf2lf8t96j3w622qss8sav2zl8',
          func: 'testFunc',
          args: [],
          gasLimit: 1000000,
          inputs: [{ name: 'amount', type: 'biguint', position: 'value', source: 'field' }],
        } as WarpContractAction,
      ],
    }

    const factory = new WarpFactory(testConfig, [createMockAdapter()])
    const chainInfo = await factory.getChainInfoForWarp(warp, ['biguint:1000000000000000000'])

    expect(chainInfo.displayName).toBe('MultiversX') // Default chain name from config
  })

  it('handles chain position at index 0 correctly (critical bug test)', async () => {
    const mockGetChainInfo = jest.fn().mockResolvedValue({
      displayName: 'Testnet',
      chainId: 'T',
      blockTime: 6,
      addressHrp: 'erd',
      defaultApiUrl: 'https://testnet-api.multiversx.com',
      nativeToken: {
        chain: WarpChainName.Multiversx,
        identifier: 'EGLD',
        name: 'MultiversX',
        symbol: 'EGLD',
        decimals: 18,
        logoUrl: 'https://example.com/egld-logo.png',
      },
    })
    const adapter = createMockAdapter()
    adapter.chain = 'testnet' as any
    adapter.chainInfo = {
      name: 'testnet' as any,
      displayName: 'Testnet',
      chainId: 'T',
      blockTime: 6,
      addressHrp: 'erd',
      defaultApiUrl: 'https://testnet-api.multiversx.com',
      logoUrl: 'https://example.com/multiversx.png',
      nativeToken: {
        chain: WarpChainName.Multiversx,
        identifier: 'EGLD',
        name: 'MultiversX',
        symbol: 'EGLD',
        decimals: 18,
        logoUrl: 'https://example.com/egld-logo.png',
      },
    }
    adapter.registry.getChainInfo = mockGetChainInfo
    const factory = new WarpFactory(testConfig, [adapter])
    const warp = {
      ...createMockWarp(),
      actions: [
        {
          type: 'contract',
          label: 'test',
          description: 'test',
          address: 'erd1kc7v0lhqu0sclywkgeg4um8ea5nvch9psf2lf8t96j3w622qss8sav2zl8',
          func: 'testFunc',
          args: [],
          gasLimit: 1000000,
          inputs: [
            { name: 'targetChain', type: 'string', position: 'chain', source: 'field' }, // At index 0
            { name: 'amount', type: 'biguint', position: 'value', source: 'field' },
          ],
        } as WarpContractAction,
      ],
    }
    const chainInfo = await factory.getChainInfoForWarp(warp, ['string:testnet', 'biguint:500'])
    expect(chainInfo.displayName).toBe('Testnet')
  })

  it('throws error when chain input is not found at specified position', async () => {
    const warp = {
      ...createMockWarp(),
      actions: [
        {
          type: 'contract',
          label: 'test',
          description: 'test',
          address: 'erd1kc7v0lhqu0sclywkgeg4um8ea5nvch9psf2lf8t96j3w622qss8sav2zl8',
          func: 'testFunc',
          args: [],
          gasLimit: 1000000,
          inputs: [{ name: 'targetChain', type: 'string', position: 'chain', source: 'field' }],
        } as WarpContractAction,
      ],
    }

    const factory = new WarpFactory(testConfig, [createMockAdapter()])
    await expect(factory.getChainInfoForWarp(warp, [])).rejects.toThrow('Chain input not found')
  })

  it('uses default chain when no inputs are provided', async () => {
    const warp = {
      ...createMockWarp(),
      actions: [
        {
          type: 'contract',
          label: 'test',
          description: 'test',
          address: 'erd1kc7v0lhqu0sclywkgeg4um8ea5nvch9psf2lf8t96j3w622qss8sav2zl8',
          func: 'testFunc',
          args: [],
          gasLimit: 1000000,
          inputs: [{ name: 'targetChain', type: 'string', position: 'chain', source: 'field' }],
        } as WarpContractAction,
      ],
    }

    const factory = new WarpFactory(testConfig, [createMockAdapter()])
    const chainInfo = await factory.getChainInfoForWarp(warp)

    expect(chainInfo.displayName).toBe('MultiversX') // Default chain name from config
  })

  describe('asset object position notation', () => {
    it('maps asset token and amount to separate argument positions', async () => {
      const factory = new WarpFactory(createMockConfig(), [createMockAdapter()])
      const warp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'contract',
            label: 'Deposit',
            address: 'erd1bridge',
            func: 'deposit',
            args: [],
            gasLimit: 200000,
            inputs: [
              {
                name: 'Asset',
                type: 'asset',
                position: { token: 'arg:1', amount: 'arg:2' },
                source: 'field',
              },
              { name: 'Receiver', type: 'string', position: 'arg:3', source: 'field' },
            ],
          } as WarpContractAction,
        ],
      }
      const result = await factory.createExecutable(warp, 1, ['asset:EGLD|1', 'string:erd1receiver'])
      expect(result.args[0]).toBe('address:EGLD')
      expect(result.args[1]).toBe('uint256:1000000000000000000')
      expect(result.args[2]).toBe('string:erd1receiver')
    })

    it('maintains backward compatibility with string positions', async () => {
      const factory = new WarpFactory(createMockConfig(), [createMockAdapter()])
      const warp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'contract',
            label: 'Test',
            address: 'erd1contract',
            func: 'test',
            args: [],
            gasLimit: 200000,
            inputs: [
              { name: 'Token', type: 'address', position: 'arg:1', source: 'field' },
              { name: 'Amount', type: 'uint256', position: 'arg:2', source: 'field' },
            ],
          } as WarpContractAction,
        ],
      }
      const result = await factory.createExecutable(warp, 1, ['address:erd1token', 'uint256:1000'])
      expect(result.args[0]).toBe('address:erd1token')
      expect(result.args[1]).toBe('uint256:1000')
    })

    it('throws error when object position is used with non-asset type', async () => {
      const factory = new WarpFactory(createMockConfig(), [createMockAdapter()])
      const warp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'contract',
            label: 'Test',
            address: 'erd1contract',
            func: 'test',
            args: [],
            gasLimit: 200000,
            inputs: [
              {
                name: 'Token',
                type: 'address',
                position: { token: 'arg:1', amount: 'arg:2' },
                source: 'field',
              },
            ],
          } as WarpContractAction,
        ],
      }
      await expect(factory.createExecutable(warp, 1, ['address:erd1token'])).rejects.toThrow(
        'Object position is only supported for asset type'
      )
    })

    it('throws error when object position has invalid token or amount', async () => {
      const factory = new WarpFactory(createMockConfig(), [createMockAdapter()])
      const warp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'contract',
            label: 'Test',
            address: 'erd1contract',
            func: 'test',
            args: [],
            gasLimit: 200000,
            inputs: [
              {
                name: 'Asset',
                type: 'asset',
                position: { token: 'invalid', amount: 'arg:2' },
                source: 'field',
              },
            ],
          } as unknown as WarpContractAction,
        ],
      }
      await expect(factory.createExecutable(warp, 1, ['asset:EGLD|1000'])).rejects.toThrow(
        'Object position must have token and amount as arg:N'
      )
    })

    it('throws error when object position is missing token or amount', async () => {
      const factory = new WarpFactory(createMockConfig(), [createMockAdapter()])
      const warp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'contract',
            label: 'Test',
            address: 'erd1contract',
            func: 'test',
            args: [],
            gasLimit: 200000,
            inputs: [
              {
                name: 'Asset',
                type: 'asset',
                position: { token: 'arg:1' } as any,
                source: 'field',
              },
            ],
          } as WarpContractAction,
        ],
      }
      await expect(factory.createExecutable(warp, 1, ['asset:EGLD|1000'])).rejects.toThrow(
        'Object position must have token and amount as arg:N'
      )
    })

    it('handles asset with object position in different order', async () => {
      const factory = new WarpFactory(createMockConfig(), [createMockAdapter()])
      const warp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'contract',
            label: 'Deposit',
            address: 'erd1bridge',
            func: 'deposit',
            args: [],
            gasLimit: 200000,
            inputs: [
              { name: 'Receiver', type: 'string', position: 'arg:1', source: 'field' },
              {
                name: 'Asset',
                type: 'asset',
                position: { token: 'arg:2', amount: 'arg:3' },
                source: 'field',
              },
            ],
          } as WarpContractAction,
        ],
      }
      const result = await factory.createExecutable(warp, 1, ['string:erd1receiver', 'asset:EGLD|1'])
      expect(result.args[0]).toBe('string:erd1receiver')
      expect(result.args[1]).toBe('address:EGLD')
      expect(result.args[2]).toBe('uint256:1000000000000000000')
    })

    it('supports higher argument positions beyond 10', async () => {
      const factory = new WarpFactory(createMockConfig(), [createMockAdapter()])
      const warp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'contract',
            label: 'Deposit',
            address: 'erd1bridge',
            func: 'deposit',
            args: [],
            gasLimit: 200000,
            inputs: [
              {
                name: 'Asset',
                type: 'asset',
                position: { token: 'arg:3', amount: 'arg:5' },
                source: 'field',
              },
            ],
          } as WarpContractAction,
        ],
      }
      const result = await factory.createExecutable(warp, 1, ['asset:EGLD|1'])
      expect(result.args).toContain('address:EGLD')
      expect(result.args).toContain('uint256:1000000000000000000')
      expect(result.args.length).toBe(2)
    })
  })

  describe('destination/receiver with globals', () => {
    it('resolves destination from hidden input with global placeholder for transfer and contract actions', async () => {
      const mockAdapter = createMockAdapter()
      const mockWallet = {
        getPublicKey: () => 'erd1testwallet123',
      }
      mockAdapter.wallet = mockWallet as any

      const config = createMockConfig()
      config.user = {
        wallets: {
          multiversx: 'erd1testwallet123',
        },
      }

      const factory = new WarpFactory(config, [mockAdapter])

      // Test transfer action
      const transferWarp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'transfer',
            label: 'Test Transfer',
            value: '0',
            inputs: [
              {
                name: 'Receiver',
                type: 'string',
                position: 'receiver',
                source: 'hidden',
                default: '{{USER_WALLET_PUBLICKEY}}',
              },
            ],
          },
        ],
      }
      const transferResult = await factory.createExecutable(transferWarp, 1, [])
      expect(transferResult.destination).toBe('erd1testwallet123')

      // Test contract action
      const contractWarp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'contract',
            label: 'Test Contract',
            func: 'transfer',
            args: [],
            gasLimit: 1000000,
            inputs: [
              {
                name: 'Contract Address',
                type: 'address',
                position: 'destination',
                source: 'hidden',
                default: '{{USER_WALLET_PUBLICKEY}}',
              },
            ],
          } as WarpContractAction,
        ],
      }
      const contractResult = await factory.createExecutable(contractWarp, 1, [])
      expect(contractResult.destination).toBe('erd1testwallet123')
    })

    it('resolves destination from action address and input value with global placeholder', async () => {
      const mockAdapter = createMockAdapter()
      const mockWallet = {
        getPublicKey: () => 'erd1testwallet456',
      }
      mockAdapter.wallet = mockWallet as any

      const config = createMockConfig()
      config.user = {
        wallets: {
          multiversx: 'erd1testwallet456',
        },
      }

      const factory = new WarpFactory(config, [mockAdapter])

      // Test action address
      const addressWarp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'transfer',
            label: 'Test Transfer',
            address: '{{USER_WALLET_PUBLICKEY}}',
            value: '0',
          },
        ],
      }
      const addressResult = await factory.createExecutable(addressWarp, 1, [])
      expect(addressResult.destination).toBe('erd1testwallet456')

      // Test input value
      const inputWarp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'transfer',
            label: 'Test Transfer',
            value: '0',
            inputs: [
              {
                name: 'Receiver',
                type: 'string',
                position: 'receiver',
                source: 'field',
              },
            ],
          },
        ],
      }
      const inputResult = await factory.createExecutable(inputWarp, 1, ['string:{{USER_WALLET_PUBLICKEY}}'])
      expect(inputResult.destination).toBe('erd1testwallet456')
    })

    it('throws error when destination with global placeholder cannot be resolved', async () => {
      const mockAdapter = createMockAdapter()
      mockAdapter.wallet = null as any

      const config = createMockConfig()
      const factory = new WarpFactory(config, [mockAdapter])
      const warp: any = {
        meta: { hash: 'abc' },
        actions: [
          {
            type: 'transfer',
            label: 'Test Transfer',
            address: '{{USER_WALLET_PUBLICKEY}}',
            value: '0',
          },
        ],
      }
      await expect(factory.createExecutable(warp, 1, [])).rejects.toThrow('WarpActionExecutor: Destination/Receiver not provided')
    })
  })
})
