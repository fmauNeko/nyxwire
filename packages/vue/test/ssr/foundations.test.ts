import { expect, test } from 'vitest'
import { createSSRApp, defineComponent, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { useId } from 'reka-ui'
import { NwFlavorSelect, NwProvider, useFlavor } from '../../src/index.js'

const IdProbe = defineComponent({
  setup() {
    const id = useId()
    return () => h('output', id)
  },
})

function createPage() {
  return createSSRApp(
    defineComponent({
      setup() {
        const { resolvedFlavor, isDark } = useFlavor()
        return () =>
          h(NwProvider, { flavor: 'abyss', accent: 'arc' }, () => [
            h('p', `${resolvedFlavor.value}:${isDark.value ? 'dark' : 'light'}`),
            h(NwFlavorSelect),
            h(IdProbe),
            h(IdProbe),
          ])
      },
    }),
  )
}

test('runs in a bare node environment without window or document', () => {
  expect(typeof window).toBe('undefined')
  expect(typeof document).toBe('undefined')
})

test('NwProvider + NwFlavorSelect render to a string on the server', async () => {
  const html = await renderToString(createPage())
  expect(html).toContain('data-flavor="abyss"')
  expect(html).toContain('data-accent="arc"')
  expect(html).toContain('<p>nocturne:dark</p>')
  expect(html.match(/<option\b/g)).toHaveLength(4)
  expect(html).toContain('Lumen')
  expect(html).toContain('<select')
})

test('an NwFlavorSelect outside a flavor scope offers Auto on the server', async () => {
  const app = createSSRApp(
    defineComponent({ render: () => h(NwProvider, null, () => h(NwFlavorSelect)) }),
  )
  const html = await renderToString(app)
  expect(html.match(/<option\b/g)).toHaveLength(5)
  expect(html).toMatch(/<option value="auto"[^>]*>Auto<\/option>/)
})

test('ids are deterministic across renders and distinct within one render', async () => {
  const first = await renderToString(createPage())
  const second = await renderToString(createPage())
  const ids = (html: string) =>
    [...html.matchAll(/<output>([^<]+)<\/output>/g)].map((match) => match[1])
  expect(ids(first)).toHaveLength(2)
  expect(new Set(ids(first)).size).toBe(2)
  expect(ids(first)).toEqual(ids(second))
  expect(ids(first)[0]).toMatch(/^reka-v-/)
})
