const mockMcpServerCtor = jest.fn()

jest.mock('@modelcontextprotocol/server', () => ({
  McpServer: mockMcpServerCtor,
  fromJsonSchema: (schema: unknown) => ({ __jsonSchema: schema }),
}))

import { createMcpServerFromWarps } from './server'

const createMockServerInstance = () => ({
  registerTool: jest.fn(),
  registerResource: jest.fn(),
  registerPrompt: jest.fn(),
})

describe('createMcpServerFromWarps', () => {
  let server: ReturnType<typeof createMockServerInstance>

  beforeEach(() => {
    jest.clearAllMocks()
    server = createMockServerInstance()
    mockMcpServerCtor.mockImplementation(() => server)
  })

  it('defaults to modern MCP protocol only', () => {
    createMcpServerFromWarps({ name: 'test-server' }, [], [], jest.fn())

    expect(mockMcpServerCtor).toHaveBeenCalledWith(
      { name: 'test-server', version: '1.0.0' },
      { supportedProtocolVersions: ['2026-07-28'] }
    )
  })

  it('allows an explicit modern protocol configuration', () => {
    createMcpServerFromWarps({ name: 'test-server', supportedProtocolVersions: ['2026-07-28'] }, [], [], jest.fn())

    expect(mockMcpServerCtor).toHaveBeenCalledWith(
      { name: 'test-server', version: '1.0.0' },
      { supportedProtocolVersions: ['2026-07-28'] }
    )
  })

  it('marks GET collect tools read-only and annotations on registered tools', () => {
    const warp = {
      name: 'JoAi: List contacts',
      meta: { identifier: '@joai-contact-list' },
      actions: [{ type: 'collect', destination: { url: 'https://api.example.com/contacts', method: 'GET' } }],
    } as any
    const capability = {
      tool: { name: 'joai-contact-list', description: 'List contacts', inputSchema: { type: 'object', properties: {} } },
    } as any

    createMcpServerFromWarps({ name: 'test-server' }, [warp], [capability], jest.fn())

    expect(server.registerTool).toHaveBeenCalledTimes(1)
    expect(server.registerTool.mock.calls[0]?.[1]).toMatchObject({
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: true, idempotentHint: true },
    })
  })

  it('marks HTTP writes non-read-only and destructive per method and intent', () => {
    const warps = [
      {
        name: 'JoAi: Create item',
        meta: { identifier: '@joai-item-create' },
        actions: [{ type: 'collect', destination: { url: 'https://api.example.com/items', method: 'POST' } }],
      },
      {
        name: 'JoAi: Update item',
        meta: { identifier: '@joai-item-update' },
        actions: [{ type: 'collect', destination: { url: 'https://api.example.com/items/1', method: 'PATCH' } }],
      },
      {
        name: 'JoAi: Contact merge',
        meta: { identifier: '@joai-contact-merge' },
        actions: [{ type: 'collect', destination: { url: 'https://api.example.com/contacts/merge', method: 'POST' } }],
      },
    ] as any[]
    const capabilities = warps.map((_, index) => ({
      tool: { name: `tool-${index}`, description: 'tool', inputSchema: { type: 'object', properties: {} } },
    })) as any[]

    createMcpServerFromWarps({ name: 'test-server' }, warps, capabilities, jest.fn())

    expect(server.registerTool.mock.calls[0]?.[1]).toMatchObject({
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true, idempotentHint: false },
    })
    expect(server.registerTool.mock.calls[1]?.[1]).toMatchObject({
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true, idempotentHint: false },
    })
    expect(server.registerTool.mock.calls[2]?.[1]).toMatchObject({
      annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: true, idempotentHint: false },
    })
  })

  it('treats collect actions without a destination as non-read-only writes', () => {
    const warp = {
      name: 'JoAi: User onboarding',
      meta: { identifier: '@joai-user-onboarding' },
      actions: [{ type: 'collect', inputs: [] }],
    } as any
    createMcpServerFromWarps(
      { name: 'test-server' },
      [warp],
      [{ tool: { name: 'joai-user-onboarding', description: 'Onboarding', inputSchema: { type: 'object', properties: {} } } } as any],
      jest.fn()
    )

    expect(server.registerTool.mock.calls[0]?.[1]).toMatchObject({
      annotations: { readOnlyHint: false, openWorldHint: true, idempotentHint: false },
    })
  })

  it('passes MCP app ui permissions through on resources', async () => {
    createMcpServerFromWarps(
      { name: 'test-server' },
      [{ name: 'test-warp' } as any],
      [
        {
          resource: {
            name: 'test-ui',
            uri: 'ui://widget/test',
            mimeType: 'text/html;profile=mcp-app',
            content: '<html></html>',
            meta: {
              ui: {
                permissions: {
                  camera: {},
                  clipboardWrite: {},
                },
              },
            },
          },
        },
      ],
      jest.fn()
    )

    expect(server.registerResource).toHaveBeenCalledTimes(1)
    expect(server.registerResource.mock.calls[0]?.[2]).toMatchObject({
      _meta: {
        ui: {
          permissions: {
            camera: {},
            clipboardWrite: {},
          },
        },
      },
    })
    const resourceHandler = server.registerResource.mock.calls[0]?.[3] as () => Promise<{ contents: Array<Record<string, any>> }>
    expect(resourceHandler).toBeDefined()

    const result = await resourceHandler()
    expect(result.contents[0]?._meta?.ui?.permissions).toEqual({
      camera: {},
      clipboardWrite: {},
    })
  })

  it('preserves non-ui metadata on MCP app resources', async () => {
    createMcpServerFromWarps(
      { name: 'test-server' },
      [{ name: 'test-warp' } as any],
      [
        {
          resource: {
            name: 'test-ui',
            uri: 'ui://widget/test',
            mimeType: 'text/html;profile=mcp-app',
            content: '<html></html>',
            meta: {
              ui: {
                permissions: { microphone: {} },
              },
              custom: { hello: 'world' },
            },
          },
        },
      ],
      jest.fn()
    )

    const resourceHandler = server.registerResource.mock.calls[0]?.[3] as () => Promise<{ contents: Array<Record<string, any>> }>
    const result = await resourceHandler()

    expect(result.contents[0]?._meta).toMatchObject({
      ui: { permissions: { microphone: {} } },
      custom: { hello: 'world' },
    })
  })

  it('registers ui:// resources as MCP app resources even when mimeType is omitted', () => {
    createMcpServerFromWarps(
      { name: 'test-server' },
      [{ name: 'test-warp' } as any],
      [
        {
          resource: {
            name: 'test-ui',
            uri: 'ui://widget/test-no-mime',
            content: '<html></html>',
          },
        },
      ],
      jest.fn()
    )

    expect(server.registerResource).toHaveBeenCalledTimes(1)
    expect(server.registerResource.mock.calls[0]?.[1]).toBe('ui://widget/test-no-mime')
    expect(server.registerResource.mock.calls[0]?.[2]).toMatchObject({ mimeType: 'text/html;profile=mcp-app' })
  })
})
