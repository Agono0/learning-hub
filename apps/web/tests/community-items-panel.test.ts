/** Server render and helpers for the community items panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  CommunityItemsPanel,
  CopiesSection,
  ItemRow,
  communityErrorKey,
  parseCards,
  type CommunityItemView,
  type CopyView,
} from '../src/components/CommunityItemsPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const item: CommunityItemView = {
  id: 'ci_1',
  kind: 'deck',
  author: 'ann',
  language: 'en',
  licenceLine: 'CC BY 4.0',
  cards: [{ prompt: '2 + 2', answer: '4' }],
  copyCount: 0,
  state: 'listed',
  createdAt: Date.UTC(2026, 11, 1, 9, 0),
  updatedAt: Date.UTC(2026, 11, 1, 9, 0),
}

describe('communityErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(communityErrorKey('rights_required')).toBe('l9.community.err.rights')
    expect(communityErrorKey('blocked_card')).toBe('l9.community.err.blocked')
    expect(communityErrorKey('self_review')).toBe('l9.community.err.self')
    expect(communityErrorKey('not_reviewable')).toBe('l9.community.err.state')
    expect(communityErrorKey('note_required')).toBe('l9.community.err.note')
    expect(communityErrorKey('too_many_unfounded')).toBe('l9.community.err.unfounded')
    expect(communityErrorKey(undefined)).toBe('l9.community.err.generic')
  })
})

describe('parseCards', () => {
  it('reads one card per line and keeps an unanswered line so the server can refuse it', () => {
    expect(parseCards('2 + 2 => 4\n\n3 + 3 => 6')).toEqual([
      { prompt: '2 + 2', answer: '4' },
      { prompt: '3 + 3', answer: '6' },
    ])
    expect(parseCards('lonely')).toEqual([{ prompt: 'lonely', answer: '' }])
  })
})

describe('ItemRow', () => {
  it('names the licence and offers an unshare to the author only', () => {
    const mine = html(React.createElement(ItemRow, { item, t, mine: true, onUnshare: () => {} }))
    expect(mine).toContain('CC BY 4.0')
    expect(mine).toContain(t.t('l9.community.unshare'))
    const theirs = html(React.createElement(ItemRow, { item, t, mine: false, onUnshare: () => {} }))
    expect(theirs).not.toContain(t.t('l9.community.unshare'))
  })

  it('offers a report to anyone who is not the author', () => {
    const theirs = html(
      React.createElement(ItemRow, {
        item,
        t,
        mine: false,
        onUnshare: () => {},
        onReport: () => {},
      }),
    )
    expect(theirs).toContain(t.t('l9.community.report'))
  })

  it('offers a copy to anyone who is not the author', () => {
    const theirs = html(
      React.createElement(ItemRow, { item, t, mine: false, onUnshare: () => {}, onCopy: () => {} }),
    )
    expect(theirs).toContain(t.t('l9.community.copy'))
    const mine = html(
      React.createElement(ItemRow, { item, t, mine: true, onUnshare: () => {}, onCopy: () => {} }),
    )
    expect(mine).not.toContain(t.t('l9.community.copy'))
  })
})

describe('CopiesSection', () => {
  const copy: CopyView = {
    id: 'cc_1',
    itemId: 'ci_1',
    deckId: 'deck_ci_1',
    author: 'ann',
    kind: 'deck',
    credit: 'ann · deck · ci_1',
    creditVisible: false,
    withdrawn: true,
    createdAt: Date.UTC(2026, 11, 1, 9, 0),
  }

  it('shows the credit, the hide setting and the withdrawn notice', () => {
    const out = html(React.createElement(CopiesSection, { copies: [copy], t, onCredit: () => {} }))
    expect(out).toContain('ann · deck · ci_1')
    expect(out).toContain(t.t('l9.community.hideCredit'))
    expect(out).toContain(t.t('l9.community.withdrawn'))
    expect(out).toContain(t.t('l9.community.creditNote'))
  })

  it('says plainly when nothing was copied', () => {
    const empty = html(React.createElement(CopiesSection, { copies: [], t, onCredit: () => {} }))
    expect(empty).toContain(t.t('l9.community.copiesEmpty'))
  })
})

describe('CommunityItemsPanel', () => {
  it('renders nothing without a guild and its loading state with one', () => {
    expect(
      html(
        React.createElement(CommunityItemsPanel, {
          guildId: null,
          alias: 'ann',
          canModerate: false,
        }),
      ),
    ).toBe('')
    const loading = html(
      React.createElement(CommunityItemsPanel, { guildId: 1, alias: 'ann', canModerate: false }),
    )
    expect(loading).toContain(t.t('l9.community.title'))
    expect(loading).toContain(t.t('l9.community.loading'))
  })

  it('mirrors in Arabic and keeps the review controls off a plain member', () => {
    const ar = html(
      React.createElement(CommunityItemsPanel, {
        guildId: 1,
        alias: 'ann',
        canModerate: false,
        locale: 'ar',
      }),
    )
    expect(ar).toContain('dir="rtl"')
    expect(ar).not.toContain(t.t('l9.community.queue'))
  })
})
