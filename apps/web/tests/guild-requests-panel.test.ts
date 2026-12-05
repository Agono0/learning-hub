/** Server render and helpers for the join requests panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  GuildJoinRequestsPanel,
  JoinRequestRow,
  myRequestLine,
  requestErrorKey,
  type JoinRequestView,
} from '../src/components/GuildJoinRequestsPanel'
const en = createTranslator('en').t

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const base: JoinRequestView = {
  id: 'r1',
  userId: 'sam',
  inviteId: 'open',
  role: 'member',
  state: 'pending',
  requestedAt: 1,
  decidedAt: null,
  decidedBy: null,
  reason: null,
}

describe('requestErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(requestErrorKey('already_member')).toBe('l9.requests.err.alreadyMember')
    expect(requestErrorKey('already_pending')).toBe('l9.requests.err.alreadyPending')
    expect(requestErrorKey('not_allowed')).toBe('l9.requests.err.notAllowed')
    expect(requestErrorKey('not_pending')).toBe('l9.requests.err.notPending')
    expect(requestErrorKey('not_found')).toBe('l9.requests.err.notFound')
    expect(requestErrorKey(undefined)).toBe('l9.requests.err.generic')
  })
})

describe('myRequestLine', () => {
  it('says the state plainly and shows a reason only when one was given', () => {
    expect(myRequestLine(base, t)).toBe('Your request is waiting for a decision.')
    expect(myRequestLine({ ...base, state: 'approved' }, t)).toBe('Your request was approved.')
    expect(myRequestLine({ ...base, state: 'declined' }, t)).toBe('Your request was declined.')
    expect(myRequestLine({ ...base, state: 'declined', reason: 'Full' }, t)).toContain('Full')
    expect(myRequestLine({ ...base, state: 'expired' }, t)).toContain('expired')
  })
})

describe('JoinRequestRow', () => {
  it('gives a leader the reason field and both decisions', () => {
    const out = html(
      React.createElement(JoinRequestRow, {
        request: base,
        canManage: true,
        reason: '',
        onReason: () => {},
        onDecide: () => {},
        t,
      }),
    )
    expect(out).toContain('sam')
    expect(out).toContain('Approve')
    expect(out).toContain('Decline')
    expect(out).toContain('Reason, optional')
  })
})

describe('GuildJoinRequestsPanel', () => {
  it('shows its intro and a real loading state, and nothing without a guild', () => {
    const out = html(
      React.createElement(GuildJoinRequestsPanel, { guildId: 1, alias: 'a', canManage: false }),
    )
    expect(out).toContain(en('l9.requests.intro'))
    expect(out).toContain('Loading join requests')
    expect(
      html(
        React.createElement(GuildJoinRequestsPanel, {
          guildId: null,
          alias: 'a',
          canManage: false,
        }),
      ),
    ).toBe('')
  })

  it('mirrors in Arabic', () => {
    const out = renderToString(
      React.createElement(GuildJoinRequestsPanel, {
        guildId: 1,
        alias: 'a',
        canManage: true,
        locale: 'ar',
      }),
    )
    expect(out).toContain('dir="rtl"')
    expect(out).toContain('طلبات الانضمام')
  })
})
