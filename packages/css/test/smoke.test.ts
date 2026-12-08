import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { classNames, find, read, rules } from './helpers.ts'

const LAYER_ORDER = '@layer theme, base, components, utilities;'
const COMPONENTS = {
  a: 'btn badge chip card hud alert field input select checkbox switch slider',
  b: 'link tabs breadcrumbs pagination menu navbar sidenav kbd divider layout code avatar list',
  c: 'dialog popover tooltip toast progress meter spinner skeleton table accordion stat empty steps',
}
const source = (file: string) => new URL(`../src/${file}`, import.meta.url)
const bundle = read('nyxwire.css')
const all = rules(bundle)
const inLayer = (layer: string) => all.filter((rule) => rule.context[0] === `@layer ${layer}`)

describe('dist', () => {
  it('nyxwire.css starts with the layer order statement and has no other', () => {
    expect(bundle.startsWith(`${LAYER_ORDER}\n`)).toBe(true)
    expect(bundle.match(/^@layer [^{]+;/gm)).toEqual([LAYER_ORDER])
  })

  it.each(['tokens', 'base', 'utilities'])('%s.css states the layer order as well', (name) => {
    expect(read(`${name}.css`).startsWith(`${LAYER_ORDER}\n`)).toBe(true)
  })

  it('leaves no @import in any stylesheet', () => {
    const sheets = readdirSync(new URL('../dist/', import.meta.url)).filter((file) =>
      file.endsWith('.css'),
    )
    expect(sheets.sort()).toEqual(
      ['base', 'components', 'fonts', 'nyxwire', 'tokens', 'utilities'].map((n) => `${n}.css`),
    )
    for (const sheet of sheets) expect(read(sheet), sheet).not.toMatch(/^\s*@import\b/m)
  })

  it('bundles the three font families as local woff2 files with their licenses', () => {
    const faces = rules(read('fonts.css')).map((rule) => rule.declarations)
    const copied = readdirSync(new URL('../dist/fonts/', import.meta.url))
    const count = (family: string) =>
      faces.filter((face) => face['font-family']?.replaceAll('"', '') === family).length
    expect(count('Space Grotesk Variable')).toBe(2)
    expect(count('Inter Variable')).toBe(4)
    expect(count('Martian Mono Variable')).toBe(2)
    expect(faces).toHaveLength(8)
    for (const face of faces) {
      const file = /^url\("?\.\/fonts\/([\w-]+\.woff2)"?\)/.exec(face.src ?? '')?.[1]
      expect(copied, face.src).toContain(file)
      expect(face['font-display']).toBe('swap')
    }
    expect(copied.filter((file) => !file.endsWith('.woff2')).sort()).toEqual([
      'inter-OFL.txt',
      'martian-mono-OFL.txt',
      'space-grotesk-OFL.txt',
    ])
  })
})

describe('type roles', () => {
  it('sit in the base layer, with the single-purpose .nw-text-* classes in utilities', () => {
    expect(classNames(inLayer('base'))).toEqual(
      expect.arrayContaining([
        'nw-display',
        ...[1, 2, 3, 4, 5, 6].map((level) => `nw-h${level}`),
        'nw-lead',
        'nw-eyebrow',
        'nw-mono',
        'nw-prose',
      ]),
    )
    expect(classNames(inLayer('utilities'))).toEqual(
      expect.arrayContaining(
        '2xs xs sm base lg xl 2xl 3xl 4xl 5xl 6xl 7xl muted subtle faint disabled primary secondary tertiary info success warning danger'
          .split(' ')
          .map((name) => `nw-text-${name}`),
      ),
    )
  })

  it('give the heading element and its class one shared rule', () => {
    expect(find(all, 'h1, .nw-h1')?.declarations['font-size']).toBe('var(--nw-text-4xl)')
    expect(find(all, 'h6, .nw-h6')?.declarations['font-size']).toBe('var(--nw-text-base)')
  })
})

describe('motifs', () => {
  const utilities = inLayer('utilities')

  it('ship all five, and sr-only, in the utilities layer', () => {
    expect(classNames(utilities)).toEqual(
      expect.arrayContaining([
        'nw-cut',
        'nw-wire',
        'nw-wire-glow',
        ...['sm', 'md', 'lg'].map((size) => `nw-glow-${size}`),
        'nw-text-glow',
        'nw-scanlines',
        'nw-grid-bg',
        'nw-glitch',
        'nw-sr-only',
      ]),
    )
  })

  it('keep a cut surface unclipped, so it can glow through a filter', () => {
    const cut = find(utilities, '.nw-cut')?.declarations
    expect(cut?.['clip-path']).toBeUndefined()
    expect(cut?.background).toBe('var(--nw-cut-surface)')
    expect(find(utilities, '.nw-cut::before')?.declarations['clip-path']).toBe('var(--nw-cut-ring)')
    for (const size of ['sm', 'md', 'lg'])
      expect(find(utilities, `.nw-cut.nw-glow-${size}`)?.declarations).toEqual({
        'box-shadow': 'none',
        filter: `var(--nw-glow-drop-${size})`,
      })
  })

  it('draw the wire with the gradient token, as border or as cut edge', () => {
    expect(find(utilities, '.nw-wire')?.declarations.background).toContain(
      'var(--nw-gradient-wire) border-box',
    )
    expect(find(utilities, '.nw-cut.nw-wire')?.declarations['--_cut-edge']).toBe(
      'var(--nw-gradient-wire)',
    )
  })

  it('overlay scanlines with a pseudo-element that takes no pointer events', () => {
    const overlay = find(utilities, '.nw-scanlines::after')?.declarations
    expect(overlay?.['background-image']).toBe('var(--nw-scanlines)')
    expect(overlay?.['pointer-events']).toBe('none')
  })

  it('run the glitch only when motion is welcome', () => {
    const glitch = utilities.filter((rule) => rule.declarations.animation?.includes('nw-glitch'))
    expect(glitch).toHaveLength(1)
    expect(glitch[0]?.context).toEqual([
      '@layer utilities',
      '@media (prefers-reduced-motion: no-preference)',
    ])
    expect(all.some((rule) => rule.context.includes('@keyframes nw-glitch'))).toBe(true)
  })

  it('fall back to plain bordered boxes in forced colors', () => {
    const forced = utilities.filter((rule) => rule.context[1] === '@media (forced-colors: active)')
    expect(classNames(forced)).toEqual(
      expect.arrayContaining(['nw-cut', 'nw-wire', 'nw-scanlines', 'nw-grid-bg']),
    )
  })
})

describe('motion', () => {
  it('ships the shared keyframes and the reduced-motion switch', () => {
    const keyframes = new Set(
      all.flatMap((rule) => rule.context.filter((entry) => entry.startsWith('@keyframes '))),
    )
    expect([...keyframes].map((entry) => entry.slice('@keyframes '.length))).toEqual(
      expect.arrayContaining(
        [
          ...'spin pulse glow-pulse shimmer fade-in fade-out zoom-in zoom-out glitch'.split(' '),
          ...'top bottom left right'
            .split(' ')
            .flatMap((side) => [`slide-in-from-${side}`, `slide-out-to-${side}`]),
        ].map((name) => `nw-${name}`),
      ),
    )
    const reduced = all.filter((rule) =>
      rule.context.includes('@media (prefers-reduced-motion: reduce)'),
    )
    expect(reduced.some((rule) => rule.selector.includes(':not(.nw-motion-essential)'))).toBe(true)
    expect(find(reduced, ':root')?.declarations['--nw-duration-base']).toBe('.01ms')
  })
})

describe('component files', () => {
  it('are all imported by components/index.css and present on disk', () => {
    const imported = [
      ...readFileSync(source('components/index.css'), 'utf8').matchAll(
        /@import '\.\/([\w-]+)\.css'/g,
      ),
    ].map((match) => match[1] ?? '')
    const planned = Object.values(COMPONENTS).flatMap((group) => group.split(' '))
    expect(planned).toHaveLength(38)
    expect([...imported].sort()).toEqual([...planned].sort())
    for (const name of planned)
      expect(existsSync(source(`components/${name}.css`)), name).toBe(true)
  })
})
