import { describe, expect, it } from 'vitest'

import {
  canRequestFor,
  periodStatement,
  scopeAnswer,
  type MemberRecordRow,
} from '../src/privacy/member-request'

const scope = {
  workspaceId: 'ws-1',
  principalId: 'me',
  period: { role: 'member', joinedAt: '2026-01-04' },
}

const rows: MemberRecordRow[] = [
  { id: 'a', kind: 'attributed_content', workspaceId: 'ws-1', principalId: 'me' },
  { id: 'b', kind: 'comment', workspaceId: 'ws-1', principalId: 'me' },
  { id: 'c', kind: 'review_history', workspaceId: 'ws-1', principalId: 'someone-else' },
  { id: 'd', kind: 'attributed_content', workspaceId: 'ws-1', principalId: null },
  { id: 'e', kind: 'attributed_content', workspaceId: 'ws-2', principalId: 'me' },
]

describe('MDR-001 rule 1: a request is for the requester own identity', () => {
  it('allows a request for the requester themselves', () => {
    expect(canRequestFor('me', 'me')).toEqual({ allowed: true })
  })

  it('refuses a request for another person and says why', () => {
    expect(canRequestFor('me', 'someone-else')).toEqual({
      allowed: false,
      reason: 'not-own-identity',
    })
  })
})

describe('MDR-001 rules 2, 3 and 4: the answer is scoped to one workspace and one person', () => {
  const answer = scopeAnswer(scope, rows)

  it('carries only the requester own rows', () => {
    expect(answer.rows.map((row) => row.id)).toEqual(['a', 'b'])
  })

  it('never carries another member row, and counts it', () => {
    expect(answer.rows.some((row) => row.principalId === 'someone-else')).toBe(false)
    expect(answer.excludedOtherMembers).toBe(1)
  })

  it('reports unattributed rows as unattributed instead of guessing', () => {
    expect(answer.unattributed).toBe(1)
    expect(answer.rows.some((row) => row.principalId === null)).toBe(false)
  })

  it('never carries a row from another workspace', () => {
    expect(answer.rows.some((row) => row.workspaceId === 'ws-2')).toBe(false)
  })
})

describe('MDR-001 rule 8: the period the answer covers is stated', () => {
  it('states the window for a former member', () => {
    expect(periodStatement({ role: 'admin', joinedAt: '2025-03-01', leftAt: '2026-02-01' })).toBe(
      'member from 2025-03-01 to 2026-02-01 as admin',
    )
  })

  it('states the start for a current member', () => {
    expect(periodStatement({ role: 'member', joinedAt: '2026-01-04' })).toBe(
      'member since 2026-01-04 as member',
    )
  })

  it('travels with the answer', () => {
    const answer = scopeAnswer(
      { ...scope, period: { role: 'member', joinedAt: '2025-01-01', leftAt: '2025-06-01' } },
      rows,
    )
    expect(answer.periodStatement).toBe('member from 2025-01-01 to 2025-06-01 as member')
  })
})
