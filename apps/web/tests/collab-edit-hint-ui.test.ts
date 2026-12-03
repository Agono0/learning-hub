/**
 * The soft edit hint rendered to static markup (COL-006 UI): one name, two names, the overlap
 * window, the collapsed margin dot, and Arabic. The hints come from `aggregateHints`, so the view
 * is exercised with the real rule, not a hand-built label.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n'
import {
  aggregateHints,
  type EditHint,
  type HintParticipant,
} from '@learning-hub/core/collaborative'
import { EditHintChip } from '../src/components/collab/EditHint'

const en = createTranslator('en').t
const ar = createTranslator('ar').t
const now = 1_700_000_000_000
const person = (
  over: Partial<HintParticipant> & { userId: string; name: string; blockId: string },
): HintParticipant => ({ lastRefreshAt: now - 1_000, canEdit: true, ...over })
const html = (hint: EditHint | null, over: { t?: typeof en; collapsed?: boolean } = {}) =>
  renderToStaticMarkup(
    React.createElement(EditHintChip, { hint, t: over.t ?? en, collapsed: over.collapsed }),
  )

describe('EditHintChip', () => {
  it('names one person editing, with the name in the tooltip', () => {
    const [hint] = aggregateHints([person({ userId: 'sara', name: 'Sara', blockId: 'b1' })], {
      now,
      selfUserId: 'me',
    })
    const out = html(hint)
    expect(out).toContain('Sara is editing')
    expect(out).toContain('title="Sara"')
  })

  it('counts two people and keeps both names in the tooltip', () => {
    const [hint] = aggregateHints(
      [
        person({ userId: 'sara', name: 'Sara', blockId: 'b1' }),
        person({ userId: 'omar', name: 'Omar', blockId: 'b1' }),
      ],
      { now, selfUserId: 'me' },
    )
    const out = html(hint)
    expect(out).toContain('2 people editing')
    expect(out).toContain('title="Sara, Omar"')
  })

  it('says you and the other person inside the overlap window', () => {
    const [hint] = aggregateHints([person({ userId: 'sara', name: 'Sara', blockId: 'b1' })], {
      now,
      selfUserId: 'me',
      typedBlockId: 'b1',
      typedAt: now - 1_000,
    })
    expect(html(hint)).toContain('you and Sara')
  })

  it('renders a margin dot instead of the chip on a collapsed block', () => {
    const [hint] = aggregateHints([person({ userId: 'sara', name: 'Sara', blockId: 'b1' })], {
      now,
      selfUserId: 'me',
    })
    const out = html(hint, { collapsed: true })
    expect(out).toContain('data-testid="edit-hint-dot"')
    expect(out).not.toContain('data-testid="edit-hint"')
    expect(out).toContain('aria-label="1 person editing"')
    expect(out).toContain('title="Sara"')
  })

  it('renders nothing without a hint', () => {
    expect(html(null)).toBe('')
  })

  it('speaks Arabic without leaving a key on screen', () => {
    const [hint] = aggregateHints([person({ userId: 'sara', name: 'سارة', blockId: 'b1' })], {
      now,
      selfUserId: 'me',
    })
    const out = html(hint, { t: ar })
    expect(out).toContain('سارة يحرر الآن')
    expect(out).not.toContain('collab.hint')
  })
})

describe('editHintsForCursors', () => {
  const cursor = (userId: string, blockId: string) => ({
    userId,
    blockId,
    anchor: 0,
    head: 0,
    color: '#fff',
  })

  it('gives one hint per block and never lists the local user', async () => {
    const { editHintsForCursors } = await import('../src/components/collab/EditHint')
    const hints = editHintsForCursors(
      [cursor('ann', 'b1'), cursor('nour', 'b1'), cursor('me', 'b1'), cursor('sam', 'b2')],
      'me',
      1_000,
    )
    expect(hints.size).toBe(2)
    expect(hints.get('b1')?.names).toEqual(['ann', 'nour'])
    expect(hints.get('b1')?.plural).toBe(true)
    expect(hints.get('b2')?.names).toEqual(['sam'])
  })

  it('gives no hint when only the local user is in the block', async () => {
    const { editHintsForCursors } = await import('../src/components/collab/EditHint')
    expect(editHintsForCursors([cursor('me', 'b1')], 'me', 1_000).size).toBe(0)
  })

  it('renders the margin dot for a collapsed block and the chip otherwise', async () => {
    const React = (await import('react')).default
    const { renderToString } = await import('react-dom/server')
    const { EditHintChip, editHintsForCursors } = await import('../src/components/collab/EditHint')
    const hint = editHintsForCursors([cursor('ann', 'b1')], 'me', 1_000).get('b1') ?? null
    const chip = renderToString(React.createElement(EditHintChip, { hint })).replace(
      /<!-- -->/g,
      '',
    )
    const dot = renderToString(
      React.createElement(EditHintChip, { hint, collapsed: true }),
    ).replace(/<!-- -->/g, '')
    expect(chip).toContain('data-testid="edit-hint"')
    expect(dot).toContain('data-testid="edit-hint-dot"')
  })
})
