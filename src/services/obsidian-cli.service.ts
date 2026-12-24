import { spawn, execFileSync } from 'node:child_process'
import os from 'node:os'

type CliArgs = Record<string, string | boolean | undefined>

// Printed on stdout with exit code 0 when vault=<name> names no vault.
const VAULT_NOT_FOUND = 'Vault not found.'

export class ObsidianCliService {
  constructor(
    private readonly obsidianBin: string,
    private readonly defaultVault?: string,
  ) {}

  async run(command: string, args: CliArgs = {}): Promise<string> {
    const argv = this.buildArgv(command, args)
    const vault = this.resolveVault(args)
    return new Promise((resolve, reject) => {
      const child = spawn(this.obsidianBin, argv, { env: this.spawnEnv() })
      let stdout = ''

      // Capture stdout in real-time — Obsidian CLI may crash (Electron noise)
      // after writing its output, so we must not wait for a clean exit.
      child.stdout.on('data', (data: Buffer) => { stdout += data.toString() })
      child.on('close', () => {
        const output = stdout.trim()
        if (vault && output === VAULT_NOT_FOUND) reject(new Error(`Vault not found: "${vault}".`))
        else resolve(output)
      })
      child.on('error', reject)
    })
  }

  // Claude Desktop passes only the env vars defined in claude_desktop_config.json
  // to the MCP server process. Without HOME, TMPDIR and USER the Obsidian CLI
  // cannot locate its IPC socket to communicate with the running Obsidian app.
  // On macOS, os.tmpdir() returns /tmp when TMPDIR is unset, but Obsidian needs
  // the real per-user temp dir (/var/folders/…/T/) — obtained via getconf.
  private spawnEnv(): NodeJS.ProcessEnv {
    const userInfo = os.userInfo()
    return {
      ...process.env,
      HOME: process.env['HOME'] ?? userInfo.homedir,
      TMPDIR: process.env['TMPDIR'] ?? this.resolveTmpdir(),
      USER: process.env['USER'] ?? userInfo.username,
    }
  }

  private resolveTmpdir(): string {
    try {
      return execFileSync('getconf', ['DARWIN_USER_TEMP_DIR'], { encoding: 'utf8' }).trim()
    } catch {
      return os.tmpdir()
    }
  }

  private resolveVault(args: CliArgs): string | undefined {
    const vault = args['vault'] ?? this.defaultVault
    return typeof vault === 'string' && vault !== '' ? vault : undefined
  }

  private buildArgv(command: string, args: CliArgs): string[] {
    const vault = this.resolveVault(args)
    // The CLI reads vault=<name> only before the command. After it, the option is
    // silently dropped and the command runs against whichever vault is active.
    const argv: string[] = vault ? [`vault=${vault}`, command] : [command]

    for (const [key, value] of Object.entries(args)) {
      if (key === 'vault' || value === undefined || value === false) continue
      if (value === true) argv.push(key)
      else argv.push(`${key}=${String(value)}`)
    }

    return argv
  }
}
