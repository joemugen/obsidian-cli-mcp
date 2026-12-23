import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const hook = '.githooks/pre-commit'
const toolFile = 'src/tools/links/list-orphans.tool.ts'

describe('pre-commit hook: tool catalog', () => {
  let repo: string

  const git = (...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], {
      cwd: repo,
      encoding: 'utf8',
      env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' },
    })
  const runHook = () => spawnSync('sh', [hook], { cwd: repo, encoding: 'utf8' })
  const staged = () => git('diff', '--cached', '--name-only').split('\n').filter(Boolean)
  const edit = (file: string, from: string, to: string) =>
    writeFileSync(join(repo, file), readFileSync(join(repo, file), 'utf8').replace(from, to))

  beforeEach(() => {
    repo = mkdtempSync(join(tmpdir(), 'catalog-hook-'))
    for (const path of ['src/tools', 'src/server.ts', 'scripts', '.githooks', 'docs/index.html', 'docs/tools.json']) {
      mkdirSync(dirname(join(repo, path)), { recursive: true })
      cpSync(join(root, path), join(repo, path), { recursive: true })
    }
    git('init', '-q')
    git('add', '-A')
    git('commit', '-q', '-m', 'init')
  })

  afterEach(() => rmSync(repo, { recursive: true, force: true }))

  it('is executable, so git runs it', () => {
    expect(statSync(join(root, hook)).mode & 0o111).not.toBe(0)
  })

  it('does nothing when no tool definition is staged', () => {
    writeFileSync(join(repo, 'notes.txt'), 'x')
    git('add', 'notes.txt')

    expect(runHook().status).toBe(0)
    expect(staged()).toEqual(['notes.txt'])
  })

  it('regenerates and stages the catalog when a tool description is staged', () => {
    edit(toolFile, "description: '", "description: 'Changed. ")
    git('add', toolFile)

    expect(runHook().status).toBe(0)
    expect(staged()).toEqual(['docs/index.html', 'docs/tools.json', toolFile])
    expect(readFileSync(join(repo, 'docs/tools.json'), 'utf8')).toContain('Changed. ')
  })

  it('stages nothing extra when the catalog is already up to date', () => {
    edit(toolFile, '\n', '\n\n')
    git('add', toolFile)

    expect(runHook().status).toBe(0)
    expect(staged()).toEqual([toolFile])
  })

  it('refuses to overwrite catalog changes that are not staged', () => {
    edit('docs/index.html', '<body>', '<body><!-- hand edit -->')
    edit(toolFile, "description: '", "description: 'Changed. ")
    git('add', toolFile)

    const result = runHook()

    expect(result.status).toBe(1)
    expect(result.stderr).toContain('unstaged')
    expect(readFileSync(join(repo, 'docs/index.html'), 'utf8')).toContain('hand edit')
  })

  it('aborts the commit when the generator cannot read a tool definition', () => {
    edit(toolFile, "title: '", 'title: `')
    git('add', toolFile)

    expect(runHook().status).not.toBe(0)
  })
})
