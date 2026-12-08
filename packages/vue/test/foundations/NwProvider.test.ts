import { useId } from 'reka-ui'
import { expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-vue'
import { defineComponent, h } from 'vue'
import {
  NwProvider,
  NwSelect,
  NwSelectContent,
  NwSelectItem,
  NwSelectTrigger,
  NwSelectValue,
} from '../../src/index.js'
import { renderWithProvider } from '../helpers.js'
import PopoverFixture from '../overlays/fixtures/PopoverFixture.vue'
import ToastFixture from '../overlays/fixtures/ToastFixture.vue'

const popover = () => page.getByRole('dialog', { name: 'Relay address' })
const openPopover = () => userEvent.click(page.getByRole('button', { name: 'Relay address' }))

test('nested scopes inherit the accent and override the flavor without changing the parent', async () => {
  const screen = await render(NwProvider, {
    props: { flavor: 'nocturne', accent: 'ice' },
    slots: {
      default: () =>
        h(NwProvider, { flavor: 'lumen', dir: 'rtl', locale: 'ar' }, () => h('p', 'Scoped text')),
    },
  })

  const inner = screen.getByText('Scoped text').element().parentElement
  expect(inner?.getAttribute('data-flavor')).toBe('lumen')
  expect(inner?.getAttribute('data-accent')).toBe('ice')
  expect(inner?.getAttribute('dir')).toBe('rtl')
  expect(inner?.getAttribute('lang')).toBe('ar')
  expect(inner?.parentElement?.getAttribute('data-flavor')).toBe('nocturne')
})

test('forwards root attributes and provides Vue IDs to Reka', async () => {
  const IdProbe = defineComponent({
    setup() {
      const id = useId()
      return () => h('output', id)
    },
  })
  const screen = await render(NwProvider, {
    attrs: { 'data-testid': 'scope' },
    slots: { default: () => h(IdProbe) },
  })

  const scope = screen.getByTestId('scope').element()
  expect(scope.hasAttribute('data-flavor')).toBe(false)
  expect(scope.querySelector('output')?.textContent).toMatch(/^reka-v-/)
})

test('overlays inside a provider scoped to another flavor open at its portal target, in its colors', async () => {
  const Page = defineComponent({
    render: () =>
      h(NwProvider, { flavor: 'nocturne' }, () => [
        h('p', { class: 'text-fg' }, 'Page text'),
        h(NwProvider, { flavor: 'lumen', teleportTo: '#lumen-overlays' }, () => [
          h('p', { class: 'text-fg' }, 'Lumen text'),
          h(PopoverFixture),
          h('div', { id: 'lumen-overlays' }),
        ]),
      ]),
  })
  const screen = await render(Page)

  await openPopover()

  await expect.element(popover()).toBeVisible()
  expect(document.getElementById('lumen-overlays')?.contains(popover().element())).toBe(true)
  const color = (text: string) => getComputedStyle(screen.getByText(text).element()).color
  expect(getComputedStyle(popover().element()).color).toBe(color('Lumen text'))
  expect(color('Lumen text')).not.toBe(color('Page text'))
})

test("a nested provider inherits the portal target, and a component's own target still wins", async () => {
  const Page = defineComponent({
    render: () =>
      h(NwProvider, { teleportTo: '#app-overlays' }, () => [
        h(NwProvider, { flavor: 'lumen' }, () => [
          h(PopoverFixture),
          h(NwSelect, null, () => [
            h(NwSelectTrigger, { 'aria-label': 'Relay region' }, () => h(NwSelectValue)),
            h(NwSelectContent, { portalProps: { to: 'body' } }, () =>
              h(NwSelectItem, { value: 'eu' }, () => 'Europe'),
            ),
          ]),
        ]),
        h('div', { id: 'app-overlays' }),
      ]),
  })
  await render(Page)
  const overlays = document.getElementById('app-overlays')

  await openPopover()
  await expect.element(popover()).toBeVisible()
  expect(overlays?.contains(popover().element())).toBe(true)
  await userEvent.keyboard('{Escape}')

  await userEvent.click(page.getByRole('combobox', { name: 'Relay region' }))
  const listbox = page.getByRole('listbox')
  await expect.element(listbox).toBeVisible()
  expect(overlays?.contains(listbox.element())).toBe(false)
})

test('the toast label and swipe direction reach every toast', async () => {
  await renderWithProvider(ToastFixture, {
    provider: { toastLabel: 'Relay notice', toastSwipeDirection: 'down' },
  })

  await userEvent.click(page.getByRole('button', { name: 'Save route', exact: true }))

  const toast = page.getByRole('region', { name: /Notifications/ }).getByRole('listitem')
  await expect.element(toast).toHaveAttribute('data-swipe-direction', 'down')
  await expect
    .poll(() => document.querySelector('[role=alert]')?.textContent)
    .toMatch(/^Relay notice /)
})
