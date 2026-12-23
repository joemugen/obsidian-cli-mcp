# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

> This file keeps a curated summary of each milestone. The exhaustive, per-pull-request notes of every
> release are generated from conventional commits on the
> [GitHub Releases](https://github.com/joemugen/obsidian-cli-mcp/releases) page.

## [1.0.0] — 2026-12-23

First stable release: 100 tools by default, plus 15 opt-in developer and app lifecycle tools.

### Added

- **Opt-in tool groups**, registered only when `OBSIDIAN_ENABLE_DEV_TOOLS=1`:
  - Developer tools: CDP, console, errors, DOM and CSS inspection, screenshot, debugger, mobile emulation, devtools toggle, plugin reload
  - App lifecycle tools: pause sync, restrict plugins, reload the vault, restart the app
- **Workspace and UI tools**: open a file, a random note, the daily note, the search, tab, file recovery and sync history views; workspaces (list, save, load, delete)
- **New note and task tools**: `obsidian_create_unique_note`, `obsidian_set_task`, filters on `obsidian_list_tasks`
- **Other new tools**: `obsidian_folder_info`, `obsidian_history_versions`, `obsidian_open_web`, and the `publish:*` commands
- **Output options** on the read tools (search, tags, properties, links, vault listings): `total`, `count`, `sort`, `format` and related flags
- `heading` option on the note and daily append / prepend tools
- `open`, `newtab` and `paneType` options on the create and daily write tools
- Optional `raw` flag on the content-writing tools
- Destructive tools (`delete_workspace`, `publish_add`, `publish_remove`) are now marked as such
- Tool catalog generator and a landing page on GitHub Pages

### Fixed

- The HTTP transport listens on `127.0.0.1` by default
- Boolean `false` arguments are no longer sent to the Obsidian CLI
- CLI `Error` lines are detected even when the output is padded, and surfaced as `isError`
- Empty or blank required arguments are rejected (workspace, publish, developer tools, folder info)
- History tool descriptions match what the CLI actually returns

## [0.1.0] — 2026-03-05

### Added

- **78 semantic MCP tools** covering the full Obsidian CLI command surface:
  - Notes: read, create, delete, move, rename, append, prepend, outline, wordcount, file info, diff, eval
  - Vault: info, list files, list folders, list vaults, version, recent files, random read, aliases
  - Search: full-text search, search with context
  - Frontmatter: list, get, set, remove properties
  - Tags: list tags, get notes by tag
  - Links: outgoing, backlinks, orphans, dead ends, unresolved
  - Daily notes: read, append, prepend, get path
  - Tasks: list, toggle
  - Templates: list, read, insert
  - Bookmarks: list, add
  - Plugins: list all, list enabled, get, enable, disable, install, uninstall
  - History: list versions, read version, restore version
  - Sync: status, history, read, restore, deleted
  - Bases: list, query, list views, create item
  - Workspace: get layout, list tabs
  - Commands: list, execute, list hotkeys, get hotkey
  - Themes: list, get, set, install, uninstall
  - Snippets: list all, list enabled, enable, disable
- `stdio` and Streamable HTTP transports
- Automatic ENV injection (`HOME`, `TMPDIR`, `USER`) for MCP client compatibility
- `spawn`-based CLI wrapper — preserves stdout even when Electron crashes
- Full unit test suite (294 tests)
- GitHub Actions CI/CD (lint, build, test, release)
