import { afterEach, expect, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { renderWithProvider } from '../helpers.js'
import ContextMenuFixture from './fixtures/ContextMenuFixture.vue'
import DropdownMenuFixture from './fixtures/DropdownMenuFixture.vue'
import MenubarFixture from './fixtures/MenubarFixture.vue'

const item = (name: string | RegExp) => page.getByRole('menuitem', { name })

const menus = [
  {
    fixture: DropdownMenuFixture,
    open: () => userEvent.click(page.getByRole('button', { name: 'Node actions' })),
    trigger: 'Share with',
    first: 'Ops team',
  },
  {
    fixture: ContextMenuFixture,
    open: () =>
      userEvent.click(page.getByText('Arc relay. Right-click for options.'), { button: 'right' }),
    trigger: 'Move to',
    first: 'Staging',
  },
  {
    fixture: MenubarFixture,
    open: () => userEvent.click(item('File')),
    trigger: 'Recent',
    first: 'Edge mesh',
  },
]

afterEach(() => {
  vi.restoreAllMocks()
})

// A frozen clock mounts and focuses the submenu in the same millisecond, as a fast machine can.
test.each(menus)(
  'ArrowRight on "$trigger" focuses the first item of a submenu that mounts within a millisecond',
  async ({ fixture, open, trigger, first }) => {
    await renderWithProvider(fixture)
    await open()
    const subTrigger = item(trigger)
    await expect.element(subTrigger).toBeVisible()
    ;(subTrigger.element() as HTMLElement).focus()
    vi.spyOn(Date, 'now').mockReturnValue(Date.now())
    await userEvent.keyboard('{ArrowRight}')
    await expect.element(item(first)).toHaveFocus()
  },
)
