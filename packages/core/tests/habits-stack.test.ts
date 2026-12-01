import { describe, expect, it } from 'vitest'
import {
  HABIT_ANCHORS,
  STACK_REMOVED_PARENT_KEY,
  cueLine,
  removeParent,
  stackGroups,
  validateStack,
  wouldCycle,
} from '../src/habits/stack'
import type { StackNode } from '../src/habits/stack'

const nodes: StackNode[] = [
  { habitId: 'a', name: 'Wake and stretch', stackAfter: { kind: 'anchor', anchor: 'waking' } },
  { habitId: 'b', name: 'Read one page', stackAfter: { kind: 'habit', habitId: 'a' } },
  { habitId: 'c', name: 'Write a line', stackAfter: { kind: 'habit', habitId: 'b' } },
]

describe('habit stacking and cues (AMB-303)', () => {
  it('keeps the anchor list closed and never infers one', () => {
    expect(HABIT_ANCHORS).toEqual(['waking', 'first-study-session', 'after-lunch', 'evening'])
    expect(HABIT_ANCHORS).not.toContain('prayer')
  })

  it('rejects a cycle and names both habits', () => {
    const cycle = wouldCycle(nodes, 'a', { kind: 'habit', habitId: 'c' })
    expect(cycle.cycle).toBe(true)
    expect(cycle.names).toEqual(['Wake and stretch', 'Write a line'])
    const result = validateStack(nodes, 'a', { kind: 'habit', habitId: 'c' })
    expect(result).toEqual({
      ok: false,
      reason: 'cycle',
      habitNames: ['Wake and stretch', 'Write a line'],
    })
  })

  it('accepts a valid stack and refuses an unknown parent', () => {
    expect(validateStack(nodes, 'd', { kind: 'habit', habitId: 'a' })).toEqual({ ok: true })
    expect(validateStack(nodes, 'd', { kind: 'anchor', anchor: 'evening' })).toEqual({ ok: true })
    expect(validateStack(nodes, 'd', { kind: 'habit', habitId: 'zzz' })).toEqual({
      ok: false,
      reason: 'unknown-parent',
    })
  })

  it('moves a stacked habit from later to ready when its parent completes', () => {
    expect(stackGroups(nodes, [])).toEqual({ ready: ['a'], later: ['b', 'c'] })
    expect(stackGroups(nodes, ['a'])).toEqual({ ready: ['a', 'b'], later: ['c'] })
    expect(stackGroups(nodes, ['a', 'b', 'c'])).toEqual({ ready: ['a', 'b', 'c'], later: [] })
  })

  it('shows the schedule when a habit has no cue', () => {
    expect(cueLine('After coffee', 'Weekdays')).toBe('After coffee')
    expect(cueLine('   ', 'Weekdays')).toBe('Weekdays')
    expect(cueLine(null, 'Every 3 days')).toBe('Every 3 days')
  })

  it('re-parents children when a parent is removed, with one notice', () => {
    const out = removeParent(nodes, 'a')
    expect(out.noticeKey).toBe(STACK_REMOVED_PARENT_KEY)
    expect(out.nodes.find((n) => n.habitId === 'b')?.stackAfter).toBeNull()
    expect(out.nodes.find((n) => n.habitId === 'c')?.stackAfter).toEqual({
      kind: 'habit',
      habitId: 'b',
    })
    expect(removeParent(nodes, 'zzz').noticeKey).toBeNull()
  })
})
