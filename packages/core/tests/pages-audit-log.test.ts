import { describe, expect, it } from 'vitest'
import { AUDIT_ACTIONS, auditActionFor, auditEntryKey, type AuditAction } from '../src/pages/audit'

// PGS-560 to PGS-562: the log says the same thing everywhere, so the action a patch amounts to is
// decided here and nowhere else.
describe('the page audit log', () => {
  it('reads a patch by its strongest change, and the lock state outranks a rename', () => {
    expect(auditActionFor({ locked: false, title: 'Renamed' })).toBe('unlock')
    expect(auditActionFor({ locked: true, title: 'Renamed', markdown: '# Body' })).toBe('lock')
  })

  it('names a rename and an edit when no lock state moves', () => {
    expect(auditActionFor({ title: 'Renamed' })).toBe('rename')
    expect(auditActionFor({ markdown: '# Body' })).toBe('edit')
    expect(auditActionFor({ icon: 'star' })).toBe('edit')
    expect(auditActionFor({})).toBe('edit')
  })

  it('has one key per action, and the list names every action once', () => {
    const everyAction: AuditAction[] = [
      'create',
      'edit',
      'rename',
      'lock',
      'unlock',
      'trash',
      'restore',
      'share',
    ]
    expect([...AUDIT_ACTIONS]).toEqual(everyAction)
    expect(new Set(AUDIT_ACTIONS).size).toBe(AUDIT_ACTIONS.length)
    for (const action of everyAction) expect(auditEntryKey(action)).toBe(`audit.action.${action}`)
  })
})
