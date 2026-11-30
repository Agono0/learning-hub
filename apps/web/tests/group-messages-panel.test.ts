/** Server render and helpers for the group room panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  GroupMessagesPanel,
  MessageRow,
  badgeText,
  groupMessageErrorKey,
  type MessageView,
} from '../src/components/GroupMessagesPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const message: MessageView = {
  id: 'gm_1',
  guildId: 1,
  author: 'ann',
  body: '@sam hello',
  parentId: null,
  createdAt: Date.UTC(2026, 11, 1, 9, 0),
  editedAt: null,
  deleted: false,
}

describe('badgeText', () => {
  it('caps the badge at 99', () => {
    expect(badgeText(3)).toBe('3')
    expect(badgeText(99)).toBe('99')
    expect(badgeText(120)).toBe('99+')
  })
})

describe('groupMessageErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(groupMessageErrorKey('too_long')).toBe('l9.messages.err.long')
    expect(groupMessageErrorKey('unsafe')).toBe('l9.messages.err.unsafe')
    expect(groupMessageErrorKey(undefined)).toBe('l9.messages.err.generic')
  })
})

describe('MessageRow', () => {
  it('shows the body and a reply action, and a deleted marker instead of the text', () => {
    const shown = html(React.createElement(MessageRow, { message, t, onReply: () => {} }))
    expect(shown).toContain('@sam hello')
    expect(shown).toContain(t.t('l9.messages.reply'))
    const gone = html(
      React.createElement(MessageRow, {
        message: { ...message, deleted: true },
        t,
        onReply: () => {},
      }),
    )
    expect(gone).toContain(t.t('l9.messages.deleted'))
    expect(gone).not.toContain('@sam hello')
  })
})

describe('GroupMessagesPanel', () => {
  it('renders nothing without a guild and its loading state with one', () => {
    expect(
      html(React.createElement(GroupMessagesPanel, { guildId: null, alias: 'ann', members: [] })),
    ).toBe('')
    const loading = html(
      React.createElement(GroupMessagesPanel, { guildId: 1, alias: 'ann', members: ['ann'] }),
    )
    expect(loading).toContain(t.t('l9.messages.title'))
    expect(loading).toContain(t.t('l9.messages.loading'))
  })

  it('mirrors in Arabic', () => {
    const ar = html(
      React.createElement(GroupMessagesPanel, {
        guildId: 1,
        alias: 'ann',
        members: ['ann'],
        locale: 'ar',
      }),
    )
    expect(ar).toContain('dir="rtl"')
  })
})
