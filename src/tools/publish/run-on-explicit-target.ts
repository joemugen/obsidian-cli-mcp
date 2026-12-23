import type { ObsidianCliService } from '../../services/obsidian-cli.service.js'
import { errorResult, runCorePluginCommand } from '../core-plugin-command.js'

type TargetParams = {
  file: string | undefined
  path: string | undefined
  vault: string | undefined
}

const MISSING_TARGET_MESSAGE = 'Provide file or path: the note to act on must be explicit.'

// Without file or path the CLI falls back to the active note, which must never be published or unpublished by accident.
export async function runOnExplicitTarget(cli: ObsidianCliService, command: string, params: TargetParams, emptyOutputText: string) {
  return params.file || params.path
    ? runCorePluginCommand(cli, command, params, emptyOutputText)
    : errorResult(MISSING_TARGET_MESSAGE)
}
