/**
 * The tree marks the pages that are live (spec 04 PGS-290 rule 8: "a published page shows a published
 * badge in the sidebar").
 *
 * The set comes from the pages list, which now answers `publishedPageIds` from one read, so a marked
 * row costs no request. What these tests hold is the two halves of that: a row in the set is marked,
 * and a row that is not in the set is not marked - the tree never guesses a page is live.
 *
 * The translator is stubbed rather than read through the app's hook, because what is under test is
 * the marker's presence on the right row, not the locale plumbing every other surface already covers.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { Page } from '@learning-hub/core/pages/index'

vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@/lib/use-app-translator', async () => {
  const { createTranslator } = await import('@learning-hub/core/i18n')
  const { en } = await import('@learning-hub/core/i18n/catalogs/en')
  const translator = createTranslator('en', { en })
  return { useAppTranslator: () => ({ t: translator.t, dir: 'ltr' }) }
})

const { PageTree } = await import('../../src/components/pages/PageTree')
const { en } = await import('@learning-hub/core/i18n/catalogs/en')

// The catalog owns the word; the test reads it rather than typing it again.
const PUBLISHED = en['publish.badge.live']

const page = (id: string, title: string): Page =>
  ({
    id,
    workspaceId: 'ws',
    parentId: null,
    kind: 'doc',
    title,
    icon: null,
    cover: null,
    properties: {},
    position: 'a',
    locked: false,
    width: null,
    footer: null,
    headerDate: null,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
    deletedRootId: null,
  }) as Page

const pages = [page('p1', 'Handbook'), page('p2', 'Second note')]

const mount = (publishedIds?: ReadonlySet<string>) =>
  render(
    <PageTree pages={pages} workspaceId="ws" onOpen={() => {}} publishedIds={publishedIds} />,
  )

afterEach(cleanup)

describe('PageTree published marker', () => {
  it('marks the row whose page is live, on that row and nowhere else', () => {
    mount(new Set(['p1']))
    const marker = screen.getByText(PUBLISHED)
    expect(marker.closest('button')?.textContent).toContain('Handbook')
    expect(screen.getAllByText(PUBLISHED)).toHaveLength(1)
  })

  it('marks nothing when the list carried no live page', () => {
    mount(new Set())
    expect(screen.queryAllByText(PUBLISHED)).toHaveLength(0)
  })

  it('marks nothing when the caller passes no set at all', () => {
    mount()
    expect(screen.queryAllByText(PUBLISHED)).toHaveLength(0)
  })
})
