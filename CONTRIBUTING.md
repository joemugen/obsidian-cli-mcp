# Contributing to obsidian-cli-mcp

Thank you for your interest in contributing! This document covers everything you need to get started.

## Table of Contents

- [Development setup](#development-setup)
- [Architecture](#architecture)
- [Key design decisions](#key-design-decisions)
- [Adding a new tool](#adding-a-new-tool)
- [TDD workflow](#tdd-workflow)
- [Code style](#code-style)
- [Commit conventions](#commit-conventions)
- [Pull request guidelines](#pull-request-guidelines)

---

## Development setup

```bash
git clone https://github.com/joemugen/obsidian-cli-mcp.git
cd obsidian-cli-mcp
npm install
```

```bash
npm test              # run unit tests
npm run test:watch    # watch mode
npm run test:coverage # coverage report
npm run build         # compile TypeScript → dist/
npm run dev           # run with tsx (no build step)
npm run lint          # ESLint
npm run format        # Prettier
```

> **Tool catalog:** the landing page lists the tools from the source. If you change a tool's name, title or description, or register a tool, `docs/tools.json` and `docs/index.html` must be regenerated (`node scripts/gen-catalog.mjs`) and committed with the change; `npm test` fails until they are. To have git do it at each commit, run `git config core.hooksPath .githooks` once in your clone.

> **Requirement:** Obsidian must be running locally for end-to-end manual tests.
> If `obsidian` is not in your `PATH`, point `OBSIDIAN_BIN` to the registered CLI — see [README](./README.md#configuration).

---

## Architecture

```
src/
├── index.ts                    # entrypoint — detects stdio vs HTTP
├── server.ts                   # McpServer creation + tool registration
├── opt-in-tool-groups.ts       # registers a tool group only when its env var is "1"
├── transports/
│   ├── stdio.ts
│   └── http.ts                 # Fastify + StreamableHTTPServerTransport
├── services/
│   └── obsidian-cli.service.ts # spawn() wrapper around the CLI binary
└── tools/
    ├── notes/        # 13 tools
    ├── vault/        # 9 tools
    ├── search/       # 3 tools
    ├── properties/   # 4 tools
    ├── tags/         # 2 tools
    ├── links/        # 5 tools
    ├── daily/        # 3 tools
    ├── tasks/        # 3 tools
    ├── templates/    # 3 tools
    ├── bookmarks/    # 2 tools
    ├── plugins/      # 7 tools
    ├── history/      # 5 tools
    ├── sync/         # 6 tools
    ├── bases/        # 4 tools
    ├── workspace/    # 11 tools
    ├── commands/     # 4 tools
    ├── themes/       # 5 tools
    ├── snippets/     # 4 tools
    ├── web/          # 1 tool  (Web viewer core plugin)
    ├── publish/      # 6 tools (Publish core plugin)
    ├── dev/          # 11 tools (opt-in: OBSIDIAN_ENABLE_DEV_TOOLS=1)
    ├── lifecycle/    # 4 tools (opt-in: OBSIDIAN_ENABLE_DEV_TOOLS=1)
    ├── core-plugin-command.ts  # shared runner for core-plugin commands
    └── on-off-flag.ts          # bare on/off flag for toggle commands
```

Each domain directory contains one file per tool, following the pattern `{action}-{noun}.tool.ts`.
Tests mirror the same structure under `tests/tools/`.

---

## Key design decisions

### `spawn` instead of `execFile`

The Obsidian CLI is Electron-based. Electron can emit fatal errors and crash the process after writing its output. `spawn` captures stdout in real-time via `data` events, so the output is preserved even if the process crashes afterward.

### ENV injection (`HOME` / `TMPDIR` / `USER`)

MCP clients (e.g. Claude Desktop) only propagate env vars explicitly listed in their config. Without `HOME`, `TMPDIR` and `USER`, the CLI cannot find its IPC socket to communicate with the running Obsidian app. The service injects these automatically.

On macOS, `os.tmpdir()` returns `/tmp` when `TMPDIR` is unset — but Obsidian needs the real per-user temp dir (`/var/folders/…/T/`), obtained via `getconf DARWIN_USER_TEMP_DIR`.

### `isError: true` on CLI errors

Returns structured errors instead of throwing, so the LLM can recover and retry rather than crashing the tool call.

### Core-plugin commands report errors on stdout

When a command is unavailable (its core plugin is disabled), the CLI prints `Error: …` on stdout, and `cli.run` resolves whatever the exit code (it only rejects when the process cannot be spawned). Tools for core-plugin commands go through `runCorePluginCommand` (`src/tools/core-plugin-command.ts`), which turns that line into `isError: true`, and name the required plugin in their description.

### Tool descriptions drive discoverability

With 100+ tools, MCP clients use lazy loading and semantic search to select tools. Vague descriptions cause the client to answer from general knowledge instead of calling the tool. Every tool description must include intent keywords and explicit usage guidance (e.g. _"Use this when the user asks…"_).

---

## Adding a new tool

Every tool follows the same two-file pattern: a test file first (TDD), then the implementation.

### 1. Write the test

```typescript
// tests/tools/{domain}/{action}-{noun}.tool.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../../src/services/obsidian-cli.service.js'
import { registerMyTool, myToolHandler } from '../../../src/tools/{domain}/{action}-{noun}.tool.js'

describe('obsidian_my_tool', () => {
  let cli: ObsidianCliService

  beforeEach(() => {
    cli = { run: vi.fn().mockResolvedValue('output') } as unknown as ObsidianCliService
  })

  it('calls CLI with the correct command', async () => {
    await myToolHandler({ param: 'value', vault: undefined }, cli)
    expect(cli.run).toHaveBeenCalledWith('cli:command', { param: 'value', vault: undefined })
  })

  it('returns CLI output as text content', async () => {
    const result = await myToolHandler({ vault: undefined }, cli)
    expect(result).toEqual({ content: [{ type: 'text', text: 'output' }] })
  })

  it('returns isError:true when CLI fails', async () => {
    vi.mocked(cli.run).mockRejectedValue(new Error('CLI error'))
    const result = await myToolHandler({ vault: undefined }, cli)
    expect(result).toEqual({ isError: true, content: [{ type: 'text', text: 'CLI error' }] })
  })

  it('registers the tool on the server', () => {
    const server = { registerTool: vi.fn() } as unknown as McpServer
    registerMyTool(server, cli)
    expect(server.registerTool).toHaveBeenCalledWith('obsidian_my_tool', expect.any(Object), expect.any(Function))
  })
})
```

### 2. Implement the tool

```typescript
// src/tools/{domain}/{action}-{noun}.tool.ts
import { z } from 'zod'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'

type MyToolParams = {
  param: string | undefined
  vault: string | undefined
}

export async function myToolHandler(params: MyToolParams, cli: ObsidianCliService) {
  try {
    const output = await cli.run('cli:command', params)
    return { content: [{ type: 'text' as const, text: output }] }
  } catch (error) {
    return { isError: true, content: [{ type: 'text' as const, text: (error as Error).message }] }
  }
}

export function registerMyTool(server: McpServer, cli: ObsidianCliService): void {
  server.registerTool(
    'obsidian_my_tool',
    {
      title: 'My Tool',
      description: 'What this tool does. Use this when the user asks about X or wants to Y.',
      inputSchema: {
        param: z.string().optional().describe('Description of the parameter'),
        vault: z.string().optional().describe('Vault name. Uses default vault if omitted.'),
      },
    },
    (params) => myToolHandler(params, cli),
  )
}
```

### 3. Register in `server.ts`

Add the import and the `register*Tool(server, cli)` call in `src/server.ts`, following the existing pattern.

### Opt-in tool groups

Tools that act on the running app rather than on notes are not registered by default. A group is a register function plus the env var that enables it, listed in `OPT_IN_TOOL_GROUPS` in `src/server.ts`:

```typescript
const OPT_IN_TOOL_GROUPS: readonly OptInToolGroup[] = [
  { envVar: 'OBSIDIAN_ENABLE_DEV_TOOLS', register: registerDevTools },
  { envVar: 'OBSIDIAN_ENABLE_DEV_TOOLS', register: registerLifecycleTools },
]
```

To add a group: create `src/tools/<group>/register-<group>-tools.ts` calling each `register*Tool`, add one entry to that list, and document the variable in the README. The group is registered only when its variable is exactly `1`. Two groups may share a variable: the developer tools and the app lifecycle tools (`sync` on/off, `plugins:restrict`, `reload`, `restart`) are both enabled by `OBSIDIAN_ENABLE_DEV_TOOLS`. `createServer(env)` takes the environment as a parameter so tests can check both cases (see `tests/server.test.ts`). In an opt-in group, start the description of any tool that runs arbitrary code or writes outside the vault with `SENSITIVE:`.

### 4. Update `README.md`

Add a row to the relevant domain table in the Tools section, and update the tool count in the README intro and the per-folder counts in the Architecture block above.

---

## TDD workflow

Tests are mandatory for every tool. The workflow is strict:

1. **Write the failing test** — run `npm run test:watch`, confirm it fails
2. **Implement the minimum code** to make it pass
3. **Refactor** if needed, keeping tests green
4. Run `npm test` before committing

No implementation without a test. No exceptions unless it's an exploratory spike (and spikes are not merged).

---

## Code style

- TypeScript strict mode — no `any` unless unavoidable
- ESLint + Prettier enforced — run `npm run lint && npm run format` before committing
- Explicit types preferred over inference for public-facing functions
- No comments that restate what the code already says

---

## Commit conventions

This project follows [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add obsidian_my_tool for X
fix: handle empty output from CLI on Linux
docs: update Claude Desktop config path for Windows
test: add missing edge cases for obsidian_search
refactor: extract vault resolution to shared helper
```

Scope is optional but welcome: `feat(plugins): add enable/disable tools`.

---

## Pull request guidelines

- **One concern per PR** — don't mix features, fixes and refactors
- **Tests must pass** — `npm test` must be green
- **Description** — explain the _why_, not just the _what_
- **New tools** — must include a README update and full test coverage
- **Breaking changes** — flag them explicitly in the PR description

For significant changes, open an issue first to discuss the approach.

---

## Release process

### Versioning

This project follows [Semantic Versioning](https://semver.org/):

| Bump | When |
|------|------|
| `patch` | Bug fixes, doc updates, no new tools |
| `minor` | New tools, backward-compatible changes |
| `major` | Breaking changes (renamed tools, removed params, transport changes) |

Pre-releases use the `major.minor.patch-tag.N` format: `1.2.0-beta.1`, `2.0.0-rc.1`.

### Cutting a stable release

```bash
# 1. Make sure master is clean and tests pass
npm test

# 2. Bump the version (updates package.json + creates a git tag)
npm version patch   # or minor / major

# 3. Push the commit and the tag
git push origin master --tags
```

The `release` workflow triggers automatically on tag push and will:
1. Fail fast if the tag does not match the `package.json` version
2. Run lint + build + tests
3. Publish to npm with tag `latest`, with [provenance](https://docs.npmjs.com/generating-provenance-statements)
4. Create a GitHub Release with auto-generated notes

Before bumping, add the new version's section to `CHANGELOG.md`.

### Cutting a pre-release

```bash
# 1. Set the pre-release version manually
npm version 1.2.0-beta.1 --no-git-tag-version
git add package.json
git commit -m "chore: bump version to 1.2.0-beta.1"

# 2. Tag and push
git tag v1.2.0-beta.1
git push origin master --tags
```

The `release` workflow detects the `-` in the tag and will:
1. Publish to npm with tag `next` (installable via `npx @joemugen/obsidian-cli-mcp@next`)
2. Create a GitHub Release marked as **pre-release**

### npm trusted publishing

The release job publishes without any npm token: npm checks that the request comes from this
repository's `release.yml` (OpenID Connect, hence `id-token: write`). Configure it once on
npmjs.com, in `Packages → @joemugen/obsidian-cli-mcp → Settings → Trusted publishing → GitHub Actions`:

| Field | Value |
|-------|-------|
| Organization or user | `joemugen` |
| Repository | `obsidian-cli-mcp` |
| Workflow filename | `release.yml` |
| Environment name | *(empty)* |

npm does not check the configuration when it is saved: a mistake only shows at the first publish.
Publishing needs npm >= 11.5.1, which the workflow installs, and `repository.url` in `package.json`
must match the GitHub repository.

### CI/CD overview

| Event | Workflow | Steps |
|-------|----------|-------|
| Push to `master` or PR | `ci.yml` | lint → build → test |
| Push tag `v*` | `release.yml` | tag/version check → lint → build → test → npm publish (provenance) → GitHub Release |

## License

By contributing, you agree that your contributions will be licensed under the same license as this project. See [LICENSE](./LICENSE) for details.
