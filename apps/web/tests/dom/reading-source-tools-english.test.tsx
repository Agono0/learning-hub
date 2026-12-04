/**
 * An Arabic reader sees no English on ReadingSourceTools: the data map, the marks section and the
 * delete flow all say their words from the catalog.
 */
import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture.ar'
import { writeStoredSetting } from '@/lib/settings-store'
import { ReadingSourceTools } from '@/components/reading/ReadingSourceTools'

const source = {
  id: 1,
  title: 'Doc',
  kind: 'text',
  content: 'hello world',
  position: 0,
  status: 'unread',
}
const highlights = [{ id: 7, text: 'hello', note: 'a note', cardId: 3 }]
const ENGLISH = [
  'What this item stores',
  'nothing stored',
  'empty',
  ' KB',
  'This document',
  'Marks that feed review',
  'Delete this item',
  'Delete Doc',
  'Extracted text',
  'Cached images',
  'Reading positions',
  'annotations',
  'Choose each one',
  'Use these answers',
  'Cancel',
  'Keep',
  'keep',
  'removable',
]

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

describe('ReadingSourceTools in Arabic', () => {
  it('has no English in the tree, collapsed or in the delete flow', async () => {
    const { container } = render(
      <ReadingSourceTools
        source={source}
        highlights={highlights}
        onChanged={() => {}}
        onDeleted={() => {}}
      />,
    )
    act(() => {
      writeStoredSetting('language.locale', 'ar')
    })
    await waitFor(() => expect(container.textContent).toContain(ar['l6.rcopy.srcStores']))
    fireEvent.click(screen.getByRole('button', { name: /Doc/ }))
    await waitFor(() => expect(container.textContent).toContain(ar['l6.rcopy.srcRemember']))
    const text = container.textContent ?? ''
    for (const word of ENGLISH) expect(text, word).not.toContain(word)
    expect(text).toContain(ar['l6.rcopy.srcCancel'])
    expect(text).toContain(ar['l6.data.category.extractedText'])
  })
})
