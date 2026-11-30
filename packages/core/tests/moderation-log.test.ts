/** The moderation log rules: no entry without a reason, senior-only actions, the owner's view. */
import { describe, expect, it } from 'vitest'
import {
  appendEntry,
  canActOn,
  canSuspend,
  exportShape,
  isModerator,
  ownerView,
  type LogEntry,
} from '../src/moderation'

const base = {
  id: 'l1',
  actorId: 'mod-1',
  actorRole: 'moderator',
  targetKind: 'member',
  targetId: 'ann',
  kind: 'warn',
  reason: 'spamming the room',
}
const NOW = Date.UTC(2026, 11, 1, 9, 0)

describe('roles', () => {
  it('knows the two moderator roles and who may suspend', () => {
    expect(isModerator('moderator')).toBe(true)
    expect(isModerator('senior_moderator')).toBe(true)
    expect(isModerator('leader')).toBe(false)
    expect(canSuspend('moderator')).toBe(false)
    expect(canSuspend('senior_moderator')).toBe(true)
  })
})

describe('appendEntry', () => {
  it('refuses a non-moderator, an unknown kind, a missing reason and a missing target', () => {
    expect(appendEntry({ ...base, actorRole: 'member' }, NOW)).toEqual({
      ok: false,
      error: { code: 'not_moderator' },
    })
    expect(appendEntry({ ...base, kind: 'made_up' }, NOW)).toEqual({
      ok: false,
      error: { code: 'bad_kind' },
    })
    expect(appendEntry({ ...base, reason: '  ' }, NOW)).toEqual({
      ok: false,
      error: { code: 'reason_required' },
    })
    expect(appendEntry({ ...base, targetId: '' }, NOW)).toEqual({
      ok: false,
      error: { code: 'target_required' },
    })
  })

  it('keeps suspension and appeals to a senior moderator', () => {
    expect(appendEntry({ ...base, kind: 'suspend' }, NOW)).toEqual({
      ok: false,
      error: { code: 'senior_only' },
    })
    const senior = appendEntry({ ...base, kind: 'suspend', actorRole: 'senior_moderator' }, NOW)
    expect(senior.ok && senior.entry.kind).toBe('suspend')
  })

  it('records before and after, and a correction points at the row it corrects', () => {
    const res = appendEntry(
      {
        ...base,
        kind: 'remove_message',
        before: '{"hidden":false}',
        after: '{"hidden":true}',
      },
      NOW,
    )
    expect(res.ok && res.entry.after).toBe('{"hidden":true}')
    expect(appendEntry({ ...base, kind: 'warn', correctsId: 'l1' }, NOW)).toEqual({
      ok: false,
      error: { code: 'correction_needs_target' },
    })
    const fix = appendEntry({ ...base, id: 'l2', kind: 'correction', correctsId: 'l1' }, NOW)
    expect(fix.ok && fix.entry.correctsId).toBe('l1')
  })
})

describe('canActOn', () => {
  it('stops a moderator acting on their own account or a person they reported', () => {
    expect(canActOn('mod-1', 'mod-1', false)).toBe(false)
    expect(canActOn('mod-1', 'ann', true)).toBe(false)
    expect(canActOn('mod-1', 'ann', false)).toBe(true)
  })
})

describe('ownerView', () => {
  it('shows only the rows about that account, with the actor reduced to a role and a short id', () => {
    const one = appendEntry(base, NOW)
    const two = appendEntry({ ...base, id: 'l2', targetId: 'bob' }, NOW)
    const entries = [one, two].flatMap((r) => (r.ok ? [r.entry] : [])) as LogEntry[]
    const view = ownerView(entries, 'ann')
    expect(view).toHaveLength(1)
    expect(view[0]!.actorRef).toBe('mod-1')
    expect(view[0]!.actorRole).toBe('moderator')
    expect(Object.keys(view[0]!)).not.toContain('actorId')
  })
})

describe('exportShape', () => {
  it('exports the stored rows in time order', () => {
    const a = appendEntry(base, NOW)
    const b = appendEntry({ ...base, id: 'l2' }, NOW + 1000)
    const entries = [b, a].flatMap((r) => (r.ok ? [r.entry] : [])) as LogEntry[]
    const out = JSON.parse(exportShape(entries)) as { id: string }[]
    expect(out.map((r) => r.id)).toEqual(['l1', 'l2'])
  })
})
