import { WarpSerializer } from './WarpSerializer'
import { WarpFactory } from './WarpFactory'
import { WarpConstants, WarpInputTypes } from './constants'
import { WarpStructValue } from './types'

describe('WarpSerializer', () => {
  let serializer: WarpSerializer

  beforeEach(() => {
    serializer = new WarpSerializer()
  })

  describe('nativeToString', () => {
    it('serializes address values', () => {
      const result = serializer.nativeToString('address', 'erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqplllst77y4l')
      expect(result).toBe('address:erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqplllst77y4l')
    })

    it('serializes bool values', () => {
      expect(serializer.nativeToString('bool', true)).toBe('bool:true')
      expect(serializer.nativeToString('bool', false)).toBe('bool:false')
    })

    it('serializes biguint values', () => {
      const bigValue = BigInt('1234567890')
      expect(serializer.nativeToString('biguint', bigValue)).toBe('biguint:1234567890')
    })

    it('serializes uint values', () => {
      expect(serializer.nativeToString('uint64', 123)).toBe('uint64:123')
      expect(serializer.nativeToString('uint32', 456)).toBe('uint32:456')
      expect(serializer.nativeToString('uint16', 789)).toBe('uint16:789')
      expect(serializer.nativeToString('uint8', 255)).toBe('uint8:255')
    })

    it('serializes decimal values', () => {
      expect(serializer.nativeToString('decimal', 4.9)).toBe('decimal:4.9')
      expect(serializer.nativeToString('float', 4.9)).toBe('decimal:4.9')
      expect(serializer.nativeToString('decimal', 20)).toBe('decimal:20')
    })

    it('serializes decimal struct fields', () => {
      expect(serializer.nativeToString('struct', { _name: 'Test', price: 4.9 })).toBe('struct(Test):(price:decimal)4.9')
    })

    it('serializes string values', () => {
      expect(serializer.nativeToString('string', 'hello')).toBe('string:hello')
    })

    it('serializes hex values', () => {
      expect(serializer.nativeToString('hex', '0x1234')).toBe('hex:0x1234')
    })

    it('serializes datetime values as ISO 8601 strings', () => {
      expect(serializer.nativeToString('datetime', '2026-04-19T00:00:00.000Z')).toBe('datetime:2026-04-19T00:00:00.000Z')
    })

    it('serializes datetime values with timezone offset', () => {
      expect(serializer.nativeToString('datetime', '2026-04-19T10:30:00+02:00')).toBe('datetime:2026-04-19T10:30:00+02:00')
    })

    it('serializes datetime values with milliseconds', () => {
      expect(serializer.nativeToString('datetime', '2026-04-19T08:15:30.123Z')).toBe('datetime:2026-04-19T08:15:30.123Z')
    })

    it('serializes datetime via WarpInputTypes.Datetime constant', () => {
      expect(serializer.nativeToString(WarpInputTypes.Datetime, '2026-04-19T00:00:00.000Z')).toBe('datetime:2026-04-19T00:00:00.000Z')
    })

    it('serializes token values via type registry', () => {
      // Mock type registry with token handler
      const mockTypeRegistry = {
        hasType: (type: string) => type === 'token',
        getHandler: (type: string) => ({
          stringToNative: (value: string) => value,
          nativeToString: (value: any) => `token:${value}`,
        }),
        registerType: () => {},
        getRegisteredTypes: () => ['token'],
        registerTypeAlias: () => {},
        getAlias: () => undefined,
        resolveType: (type: string) => type,
      }
      const serializerWithRegistry = new WarpSerializer({ typeRegistry: mockTypeRegistry as any })
      expect(serializerWithRegistry.nativeToString('token', 'TOKEN-123456')).toBe('token:TOKEN-123456')
    })

    it('serializes list values via type registry alias', () => {
      // Mock type registry with list as alias for vector
      const mockTypeRegistry = {
        hasType: (type: string) => type === 'list' || type === 'vector',
        getHandler: (type: string) => {
          if (type === 'list') {
            // Return vector handler for list alias
            return {
              stringToNative: (value: string) => {
                // Vector handler logic
                const [baseType, listValues] = value.split(':', 2)
                const values = listValues ? listValues.split(',') : []
                return values.map((v) => `${baseType}:${v}`)
              },
              nativeToString: (value: any) => {
                // Vector handler logic
                if (!Array.isArray(value)) return 'vector:'
                if (value.length === 0) return 'vector:'
                const firstValue = value[0]
                if (typeof firstValue === 'string' && firstValue.includes(':')) {
                  const baseType = firstValue.split(':')[0]
                  const values = value.map((v) => v.split(':')[1] || '')
                  return `vector:${baseType}:${values.join(',')}`
                }
                return 'vector:'
              },
            }
          }
          return undefined
        },
        registerType: () => {},
        registerTypeAlias: () => {},
        getRegisteredTypes: () => ['list', 'vector'],
        getAlias: () => undefined,
        resolveType: (type: string) => type,
      }
      const serializerWithRegistry = new WarpSerializer({ typeRegistry: mockTypeRegistry as any })
      expect(serializerWithRegistry.nativeToString('list', ['string:hello', 'string:world'])).toBe('vector:string:hello,world')
    })

    it('serializes list values via alias to core vector type', () => {
      // Mock type registry with list as alias for core vector type
      const mockTypeRegistry = {
        hasType: (type: string) => type === 'list',
        getHandler: (type: string) => undefined, // No handler for core types
        getAlias: (type: string) => (type === 'list' ? 'vector' : undefined),
        resolveType: (type: string) => (type === 'list' ? 'vector' : type),
        registerType: () => {},
        registerTypeAlias: () => {},
        getRegisteredTypes: () => ['list'],
      }
      const serializerWithRegistry = new WarpSerializer({ typeRegistry: mockTypeRegistry as any })
      // Should use core vector serialization
      expect(serializerWithRegistry.nativeToString('list', ['hello', 'world'])).toBe('vector:hello,world')
    })

    it('serializes asset values', () => {
      const assetValue = { identifier: 'AAA-123456-05', amount: BigInt(100) }
      expect(serializer.nativeToString('asset', assetValue)).toBe('asset:AAA-123456-05|100')
    })

    it('serializes tuple values', () => {
      const tupleValue = ['hello', 123]
      expect(serializer.nativeToString('tuple', tupleValue)).toBe('tuple:hello,123')
    })

    it('serializes struct values', () => {
      const structValue = { _name: 'User', name: 'world', age: 456 }
      expect(serializer.nativeToString('struct', structValue)).toBe('struct(User):(name:string)world,(age:uint32)456')
    })

    it('serializes complex struct with address', () => {
      const structValue = {
        _name: 'Person',
        name: 'Alex',
        age: 34,
        wallet: 'erd1kc7v0lhqu0sclywkgeg4um8ea5nvch9psf2lf8t96j3w622qss8sav2zl8',
      }
      expect(serializer.nativeToString('struct', structValue)).toBe(
        'struct(Person):(name:string)Alex,(age:uint32)34,(wallet:string)erd1kc7v0lhqu0sclywkgeg4um8ea5nvch9psf2lf8t96j3w622qss8sav2zl8'
      )
    })

    it('throws error when struct object lacks _name property', () => {
      const structValue = { name: 'world', age: 456 }
      expect(() => serializer.nativeToString('struct', structValue)).toThrow(
        'Struct objects must have a _name property to specify the struct name'
      )
    })

    it('serializes vector of tuples', () => {
      const vectorValue = ['tuple(uint64|biguint):1,1000000', 'tuple(uint64|biguint):2,2000000', 'tuple(uint64|biguint):3,3000000']
      expect(serializer.nativeToString('vector', vectorValue)).toBe('vector:tuple(uint64|biguint):1|1000000,2|2000000,3|3000000')
    })

    it('serializes vector of structs', () => {
      const vectorValue = [
        'struct(User):(name:string)Alice,(age:uint32)25',
        'struct(User):(name:string)Bob,(age:uint32)30',
        'struct(User):(name:string)Charlie,(age:uint32)35',
      ]
      expect(serializer.nativeToString('vector', vectorValue)).toBe(
        `vector:struct(User):(name:string)Alice,(age:uint32)25${WarpConstants.ArgStructSeparator}(name:string)Bob,(age:uint32)30${WarpConstants.ArgStructSeparator}(name:string)Charlie,(age:uint32)35`
      )
    })

    it('serializes empty vector returns proper format', () => {
      const result = serializer.nativeToString('vector', [])
      expect(result).toBe('vector:')
    })
  })

  describe('stringToNative', () => {
    it('deserializes null', () => {
      const result = serializer.stringToNative('null')
      expect(result[0]).toBe('null')
      expect(result[1]).toBe(null)
    })

    it('deserializes decimal values', () => {
      expect(serializer.stringToNative('decimal:4.9')).toEqual(['decimal', 4.9])
      expect(serializer.stringToNative('decimal:20')).toEqual(['decimal', 20])
    })

    it('rejects invalid decimal values', () => {
      expect(() => serializer.stringToNative('decimal:abc')).toThrow()
      expect(() => serializer.stringToNative('decimal:')).toThrow()
    })

    it('resolves decimal aliases', () => {
      expect(serializer.stringToNative('float:4.9')).toEqual(['decimal', 4.9])
    })

    it('deserializes option', () => {
      const result = serializer.stringToNative('option:string:hello')
      expect(result[0]).toBe('option:string')
      expect(result[1]).toBe('hello')
    })

    it('deserializes option with missing value', () => {
      const result = serializer.stringToNative('option:string')
      expect(result[0]).toBe('option:string')
      expect(result[1]).toBe(null)
    })
    it('deserializes vector of u64', () => {
      const result = serializer.stringToNative('vector:uint64:123,456,789')
      expect(result[0]).toBe('vector:uint64')
      const values = result[1] as BigInt[]
      expect(values[0].toString()).toBe('123')
      expect(values[1].toString()).toBe('456')
      expect(values[2].toString()).toBe('789')
    })

    it('deserializes vector of tuple', function () {
      const result = serializer.stringToNative('vector:tuple(string|uint64):abc|123,def|456,ghi|789')

      expect(result[0]).toBe('vector:tuple(string|uint64)')
      const values = result[1] as [string, BigInt][]
      expect(values[0][0].toString()).toBe('abc')
      expect(values[0][1].toString()).toBe('123')
      expect(values[1][0].toString()).toBe('def')
      expect(values[1][1].toString()).toBe('456')
      expect(values[2][0].toString()).toBe('ghi')
      expect(values[2][1].toString()).toBe('789')
    })

    it('deserializes vector of empty values', () => {
      const result = serializer.stringToNative('vector:string:')
      expect(result[0]).toBe('vector:string')
      expect(result[1]).toEqual([])
    })

    it('deserializes empty vector returns array not undefined', () => {
      const result = serializer.stringToNative('vector:string:')
      expect(result[0]).toBe('vector:string')
      expect(Array.isArray(result[1])).toBe(true)
      expect(result[1]).toEqual([])
    })

    it('deserializes vector of structs', () => {
      const result = serializer.stringToNative(
        `vector:struct(User):(name:string)Alice,(age:uint32)25${WarpConstants.ArgStructSeparator}(name:string)Bob,(age:uint32)30${WarpConstants.ArgStructSeparator}(name:string)Charlie,(age:uint32)35`
      )

      expect(result[0]).toBe('vector:struct(User)')
      const values = result[1] as WarpStructValue[]
      expect(values).toHaveLength(3)

      expect(values[0]._name).toBe('User')
      expect(values[0].name).toBe('Alice')
      expect(values[0].age).toBe(25)

      expect(values[1]._name).toBe('User')
      expect(values[1].name).toBe('Bob')
      expect(values[1].age).toBe(30)

      expect(values[2]._name).toBe('User')
      expect(values[2].name).toBe('Charlie')
      expect(values[2].age).toBe(35)
    })

    it('deserializes tuple values', () => {
      const result = serializer.stringToNative('tuple(string|uint64):hello|123')
      expect(result[0]).toBe('tuple(string|uint64)')
      const values = result[1] as [string, BigInt][]
      expect(values[0].toString()).toBe('hello')
      expect(values[1].toString()).toBe('123')
    })

    it('deserializes struct values', () => {
      const result = serializer.stringToNative('struct(User):(name:string)world,(age:uint32)456')
      expect(result[0]).toBe('struct(User)')
      const obj = result[1] as WarpStructValue
      expect(obj._name).toBe('User')
      expect(obj.name).toBe('world')
      expect(obj.age).toBe(456)
    })

    it('deserializes complex struct with address', () => {
      const serialized =
        'struct(Person):(name:string)Alex,(age:uint32)34,(wallet:string)erd1kc7v0lhqu0sclywkgeg4um8ea5nvch9psf2lf8t96j3w622qss8sav2zl8'
      const [type, deserialized] = serializer.stringToNative(serialized)
      expect(type).toBe('struct(Person)')
      expect(deserialized).toEqual({
        _name: 'Person',
        name: 'Alex',
        age: 34,
        wallet: 'erd1kc7v0lhqu0sclywkgeg4um8ea5nvch9psf2lf8t96j3w622qss8sav2zl8',
      })
    })

    it('throws error when deserializing struct without name', () => {
      expect(() => serializer.stringToNative('struct:(name:string)world,(age:uint32)456')).toThrow(
        'Struct type must include a name in the format struct(Name)'
      )
    })

    it('deserializes string values', () => {
      expect(serializer.stringToNative('string:hello')).toEqual(['string', 'hello'])
    })

    it('deserializes chain input type as string', () => {
      expect(serializer.stringToNative('chain:multiversx')).toEqual(['chain', 'multiversx'])
      expect(serializer.stringToNative('chain:solana')).toEqual(['chain', 'solana'])
    })

    it('deserializes nft input type as string', () => {
      expect(serializer.stringToNative('nft:NFT-abc123')).toEqual(['nft', 'NFT-abc123'])
    })

    it('deserializes email input type as string', () => {
      expect(serializer.stringToNative('email:user@example.com')).toEqual(['email', 'user@example.com'])
    })

    it('deserializes textarea input type as string', () => {
      expect(serializer.stringToNative('textarea:some long text')).toEqual(['textarea', 'some long text'])
    })

    it('deserializes file input type as string', () => {
      expect(serializer.stringToNative('file:https://example.com/doc.pdf')).toEqual(['file', 'https://example.com/doc.pdf'])
    })

    it('deserializes json input type', () => {
      expect(serializer.stringToNative('json:["abc123","def456"]')).toEqual(['json', ['abc123', 'def456']])
    })

    it('serializes json output type', () => {
      const result = serializer.nativeToString('json', ['abc123', 'def456'])
      expect(result).toBe('json:["abc123","def456"]')
    })

    it('roundtrips json values through nativeToString and stringToNative', () => {
      const serialized = serializer.nativeToString('json', ['abc123', 'def456'])
      const [type, value] = serializer.stringToNative(serialized)
      expect(type).toBe('json')
      expect(value).toEqual(['abc123', 'def456'])
    })

    it('handles json objects', () => {
      const tagline = '{"de":"Handball aus Hollabrunn","en":"Handball from Hollabrunn"}'
      const typed = serializer.nativeToString('json', tagline)
      expect(typed).toBe('json:{"de":"Handball aus Hollabrunn","en":"Handball from Hollabrunn"}')
      const [type, value] = serializer.stringToNative(typed)
      expect(type).toBe('json')
      expect(value).toEqual({ de: 'Handball aus Hollabrunn', en: 'Handball from Hollabrunn' })
    })

    it('handles json array of invite objects', () => {
      const invites = [{ email: 'a@b.com', role: 'admin' }]
      const typed = serializer.nativeToString('json', JSON.stringify(invites))
      expect(typed).toBe('json:[{"email":"a@b.com","role":"admin"}]')
      const [type, value] = serializer.stringToNative(typed)
      expect(type).toBe('json')
      expect(value).toEqual([{ email: 'a@b.com', role: 'admin' }])
    })

    it('handles getStringTypedInputs for json fields', () => {
      const factory = new WarpFactory({ currentUrl: 'https://test.com' } as any, {} as any)
      const action = {
        inputs: [
          { name: 'Tagline', as: 'tagline', type: 'json' as any, source: 'field' as any },
          { name: 'Name', as: 'name', type: 'string' as any, source: 'field' as any },
        ],
      } as any
      const typed = factory.getStringTypedInputs(action, ['{"de":"test"}', 'MyTeam'])
      expect(typed[0]).toBe('json:{"de":"test"}')
      expect(typed[1]).toBe('string:MyTeam')
    })

    it('deserializes token values via type registry', () => {
      // Mock type registry with token handler
      const mockTypeRegistry = {
        hasType: (type: string) => type === 'token',
        getHandler: (type: string) => ({
          stringToNative: (value: string) => value,
          nativeToString: (value: any) => `token:${value}`,
        }),
        registerType: () => {},
        getRegisteredTypes: () => ['token'],
        registerTypeAlias: () => {},
        getAlias: () => undefined,
        resolveType: (type: string) => type,
      }
      const serializerWithRegistry = new WarpSerializer({ typeRegistry: mockTypeRegistry as any })
      expect(serializerWithRegistry.stringToNative('token:TOKEN-123456')).toEqual(['token', 'TOKEN-123456'])
    })

    it('deserializes list values via type registry alias', () => {
      // Mock type registry with list as alias for vector
      const mockTypeRegistry = {
        hasType: (type: string) => type === 'list' || type === 'vector',
        getHandler: (type: string) => {
          if (type === 'list') {
            // Return vector handler for list alias
            return {
              stringToNative: (value: string) => {
                // Vector handler logic
                const [baseType, listValues] = value.split(':', 2)
                const values = listValues ? listValues.split(',') : []
                return values.map((v) => `${baseType}:${v}`)
              },
              nativeToString: (value: any) => {
                // Vector handler logic
                if (!Array.isArray(value)) return 'vector:'
                if (value.length === 0) return 'vector:'
                const firstValue = value[0]
                if (typeof firstValue === 'string' && firstValue.includes(':')) {
                  const baseType = firstValue.split(':')[0]
                  const values = value.map((v) => v.split(':')[1] || '')
                  return `vector:${baseType}:${values.join(',')}`
                }
                return 'vector:'
              },
            }
          }
          return undefined
        },
        registerType: () => {},
        registerTypeAlias: () => {},
        getRegisteredTypes: () => ['list', 'vector'],
        getAlias: () => undefined,
        resolveType: (type: string) => type,
      }
      const serializerWithRegistry = new WarpSerializer({ typeRegistry: mockTypeRegistry as any })
      expect(serializerWithRegistry.stringToNative('list:string:hello,world')).toEqual(['list', ['string:hello', 'string:world']])
    })

    it('deserializes list values via alias to core vector type', () => {
      // Mock type registry with list as alias for core vector type
      const mockTypeRegistry = {
        hasType: (type: string) => type === 'list',
        getHandler: (type: string) => undefined, // No handler for core types
        getAlias: (type: string) => (type === 'list' ? 'vector' : undefined),
        resolveType: (type: string) => (type === 'list' ? 'vector' : type),
        registerType: () => {},
        registerTypeAlias: () => {},
        getRegisteredTypes: () => ['list'],
      }
      const serializerWithRegistry = new WarpSerializer({ typeRegistry: mockTypeRegistry as any })
      // Should use core vector deserialization
      expect(serializerWithRegistry.stringToNative('list:string:hello,world')).toEqual(['list', ['hello', 'world']])
    })

    it('deserializes uint values', () => {
      expect(serializer.stringToNative('uint8:255')).toEqual(['uint8', 255])
      expect(serializer.stringToNative('uint16:789')).toEqual(['uint16', 789])
      expect(serializer.stringToNative('uint32:456')).toEqual(['uint32', 456])
    })

    it('deserializes uint64 values', () => {
      const result = serializer.stringToNative('uint64:1234567890')
      expect(result[0]).toBe('uint64')
      expect(result[1]?.toString()).toBe('1234567890')
    })

    it('deserializes biguint values', () => {
      const result = serializer.stringToNative('biguint:1234567890')
      expect(result[0]).toBe('biguint')
      expect(result[1]?.toString()).toBe('1234567890')
    })

    it('deserializes bool values', () => {
      expect(serializer.stringToNative('bool:true')).toEqual(['bool', true])
      expect(serializer.stringToNative('bool:false')).toEqual(['bool', false])
    })

    it('deserializes address values', () => {
      const address = 'erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqplllst77y4l'
      const result = serializer.stringToNative(`address:${address}`)
      expect(result).toEqual(['address', address])
    })

    it('deserializes hex values', () => {
      expect(serializer.stringToNative('hex:0x1234')).toEqual(['hex', '0x1234'])
    })

    it('deserializes datetime UTC values', () => {
      expect(serializer.stringToNative('datetime:2026-04-19T00:00:00.000Z')).toEqual(['datetime', '2026-04-19T00:00:00.000Z'])
    })

    it('deserializes datetime values with timezone offset', () => {
      expect(serializer.stringToNative('datetime:2026-04-19T10:30:00+02:00')).toEqual(['datetime', '2026-04-19T10:30:00+02:00'])
    })

    it('deserializes datetime values with milliseconds', () => {
      expect(serializer.stringToNative('datetime:2026-04-19T08:15:30.123Z')).toEqual(['datetime', '2026-04-19T08:15:30.123Z'])
    })

    it('preserves type tag as datetime not string on deserialize', () => {
      const [type] = serializer.stringToNative('datetime:2026-04-19T00:00:00.000Z')
      expect(type).toBe('datetime')
      expect(type).not.toBe('string')
    })

    it('roundtrips datetime values through nativeToString and stringToNative', () => {
      const iso = '2026-04-19T14:00:00.000Z'
      const serialized = serializer.nativeToString('datetime', iso)
      const [type, value] = serializer.stringToNative(serialized)
      expect(type).toBe('datetime')
      expect(value).toBe(iso)
    })

    it('deserializes asset values', () => {
      const result = serializer.stringToNative('asset:AAA-123456-05|100')
      expect(result[0]).toBe('asset')
      expect(result[1]).toEqual({ identifier: 'AAA-123456-05', amount: BigInt(100) })
    })

    it('roundtrips asset values with decimals', () => {
      const serialized = 'asset:USDC-123456|1000000|6'
      const [type, value] = serializer.stringToNative(serialized)

      expect(value).toEqual({ identifier: 'USDC-123456', amount: 1000000n, decimals: 6 })
      expect(serializer.nativeToString(type, value)).toBe(serialized)
    })

    it('resolves type aliases in stringToNative', () => {
      expect(serializer.stringToNative('boolean:true')).toEqual(['bool', true])
      expect(serializer.stringToNative('boolean:false')).toEqual(['bool', false])
      expect(serializer.stringToNative('integer:42')).toEqual(['uint32', 42])
      expect(serializer.stringToNative('number:99')).toEqual(['decimal', 99])
      expect(serializer.stringToNative('number:48.5625817')).toEqual(['decimal', 48.5625817])
      expect(serializer.stringToNative('text:hello')).toEqual(['string', 'hello'])
    })

    it('resolves type aliases in nativeToString', () => {
      expect(serializer.nativeToString('boolean' as any, true)).toBe('bool:true')
      expect(serializer.nativeToString('integer' as any, 42)).toBe('uint32:42')
      expect(serializer.nativeToString('number' as any, 99)).toBe('decimal:99')
      expect(serializer.nativeToString('number' as any, 48.5625817)).toBe('decimal:48.5625817')
      expect(serializer.nativeToString('text' as any, 'hello')).toBe('string:hello')
    })

    describe('array type syntax (type[])', () => {
      it('deserializes string[]', () => {
        expect(serializer.stringToNative('string[]:["abc","def"]')).toEqual(['string[]', ['abc', 'def']])
      })

      it('serializes string[]', () => {
        expect(serializer.nativeToString('string[]', ['abc', 'def'])).toBe('string[]:["abc","def"]')
      })

      it('roundtrips string[]', () => {
        const serialized = serializer.nativeToString('string[]', ['abc', 'def'])
        const [type, value] = serializer.stringToNative(serialized)
        expect(type).toBe('string[]')
        expect(value).toEqual(['abc', 'def'])
      })

      it('deserializes number[]', () => {
        expect(serializer.stringToNative('number[]:[42,99]')).toEqual(['number[]', [42, 99]])
      })

      it('serializes number[]', () => {
        expect(serializer.nativeToString('number[]', [42, 99])).toBe('number[]:[42,99]')
      })

      it('deserializes bool[]', () => {
        expect(serializer.stringToNative('bool[]:[true,false]')).toEqual(['bool[]', [true, false]])
      })

      it('serializes bool[]', () => {
        expect(serializer.nativeToString('bool[]', [true, false])).toBe('bool[]:[true,false]')
      })

      it('deserializes uint32[]', () => {
        expect(serializer.stringToNative('uint32[]:[1,2,3]')).toEqual(['uint32[]', [1, 2, 3]])
      })

      it('serializes uint32[]', () => {
        expect(serializer.nativeToString('uint32[]', [1, 2, 3])).toBe('uint32[]:[1,2,3]')
      })

      it('deserializes empty string[]', () => {
        expect(serializer.stringToNative('string[]:[]')).toEqual(['string[]', []])
      })

      it('serializes empty string[]', () => {
        expect(serializer.nativeToString('string[]', [])).toBe('string[]:[]')
      })

      it('deserializes empty string[] value as empty array', () => {
        expect(serializer.stringToNative('string[]:')).toEqual(['string[]', []])
      })

      it('falls back to raw string on malformed JSON', () => {
        expect(serializer.stringToNative('string[]:not-json')).toEqual(['string[]', 'not-json'])
      })

      it('serializes string[] from JSON-string value (query param flow)', () => {
        expect(serializer.nativeToString('string[]', '["abc","def"]')).toBe('string[]:["abc","def"]')
      })

      it('roundtrips string[] through nativeToString from JSON-string value', () => {
        const serialized = serializer.nativeToString('string[]', '["abc","def"]')
        const [type, value] = serializer.stringToNative(serialized)
        expect(type).toBe('string[]')
        expect(value).toEqual(['abc', 'def'])
      })

      it('serializes empty string[] from empty JSON-string value', () => {
        expect(serializer.nativeToString('string[]', '[]')).toBe('string[]:[]')
      })

      it('serializes address[]', () => {
        expect(serializer.nativeToString('address[]', ['erd1abc', 'erd1def'])).toBe('address[]:["erd1abc","erd1def"]')
      })

      it('deserializes uint32[] empty value as empty array', () => {
        expect(serializer.stringToNative('uint32[]:')).toEqual(['uint32[]', []])
      })

      it('deserializes number[] empty value as empty array', () => {
        expect(serializer.stringToNative('number[]:')).toEqual(['number[]', []])
      })

      it('deserializes bool[] empty value as empty array', () => {
        expect(serializer.stringToNative('bool[]:')).toEqual(['bool[]', []])
      })

      it('preserves type tag on roundtrip', () => {
        const serialized = serializer.nativeToString('uint32[]', [1, 2])
        const [type] = serializer.stringToNative(serialized)
        expect(type).toBe('uint32[]')
      })
    })
  })
})
