import type { ObsidianCliService } from '../services/obsidian-cli.service.js'

type CliArgs = Record<string, string | boolean | undefined>

const CLI_ERROR_PREFIX = 'Error:'

function textResult(text: string) {
  return { content: [{ type: 'text' as const, text }] }
}

export function errorResult(text: string) {
  return { isError: true, content: [{ type: 'text' as const, text }] }
}

// The CLI reports an unavailable command (core plugin disabled) as an "Error: …"
// line on stdout with exit code 0, so the service resolves instead of rejecting.
export async function runCorePluginCommand(cli: ObsidianCliService, command: string, params: CliArgs, emptyOutputText: string) {
  try {
    const output = await cli.run(command, params)
    return output.trimStart().startsWith(CLI_ERROR_PREFIX) ? errorResult(output) : textResult(output || emptyOutputText)
  } catch (error) {
    return errorResult((error as Error).message)
  }
}
