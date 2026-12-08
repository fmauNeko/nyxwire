/* Build step: copies every sibling package's dist/docs, and the CLI's own, into
   dist/data/<package>/ and writes dist/data/index.json and dist/data/tokens.json, the only data
   the MCP server reads. */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const PACKAGES = ['palette', 'css', 'tailwind', 'vue', 'astro', 'starlight', 'cli'] as const

interface Manifest {
  name: string
  version: string
  files: { path: string; title: string; description: string }[]
  components?: {
    name: string
    file: string
    kind: 'vue' | 'css'
    parts: string[]
    aliases: string[]
    summary: string
  }[]
}

const cliDir = path.resolve(import.meta.dirname, '..')
const outDir = path.join(cliDir, 'dist/data')
const cli = JSON.parse(readFileSync(path.join(cliDir, 'package.json'), 'utf8')) as {
  version: string
}

rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })

const headingsOf = (markdown: string): string[] => {
  const headings: string[] = []
  let inFence = false
  for (const line of markdown.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence
    else if (!inFence) {
      const match = /^#{2,3}\s+(.+?)\s*$/.exec(line)
      if (match?.[1] !== undefined) headings.push(match[1])
    }
  }
  return headings
}

const packages = []
const components = []
const docs = []
for (const short of PACKAGES) {
  const docsDir =
    short === 'cli'
      ? path.join(cliDir, 'dist/docs')
      : path.join(cliDir, 'node_modules/@nyxwire', short, 'dist/docs')
  const manifestFile = path.join(docsDir, 'manifest.json')
  if (!existsSync(manifestFile)) {
    throw new Error(`${docsDir} is missing: build @nyxwire/${short} before @nyxwire/cli`)
  }
  cpSync(docsDir, path.join(outDir, short), { recursive: true })
  const manifest = JSON.parse(readFileSync(manifestFile, 'utf8')) as Manifest
  packages.push({ name: manifest.name, short, version: manifest.version })
  for (const component of manifest.components ?? [])
    components.push({ ...component, package: short })
  for (const file of manifest.files) {
    const markdown = readFileSync(path.join(docsDir, file.path), 'utf8')
    docs.push({ package: short, ...file, headings: headingsOf(markdown) })
  }
}
writeFileSync(
  path.join(outDir, 'index.json'),
  `${JSON.stringify({ cli: cli.version, packages, components, docs })}\n`,
)

interface PaletteJson {
  defaultFlavor: string
  semanticRoles: Record<string, string>
  flavorEntries: {
    id: string
    name: string
    dark: boolean
    colors: Record<string, { hex: string }>
  }[]
}
const palette = JSON.parse(
  readFileSync(path.join(cliDir, 'node_modules/@nyxwire/palette/dist/palette.json'), 'utf8'),
) as PaletteJson
const tokens = {
  defaultFlavor: palette.defaultFlavor,
  semanticRoles: palette.semanticRoles,
  flavors: Object.fromEntries(
    palette.flavorEntries.map((flavor) => [
      flavor.id,
      {
        name: flavor.name,
        dark: flavor.dark,
        colors: Object.fromEntries(
          Object.entries(flavor.colors).map(([name, color]) => [name, color.hex]),
        ),
      },
    ]),
  ),
}
writeFileSync(path.join(outDir, 'tokens.json'), `${JSON.stringify(tokens, null, 2)}\n`)

console.log(
  `@nyxwire/cli: bundled ${docs.length} doc files and ${components.length} components from ${packages.length} packages into dist/data`,
)
