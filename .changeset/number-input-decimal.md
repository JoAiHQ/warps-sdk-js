---
"@joai/warps": patch
"@joai/warps-mcp": patch
---

Treat the `number` input alias as a decimal number instead of `uint64`, and map JSON Schema `number`/`integer` to `decimal`/`uint64` when converting MCP tools. Fractional values such as coordinates and prices no longer fail with a BigInt conversion error.
