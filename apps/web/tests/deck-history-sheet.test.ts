/** Server render of the deck history list (spec 10.52 CHS-001..003). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  DeckHistoryList,
  type DeckHistoryLine,
  type DeckHistoryListProps,
} from '../src/components/decks/DeckHistorySheet'

const t = createTranslator('en')
const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')

const labels = {
  empty: t.t('l11b.history.empty'),
  loadMore: t.t('l11b.history.loadMore'),
  actor: (actor: string) => t.t('l11b.history.actorLabel', { actor }),
  // A row that already holds its words keeps them: the default is the pass-through case, and the
  // stored-key case below supplies its own line.
  recorded: () => null,
}

const line = (over: Partial<DeckHistoryLine> = {}): DeckHistoryLine => ({
  id: 1,
  kind: 'import',
  summary: '182 cards imported from biology.apkg',
  count: 182,
  actor: null,
  at: '2026-01-01T00:00:00Z',
  date: 'Jan 1, 2026',
  ...over,
})

const render = (props: Partial<DeckHistoryListProps>) =>
  html(
    React.createElement(DeckHistoryList, {
      lines: [],
      footer: t.t('l11b.history.retention', { days: 365 }),
      labels,
      ...props,
    }),
  )

describe('DeckHistoryList', () => {
  it('says nothing has changed rather than showing an empty list', () => {
    const out = render({})
    expect(out).toContain('Nothing has changed in this deck yet.')
    expect(out).toContain('History keeps 365 days. Older lines are removed.')
  })

  it('names the actor in a multi-member workspace', () => {
    const out = render({ lines: [line({ actor: 'Mariam' })] })
    expect(out).toContain('182 cards imported from biology.apkg')
    expect(out).toContain('Jan 1, 2026')
    expect(out).toContain('by Mariam')
  })

  it('replaces a stored key with the kind of change it was (#3332)', () => {
    const out = render({
      lines: [line({ kind: 'rename', summary: 'l11b.history.rename' })],
      labels: {
        ...labels,
        recorded: (_kind: string, summary: string) =>
          summary === 'l11b.history.rename' ? t.t('l11b.history.recorded.rename') : null,
      },
    })
    expect(out).toContain('The deck was renamed')
    expect(out).not.toContain('l11b.history.rename')
  })

  it('hands the row count to the recorded line, so a repaired row can say how many (#3332)', () => {
    const out = render({
      lines: [line({ kind: 'import', summary: 'l11b.history.import', count: 31 })],
      labels: {
        ...labels,
        recorded: (_kind: string, _summary: string, count: number) => `count:${count}`,
      },
    })
    expect(out).toContain('count:31')
  })

  it('shows no actor column at all for a solo learner', () => {
    const out = render({
      lines: [line(), line({ id: 2, summary: '31 cards moved to Chemistry' })],
    })
    expect(out).not.toContain('by ')
    expect(out).not.toContain('null')
    expect(out).toContain('31 cards moved to Chemistry')
  })

  it('offers older lines only while a cursor remains', () => {
    expect(render({ lines: [line()], hasMore: true, onLoadMore: () => {} })).toContain(
      'Load older changes',
    )
    expect(render({ lines: [line()] })).not.toContain('Load older changes')
  })

  it('states an error instead of a blank panel', () => {
    const out = render({ error: t.t('l11b.history.err') })
    expect(out).toContain('The history could not be loaded. Nothing changed.')
    expect(out).not.toContain('Nothing has changed in this deck yet.')
  })
})
