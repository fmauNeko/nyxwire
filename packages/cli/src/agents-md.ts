/* `nyxwire agents-md`: writes a compressed index of the installed packages' docs into AGENTS.md,
   in the style of Vercel's Next.js docs index, so agents read version-matched files on disk. */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

export const START_MARKER = '<!-- NYXWIRE-AGENTS-MD-START -->'
export const END_MARKER = '<!-- NYXWIRE-AGENTS-MD-END -->'

export interface InstalledPackage {
  /** Directory name under node_modules/@nyxwire. */
  readonly short: string
  readonly version: string
  /** Doc files relative to dist/docs, sorted. */
  readonly files: readonly string[]
}

function listMarkdown(dir: string, base = dir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return listMarkdown(full, base)
    return entry.name.endsWith('.md') ? [path.relative(base, full).split(path.sep).join('/')] : []
  })
}

/** Packages under `<cwd>/node_modules/@nyxwire` that ship `dist/docs/index.md`. */
export function findInstalled(cwd: string): InstalledPackage[] {
  const scope = path.join(cwd, 'node_modules', '@nyxwire')
  if (!existsSync(scope)) return []
  return readdirSync(scope)
    .sort()
    .flatMap((short) => {
      const root = path.join(scope, short)
      const docs = path.join(root, 'dist', 'docs')
      if (!existsSync(path.join(docs, 'index.md'))) return []
      const { version } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')) as {
        version: string
      }
      return [{ short, version, files: listMarkdown(docs).sort() }]
    })
}

/** 'components/a.md', 'components/b.md', 'index.md' -> 'index.md,components/{a,b}.md'. */
export function compressFiles(files: readonly string[]): string {
  const top: string[] = []
  const groups = new Map<string, string[]>()
  for (const file of files) {
    const slash = file.indexOf('/')
    if (slash === -1) top.push(file)
    else {
      const dir = file.slice(0, slash)
      groups.set(dir, [...(groups.get(dir) ?? []), file.slice(slash + 1)])
    }
  }
  const parts = [...top.sort()]
  for (const [dir, names] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
    if (names.some((name) => name.includes('/'))) {
      parts.push(`${dir}/{${compressFiles(names)}}`)
    } else if (names.every((name) => name.endsWith('.md'))) {
      parts.push(
        `${dir}/{${names
          .map((name) => name.slice(0, -3))
          .sort()
          .join(',')}}.md`,
      )
    } else parts.push(`${dir}/{${names.sort().join(',')}}`)
  }
  return parts.join(',')
}

interface IndexLocation {
  readonly root: string
  readonly command: string
}

/** The root of the packages of `cwd` and the command that rewrites the index, from `target`'s directory. */
function indexLocation(cwd: string, target: string): IndexLocation {
  const dir = path.dirname(target)
  const relative = (from: string, to: string): string =>
    path.relative(from, to).split(path.sep).join('/')
  const root = relative(dir, path.join(cwd, 'node_modules', '@nyxwire'))
  const args: string[] = []
  if (relative(dir, cwd) !== '') args.push('--cwd', relative(dir, cwd))
  if (relative(cwd, target) !== 'AGENTS.md') args.push('--file', relative(cwd, target))
  const quote = (arg: string): string => (/^[\w./@-]+$/.test(arg) ? arg : `"${arg}"`)
  return {
    root: root.startsWith('../') ? root : `./${root}`,
    command: ['npx -y @nyxwire/cli agents-md', ...args.map(quote)].join(' '),
  }
}

/** The block written between the markers, markers included. */
export function buildIndex(
  packages: readonly InstalledPackage[],
  { root, command }: IndexLocation,
): string {
  const versions = new Set(packages.map((pkg) => pkg.version))
  const shared = versions.size === 1 ? [...versions][0] : undefined
  const header = shared === undefined ? 'Nyxwire docs index' : `Nyxwire ${shared} docs index`
  const indexed = packages.map((pkg) => `${pkg.short}@${pkg.version}`).join(',')
  const lines = [
    `[${header}]|root: ${root}`,
    '|IMPORTANT: Nyxwire is newer than your training data. Prefer retrieval-led reasoning over pre-training-led reasoning: before writing code that uses Nyxwire, read the matching file below.',
    `|CHECK FIRST: this index covers ${indexed}. Before your first Nyxwire task in a session, compare those versions with "version" in ${root}/<package>/package.json. If one differs, or a package was added or removed (after a Renovate update, for example), run \`${command}\` in this file's directory, then reread this block.`,
  ]
  // The packages ship the same foundations, except the CLI, which has none; list them once.
  const first = packages.find((pkg) => pkg.files.some((file) => file.startsWith('foundations/')))
  if (first !== undefined) {
    const foundations = first.files.filter((file) => file.startsWith('foundations/'))
    lines.push(
      `|foundations (same in every package):${first.short}/dist/docs/${compressFiles(foundations)}`,
    )
  }
  for (const pkg of packages) {
    const files = pkg.files.filter((file) => !file.startsWith('foundations/'))
    const version = shared === undefined ? ` (${pkg.version})` : ''
    lines.push(`|${pkg.short}/dist/docs${version}:{${compressFiles(files)}}`)
  }
  // Blank lines around the index match Prettier's Markdown output, so formatting keeps it current.
  return [START_MARKER, '', ...lines, '', END_MARKER].join('\n')
}

/** Replaces the marked block, or appends one; everything else stays byte for byte. */
export function applyIndex(existing: string | undefined, block: string): string {
  if (existing === undefined || existing === '') return `${block}\n`
  const start = existing.indexOf(START_MARKER)
  const end = existing.indexOf(END_MARKER, start)
  if (start !== -1 && end !== -1) {
    return existing.slice(0, start) + block + existing.slice(end + END_MARKER.length)
  }
  const separator = existing.endsWith('\n\n') ? '' : existing.endsWith('\n') ? '\n' : '\n\n'
  return `${existing}${separator}${block}\n`
}

export interface AgentsMdOptions {
  readonly cwd: string
  readonly file?: string
  readonly dryRun?: boolean
  readonly log?: (line: string) => void
  readonly error?: (line: string) => void
}

/** Runs the command; returns the process exit code. */
export function agentsMd(options: AgentsMdOptions): number {
  const { cwd, file = 'AGENTS.md', dryRun = false } = options
  const log = options.log ?? ((line: string) => console.log(line))
  const error = options.error ?? ((line: string) => console.error(line))
  const packages = findInstalled(cwd)
  if (packages.length === 0) {
    error(
      `No Nyxwire package with docs found in ${path.join(cwd, 'node_modules', '@nyxwire')}.\nInstall one first, for example \`npm install @nyxwire/css\`, then run this command again.`,
    )
    return 1
  }
  const target = path.resolve(cwd, file)
  const existing = existsSync(target) ? readFileSync(target, 'utf8') : undefined
  const block = buildIndex(packages, indexLocation(cwd, target))
  const next = applyIndex(existing, block)
  const size = Buffer.byteLength(block)
  const names = packages.map((pkg) => `@nyxwire/${pkg.short}@${pkg.version}`).join(', ')
  const verb =
    existing === next
      ? 'is already up to date'
      : existing === undefined
        ? dryRun
          ? 'would be created'
          : 'created'
        : dryRun
          ? 'would be updated'
          : 'updated'
  if (dryRun) log(block)
  else if (existing !== next) {
    mkdirSync(path.dirname(target), { recursive: true })
    writeFileSync(target, next)
  }
  log(
    `${path.relative(cwd, target) || file} ${verb}: Nyxwire docs index for ${names} (${size} bytes).`,
  )

  const claude = path.join(path.dirname(target), 'CLAUDE.md')
  if (
    path.basename(target) === 'AGENTS.md' &&
    existsSync(claude) &&
    !readFileSync(claude, 'utf8').includes('AGENTS.md')
  ) {
    log(
      'Hint: CLAUDE.md does not mention AGENTS.md. Add a line `@AGENTS.md` to it so Claude Code reads the index.',
    )
  }
  return 0
}
