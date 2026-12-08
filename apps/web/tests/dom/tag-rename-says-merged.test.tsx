/**
 * The tag pane: a rename that merged two tags says so.
 *
 * Renaming onto a tag that already exists merges the two. The pane said only "Tag renamed in your
 * notes.", which undersells the half of the action that changed the shape of the person's tags -
 * and the merge is known before the call, because the tree already holds every tag.
 *
 * Two cases, both required: the merge sentence when the target tag exists, and the plain one when
 * it does not, so the fix cannot be "always say merged".
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'

const { t } = createTranslator('en')

const node = (key: string, name: string): Record<string, unknown> => ({
  key,
  name,
  own: 1,
  total: 1,
  children: [],
})

let tree = [node('alpha', 'alpha'), node('beta', 'beta')]

vi.mock('@/lib/notes-system-api', () => ({
  noteTags: {
    tree: () => Promise.resolve({ tree }),
    pages: () => Promise.resolve({ pages: [] }),
    rename: () => Promise.resolve({ pages: 2, tags: 3, locked: 0 }),
    rebuild: () => Promise.resolve({ indexed: 0 }),
  },
}))

;(globalThis as unknown as { React: typeof React }).React = React

import { TagPane } from '../../src/components/pages/TagPane'

const mount = () =>
  render(
    <TagPane
      workspaceId="w1"
      classes={[]}
      version={0}
      mayLeave={() => Promise.resolve(true)}
      onOpenPage={() => {}}
      onError={() => {}}
    />,
  )

afterEach(cleanup)

async function renameSelectedTagTo(target: string) {
  // The first tag in the tree is the one being renamed; the pane draws it with its hash.
  fireEvent.click(await screen.findByText('#alpha'))
  const field = await screen.findByTestId('tag-rename-input')
  fireEvent.change(field, { target: { value: target } })
  fireEvent.click(screen.getByRole('button', { name: t('notes.tags.renameGo') }))
  // Both answers begin with the same words and then part company, so waiting for the shared stem
  // means the write has landed before either case asserts on what followed it.
  const stem = t('notes.tags.renamed').replace(/[.!]$/, '')
  await waitFor(() => expect(document.body.textContent ?? '').toContain(stem))
  return document.body.textContent ?? ''
}

describe('renaming a tag', () => {
  it('says the two tags became one when the target already existed', async () => {
    tree = [node('alpha', 'alpha'), node('beta', 'beta')]
    mount()
    const body = await renameSelectedTagTo('beta')
    expect(body).toContain(t('notes.tags.renamedMerged'))
  })

  it('says only that it was renamed when the target is new', async () => {
    tree = [node('alpha', 'alpha')]
    mount()
    const body = await renameSelectedTagTo('gamma')
    expect(body).toContain(t('notes.tags.renamed'))
    expect(body).not.toContain(t('notes.tags.renamedMerged'))
  })
})
