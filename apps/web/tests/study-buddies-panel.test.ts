/** Server render and helpers for the study buddies panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  PeerCheckList,
  SHARE_KEYS,
  ShareSwitches,
  StudyBuddiesPanel,
  checkErrorKey,
  inviteErrorKey,
} from '../src/components/StudyBuddiesPanel'
import { BUDDY_VIEW_KEYS } from '@learning-hub/core/buddies'
const en = createTranslator('en').t

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')

describe('error keys', () => {
  it('maps API codes to plain lines', () => {
    expect(inviteErrorKey({ code: 'limit' })).toBe('l9.buddies.invite.limit')
    expect(inviteErrorKey({ code: 'already_paired' })).toBe('l9.buddies.invite.already')
    expect(inviteErrorKey(null)).toBe('l9.buddies.invite.failed')
    expect(checkErrorKey({ code: 'open_limit' })).toBe('l9.buddies.check.limit')
    expect(checkErrorKey({ code: 'unsafe' })).toBe('l9.buddies.check.unsafe')
  })
})

describe('switches', () => {
  it('match the allow list exactly, so no extra figure can appear', () => {
    expect([...SHARE_KEYS].sort()).toEqual([...BUDDY_VIEW_KEYS].sort())
  })
  it('render four labelled switches and a note only when something is hidden', () => {
    const all = {
      courseName: true,
      daysStudiedThisWeek: true,
      itemsDoneThisWeek: true,
      streak: true,
    }
    const a = html(React.createElement(ShareSwitches, { value: all, t, onChange: () => {} }))
    expect(a.match(/role="switch"/g)).toHaveLength(4)
    expect(a).not.toContain(en('l9.buddies.share.hiddenNote'))
    const b = html(
      React.createElement(ShareSwitches, {
        value: { ...all, streak: false },
        t,
        onChange: () => {},
      }),
    )
    expect(b).toContain(en('l9.buddies.share.hiddenNote'))
  })
})

describe('peer checks', () => {
  it('shows an empty state, waiting state, a verdict, and answer buttons for the buddy', () => {
    expect(
      html(React.createElement(PeerCheckList, { checks: [], t, onReply: () => {} })),
    ).toContain('No checks yet')
    const base = { id: 'k', text: 'my answer', verdict: null, comment: null, closedAt: null }
    expect(
      html(
        React.createElement(PeerCheckList, {
          checks: [{ ...base, mine: true }],
          t,
          onReply: () => {},
        }),
      ),
    ).toContain('Waiting for your buddy')
    const theirs = html(
      React.createElement(PeerCheckList, {
        checks: [{ ...base, mine: false }],
        t,
        onReply: () => {},
      }),
    )
    expect(theirs).toContain('Looks right')
    expect(theirs).toContain('Cannot tell')
    const done = html(
      React.createElement(PeerCheckList, {
        checks: [{ ...base, mine: true, verdict: 'unclear', comment: 'why' }],
        t,
        onReply: () => {},
      }),
    )
    expect(done).toContain('Unclear: why')
  })
})

describe('StudyBuddiesPanel', () => {
  it('renders the intro, invite form and a loading state', () => {
    const out = html(React.createElement(StudyBuddiesPanel, { alias: 'ann' }))
    expect(out).toContain(en('l9.buddies.intro'))
    expect(out).toContain('Send invite')
    expect(out).toContain('Loading your buddies')
  })
  it('mirrors in Arabic', () => {
    const out = renderToString(
      React.createElement(StudyBuddiesPanel, { alias: 'ann', locale: 'ar' }),
    )
    expect(out).toContain('dir="rtl"')
    expect(out).toContain('زميل الدراسة')
  })
})
