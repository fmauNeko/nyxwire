import { expect, test } from 'vitest'
import { render } from 'vitest-browser-vue'
import { h } from 'vue'

// test/setup.ts loads dev/style.css, the documented app stylesheet: Tailwind with its preflight, then @nyxwire/tailwind.

function computedIn(scope: Element, property: string, value: string): string {
  const probe = scope.appendChild(document.createElement('span'))
  probe.style.setProperty(property, value)
  const computed = getComputedStyle(probe).getPropertyValue(property)
  probe.remove()
  return computed
}

const px = (element: Element) => Number.parseFloat(getComputedStyle(element).fontSize)

async function renderTree(...children: ReturnType<typeof h>[]) {
  const screen = await render({ render: () => h('main', children) })
  const get = (text: string) => screen.getByText(text, { exact: true }).element()
  return { get, main: screen.container.querySelector('main')! }
}

test('bare headings take their roles over Tailwind preflight, and role classes still win', async () => {
  const { get, main } = await renderTree(
    h('h1', 'Page title'),
    h('h3', 'Section title'),
    h('h1', { class: 'nw-h3' }, 'Restyled title'),
  )
  expect(getComputedStyle(get('Page title')).fontSize).toBe(
    computedIn(main, 'font-size', 'var(--nw-text-4xl)'),
  )
  expect(getComputedStyle(get('Page title')).fontWeight).toBe('700')
  expect(getComputedStyle(get('Section title')).fontSize).toBe(
    computedIn(main, 'font-size', 'var(--nw-text-2xl)'),
  )
  expect(getComputedStyle(get('Restyled title')).fontSize).toBe(
    computedIn(main, 'font-size', 'var(--nw-text-2xl)'),
  )
})

test('bare links, bold text and code keep their defaults over Tailwind preflight', async () => {
  const { get, main } = await renderTree(
    h('p', [h('a', { href: '#top' }, 'A link'), ' ', h('strong', 'Bold'), ' ', h('code', 'npm i')]),
  )
  const link = getComputedStyle(get('A link'))
  expect(link.color).toBe(computedIn(main, 'color', 'var(--nw-link)'))
  expect(link.textDecorationLine).toBe('underline')
  expect(getComputedStyle(get('Bold')).fontWeight).toBe('600')
  expect(px(get('npm i'))).toBeCloseTo(0.875 * px(get('npm i').parentElement!))
})

test('prose headings keep their sizes relative to the prose text', async () => {
  const { get } = await renderTree(h('div', { class: 'nw-prose' }, [h('h1', 'Prose title')]))
  const title = get('Prose title')
  expect(px(title)).toBeCloseTo(2.5 * px(title.parentElement!))
})
