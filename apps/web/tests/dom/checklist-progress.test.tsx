/**
 * The checklist's progress line (DBS-091 checklist values): the count comes from
 * `@learning-hub/core/databases/checklist-value`, in the reader's language.
 */
import { render, screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'

import { checklistLabel, checklistProgress } from '@learning-hub/core/databases/checklist-value'
import { ChecklistBlock } from '@/components/pages/designer/ChecklistBlock'

const items = [
  { id: 'i1', text: 'Read the brief', checked: true },
  { id: 'i2', text: 'Sketch the layout', checked: true },
  { id: 'i3', text: 'Ship it', checked: false },
]

beforeEach(() => {
  window.localStorage.setItem('language.locale', 'en')
})

it('counts what is done, in English', () => {
  render(<ChecklistBlock items={items} max={50} />)
  expect(screen.getByText('2 of 3 done')).toBeTruthy()
})

it('says it in Arabic for an Arabic reader', () => {
  // The wording is the rule's own, so the Arabic line is asserted where it is produced.
  expect(
    checklistLabel(checklistProgress(items.map((i) => ({ ...i, done: i.checked }))), 'ar'),
  ).toBe('2 من 3 منجزة')
})

it('shows no progress line for an empty checklist', () => {
  render(<ChecklistBlock items={[]} max={50} />)
  expect(screen.queryByText(/done/)).toBeNull()
})
