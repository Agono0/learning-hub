/** Audit rows for acting on someone's behalf (spec 11.39, PRM-433). */
import { describe, expect, it } from 'vitest'
import {
  ON_BEHALF_LABEL,
  auditExport,
  auditRow,
  filterByDelegation,
  filterByPerson,
} from '@learning-hub/core/permissions/audit'

const rows = [
  auditRow({
    id: 'a1',
    workspaceId: 'ws-1',
    action: 'comment.create',
    actorId: 'ben',
    onBehalfOfId: 'ana',
    delegationId: 'del-1',
    at: 1,
  }),
  auditRow({
    id: 'a2',
    workspaceId: 'ws-1',
    action: 'content.read',
    actorId: 'ana',
    onBehalfOfId: null,
    delegationId: null,
    at: 2,
  }),
]

describe('audit rows', () => {
  it('records the actor, the person acted for, and the delegation (PRM-433 rule 1)', () => {
    expect(rows[0]).toMatchObject({ actorId: 'ben', onBehalfOfId: 'ana', delegationId: 'del-1' })
  })

  it('is frozen once written', () => {
    expect(Object.isFrozen(rows[0])).toBe(true)
  })

  it('finds a row by either person (PRM-433 rule 2)', () => {
    expect(filterByPerson(rows, 'ana').map((r) => r.id)).toEqual(['a1', 'a2'])
    expect(filterByPerson(rows, 'ben').map((r) => r.id)).toEqual(['a1'])
  })

  it('finds rows for one delegation', () => {
    expect(filterByDelegation(rows, 'del-1').map((r) => r.id)).toEqual(['a1'])
  })

  it('keeps both people on every exported row (PRM-433 rule 3)', () => {
    const exported = auditExport(rows)
    expect(exported[0]).toMatchObject({ actorId: 'ben', onBehalfOfId: 'ana' })
  })

  it('labels the on-behalf part in both languages', () => {
    expect(ON_BEHALF_LABEL.en).toBe('on behalf of')
    expect(ON_BEHALF_LABEL.ar.length).toBeGreaterThan(0)
  })
})
