import { defineComponent, h, ref } from 'vue'
import type { AcceptableValue } from 'reka-ui'
import { expect, test } from 'vitest'
import { userEvent } from 'vitest/browser'
import {
  NwEditable,
  NwEditableArea,
  NwEditableCancelTrigger,
  NwEditableEditTrigger,
  NwEditableInput,
  NwEditablePreview,
  NwEditableSubmitTrigger,
  NwPinInput,
  NwPinInputInput,
  NwTagGroup,
  NwTagGroupItem,
  NwTagGroupItemDelete,
  NwTagGroupItemText,
  NwTagsInput,
  NwTagsInputClear,
  NwTagsInputInput,
  NwTagsInputItem,
  NwTagsInputItemDelete,
  NwTagsInputItemText,
} from '../../src/components/forms/index.js'
import { expectNoAxeViolations, renderWithProvider } from '../helpers.js'

test('PIN input accepts characters and advances focus', async () => {
  const value = ref<string[]>([])
  const screen = await renderWithProvider(
    defineComponent(
      () => () =>
        h(
          NwPinInput,
          {
            modelValue: value.value,
            'onUpdate:modelValue': (next: string[]) => {
              value.value = next
            },
            'aria-label': 'Access code',
          },
          () => [0, 1, 2, 3].map((index) => h(NwPinInputInput, { index })),
        ),
    ),
  )
  await userEvent.click(screen.getByRole('textbox').nth(0))
  await userEvent.keyboard('7')
  expect(value.value).toEqual(['7'])
  await expect.element(screen.getByRole('textbox').nth(1)).toHaveFocus()
  await expectNoAxeViolations(screen.container)
})

test('PIN mask uses password inputs and propagates disabled', async () => {
  const screen = await renderWithProvider(
    defineComponent(
      () => () =>
        h(NwPinInput, { mask: true, disabled: true }, () => h(NwPinInputInput, { index: 0 })),
    ),
  )
  expect(screen.container.querySelector('input[type="password"]')?.hasAttribute('disabled')).toBe(
    true,
  )
})

function tagsHarness() {
  return defineComponent(() => {
    const values = ref(['edge'])
    return () =>
      h(
        NwTagsInput,
        {
          modelValue: values.value,
          'onUpdate:modelValue': (next: unknown[]) => {
            values.value = next.map(String)
          },
        },
        () => [
          ...values.value.map((value) =>
            h(NwTagsInputItem, { value, key: value }, () => [
              h(NwTagsInputItemText),
              h(NwTagsInputItemDelete),
            ]),
          ),
          h(NwTagsInputInput, { 'aria-label': 'Node tags' }),
          h(NwTagsInputClear),
        ],
      )
  })
}

test('tags input adds a tag on Enter', async () => {
  const screen = await renderWithProvider(tagsHarness())
  await userEvent.fill(screen.getByRole('textbox'), 'canary')
  await userEvent.keyboard('{Enter}')
  await expect.element(screen.getByText('canary', { exact: true })).toBeVisible()
  await expect.element(screen.getByRole('textbox')).toHaveValue('')
  await expectNoAxeViolations(screen.container)
})

test('tags input deletes a tag through its delete part', async () => {
  const screen = await renderWithProvider(tagsHarness())
  await userEvent.click(screen.getByRole('button', { name: 'Remove edge' }))
  await expect.element(screen.getByText('edge', { exact: true })).not.toBeInTheDocument()
})

test('tags input Backspace selects then removes the last tag', async () => {
  const screen = await renderWithProvider(tagsHarness())
  await userEvent.click(screen.getByRole('textbox'))
  await userEvent.keyboard('{Backspace}{Backspace}')
  await expect.element(screen.getByText('edge', { exact: true })).not.toBeInTheDocument()
})

test('tags input clears the model through its clear part', async () => {
  const screen = await renderWithProvider(tagsHarness())
  await userEvent.click(screen.getByRole('button', { name: 'Clear tags' }))
  await expect.element(screen.getByText('edge', { exact: true })).not.toBeInTheDocument()
})

function editableHarness() {
  return defineComponent(
    () => () =>
      h(
        NwEditable,
        { defaultValue: 'relay-01', activationMode: 'none', submitMode: 'enter' },
        () => [
          h(NwEditableArea, {}, () => [h(NwEditablePreview), h(NwEditableInput)]),
          h(NwEditableEditTrigger),
          h(NwEditableSubmitTrigger),
          h(NwEditableCancelTrigger),
        ],
      ),
  )
}

test('editable submits edited text', async () => {
  const screen = await renderWithProvider(editableHarness())
  await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
  await userEvent.fill(screen.getByRole('textbox'), 'relay-02')
  await userEvent.click(screen.getByRole('button', { name: 'Submit' }))
  await expect.element(screen.getByText('relay-02', { exact: true })).toBeVisible()
  await expectNoAxeViolations(screen.container)
})

test('editable Escape cancels edits', async () => {
  const screen = await renderWithProvider(editableHarness())
  await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
  await userEvent.fill(screen.getByRole('textbox'), 'discarded')
  await userEvent.keyboard('{Escape}')
  await expect.element(screen.getByText('relay-01', { exact: true })).toBeVisible()
})

test('tag group selects and removes tags using the keyboard', async () => {
  const selected = ref<AcceptableValue | AcceptableValue[] | undefined>('edge')
  const tags = ref(['edge', 'canary'])
  const screen = await renderWithProvider(
    defineComponent(
      () => () =>
        h(
          NwTagGroup,
          {
            selectionMode: 'single',
            modelValue: selected.value,
            'onUpdate:modelValue': (next: AcceptableValue | AcceptableValue[] | undefined) => {
              selected.value = next
            },
            onRemove: (values: unknown[]) => {
              tags.value = tags.value.filter((value) => !values.includes(value))
            },
            'aria-label': 'Node tags',
          },
          () =>
            tags.value.map((value) =>
              h(NwTagGroupItem, { value, key: value, textValue: value }, () => [
                h(NwTagGroupItemText, {}, () => value),
                h(NwTagGroupItemDelete),
              ]),
            ),
        ),
    ),
  )
  await userEvent.click(screen.getByRole('row', { name: 'canary', exact: true }))
  expect(selected.value).toBe('canary')
  await userEvent.keyboard('{Delete}')
  await expect
    .element(screen.getByRole('row', { name: 'canary', exact: true }))
    .not.toBeInTheDocument()
  await expectNoAxeViolations(screen.container)
})
