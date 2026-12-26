import { Warp } from '@joai/warps'
import { fromJsonSchema, McpServer, StandardSchemaWithJSON } from '@modelcontextprotocol/server'
import { z } from 'zod'
import { convertMcpArgsToWarpInputs } from './helpers/execution'
import { interpolatePromptWithArgs } from './helpers/prompts'
import {
  JsonSchema,
  ToolInputSchema,
  WarpMcpCapabilities,
  WarpMcpExecutor,
  WarpMcpPrompt,
  WarpMcpServerConfig,
  WarpMcpToolArgs,
  WarpMcpToolResult,
} from './types'

const APP_RESOURCE_MIME_TYPE = 'text/html;profile=mcp-app'
const RESOURCE_URI_META_KEY = 'ui/resourceUri'

const isZodShape = (value: unknown): value is Record<string, z.ZodTypeAny> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  return Object.values(value).some((v) => v instanceof z.ZodType)
}

const processInputSchema = (inputSchema: ToolInputSchema): StandardSchemaWithJSON | undefined => {
  if (!inputSchema) return undefined
  if ('_zod' in inputSchema) return (inputSchema as { _zod: z.ZodTypeAny })._zod as StandardSchemaWithJSON
  if (isZodShape(inputSchema)) return z.object(inputSchema)
  return fromJsonSchema(inputSchema as JsonSchema)
}

const buildPromptArgsSchema = (prompt: WarpMcpPrompt): StandardSchemaWithJSON | undefined => {
  if (!prompt.arguments || prompt.arguments.length === 0) return undefined

  const shape: Record<string, z.ZodTypeAny> = {}
  for (const arg of prompt.arguments) {
    let argSchema: z.ZodTypeAny = z.string()
    if (arg.description) argSchema = argSchema.describe(arg.description)
    if (!arg.required) argSchema = argSchema.optional()
    shape[arg.name] = argSchema
  }
  return z.object(shape)
}

const isMcpAppResource = (uri: string, mimeType?: string): boolean => {
  if (uri.startsWith('ui://')) return true
  return mimeType?.includes('profile=mcp-app') ?? false
}

const withAppResourceUri = <T extends { _meta?: Record<string, unknown> }>(definition: T, resourceUri: string): T => ({
  ...definition,
  _meta: { ...definition._meta, [RESOURCE_URI_META_KEY]: resourceUri },
})

const READ_ONLY_HTTP_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])
const DESTRUCTIVE_HTTP_METHODS = new Set(['DELETE', 'PUT', 'PATCH'])
const DESTRUCTIVE_INTENT_PATTERN =
  /(delete|remove|clear|revoke|void|dispose|cancel|merge|upsert|replace|reset|archive|unpublish|transfer|redeem|launch|send|broadcast)/i

type WarpActionLike = Warp['actions'][number]

const getCollectMethod = (action: WarpActionLike): string | null => {
  if (action.type !== 'collect') return 'GET'
  const destination = (action as { destination?: unknown }).destination
  if (!destination) return null
  if (typeof destination === 'string') return 'GET'
  if (typeof destination === 'object' && !Array.isArray(destination)) {
    const method = (destination as { method?: unknown }).method
    if (typeof method === 'string' && method.trim()) return method.trim().toUpperCase()
  }
  return null
}

const isWriteAction = (action: WarpActionLike): boolean => {
  const actionType = String(action.type)
  if (actionType === 'transfer' || actionType === 'contract' || actionType === 'esdt') return true
  if (actionType === 'collect') {
    const method = getCollectMethod(action)
    return method === null || !READ_ONLY_HTTP_METHODS.has(method)
  }
  if (actionType === 'state') return (action as { op?: unknown }).op !== 'read'
  if (actionType === 'mcp' || actionType === 'inline') return true
  return false
}

const isDestructiveAction = (warp: Warp, action: WarpActionLike): boolean => {
  const actionType = String(action.type)
  if (actionType === 'transfer' || actionType === 'contract' || actionType === 'esdt') return true
  if (actionType === 'collect') {
    const method = getCollectMethod(action)
    if (method !== null && DESTRUCTIVE_HTTP_METHODS.has(method)) return true
  }
  if (actionType === 'state' && (action as { op?: unknown }).op === 'clear') return true

  const label = `${warp.name ?? ''} ${warp.meta?.identifier ?? ''}`
  return DESTRUCTIVE_INTENT_PATTERN.test(label)
}

/**
 * Tool annotations derived from warp actions (required for marketplace approval).
 * readOnlyHint = true only when every action is read-only (query/compute or HTTP GET);
 * destructiveHint = true for irreversible or overwriting writes (chain transactions,
 * DELETE/PUT/PATCH, or destructive-intent warp names); openWorldHint = true because
 * all warp tools interact with external networks.
 */
const buildToolAnnotations = (warp: Warp) => {
  const actions = warp.actions ?? []
  const isReadOnly = actions.length > 0 && actions.every((action) => !isWriteAction(action))
  const destructive = actions.some((action) => isDestructiveAction(warp, action))
  return {
    readOnlyHint: isReadOnly,
    destructiveHint: !isReadOnly && destructive,
    openWorldHint: true,
    idempotentHint: isReadOnly,
  }
}

export const MCP_PROTOCOL_VERSION = '2026-07-28'

const DEFAULT_PROTOCOL_VERSIONS = [MCP_PROTOCOL_VERSION]

export const createMcpServerFromWarps = (
  config: WarpMcpServerConfig,
  warps: Warp[],
  capabilities: WarpMcpCapabilities[],
  executor: WarpMcpExecutor
): McpServer => {
  const server = new McpServer(
    { name: config.name, version: config.version || '1.0.0' },
    { supportedProtocolVersions: config.supportedProtocolVersions ?? DEFAULT_PROTOCOL_VERSIONS },
  )

  for (let i = 0; i < capabilities.length; i++) {
    const { tool, resource, prompt } = capabilities[i]
    const warp = warps[i]

    if (tool) {
      const inputSchema = processInputSchema(tool.inputSchema) ?? z.object({})
      const toolDefinition = {
        description: tool.description || '',
        inputSchema,
        annotations: buildToolAnnotations(warp),
        ...(tool.meta && { _meta: tool.meta }),
      }

      const toolHandler = async (args: unknown): Promise<WarpMcpToolResult> => {
        const inputs = convertMcpArgsToWarpInputs(warp, (args ?? {}) as WarpMcpToolArgs)
        const result = await executor(warp, inputs)
        return result
      }

      if (tool.meta?.ui?.resourceUri) {
        server.registerTool(tool.name, withAppResourceUri(toolDefinition, tool.meta.ui.resourceUri), toolHandler)
      } else {
        server.registerTool(tool.name, toolDefinition, toolHandler)
      }
    }

    if (resource) {
      const isAppResource = isMcpAppResource(resource.uri, resource.mimeType)
      const mimeType = isAppResource ? resource.mimeType || APP_RESOURCE_MIME_TYPE : resource.mimeType
      const meta = resource.meta as Record<string, unknown> | undefined

      server.registerResource(
        resource.name || resource.uri,
        resource.uri,
        { description: resource.description, mimeType, ...(meta && { _meta: meta }) },
        async () => {
          const content: { uri: string; text: string; mimeType?: string; _meta?: Record<string, unknown> } = {
            uri: resource.uri,
            text: resource.content || '',
            mimeType,
          }
          if (meta) content._meta = meta
          return { contents: [content] }
        }
      )
    }

    if (prompt) {
      server.registerPrompt(
        prompt.name,
        {
          description: prompt.description || '',
          argsSchema: buildPromptArgsSchema(prompt) ?? z.object({}),
        },
        (args: unknown) => {
          const interpolatedPrompt = interpolatePromptWithArgs(prompt.prompt, (args ?? {}) as Record<string, string>)
          return {
            messages: [{ role: 'user' as const, content: { type: 'text' as const, text: interpolatedPrompt } }],
          }
        }
      )
    }
  }

  return server
}
