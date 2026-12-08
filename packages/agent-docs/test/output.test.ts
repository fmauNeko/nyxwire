/* Checks the dist/docs that the package builds wrote. Run `pnpm build` first. */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { generate } from '../src/generate.ts'
import type { Manifest } from '../src/generate.ts'
import { headingsOf, stripCode } from '../src/markdown.ts'
import { collectVueExports } from '../src/vue-api.ts'

const packagesDir = path.resolve(import.meta.dirname, '../..')
const PACKAGES = ['palette', 'css', 'tailwind', 'vue', 'astro', 'starlight', 'cli']

function docsDir(name: string): string {
  const dir = path.join(packagesDir, name, 'dist/docs')
  if (!existsSync(path.join(dir, 'manifest.json'))) {
    throw new Error(`${dir} is missing: run \`pnpm build\` before these tests`)
  }
  return dir
}

function listFiles(dir: string, base = dir): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const full = path.join(dir, entry.name)
      return entry.isDirectory() ? listFiles(full, base) : [path.relative(base, full)]
    })
    .map((file) => file.split(path.sep).join('/'))
    .sort()
}

const readManifest = (name: string): Manifest =>
  JSON.parse(readFileSync(path.join(docsDir(name), 'manifest.json'), 'utf8')) as Manifest

describe.each(PACKAGES)('@nyxwire/%s dist/docs', (name) => {
  const dir = docsDir(name)
  const markdown = listFiles(dir).filter((file) => file.endsWith('.md'))

  it('has an index, the foundations, and a manifest listing exactly the Markdown files', () => {
    const manifest = readManifest(name)
    expect(manifest.name).toBe(`@nyxwire/${name}`)
    expect(manifest.files.map((file) => file.path)).toEqual(markdown)
    expect(markdown).toContain('index.md')
    expect(markdown.filter((file) => file.startsWith('foundations/'))).toHaveLength(
      name === 'cli' ? 0 : 8,
    )
    for (const file of manifest.files) expect(file.description, file.path).not.toBe('')
    const index = readFileSync(path.join(dir, 'index.md'), 'utf8')
    expect(index.startsWith(`# @nyxwire/${name} ${manifest.version}\n`)).toBe(true)
  })

  it('leaves no MDX or JSX outside code', () => {
    for (const file of markdown) {
      const prose = stripCode(readFileSync(path.join(dir, file), 'utf8'))
      expect(prose, file).not.toMatch(/<[A-Z]|client:\w|^(import|export)\s/m)
    }
  })

  it('has relative links that resolve, anchors included', () => {
    for (const file of markdown) {
      const prose = stripCode(readFileSync(path.join(dir, file), 'utf8'))
      for (const match of prose.matchAll(/\]\(([^)\s]+)\)/g)) {
        const href = match[1] ?? ''
        if (/^(https?|mailto|data):/.test(href)) continue
        expect(href, `${file} links to a site path`).not.toMatch(/^\//)
        const [target = '', anchor = ''] = href.split('#')
        const resolved =
          target === ''
            ? path.join(dir, file)
            : path.resolve(path.dirname(path.join(dir, file)), target)
        expect(existsSync(resolved), `${file} -> ${href}`).toBe(true)
        if (anchor !== '') {
          const slugs = headingsOf(readFileSync(resolved, 'utf8')).map((heading) => heading.slug)
          expect(slugs, `${file} -> ${href}`).toContain(anchor)
        }
      }
    }
  })
})

describe('@nyxwire/vue components', () => {
  it('documents every exported component in exactly one file', () => {
    const dir = docsDir('vue')
    const exports = [...collectVueExports(path.join(packagesDir, 'vue/src')).keys()].sort()
    const counts = new Map<string, string[]>()
    for (const file of listFiles(path.join(dir, 'components'))) {
      for (const heading of headingsOf(readFileSync(path.join(dir, 'components', file), 'utf8'))) {
        if (heading.level === 3 && /^Nw\w+$/.test(heading.text)) {
          counts.set(heading.text, [...(counts.get(heading.text) ?? []), file])
        }
      }
    }
    expect(exports.length).toBeGreaterThan(300)
    for (const name of exports) expect(counts.get(name), name).toHaveLength(1)
    expect([...counts.keys()].sort()).toEqual(exports)
    const api = JSON.parse(readFileSync(path.join(dir, 'api.json'), 'utf8')) as {
      components: Record<string, unknown>
    }
    expect(Object.keys(api.components)).toEqual(exports)
  })

  it('lists every component file in the manifest with its parts', () => {
    const manifest = readManifest('vue')
    const names = (manifest.components ?? []).flatMap((entry) => [entry.name, ...entry.parts])
    expect(names.sort()).toEqual(
      [...collectVueExports(path.join(packagesDir, 'vue/src')).keys()].sort(),
    )
    expect(manifest.components?.find((entry) => entry.name === 'NwDialog')?.aliases).toContain(
      'modal',
    )
  })
})

describe('determinism', () => {
  const temp = mkdtempSync(path.join(tmpdir(), 'agent-docs-'))
  afterAll(() => rmSync(temp, { recursive: true, force: true }))

  it.each(['css', 'tailwind'])('regenerates @nyxwire/%s byte for byte', async (name) => {
    const outDir = path.join(temp, name)
    await generate(path.join(packagesDir, name), { outDir })
    const built = docsDir(name)
    const files = listFiles(outDir)
    expect(files).toEqual(listFiles(built))
    for (const file of files) {
      expect(readFileSync(path.join(outDir, file), 'utf8'), file).toBe(
        readFileSync(path.join(built, file), 'utf8'),
      )
    }
  })
})
