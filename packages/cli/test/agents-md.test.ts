import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { format } from 'prettier'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { agentsMd, applyIndex, compressFiles, END_MARKER, START_MARKER } from '../src/agents-md.ts'
import type { DataIndex } from '../src/data.ts'

const dataDir = path.resolve(import.meta.dirname, '../dist/data')

let project: string
let out: string[]
beforeEach(() => {
  project = mkdtempSync(path.join(tmpdir(), 'nyxwire-agents-md-'))
  out = []
})
afterEach(() => rmSync(project, { recursive: true, force: true }))

/** Installs a fake package with the given doc files. */
function install(short: string, files: readonly string[], version = '0.1.0', base = project): void {
  const root = path.join(base, 'node_modules/@nyxwire', short)
  mkdirSync(path.join(root, 'dist/docs'), { recursive: true })
  writeFileSync(
    path.join(root, 'package.json'),
    JSON.stringify({ name: `@nyxwire/${short}`, version }),
  )
  for (const file of files) {
    mkdirSync(path.dirname(path.join(root, 'dist/docs', file)), { recursive: true })
    writeFileSync(path.join(root, 'dist/docs', file), `# ${file}\n`)
  }
}

const run = (options: { cwd?: string; file?: string; dryRun?: boolean } = {}): number =>
  agentsMd({
    cwd: project,
    ...options,
    log: (line) => out.push(line),
    error: (line) => out.push(line),
  })
const agents = (): string => readFileSync(path.join(project, 'AGENTS.md'), 'utf8')

/** The versions and the refresh command that an index's CHECK FIRST line gives agents. */
function checkFirst(index: string): { versions: string[]; command: string } {
  const line = index.split('\n').find((candidate) => candidate.startsWith('|CHECK FIRST:')) ?? ''
  return {
    versions: line.match(/\b[a-z-]+@\d[\w.+-]*\w/g) ?? [],
    command: /`([^`]+)`/.exec(line)?.[1] ?? '',
  }
}

describe('nyxwire agents-md', () => {
  it('creates AGENTS.md with the index of the installed packages', () => {
    install('css', [
      'index.md',
      'components/button.md',
      'components/dialog.md',
      'foundations/flavors.md',
    ])
    install('vue', ['index.md', 'composables.md', 'components/dialog.md', 'foundations/flavors.md'])
    expect(run()).toBe(0)
    const lines = agents().split('\n')
    expect(lines.slice(0, 3)).toEqual([
      START_MARKER,
      '',
      '[Nyxwire 0.1.0 docs index]|root: ./node_modules/@nyxwire',
    ])
    expect(lines.slice(-6)).toEqual([
      '|foundations (same in every package):css/dist/docs/foundations/{flavors}.md',
      '|css/dist/docs:{index.md,components/{button,dialog}.md}',
      '|vue/dist/docs:{composables.md,index.md,components/{dialog}.md}',
      '',
      END_MARKER,
      '',
    ])
    expect(checkFirst(agents())).toEqual({
      versions: ['css@0.1.0', 'vue@0.1.0'],
      command: 'npx -y @nyxwire/cli agents-md',
    })
    expect(out.at(-1)).toMatch(
      /^AGENTS\.md created: Nyxwire docs index for @nyxwire\/css@0\.1\.0, @nyxwire\/vue@0\.1\.0/,
    )
  })

  it('replaces an existing block, keeps the text around it byte for byte, and is idempotent', () => {
    install('css', ['index.md'])
    const before = '# Project\r\n\r\nRules first.\r\n\r\n'
    const after = '\r\n\r\n## Later\r\nTrailing text without a newline'
    writeFileSync(
      path.join(project, 'AGENTS.md'),
      `${before}${START_MARKER}\nold index\n${END_MARKER}${after}`,
    )
    expect(run()).toBe(0)
    const first = agents()
    expect(first.startsWith(`${before}${START_MARKER}\n\n[Nyxwire 0.1.0 docs index]`)).toBe(true)
    expect(first.endsWith(`${END_MARKER}${after}`)).toBe(true)
    expect(first).not.toContain('old index')
    expect(run()).toBe(0)
    expect(agents()).toBe(first)
    expect(out.at(-1)).toMatch(/is already up to date/)
  })

  it('appends the block to a file that has none', () => {
    install('css', ['index.md'])
    writeFileSync(path.join(project, 'AGENTS.md'), '# Project')
    run()
    expect(agents().startsWith(`# Project\n\n${START_MARKER}\n`)).toBe(true)
  })

  it('writes the block in the shape Prettier gives Markdown, so formatting keeps it current', async () => {
    install('css', ['index.md', 'foundations/flavors.md'])
    writeFileSync(path.join(project, 'AGENTS.md'), '# Project\n\nRules first.\n')
    run()
    const written = agents()
    expect(await format(written, { parser: 'markdown' })).toBe(written)
  })

  it('writes nothing on a dry run', () => {
    install('css', ['index.md'])
    expect(run({ dryRun: true })).toBe(0)
    expect(existsSync(path.join(project, 'AGENTS.md'))).toBe(false)
    expect(out[0]).toContain(START_MARKER)
    expect(out.at(-1)).toMatch(/would be created/)
  })

  it('writes another file with --file and shows versions per package when they differ', () => {
    install('css', ['index.md'], '0.1.0')
    install('vue', ['index.md'], '0.2.0')
    expect(run({ file: 'docs/AI.md' })).toBe(0)
    const written = readFileSync(path.join(project, 'docs/AI.md'), 'utf8')
    expect(written).toContain('[Nyxwire docs index]|root: ../node_modules/@nyxwire')
    expect(written).toContain('|vue/dist/docs (0.2.0):{index.md}')
    expect(checkFirst(written)).toEqual({
      versions: ['css@0.1.0', 'vue@0.2.0'],
      command: 'npx -y @nyxwire/cli agents-md --cwd .. --file docs/AI.md',
    })
  })

  it('indexes a workspace package from the root AGENTS.md, with a command that refreshes it', () => {
    const app = path.join(project, 'apps/web')
    install('css', ['index.md'], '0.1.0', app)
    expect(run({ cwd: app, file: '../../AGENTS.md' })).toBe(0)
    expect(agents()).toContain('[Nyxwire 0.1.0 docs index]|root: ./apps/web/node_modules/@nyxwire')
    const { command } = checkFirst(agents())
    expect(command).toBe('npx -y @nyxwire/cli agents-md --cwd apps/web --file ../../AGENTS.md')

    // After an upgrade, the command, run from the directory of AGENTS.md, rewrites the same block.
    install('css', ['index.md', 'components/button.md'], '0.2.0', app)
    const { cwd = '.', file = 'AGENTS.md' } = parseArgs({
      args: command.split(' ').slice(4),
      options: { cwd: { type: 'string' }, file: { type: 'string' } },
    }).values
    expect(run({ cwd: path.resolve(project, cwd), file })).toBe(0)
    expect(checkFirst(agents()).versions).toEqual(['css@0.2.0'])
    expect(agents()).toContain('|css/dist/docs:{index.md,components/{button}.md}')
  })

  it('lists the foundations from a package that has them when the CLI sorts first', () => {
    install('cli', ['index.md', 'install.md', 'mcp.md'])
    install('css', ['index.md', 'foundations/flavors.md'])
    expect(run()).toBe(0)
    expect(agents()).toContain(
      '|foundations (same in every package):css/dist/docs/foundations/{flavors}.md',
    )
    expect(agents()).toContain('|cli/dist/docs:{index.md,install.md,mcp.md}')
  })

  it('exits 1 with a clear message when no package is installed', () => {
    mkdirSync(path.join(project, 'node_modules/@nyxwire/cli'), { recursive: true })
    expect(run()).toBe(1)
    expect(out.join('\n')).toMatch(/No Nyxwire package with docs found/)
    expect(existsSync(path.join(project, 'AGENTS.md'))).toBe(false)
  })

  it('hints at CLAUDE.md without editing it', () => {
    install('css', ['index.md'])
    writeFileSync(path.join(project, 'CLAUDE.md'), '# Claude\n')
    run()
    expect(out.at(-1)).toMatch(/Add a line `@AGENTS\.md`/)
    expect(readFileSync(path.join(project, 'CLAUDE.md'), 'utf8')).toBe('# Claude\n')
    out = []
    writeFileSync(path.join(project, 'CLAUDE.md'), '@AGENTS.md\n')
    run()
    expect(out.join('\n')).not.toMatch(/Hint/)
  })

  it('stays under 4 KB with every package installed, from the real docs', () => {
    const index = JSON.parse(readFileSync(path.join(dataDir, 'index.json'), 'utf8')) as DataIndex
    for (const pkg of index.packages) {
      const root = path.join(project, 'node_modules/@nyxwire', pkg.short)
      cpSync(path.join(dataDir, pkg.short), path.join(root, 'dist/docs'), { recursive: true })
      writeFileSync(
        path.join(root, 'package.json'),
        JSON.stringify({ name: pkg.name, version: pkg.version }),
      )
    }
    expect(run()).toBe(0)
    const block = agents()
    expect(Buffer.byteLength(block)).toBeLessThan(4096)
    expect(block).toContain('|vue/dist/docs:{composables.md,index.md,components/{accordion,')
    expect(block).toContain('|cli/dist/docs:{index.md,install.md,mcp.md}')
    expect(block.match(/foundations\//g)).toHaveLength(1)
  })
})

describe('helpers', () => {
  it('compresses nested file lists', () => {
    expect(compressFiles(['index.md', 'a/b/c.md', 'a/d.md', 'e/f.md'])).toBe(
      'index.md,a/{d.md,b/{c}.md},e/{f}.md',
    )
  })

  it('creates a file when there is none', () => {
    expect(applyIndex(undefined, 'BLOCK')).toBe('BLOCK\n')
    expect(applyIndex('text\n', 'BLOCK')).toBe('text\n\nBLOCK\n')
  })
})
