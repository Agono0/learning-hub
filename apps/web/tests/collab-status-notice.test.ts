/**
 * The co-editing status line rendered to static markup: it shows nothing at all when the page is
 * quiet, the merge notice with its counts in both locales, and the error taxonomy's own sentence
 * with its one recovery action. The sentences come from core, so the test checks the same strings a
 * person would see.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n'
import { collabError, type MergeSummary } from '@learning-hub/core/collaborative'
import { CollabStatusNotice } from '../src/components/collab/CollabStatusNotice'
import { toMergeOp } from '../src/components/collab/PageCollabStatus'

const en = createTranslator('en').t
const ar = createTranslator('ar').t

const summary = (over: Partial<MergeSummary> = {}): MergeSummary => ({
  show: true,
  variant: 'info',
  mergedOps: 4,
  touchedBlocks: 2,
  conflicts: 0,
  conflictingBlocks: [],
  suppressed: false,
  queued: false,
  version: '12',
  ...over,
})

const html = (props: Parameters<typeof CollabStatusNotice>[0]) =>
  renderToStaticMarkup(React.createElement(CollabStatusNotice, props))

describe('CollabStatusNotice', () => {
  it('renders nothing when the page is quiet', () => {
    expect(html({ t: en })).toBe('')
    expect(html({ merge: summary({ show: false }), t: en })).toBe('')
  })

  it('counts the merged changes and offers a dismissal', () => {
    const out = html({ merge: summary(), onDismiss: () => {}, t: en })
    expect(out).toContain('4 changes from another device were merged')
    expect(out).toContain('Dismiss')
  })

  it('warns about conflicts instead of claiming a clean merge', () => {
    const out = html({
      merge: summary({ variant: 'warning', mergedOps: 3, conflicts: 2 }),
      t: en,
    })
    expect(out).toContain('3 changes were merged, and 2 conflicts need a look')
  })

  it('shows the error sentence and action in the interface language', () => {
    const forbidden = collabError('page_forbidden')
    const out = html({ error: forbidden, locale: 'en', t: en })
    expect(out).toContain('You no longer have access to this page.')
    expect(out).toContain('Leave this page')

    const arabic = html({ error: forbidden, locale: 'ar', t: ar })
    expect(arabic).toContain('لم يعد لديك وصول إلى هذه الصفحة.')
    expect(arabic).toContain('اترك هذه الصفحة')
  })

  it('names the retry action for a recoverable code', () => {
    const out = html({ error: collabError('op_too_large'), locale: 'en', t: en })
    expect(out).toContain('Try again')
  })
})

describe('toMergeOp', () => {
  it('names the block, the replica and the kind for every op shape', () => {
    expect(toMergeOp({ k: 'bi', id: { c: 1, r: 'r1' }, after: null, block: 'b1' })).toEqual({
      blockId: 'b1',
      authorId: 'r1',
      kind: 'insert',
    })
    expect(
      toMergeOp({ k: 'ti', block: 'b1', id: { c: 2, r: 'r2' }, after: null, ch: 'a' }),
    ).toEqual({ blockId: 'b1', authorId: 'r2', kind: 'update' })
    expect(toMergeOp({ k: 'bd', id: { c: 3, r: 'r3' } })).toEqual({
      blockId: '3:r3',
      authorId: 'r3',
      kind: 'delete',
    })
    expect(toMergeOp({ k: 'td', block: 'b2', id: { c: 4, r: 'r4' } })).toEqual({
      blockId: 'b2',
      authorId: 'unknown',
      kind: 'update',
    })
  })
})
