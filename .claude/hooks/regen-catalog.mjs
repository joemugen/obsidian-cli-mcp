/* global process, console */
// PostToolUse hook: when a tool definition changes, regenerate the landing page catalog.
// Exit 0 and silent when the edit is unrelated or the catalog is already up to date.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const input = JSON.parse(readFileSync(0, 'utf8'))
const edited = String(input.tool_input?.file_path ?? '').replaceAll('\\', '/')
const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd()
const generator = ['scripts/gen-catalog.mjs']
const run = (...args) => spawnSync('node', [...generator, ...args], { cwd: root, encoding: 'utf8' })

if (!/\/src\/(tools\/.+\.tool\.ts|server\.ts)$/.test(edited)) process.exit(0)
if (run('--check').status === 0) process.exit(0)

const result = run()
if (result.status !== 0) {
  console.error(`The tool catalog cannot be generated:\n${result.stderr || result.stdout}`)
  process.exit(2)
}

console.log(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PostToolUse',
      additionalContext:
        'The tool catalog was regenerated (docs/tools.json, docs/index.html). Commit them with this change.',
    },
  }),
)
