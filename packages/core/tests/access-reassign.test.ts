/**
 * Content reassignment on removal (spec 11 PRM-103).
 *
 * Rule 1 is the gate the dialog and the route share: no target, no removal. Rule 4
 * is the one the plan has to name out loud — content in another member's private
 * section is not the removed member's to hand over. Rule 5 is why the summary
 * carries counts instead of ids.
 */
import { describe, expect, it } from 'vitest'
import { planReassignment, reassignmentSummary } from '../src/access/reassign'

const pages = (...ids: string[]) => ids.map((id) => ({ kind: 'pages' as const, id }))

describe('planReassignment (PRM-103)', () => {
  it('refuses a removal with no target', () => {
    const decision = planReassignment({
      removedPrincipalId: 'p1',
      targetPrincipalId: null,
      candidates: pages('page-1'),
    })
    expect(decision.ok).toBe(false)
    if (!decision.ok) expect(decision.reason).toContain('takes over')
  })

  it('refuses reassigning content to the member being removed', () => {
    const decision = planReassignment({
      removedPrincipalId: 'p1',
      targetPrincipalId: 'p1',
      candidates: pages('page-1'),
    })
    expect(decision.ok).toBe(false)
  })

  it('moves the content and keeps its ids', () => {
    const decision = planReassignment({
      removedPrincipalId: 'p1',
      targetPrincipalId: 'p2',
      candidates: pages('page-1', 'page-2'),
    })
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(decision.plan.moves.map((m) => m.id)).toEqual(['page-1', 'page-2'])
    expect(decision.plan.counts.pages).toBe(2)
    expect(decision.plan.total).toBe(2)
  })

  it('lists content in another member’s private section instead of moving it', () => {
    const decision = planReassignment({
      removedPrincipalId: 'p1',
      targetPrincipalId: 'p2',
      candidates: [
        { kind: 'pages', id: 'page-1' },
        { kind: 'pages', id: 'page-2', privateSectionOwnerId: 'p3' },
      ],
    })
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(decision.plan.moves.map((m) => m.id)).toEqual(['page-1'])
    expect(decision.plan.blocked.map((b) => b.id)).toEqual(['page-2'])
    expect(decision.plan.blocked[0]!.reason).toContain('private section')
    // Counts describe what the member had, blocked included, so the dialog can say
    // "2 pages, 1 needs a decision".
    expect(decision.plan.counts.pages).toBe(2)
  })

  it('treats content already in the member’s own private section as movable', () => {
    const decision = planReassignment({
      removedPrincipalId: 'p1',
      targetPrincipalId: 'p2',
      candidates: [{ kind: 'pages', id: 'page-1', privateSectionOwnerId: 'p1' }],
    })
    expect(decision.ok && decision.plan.moves.length).toBe(1)
  })

  it('summarises counts per type for the audit event, never the ids', () => {
    const decision = planReassignment({
      removedPrincipalId: 'p1',
      targetPrincipalId: 'p2',
      candidates: [...pages('page-1'), { kind: 'decks' as const, id: 'deck-1' }],
    })
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(reassignmentSummary(decision.plan)).toEqual({
      pages: 1,
      decks: 1,
      courses: 0,
      blocked: 0,
    })
  })
})
