import { describe, expect, it } from 'vitest'
import { classNames, find, read, rules } from './helpers.ts'

const components = rules(read('components.css'))
const base = rules(read('base.css'))
const bundle = rules(read('nyxwire.css'))
const props = (stylesheet: typeof components, selector: string, context?: string) => {
  const rule = find(
    context ? stylesheet.filter((entry) => entry.context.includes(context)) : stylesheet,
    selector,
  )
  expect(rule, selector).toBeDefined()
  return rule!.declarations
}

describe('HUD panels', () => {
  const intents = {
    primary: 'primary',
    secondary: 'secondary',
    tertiary: 'tertiary',
    neutral: 'fg-muted',
    info: 'info',
    success: 'success',
    warning: 'warning',
    danger: 'danger',
  }
  const sizes = { xs: '2-5', sm: '3', md: '4', lg: '6' }

  it('exports the family in the components layer and full bundle', () => {
    const names = [
      'nw-hud',
      ...[
        'header',
        'title',
        'status',
        'actions',
        'body',
        'footer',
        'solid',
        'cut',
        'wire',
        'scanlines',
        'interactive',
        'alarm',
        ...Object.keys(intents),
        ...Object.keys(sizes),
      ].map((part) => `nw-hud-${part}`),
    ]
    for (const sheet of [components, bundle]) {
      expect(
        classNames(sheet.filter((rule) => rule.context.includes('@layer components'))),
      ).toEqual(expect.arrayContaining(names))
    }
  })

  it.each(Object.entries(intents))('routes the %s intent to the right token', (name, token) => {
    expect(props(components, `.nw-hud-${name}`)['--_intent']).toBe(`var(--nw-${token})`)
  })

  it.each(Object.entries(sizes))('uses the %s spacing token', (name, spacing) => {
    expect(props(components, `.nw-hud-${name}`)['--_pad']).toBe(`var(--nw-space-${spacing})`)
  })

  it('composes the cut, wire and scanlines without clipping the panel or handling pointer events', () => {
    expect(props(components, '.nw-hud-solid')['--_fill']).toBe('var(--nw-canvas-sunken)')
    expect(props(components, '.nw-hud-wire')['--_edge']).toBe('var(--nw-gradient-wire)')
    const cut = props(components, '.nw-hud-cut')
    expect(cut.background).toContain('var(--nw-cut-surface)')
    expect(cut['clip-path']).toBeUndefined()
    expect(props(components, '.nw-hud-cut::before')['clip-path']).toBe('var(--nw-cut-ring)')
    expect(props(components, '.nw-hud-scanlines::after')['background-image']).toBe(
      'var(--nw-scanlines)',
    )
    expect(props(components, '.nw-hud-cut.nw-hud-scanlines::after')['clip-path']).toBe(
      'var(--nw-cut-path)',
    )
    expect(
      props(components, '.nw-hud-cut::before, .nw-hud-scanlines::after')['pointer-events'],
    ).toBe('none')
    expect(props(components, '.nw-hud-status::before').background).toBe('currentColor')
  })

  it('uses stable paint-only hover and active feedback, and preserves focus and disabled colors', () => {
    const focus = props(components, '.nw-hud:focus-visible')
    expect(focus.outline).toContain('var(--nw-ring)')
    expect(focus['outline-offset']).toBe('var(--nw-ring-offset)')
    for (const [state, expected] of [
      ['hover', 'hover'],
      ['active', 'active'],
    ]) {
      const stateProps = props(
        components,
        `.nw-hud-interactive:${state}:not(:disabled, [aria-disabled="true"])`,
      )
      expect(stateProps).toEqual({ '--_fill': `var(--nw-panel-${expected})` })
    }
    const disabled = '.nw-hud:is(:disabled, [aria-disabled="true"])'
    expect(props(components, disabled).cursor).toBe('not-allowed')
    const forced = '@media (forced-colors: active)'
    expect(props(components, disabled, forced)['border-color']?.toLowerCase()).toBe('graytext')
    expect(
      props(components, '.nw-hud, .nw-hud-wire, .nw-hud-cut', forced).background?.toLowerCase(),
    ).toBe('canvas')
    expect(
      props(components, '.nw-hud-header, .nw-hud-footer', forced)['border-color']?.toLowerCase(),
    ).toBe('canvastext')
    expect(props(components, '.nw-hud:focus-visible', forced)['outline-color']?.toLowerCase()).toBe(
      'highlight',
    )
    expect(
      props(
        components,
        '.nw-hud-cut::before, .nw-hud-scanlines::after, .nw-hud-status::before',
        forced,
      ).display,
    ).toBe('none')
  })

  it('keeps the alarm status text steady and stops its decorative marker in reduced motion', () => {
    const selector = '.nw-hud-alarm:not(:disabled, [aria-disabled="true"]) .nw-hud-status::before'
    expect(props(components, selector).animation).toContain('nw-pulse')
    expect(props(components, selector, '@media (prefers-reduced-motion: reduce)').animation).toBe(
      'none',
    )
  })
})

describe('form and container coverage', () => {
  it('ships a click-target choice label with a disabled state', () => {
    expect(props(components, '.nw-choice')['min-block-size']).toBe('var(--nw-space-6)')
    expect(props(components, '.nw-choice:has( > :disabled)').cursor).toBe('not-allowed')
  })

  it('styles numeric and search inputs and aligns the default joined controls', () => {
    expect(props(components, '.nw-input[type="number"]')['font-family']).toBe('var(--nw-font-mono)')
    expect(props(components, '.nw-input::-webkit-search-cancel-button').appearance).toBe('none')
    expect(props(components, '.nw-input-group > :is(.nw-input, .nw-select, .nw-btn)')['--_h']).toBe(
      'var(--nw-control-md)',
    )
  })

  it('offers responsive container gutters, named measures and public overrides without breaking flush', () => {
    expect(props(components, '.nw-container')['--_gutter']).toBe(
      'var(--nw-container-pad, var(--nw-space-4))',
    )
    for (const [breakpoint, token] of [
      ['40rem', '6'],
      ['64rem', '8'],
    ]) {
      const rule = components.find(
        (rule) => rule.selector === '.nw-container' && rule.context.join().includes(breakpoint!),
      )
      expect(rule?.declarations['--_gutter']).toBe(
        `var(--nw-container-pad, var(--nw-space-${token}))`,
      )
    }
    for (const [variant, measure] of Object.entries({
      '': '72rem',
      '-xs': '32rem',
      '-sm': '40rem',
      '-md': '56rem',
      '-lg': '72rem',
      '-xl': '90rem',
      '-prose': '68ch',
    })) {
      expect(props(components, `.nw-container${variant}`)['--_max']).toBe(
        `var(--nw-container-max, ${measure})`,
      )
    }
    const flush = find(components, '.nw-container-flush')!
    expect(flush.declarations['--_gutter']).toBe('0px')
    expect(
      components.indexOf(components.find((rule) => rule.selector === flush.selector)!),
    ).toBeGreaterThan(components.findLastIndex((rule) => rule.selector === '.nw-container'))
  })
})

describe('long-form content', () => {
  it('publishes the same prose modifiers in the split base and full bundles', () => {
    const selectors = [
      ['.nw-prose-sm', '--_prose-size', 'var(--nw-text-sm)'],
      ['.nw-prose-lg', '--_prose-size', 'var(--nw-text-lg)'],
      ['.nw-prose-wide', '--_prose-measure', 'none'],
    ] as const
    for (const sheet of [base, bundle])
      for (const [selector, prop, value] of selectors)
        expect(props(sheet, selector)[prop]).toBe(value)
  })

  it.each([
    [':where(.nw-prose) h1', 'font-size', '2.5em'],
    [':where(.nw-prose) h2', 'border-block-end', '1px solid var(--nw-line)'],
    [':where(.nw-prose) h3', 'font-size', '1.6em'],
    [':where(.nw-prose) h4', 'font-size', '1.28em'],
    [':where(.nw-prose) h5', 'font-size', '1.125em'],
    [':where(.nw-prose) h6', 'text-transform', 'uppercase'],
    ['.nw-prose :where(h1 code, h2 code, h3 code)', 'font-size', '.8em'],
    ['.nw-prose :where(.nw-lead)', 'font-size', '1.25em'],
    ['.nw-prose :where(a:focus-visible)', 'border-radius', 'var(--nw-radius-xs)'],
    ['.nw-prose :where(small)', 'color', 'var(--nw-fg-subtle)'],
    ['.nw-prose :where(abbr[title])', 'cursor', 'help'],
    ['.nw-prose :where(del, s)', 'text-decoration-color', 'var(--nw-danger)'],
    ['.nw-prose :where(ins)', 'text-decoration-color', 'var(--nw-success)'],
    ['.nw-prose :where(code, kbd, samp)', 'font-variant-ligatures', 'none'],
    ['.nw-prose :where(ul ul)', 'list-style', 'circle'],
    ['.nw-prose :where(li > p + p)', 'margin-block-start', 'var(--nw-space-2)'],
    [
      '.nw-prose :where(ul.contains-task-list, ul:has( > li > input[type="checkbox"]))',
      'padding-inline-start',
      'var(--nw-space-1)',
    ],
    ['.nw-prose :where(li:has( > input[type="checkbox"]))', 'list-style', 'none'],
    ['.nw-prose :where(blockquote p:first-of-type)::before', 'content', 'open-quote'],
    ['.nw-prose :where(blockquote p:last-of-type)::after', 'content', 'close-quote'],
    ['.nw-prose :where(blockquote cite, blockquote footer)', 'font-style', 'normal'],
    ['.nw-prose :where(a code)', 'color', 'inherit'],
    ['.nw-prose :where(figure > :is(svg, canvas, iframe))', 'max-inline-size', '100%'],
    ['.nw-prose :where(figure > svg)', 'block-size', 'auto'],
    ['.nw-prose :where(.nw-prose-scroll)', 'overflow-x', 'auto'],
    ['.nw-prose :where(thead th)', 'vertical-align', 'bottom'],
    ['.nw-prose :where(tbody td, tbody th)', 'vertical-align', 'top'],
    ['.nw-prose :where(tbody tr:hover)', 'background-color', 'var(--nw-panel-hover)'],
    [
      '.nw-prose :where(tfoot td, tfoot th)',
      'border-block-start',
      '1px solid var(--nw-line-strong)',
    ],
    ['.nw-prose :where(caption)', 'caption-side', 'bottom'],
    ['.nw-prose :where(details)', 'border-radius', 'var(--nw-radius-md)'],
    ['.nw-prose :where(summary)', 'min-block-size', 'var(--nw-space-6)'],
    ['.nw-prose :where(details[open] > summary)', 'margin-block-end', 'var(--nw-space-3)'],
    ['.nw-prose :where(summary ~ * + *)', 'margin-block-start', 'var(--nw-space-3)'],
  ])('%s supports themed semantics without a component class', (selector, property, value) => {
    expect(props(base, selector)[property]).toBe(value)
  })
})
