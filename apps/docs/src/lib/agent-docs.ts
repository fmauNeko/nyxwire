import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// The packages whose builds write Markdown docs for coding agents into dist/docs; the site serves
// the same files to language models at /llms.txt, /llms-full.txt and /llms/<package>/.
export const docPackages = [
  'palette',
  'css',
  'tailwind',
  'vue',
  'astro',
  'starlight',
  'cli',
] as const
export type DocPackage = (typeof docPackages)[number]

export interface DocFile {
  path: string
  title: string
  description: string
}

export interface PackageDocs {
  id: DocPackage
  name: string
  version: string
  description: string
  files: DocFile[]
}

export const summary =
  'Nyxwire is an indigo neon design system: @nyxwire/palette (colors), @nyxwire/css (plain-CSS nw-* components), @nyxwire/tailwind (a Tailwind CSS 4 theme), @nyxwire/vue (Vue 3 Nw* components built on Reka UI), @nyxwire/astro (an Astro integration) and @nyxwire/starlight (a Starlight theme), plus @nyxwire/cli, which gives coding agents these docs.'

export const details = [
  'To add Nyxwire to a project and set up its AI tooling, a coding agent follows the install guide at https://nyxwire.dissidence.ovh/install.md.',
  'Every @nyxwire package ships these docs for its exact version in `node_modules/@nyxwire/<package>/dist/docs/`. In a project, `npx @nyxwire/cli agents-md` indexes them in AGENTS.md and `npx @nyxwire/cli mcp` serves them over MCP; https://nyxwire.dissidence.ovh/mcp hosts the same MCP server.',
  'Flavors are `abyss`, `nocturne` (the default) and `twilight`, which are dark, and `lumen`, which is light; select them with the `data-flavor` and `data-theme` attributes.',
].join('\n\n')

// The site depends on every package, so pnpm links each one into its node_modules, and Astro
// builds with the app as the working directory. The packages' exports leave dist/docs out, so the
// files are read from disk rather than resolved.
const packageDir = (id: DocPackage) => join(process.cwd(), 'node_modules', '@nyxwire', id)

const readJson = (path: string) => JSON.parse(readFileSync(path, 'utf8'))

export const readPackageDocs = (id: DocPackage): PackageDocs => {
  const manifest = readJson(join(packageDir(id), 'dist/docs/manifest.json'))
  const { description } = readJson(join(packageDir(id), 'package.json'))
  const files: DocFile[] = manifest.files
  return {
    id,
    name: manifest.name,
    version: manifest.version,
    description,
    files: [
      ...files.filter((file) => file.path === 'index.md'),
      ...files.filter((file) => file.path !== 'index.md'),
    ],
  }
}

export const readDocFile = (id: DocPackage, path: string): string =>
  readFileSync(join(packageDir(id), 'dist/docs', path), 'utf8')

// Every package carries the foundations pages, so an agent finds them whatever the project
// installed; the site lists them once.
export const isFoundation = (file: DocFile) => file.path.startsWith('foundations/')
