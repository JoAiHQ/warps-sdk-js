# @joai/warps-mcp

## 12.3.4

### Patch Changes

- Derive accurate `readOnlyHint` and `destructiveHint` tool annotations from HTTP methods and warp action intent, treat collect actions without a destination as writes, and update the MCP SDK dependencies to 2.5.

## 12.3.3

### Patch Changes

- Treat collect actions without a destination as non-read-only writes.

## 12.3.2

### Patch Changes

- Derive accurate `readOnlyHint` and `destructiveHint` tool annotations from HTTP methods and warp action intent.

## 12.3.1

### Patch Changes

- ca601b3: Treat the `number` input alias as a decimal number instead of `uint64`, and map JSON Schema `number`/`integer` to `decimal`/`uint64` when converting MCP tools. Fractional values such as coordinates and prices no longer fail with a BigInt conversion error.
- Updated dependencies [ca601b3]
- Updated dependencies [8245141]
  - @joai/warps@5.2.0

## 12.3.0

### Minor Changes

- 698ccc5: Upgrade the MCP SDK to 2.4.0 and default generated servers to the modern 2026-07-28 protocol.

## 12.2.2

### Patch Changes

- f477ae2: Keep omitted warp inputs distinct from explicit empty values: omitted inputs are left out of mapped payloads, explicit empty strings are sent as empty, and contract args keep their slot.
- Updated dependencies [f477ae2]
  - @joai/warps@5.0.4

## 12.2.1

### Patch Changes

- Updated dependencies [9311ea2]
- Updated dependencies [4a18331]
  - @joai/warps@5.0.0

## 12.2.0

### Minor Changes

- 1f3d7a6: Migrate to @modelcontextprotocol v2 (server/client package split). Drops the v1 SDK, `@modelcontextprotocol/ext-apps`, and zod-compat helpers; annotates warp tools from their action types; executes MCP actions via the v2 client.

### Patch Changes

- Updated dependencies [1f3d7a6]
  - @joai/warps@4.40.0

## 12.1.0

### Minor Changes

- f8bb7a8: Add `AppMcpConfig` type and `buildAppMcpResourceMeta` helper for MCP Apps resource metadata. Applies secure defaults (CSP, permissions, border) for the `meta.ui` block expected by MCP Apps clients.

## 12.0.1

### Patch Changes

- 39548a2: Action pipeline with output chaining, state, loops, and prompt generation
  - **Output chaining**: Each action's output accumulates into a shared bag, available to subsequent actions via `{{KEY}}` placeholders
  - **`onPromptGenerate` handler**: SDK calls host for LLM text generation during prompt actions, sets `output.MESSAGE`
  - **State actions in SDK**: Read/write/clear handled via SDK cache with `scope` parameter for isolation
  - **Loop actions in SDK**: When-condition evaluation, iteration tracking, and `onLoop` handler for host re-execution
  - **`onMountAction` handler**: Mount/unmount actions delegated to host
  - **Removed `primary` field**: Auto-detection via `getWarpInputAction()` (first non-pipeline action)
  - **Removed `primaryResolvedInputs`**: Output chaining via envs replaces cross-action input fallbacks
  - **Removed `buildInputBag` primaryInputs parameter**: No more `{{primary.NAME}}` pattern
  - **`isWarpActionAutoExecute`**: Links require explicit `auto: true`, removed unused `warp` parameter
  - **`scope` parameter**: On `execute()` meta for state and loop key isolation
  - **`stop()` method**: On `WarpExecutor` to halt loop re-executions

  ### Breaking changes
  - `getWarpPrimaryAction` renamed to `getWarpInputAction`
  - `primary` field removed from all action types
  - `isWarpActionAutoExecute(action)` — second `warp` parameter removed
  - `applyInputs(text, inputs, serializer)` — fourth `primaryInputs` parameter removed
  - `buildInputBag(inputs, serializer)` — third `primaryInputs` parameter removed
  - `ExecutionHandlers` has new optional fields: `onPromptGenerate`, `onMountAction`, `onLoop`

- Updated dependencies [39548a2]
- Updated dependencies [549aa26]
  - @joai/warps@4.15.0

## 12.0.0

### Patch Changes

- Updated dependencies [bfae938]
  - @joai/warps@4.5.0

## 11.0.0

### Patch Changes

- Updated dependencies [34dabea]
  - @joai/warps@4.4.0

## 10.0.0

### Patch Changes

- Updated dependencies [1f9c145]
  - @joai/warps@4.3.0

## 9.0.0

### Patch Changes

- Updated dependencies [2ec1a65]
  - @joai/warps@4.2.0

## 8.0.0

### Patch Changes

- Updated dependencies [3bea31e]
  - @joai/warps@4.1.0

## 7.0.1

### Patch Changes

- 87e48dc: Fix prompt action type error by resolving platform-specific values

## 7.0.0

### Patch Changes

- Updated dependencies [9ed23b2]
  - @joai/warps@4.0.0

## 6.0.0

### Patch Changes

- Updated dependencies [9251911]
  - @joai/warps@3.5.0

## 5.1.0

### Minor Changes

- 0dab057: MCP apps support: upgraded ext-apps to 1.1.2, improved app resource registration with metadata and mime type handling, refined types (permissions as object, typed tool visibility, stricter ToolMeta index signature), removed OpenAI-specific defaults.

## 5.0.0

### Patch Changes

- Updated dependencies [f7aabdf]
  - @joai/warps@3.4.0

## 4.0.0

### Patch Changes

- Updated dependencies
  - @joai/warps@3.3.0

## 3.0.0

### Patch Changes

- Updated dependencies [c55b591]
  - @joai/warps@3.2.0

## 2.0.0

### Patch Changes

- Updated dependencies [8562c8e]
  - @joai/warps@3.1.0

## 1.0.2

### Patch Changes

- 1c4aba1: Update MCP tool name derivation to use removeWarpChainPrefix and keep original separators.
- Updated dependencies [44000d0]
  - @joai/warps@3.0.2

## 1.0.1

### Patch Changes

- 7759fe1: fix mcp execs

## 1.0.0

### Major Changes

- 1608055: migrate to joai org

### Minor Changes

- cb88c00: update mcp
- d6e3b78: add mcp prompts
- 431c050: migrate to mcp apps
- 496987c: add mcp

### Patch Changes

- 3943ac1: update mcp
- 6016b18: upgrade deps
- cea5da8: update mcp
- 3f2ec79: update mcp
- 33da03e: update mcp
- 5dd8d65: update mcp tool names
- cfaf851: update mcp
- 83faa9d: update mcp
- 756bdf0: update build
- 5eadd0f: update mcp
- add9df6: update mcp tool names
- 39e840c: add mcp tool result meta field
- 9953e4b: update mcp
- d27f2b9: update warp ui templating
- 155602e: add warps to mcp conversion
- 1effbd5: update mcp
- bc56a43: update mcp
- b7bd1d6: upgrade deps
- e9a5a8d: update mcp
- 37866b6: update mcp ui
- 91f4117: update mcp
- de6bee8: update mcp
- a4cc396: update mcp
- 91f4117: add warp uis"
- a8c2010: add mcp types warp prefixes
- 878134a: update mcp
- 78a9d3f: update mcp
- 0200834: add tool result structured content field
- 5cb7ad7: update mcp
- 5f4c4bb: update build
- 2ffd873: update mcp
- Updated dependencies [6dc80d4]
- Updated dependencies [e145b00]
- Updated dependencies [1565180]
- Updated dependencies [e13b84e]
- Updated dependencies [1ee3790]
- Updated dependencies [6016b18]
- Updated dependencies [6aaf181]
- Updated dependencies [62a9872]
- Updated dependencies [2422598]
- Updated dependencies [1f9aa05]
- Updated dependencies [b674296]
- Updated dependencies [5b50409]
- Updated dependencies [bf64bcf]
- Updated dependencies [4a5076c]
- Updated dependencies [c390d84]
- Updated dependencies [d3a902d]
- Updated dependencies [3d5fb6c]
- Updated dependencies [ecc89cc]
- Updated dependencies [01e5545]
- Updated dependencies [d14ce36]
- Updated dependencies [15c79ad]
- Updated dependencies [c721f10]
- Updated dependencies [790aa8e]
- Updated dependencies [0956fc2]
- Updated dependencies [74eaaca]
- Updated dependencies [ac6195b]
- Updated dependencies [2f7e079]
- Updated dependencies [ece9c33]
- Updated dependencies [f842245]
- Updated dependencies [d54c656]
- Updated dependencies [cff4951]
- Updated dependencies [0a7a600]
- Updated dependencies [52413c2]
- Updated dependencies [8396ad3]
- Updated dependencies [1e09810]
- Updated dependencies [042a162]
- Updated dependencies [e35c4ae]
- Updated dependencies [67b18b2]
- Updated dependencies [c919e13]
- Updated dependencies [ed0d334]
- Updated dependencies [4aab0b2]
- Updated dependencies [9518f3f]
- Updated dependencies [cc79e6b]
- Updated dependencies [47a02a1]
- Updated dependencies [af8225c]
- Updated dependencies [29942ac]
- Updated dependencies [1fa32fc]
- Updated dependencies [fc92560]
- Updated dependencies [24d7d13]
- Updated dependencies [77980a4]
- Updated dependencies [ea6a310]
- Updated dependencies [7062a92]
- Updated dependencies [8113897]
- Updated dependencies [67223b1]
- Updated dependencies [51471f3]
- Updated dependencies [5321a6b]
- Updated dependencies [4731910]
- Updated dependencies [36f2e89]
- Updated dependencies [b6a76d9]
- Updated dependencies [6f02004]
- Updated dependencies [924b053]
- Updated dependencies [dca45d6]
- Updated dependencies [ba2711c]
- Updated dependencies [ea04086]
- Updated dependencies [b8988d5]
- Updated dependencies [a08385f]
- Updated dependencies [e354f53]
- Updated dependencies [8c61537]
- Updated dependencies [f67aea4]
- Updated dependencies [bf84508]
- Updated dependencies [68b361c]
- Updated dependencies [13b6127]
- Updated dependencies [836d6a8]
- Updated dependencies [caf0979]
- Updated dependencies [f372b98]
- Updated dependencies [a7696aa]
- Updated dependencies [685f80f]
- Updated dependencies [a37cb66]
- Updated dependencies [40e26de]
- Updated dependencies [90d2716]
- Updated dependencies [29b84b6]
- Updated dependencies [0e291f6]
- Updated dependencies [755115e]
- Updated dependencies [430edc0]
- Updated dependencies [e1fdbfb]
- Updated dependencies [ad9af2a]
- Updated dependencies [b6fbfef]
- Updated dependencies [5c50caf]
- Updated dependencies [6a6fa41]
- Updated dependencies [d791a5c]
- Updated dependencies [62f31d0]
- Updated dependencies [9953e4b]
- Updated dependencies [b7c77a6]
- Updated dependencies [18bac26]
- Updated dependencies [050ec48]
- Updated dependencies [ffb78b9]
- Updated dependencies [1608055]
- Updated dependencies [c680090]
- Updated dependencies [3dbc599]
- Updated dependencies [35c63e0]
- Updated dependencies [1460f4e]
- Updated dependencies [df20c26]
- Updated dependencies [fe5ae46]
- Updated dependencies [dedea75]
- Updated dependencies [dfaea22]
- Updated dependencies [0378c4e]
- Updated dependencies [c4287f5]
- Updated dependencies [a0c17ea]
- Updated dependencies [68ef882]
- Updated dependencies [4e09d48]
- Updated dependencies [40e8470]
- Updated dependencies [02ce817]
- Updated dependencies [b7bd1d6]
- Updated dependencies [517e93c]
- Updated dependencies [455faa2]
- Updated dependencies [ae4d46e]
- Updated dependencies [785b1cd]
- Updated dependencies [3ad6ca0]
- Updated dependencies [b22adbf]
- Updated dependencies [552fe5e]
- Updated dependencies [795b560]
- Updated dependencies [451e003]
- Updated dependencies [1957541]
- Updated dependencies [e69c5b9]
- Updated dependencies [51ab733]
- Updated dependencies [8d57441]
- Updated dependencies [440b74e]
- Updated dependencies [f2a9fa4]
- Updated dependencies [08f2815]
- Updated dependencies [bcce744]
- Updated dependencies [4af1b7d]
- Updated dependencies [19db0e8]
- Updated dependencies [7885ddd]
- Updated dependencies [986eb76]
- Updated dependencies [c51a381]
- Updated dependencies [53cdfdd]
- Updated dependencies [0d85c51]
- Updated dependencies [6a4249c]
- Updated dependencies [694c989]
- Updated dependencies [0016189]
- Updated dependencies [67f44af]
- Updated dependencies [b6277da]
- Updated dependencies [fd56907]
- Updated dependencies [fcea985]
- Updated dependencies [0d9bbc7]
- Updated dependencies [d9bb08c]
- Updated dependencies [68aadaf]
- Updated dependencies [0cf15c7]
- Updated dependencies [cf418e1]
- Updated dependencies [d639fab]
- Updated dependencies [eff7bda]
- Updated dependencies [b66881b]
- Updated dependencies [a6d698b]
- Updated dependencies [92e516d]
- Updated dependencies [52a0958]
- Updated dependencies [e546232]
- Updated dependencies [dd226b9]
- Updated dependencies [735334a]
- Updated dependencies [1f7ba22]
- Updated dependencies [522ea70]
- Updated dependencies [f243b65]
- Updated dependencies [1e420bd]
- Updated dependencies [90f1a05]
- Updated dependencies [f9628d4]
- Updated dependencies [d48e19b]
- Updated dependencies [66cd2fd]
- Updated dependencies [9b46d12]
- Updated dependencies [9f77831]
- Updated dependencies [970fc74]
- Updated dependencies [7a96317]
- Updated dependencies [f1781da]
- Updated dependencies [627badf]
- Updated dependencies [88f92f7]
- Updated dependencies [73c3a6e]
- Updated dependencies [d1393e9]
- Updated dependencies [3bd42a7]
- Updated dependencies [c8b0a9b]
- Updated dependencies [f6ee4e7]
- Updated dependencies [0a56c3f]
- Updated dependencies [9f92c0d]
- Updated dependencies [d139b82]
- Updated dependencies [8a3c7c5]
- Updated dependencies [3f391a6]
- Updated dependencies [12ea059]
- Updated dependencies [472039c]
- Updated dependencies [aa0d529]
- Updated dependencies [9a4d7b7]
- Updated dependencies [8e3d840]
- Updated dependencies [cef7d58]
- Updated dependencies [4d143d7]
- Updated dependencies [6b15123]
- Updated dependencies [c3b3728]
- Updated dependencies [8739a1f]
- Updated dependencies [27a5e55]
- Updated dependencies [073d9d9]
- Updated dependencies [5d02aa5]
- Updated dependencies [c113bf6]
- Updated dependencies [7c563e5]
- Updated dependencies [fa98f00]
- Updated dependencies [91f4117]
- Updated dependencies [59047d1]
- Updated dependencies [c2c95c7]
- Updated dependencies [14b21c0]
- Updated dependencies [2c038bf]
- Updated dependencies [d919b6e]
- Updated dependencies [4eed1a3]
- Updated dependencies [1de97fd]
- Updated dependencies [e97ec34]
- Updated dependencies [06ad967]
- Updated dependencies [7299456]
- Updated dependencies [4ce5b8c]
- Updated dependencies [f371878]
- Updated dependencies [92c2d54]
- Updated dependencies [ca86180]
- Updated dependencies [496987c]
- Updated dependencies [0d22c03]
- Updated dependencies [0476e7e]
- Updated dependencies [3e86317]
- Updated dependencies [d71157b]
- Updated dependencies [657d125]
- Updated dependencies [396f7bb]
- Updated dependencies [93fbd3d]
- Updated dependencies [80d0af8]
- Updated dependencies [53f5231]
- Updated dependencies [57685fc]
- Updated dependencies [98a47e1]
- Updated dependencies [1a32114]
- Updated dependencies [54bed31]
- Updated dependencies [4f0d6a7]
- Updated dependencies [bd2031e]
- Updated dependencies [822d380]
- Updated dependencies [f0fccb0]
- Updated dependencies [6cbd2f2]
- Updated dependencies [9b2716f]
- Updated dependencies [588aaf3]
- Updated dependencies [7173aa3]
- Updated dependencies [3cbdf74]
- Updated dependencies [df98dcd]
- Updated dependencies [d647f6a]
- Updated dependencies [eb57e0d]
- Updated dependencies [65baae4]
- Updated dependencies [ace8d3e]
- Updated dependencies [3926ed6]
- Updated dependencies [df7ab42]
- Updated dependencies [d005120]
- Updated dependencies [17100a4]
- Updated dependencies [38bb15f]
- Updated dependencies [71bcf40]
- Updated dependencies [1613364]
  - @joai/warps@3.0.0

## 1.0.0-beta.36

### Minor Changes

- 431c050: migrate to mcp apps

## 1.0.0-beta.35

### Patch Changes

- 39e840c: add mcp tool result meta field
- a8c2010: add mcp types warp prefixes

## 1.0.0-beta.34

### Patch Changes

- 0200834: add tool result structured content field

## 1.0.0-beta.33

### Patch Changes

- 2ffd873: update mcp
- Updated dependencies [ecc89cc]
  - @joai/warps@3.0.0-beta.200

## 1.0.0-beta.32

### Patch Changes

- 78a9d3f: update mcp

## 1.0.0-beta.31

### Patch Changes

- 5dd8d65: update mcp tool names

## 1.0.0-beta.30

### Patch Changes

- add9df6: update mcp tool names

## 1.0.0-beta.29

### Patch Changes

- d27f2b9: update warp ui templating

## 1.0.0-beta.28

### Patch Changes

- 37866b6: update mcp ui

## 1.0.0-beta.27

### Major Changes

- 1608055: migrate to joai org

### Minor Changes

- d6e3b78: add mcp prompts

### Patch Changes

- 3f2ec79: update mcp
- Updated dependencies [1608055]
  - @joai/warps@3.0.0-beta.198

## 1.0.0-beta.26

### Patch Changes

- a4cc396: update mcp

## 1.0.0-beta.25

### Patch Changes

- Updated dependencies [d54c656]
  - @joai/warps@3.0.0-beta.196

## 1.0.0-beta.24

### Patch Changes

- Updated dependencies [6f02004]
  - @joai/warps@3.0.0-beta.195

## 1.0.0-beta.23

### Patch Changes

- Updated dependencies [0016189]
- Updated dependencies [57685fc]
  - @joai/warps@3.0.0-beta.189

## 1.0.0-beta.22

### Patch Changes

- Updated dependencies [d1393e9]
- Updated dependencies [aa0d529]
  - @joai/warps@3.0.0-beta.188

## 1.0.0-beta.21

### Patch Changes

- Updated dependencies [f67aea4]
- Updated dependencies [3e86317]
  - @joai/warps@3.0.0-beta.184

## 1.0.0-beta.20

### Patch Changes

- b7bd1d6: upgrade deps
- Updated dependencies [b7bd1d6]
  - @joai/warps@3.0.0-beta.176

## 1.0.0-beta.19

### Patch Changes

- Updated dependencies [552fe5e]
- Updated dependencies [e97ec34]
  - @joai/warps@3.0.0-beta.175

## 1.0.0-beta.18

### Patch Changes

- Updated dependencies [90f1a05]
  - @joai/warps@3.0.0-beta.174

## 1.0.0-beta.17

### Patch Changes

- de6bee8: update mcp

## 1.0.0-beta.16

### Patch Changes

- 1effbd5: update mcp
- update mcp

## 1.0.0-beta.15

### Patch Changes

- update mcp

## 1.0.0-beta.14

### Patch Changes

- 91f4117: update mcp
- 91f4117: add warp uis"
- Updated dependencies [91f4117]
  - @joai/warps@3.0.0-beta.173

## 1.0.0-beta.13

### Patch Changes

- 33da03e: update mcp

## 1.0.0-beta.12

### Patch Changes

- 5f4c4bb: update build

## 1.0.0-beta.11

### Patch Changes

- 756bdf0: update build

## 1.0.0-beta.10

### Patch Changes

- 3943ac1: update mcp

## 1.0.0-beta.9

### Patch Changes

- e9a5a8d: update mcp

## 1.0.0-beta.8

### Patch Changes

- cfaf851: update mcp

## 1.0.0-beta.7

### Patch Changes

- 83faa9d: update mcp

## 1.0.0-beta.6

### Patch Changes

- 878134a: update mcp

## 1.0.0-beta.5

### Patch Changes

- 155602e: add warps to mcp conversion

## 1.0.0-beta.4

### Patch Changes

- cea5da8: update mcp
- Updated dependencies [5d02aa5]
  - @joai/warps@3.0.0-beta.172

## 1.0.0-beta.3

### Minor Changes

- cb88c00: update mcp

## 1.0.0-beta.2

### Patch Changes

- 9953e4b: update mcp
- Updated dependencies [9953e4b]
  - @joai/warps@3.0.0-beta.171

## 1.0.0-beta.1

### Patch Changes

- 5eadd0f: update mcp
- Updated dependencies [68ef882]
  - @joai/warps@3.0.0-beta.170

## 1.0.0-beta.0

### Minor Changes

- 496987c: add mcp

### Patch Changes

- 6016b18: upgrade deps
- Updated dependencies [6016b18]
- Updated dependencies [496987c]
  - @joai/warps@3.0.0-beta.169
