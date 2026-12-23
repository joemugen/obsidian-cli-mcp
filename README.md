# obsidian-cli-mcp

MCP server for the [Obsidian CLI](https://obsidian.md/help/cli) — exposes 100 semantic tools to read, write and manage your Obsidian vault from any MCP-compatible AI client, plus 15 [opt-in developer and app lifecycle tools](#opt-in-developer-tools).

## Requirements

- **[Obsidian](https://obsidian.md)** desktop app running (macOS, Linux, Windows)
- **Obsidian CLI** enabled: it ships with the Obsidian desktop app, there is nothing separate to download. Turn on **Command line interface** in *Settings → General*, then follow the on-screen instructions to register it in your `PATH` (see the [official documentation](https://obsidian.md/help/cli)):
  - macOS: symlink at `/usr/local/bin/obsidian`
  - Linux: binary copied to `~/.local/bin/obsidian` (make sure it is in your `PATH`)
  - Windows: `Obsidian.com` terminal redirector installed next to `Obsidian.exe`
- **Node.js 22+**

> **Tested Obsidian versions:** tool parameters were checked against Obsidian CLI 1.15.1 and 1.16.2; 1.15.1 is the minimum tested version. The UI and app lifecycle tools were checked against the `obsidian help` of 1.16.2 only, and `obsidian_open_random` not at all (see the note under the Workspace table). The `raw` option requires CLI >= 1.16 (see [Writing content](#writing-content-the-raw-option)). Check yours with `obsidian version`.

> **Platform notes:** Fully tested on macOS. Linux is supported through the official CLI registration above. Windows support is untested — env var injection (`HOME`/`TMPDIR`) may behave differently; contributions welcome.

## Installation

No installation required — run directly with `npx`:

```bash
npx -y @joemugen/obsidian-cli-mcp
```

Or install globally:

```bash
npm install -g @joemugen/obsidian-cli-mcp
```

## Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `OBSIDIAN_BIN` | Path to the Obsidian CLI binary | `obsidian` |
| `OBSIDIAN_VAULT` | Default vault name | active vault |
| `MCP_TRANSPORT` | `stdio` or `http` | `stdio` |
| `MCP_PORT` | HTTP port (when `MCP_TRANSPORT=http`) | `3000` |
| `MCP_HOST` | Address the HTTP server listens on (when `MCP_TRANSPORT=http`) | `127.0.0.1` |
| `OBSIDIAN_ENABLE_DEV_TOOLS` | Set to `1` to register the [developer tools](#opt-in-developer-tools) and the [app lifecycle tools](#app-lifecycle-tools-same-opt-in) | unset (tools absent) |

> **Tip:** apps started from the Dock, Finder or a desktop launcher (Claude Desktop, for example) do not always see your shell `PATH`. Set `OBSIDIAN_BIN` to the absolute path of the registered CLI: `/usr/local/bin/obsidian` on macOS, `~/.local/bin/obsidian` on Linux (expanded to a full path, e.g. `/home/you/.local/bin/obsidian`). The examples below use the macOS path.

---

## Client Setup

### Claude Desktop

Edit the config file for your OS:

| OS | Path |
|----|------|
| macOS | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| Linux | `~/.config/Claude/claude_desktop_config.json` |
| Windows | `%APPDATA%\Claude\claude_desktop_config.json` |

```json
{
  "mcpServers": {
    "obsidian-cli": {
      "command": "npx",
      "args": ["-y", "@joemugen/obsidian-cli-mcp"],
      "env": {
        "OBSIDIAN_BIN": "/usr/local/bin/obsidian",
        "OBSIDIAN_VAULT": "MyVault"
      }
    }
  }
}
```

Restart Claude Desktop after saving.

---

### Claude Code

Add to your project's `.mcp.json`:

```json
{
  "mcpServers": {
    "obsidian-cli": {
      "command": "npx",
      "args": ["-y", "@joemugen/obsidian-cli-mcp"],
      "env": {
        "OBSIDIAN_BIN": "/usr/local/bin/obsidian",
        "OBSIDIAN_VAULT": "MyVault"
      }
    }
  }
}
```

Or add it directly from the CLI:

```bash
claude mcp add obsidian-cli --transport stdio \
  -e OBSIDIAN_BIN=/usr/local/bin/obsidian \
  -e OBSIDIAN_VAULT=MyVault \
  -- npx -y @joemugen/obsidian-cli-mcp
```

The command saves the server for the current project only. Add `--scope user` to make it available in all your projects (Claude Code keeps it in `~/.claude.json`).

---

### Cursor

Edit `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "obsidian-cli": {
      "command": "npx",
      "args": ["-y", "@joemugen/obsidian-cli-mcp"],
      "env": {
        "OBSIDIAN_BIN": "/usr/local/bin/obsidian",
        "OBSIDIAN_VAULT": "MyVault"
      }
    }
  }
}
```

---

### Zed

Edit `~/.config/zed/settings.json`:

```json
{
  "context_servers": {
    "obsidian-cli": {
      "command": {
        "path": "npx",
        "args": ["-y", "@joemugen/obsidian-cli-mcp"],
        "env": {
          "OBSIDIAN_BIN": "/usr/local/bin/obsidian",
          "OBSIDIAN_VAULT": "MyVault"
        }
      }
    }
  }
}
```

---

### HTTP transport (network / multi-client)

```bash
MCP_TRANSPORT=http MCP_PORT=3000 \
OBSIDIAN_BIN=/usr/local/bin/obsidian \
OBSIDIAN_VAULT=MyVault \
node dist/index.js
```

The server exposes a Streamable HTTP endpoint at `http://localhost:3000/mcp`.

It listens on `127.0.0.1` by default, so only programs on your machine can reach it. It has no authentication: set `MCP_HOST=0.0.0.0` only on a network you trust, because anyone who can reach the port can then call every tool.

---

## Writing content: the `raw` option

The Obsidian CLI converts literal `\n` and `\t` in `content` into a newline and a tab, which silently alters text such as `\theta` or `C:\new`. Pass `raw: true` to keep backslashes exactly as typed.

Available on `obsidian_create_note`, `obsidian_create_unique_note`, `obsidian_append_note`, `obsidian_prepend_note`, `obsidian_create_base_item`, `obsidian_append_daily` and `obsidian_prepend_daily`.

- **Requires Obsidian CLI >= 1.16.** The flag is only sent when `raw` is set. CLI 1.15.1 accepts it without error but has no `raw` option, so backslashes are still converted there.
- Optional, off by default: omitting it keeps the previous behaviour.

## Tools that need a core plugin

Some Obsidian commands only exist while their core plugin is enabled: Unique note creator (`obsidian_create_unique_note`), Workspaces, Web viewer and Publish. Each of these tools names its required plugin in its description. When the plugin is disabled the CLI answers `Error: Command "…" not found`, and the tool returns it with `isError: true`. Enable the plugin in Obsidian (Settings → Core plugins) to use the tool; this server never enables one for you.

## Opt-in developer tools

The Obsidian CLI "Developer" commands (`dev:*`, `devtools`, `plugin:reload`) are not exposed by default: they act on the running app itself, not on your notes. Set `OBSIDIAN_ENABLE_DEV_TOOLS=1` in the environment of the MCP server to register them (any other value, or no variable, leaves them out). The 11 tools are listed in the *Developer* table of the [Tools](#tools) section.

```json
{
  "mcpServers": {
    "obsidian-cli": {
      "command": "npx",
      "args": ["-y", "@joemugen/obsidian-cli-mcp"],
      "env": { "OBSIDIAN_ENABLE_DEV_TOOLS": "1" }
    }
  }
}
```

- **Two tools are sensitive.** `obsidian_dev_cdp` runs an arbitrary Chrome DevTools Protocol command against the app, and `obsidian_dev_screenshot` writes an image file to disk. Their descriptions say so and ask the model to call them only on an explicit request. Enable the variable only for clients and sessions you trust. The HTTP transport has no authentication and listens on `127.0.0.1` by default: with `MCP_TRANSPORT=http`, every program on your machine gets these tools, and every machine that can reach the port if you set `MCP_HOST=0.0.0.0`.
- **Some tools change the state of the running app**: `obsidian_dev_debug` (debugger), `obsidian_dev_mobile` (mobile emulation), `obsidian_devtools` (dev tools window) and `obsidian_reload_plugin`, plus `clear` on `obsidian_dev_console` and `obsidian_dev_errors` (empties the buffer).
- Boolean options (`clear`, `total`, `text`, …) are sent to the CLI as bare flags, and `obsidian_dev_debug` / `obsidian_dev_mobile` send a bare `on` or `off`.
- Parameters were checked against Obsidian CLI 1.16.2.

### App lifecycle tools (same opt-in)

Four more CLI commands do not act on your notes but on the running app or its sync: `sync` (pause/resume), `plugins:restrict`, `reload` and `restart`. They are disruptive, so they follow the same rule as the developer tools: absent by default, registered only when `OBSIDIAN_ENABLE_DEV_TOOLS=1`. There is no second variable.

| Tool | CLI command | Why it is opt-in |
|------|-------------|------------------|
| `obsidian_sync_toggle` | `sync` + bare `on` / `off` | A paused sync leaves the vault out of step with the other devices until it is resumed |
| `obsidian_plugins_restrict` | `plugins:restrict` + bare `on` / `off`, no flag = check | Enabling restricted mode stops every community plugin; the check alone is harmless |
| `obsidian_reload_vault` | `reload` | The app restarts its plugins and panes, in-memory plugin state is lost |
| `obsidian_restart_app` | `restart` | Every window closes and the app is unreachable until it is back |

Their descriptions ask the model to call them only on an explicit request. The non-disruptive UI commands (`open`, `random`, `daily`, `search:open`, `tab:open`, `history:open`, `sync:open`) are normal tools that show something in the app; `daily` also creates today's note when it does not exist yet. The `open` and `newtab` options of `create` and `base:create`, and the `open` and `paneType` options of `daily:append` and `daily:prepend`, are optional and sent to the CLI only when set.

---

## Tools

### Notes

| Tool | Description |
|------|-------------|
| `obsidian_read_note` | Read a note by name or path |
| `obsidian_create_note` | Create a new note (optionally open it in the app, in a new tab) |
| `obsidian_create_unique_note` | Create a unique (timestamp-named) note *(requires the Unique note creator core plugin)* |
| `obsidian_delete_note` | Delete a note |
| `obsidian_move_note` | Move a note to another folder |
| `obsidian_rename_note` | Rename a note (updates all backlinks) |
| `obsidian_append_note` | Append content to a note (optionally under a heading) |
| `obsidian_prepend_note` | Prepend content to a note (optionally under a heading) |
| `obsidian_outline` | Get the heading outline of a note |
| `obsidian_wordcount` | Get word and character count |
| `obsidian_file_info` | Get file metadata (path, size, dates…) |
| `obsidian_diff` | Compare two versions of a note |
| `obsidian_eval` | Execute JavaScript in the Obsidian context |

### Vault

| Tool | Description |
|------|-------------|
| `obsidian_vault_info` | Show vault name, path and file count |
| `obsidian_list_files` | List files, optionally filtered by folder or extension |
| `obsidian_list_folders` | List all folders |
| `obsidian_folder_info` | Get the file count, subfolder count or size of a folder |
| `obsidian_list_vaults` | List all Obsidian vaults |
| `obsidian_version` | Get Obsidian and CLI version |
| `obsidian_list_recents` | List recently opened files |
| `obsidian_random_read` | Read a random note from the vault or a folder |
| `obsidian_list_aliases` | List all note aliases defined in frontmatter |

### Search

| Tool | Description |
|------|-------------|
| `obsidian_search` | Full-text search across all notes |
| `obsidian_search_context` | Search with surrounding context |
| `obsidian_open_search` | Open the search view in the app, optionally with a query |

### Frontmatter

| Tool | Description |
|------|-------------|
| `obsidian_list_properties` | List all frontmatter properties in a note |
| `obsidian_get_property` | Get a specific property value |
| `obsidian_set_property` | Set a property value |
| `obsidian_remove_property` | Remove a property |

### Tags

| Tool | Description |
|------|-------------|
| `obsidian_list_tags` | List all tags in the vault or in a note |
| `obsidian_get_tag` | Get notes that use a specific tag |

### Links

| Tool | Description |
|------|-------------|
| `obsidian_list_links` | List outgoing links from a note |
| `obsidian_list_backlinks` | List incoming links to a note |
| `obsidian_list_orphans` | List notes with no incoming links |
| `obsidian_list_deadends` | List notes with outgoing links only |
| `obsidian_list_unresolved` | List broken wikilinks |

### Daily Notes

| Tool | Description |
|------|-------------|
| `obsidian_read_daily` | Read today's daily note |
| `obsidian_append_daily` | Append content to today's daily note (optionally under a heading, optionally open it in a tab, split or window) |
| `obsidian_prepend_daily` | Prepend content to today's daily note (optionally under a heading, optionally open it in a tab, split or window) |

### Tasks

| Tool | Description |
|------|-------------|
| `obsidian_list_tasks` | List tasks in a note or vault-wide, filtered by completion or status character, scoped to the active file or daily note, with verbose/total/json/tsv/csv output |
| `obsidian_set_task` | Toggle, mark done or todo, or set a custom status character on a task (by `path:line`, file + line, or daily note) |
| `obsidian_toggle_task` | Toggle a task checkbox |

### Templates

| Tool | Description |
|------|-------------|
| `obsidian_list_templates` | List available templates |
| `obsidian_read_template` | Read a template, optionally resolving variables |
| `obsidian_insert_template` | Insert a template into the active note |

### Bookmarks

| Tool | Description |
|------|-------------|
| `obsidian_list_bookmarks` | List all bookmarks (notes, folders, searches, URLs) |
| `obsidian_add_bookmark` | Add a bookmark |

### Plugins

| Tool | Description |
|------|-------------|
| `obsidian_list_plugins` | List all installed plugins |
| `obsidian_list_plugins_enabled` | List only enabled plugins |
| `obsidian_get_plugin` | Get info about a plugin |
| `obsidian_enable_plugin` | Enable a plugin |
| `obsidian_disable_plugin` | Disable a plugin |
| `obsidian_install_plugin` | Install a community plugin |
| `obsidian_uninstall_plugin` | Uninstall a plugin |

### History *(requires File Recovery plugin)*

| Tool | Description |
|------|-------------|
| `obsidian_history_list` | List all files that have tracked versions |
| `obsidian_history_versions` | List the versions of a note |
| `obsidian_history_read` | Read a specific version of a note |
| `obsidian_history_restore` | Restore a note to a previous version |
| `obsidian_history_open` | Open the File Recovery view of a note in the app |

### Sync *(requires Obsidian Sync)*

| Tool | Description |
|------|-------------|
| `obsidian_sync_status` | Get current sync status |
| `obsidian_sync_history` | List sync versions for a file |
| `obsidian_sync_read` | Read a specific sync version |
| `obsidian_sync_restore` | Restore a file to a sync version |
| `obsidian_sync_deleted` | List files deleted from sync history |
| `obsidian_sync_open` | Open the sync version history of a note in the app |

### Workspace

| Tool | Description |
|------|-------------|
| `obsidian_workspace` | Get the current workspace layout and open panes |
| `obsidian_list_tabs` | List all currently open tabs |
| `obsidian_daily_path` | Get the file path for today's daily note |
| `obsidian_open_file` | Open a file in the app, optionally in a new tab |
| `obsidian_open_random` | Open a random note in the app, from the vault or a folder *(see the note below)* |
| `obsidian_open_daily` | Open today's daily note in the app, in a tab, split or window |
| `obsidian_open_tab` | Open a new tab, optionally in a tab group, with a file or a view type |
| `obsidian_list_workspaces` | List saved workspaces *(requires the Workspaces core plugin)* |
| `obsidian_save_workspace` | Save the current layout as a named workspace *(requires the Workspaces core plugin)* |
| `obsidian_load_workspace` | Load a saved workspace *(requires the Workspaces core plugin)* |
| `obsidian_delete_workspace` | Delete a saved workspace *(requires the Workspaces core plugin)* |

The `open_*` tools (and `obsidian_history_open`, `obsidian_sync_open`) change what the user sees in the app; the matching read tools return the same data as text. `obsidian_open_random` sends the CLI `random` command with `folder` and `newtab`. Neither `random` nor `random:read` (behind `obsidian_random_read`) appears in `obsidian help` of CLI 1.16.2, so these two tools were not checked against a live CLI.

### Web viewer *(requires the Web viewer core plugin)*

| Tool | Description |
|------|-------------|
| `obsidian_open_web` | Open a URL in the Obsidian web viewer |

### Publish *(requires the Publish core plugin)*

| Tool | Description |
|------|-------------|
| `obsidian_publish_list` | List the notes on Obsidian Publish |
| `obsidian_publish_status` | Show the publish status (pending changes) |
| `obsidian_publish_site` | Show the Obsidian Publish site of the vault |
| `obsidian_publish_add` | Add a note to Obsidian Publish (can make it public) |
| `obsidian_publish_remove` | Remove a note from Obsidian Publish |
| `obsidian_publish_open` | Open a note on its published site |

### Commands & Hotkeys

| Tool | Description |
|------|-------------|
| `obsidian_list_commands` | List all available commands (command palette) |
| `obsidian_execute_command` | Execute an Obsidian command by ID |
| `obsidian_list_hotkeys` | List all configured keyboard shortcuts |
| `obsidian_get_hotkey` | Get the hotkey for a specific command |

### Themes

| Tool | Description |
|------|-------------|
| `obsidian_list_themes` | List all installed themes |
| `obsidian_get_theme` | Get information about a specific theme |
| `obsidian_set_theme` | Activate a theme (or reset to default) |
| `obsidian_install_theme` | Install a community theme |
| `obsidian_uninstall_theme` | Uninstall a theme |

### Snippets

| Tool | Description |
|------|-------------|
| `obsidian_list_snippets` | List all installed CSS snippets |
| `obsidian_list_snippets_enabled` | List only enabled CSS snippets |
| `obsidian_enable_snippet` | Enable a CSS snippet |
| `obsidian_disable_snippet` | Disable a CSS snippet |

### Bases *(requires Obsidian Bases plugin)*

| Tool | Description |
|------|-------------|
| `obsidian_list_bases` | List all Base files |
| `obsidian_query_base` | Query items from a Base |
| `obsidian_list_base_views` | List views in a Base |
| `obsidian_create_base_item` | Create an item in a Base (optionally open it in the app, in a new tab) |

### Developer *(opt-in: `OBSIDIAN_ENABLE_DEV_TOOLS=1`)*

| Tool | Description |
|------|-------------|
| `obsidian_dev_console` | Show the console messages captured in the app (optionally clear them) |
| `obsidian_dev_errors` | Show the JavaScript errors captured in the app (optionally clear them) |
| `obsidian_dev_startup` | Show the start-up time breakdown |
| `obsidian_dev_dom` | Query DOM elements with a CSS selector |
| `obsidian_dev_css` | Inspect the CSS rules of an element, with source locations |
| `obsidian_dev_debug` | Attach or detach the Chrome DevTools Protocol debugger |
| `obsidian_dev_mobile` | Enable or disable mobile emulation |
| `obsidian_devtools` | Toggle the Electron developer tools window |
| `obsidian_reload_plugin` | Reload a plugin (for plugin developers) |
| `obsidian_dev_cdp` | **Sensitive:** run an arbitrary Chrome DevTools Protocol command |
| `obsidian_dev_screenshot` | **Sensitive:** take a screenshot and write it to disk |

### App lifecycle *(opt-in: `OBSIDIAN_ENABLE_DEV_TOOLS=1`)*

| Tool | Description |
|------|-------------|
| `obsidian_sync_toggle` | Pause or resume Obsidian Sync *(requires Obsidian Sync)* |
| `obsidian_plugins_restrict` | Check, enable or disable restricted mode (community plugins off) |
| `obsidian_reload_vault` | Reload the vault in the running app |
| `obsidian_restart_app` | Restart the whole app |

---

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for architecture overview, design decisions, and how to add new tools.

## License

Released under the [GNU AGPL-3.0](./LICENSE) (`AGPL-3.0-only`). See [NOTICE](./NOTICE) for the copyright notice.

### Commercial licensing

If you intend to use this software as part of a commercial product or service without complying with the AGPL-3.0 terms (e.g. without open-sourcing your own code), a separate commercial license is required. Contact the maintainer through their [GitHub profile](https://github.com/joemugen).

This project is independent and is not affiliated with or endorsed by Obsidian.
