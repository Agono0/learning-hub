/**
 * The first-entry rules for someone else's workspace (spec 09.12, COL-150 and COL-151).
 *
 * The cases pin the four things the spec asks a first screen to get right: the role line matches the
 * role the invite granted, a guest gets no workspace navigation and no member list, the checklist is
 * shown once per account and never after a dismissal or a first entry, and an unknown fact (the AI
 * switch) is left out rather than stated as off.
 */
import { describe, expect, it } from 'vitest'
import {
  firstEntryPlan,
  presenceShown,
  roleKind,
  roleLineKey,
  WELCOME_CHECKLIST,
  WELCOME_TIP_ID,
} from '../src/workspace-onboarding'

describe('role line', () => {
  it('reads the built-in role names', () => {
    expect(roleKind('owner')).toBe('edit')
    expect(roleKind('Member')).toBe('edit')
    expect(roleKind('viewer')).toBe('comment')
    expect(roleKind('guest-reader')).toBe('guest')
    expect(roleLineKey('commenter')).toBe('workspaceWelcome.role.canComment')
    expect(roleLineKey('editor')).toBe('workspaceWelcome.role.canEdit')
  })

  it('names the three checklist items in the spec order', () => {
    expect(WELCOME_CHECKLIST.map((item) => item.id)).toEqual(['open', 'comment', 'invite-nobody'])
    expect(WELCOME_TIP_ID.length).toBeGreaterThan(0)
  })
})

describe('firstEntryPlan', () => {
  const base = {
    role: 'member',
    onboardedAt: null,
    checklistDismissed: false,
    aiEnabled: null as boolean | null,
    attachmentsShared: null as boolean | null,
  }

  it('shows the checklist on a first entry', () => {
    const plan = firstEntryPlan(base)
    expect(plan.showChecklist).toBe(true)
    expect(plan.checklistHidden).toBeNull()
    expect(plan.showWorkspaceNav).toBe(true)
    expect(plan.showMemberList).toBe(true)
    expect(plan.roleLine).toBe('workspaceWelcome.role.canEdit')
  })

  it('never shows it again after a dismissal, or on a second device', () => {
    expect(firstEntryPlan({ ...base, checklistDismissed: true })).toMatchObject({
      showChecklist: false,
      checklistHidden: 'dismissed',
    })
    expect(firstEntryPlan({ ...base, onboardedAt: '2026-12-01T00:00:00.000Z' })).toMatchObject({
      showChecklist: false,
      checklistHidden: 'onboarded',
    })
  })

  it('gives a guest the shared scope and no workspace navigation', () => {
    const plan = firstEntryPlan({ ...base, role: 'guest' })
    expect(plan.roleKind).toBe('guest')
    expect(plan.showWorkspaceNav).toBe(false)
    expect(plan.showMemberList).toBe(false)
  })

  it('states the visibility facts it knows, and leaves the unknown ones out', () => {
    const unknown = firstEntryPlan(base)
    expect(unknown.statements).toContain('workspaceWelcome.sees')
    expect(unknown.statements).toContain('workspaceWelcome.nothingCreated')
    expect(unknown.statements).not.toContain('workspaceWelcome.aiOn')
    expect(unknown.statements).not.toContain('workspaceWelcome.aiOff')
    expect(unknown.statements).not.toContain('workspaceWelcome.attachments')

    const known = firstEntryPlan({ ...base, aiEnabled: true, attachmentsShared: true })
    expect(known.statements).toContain('workspaceWelcome.aiOn')
    expect(known.statements).toContain('workspaceWelcome.attachments')
  })

  it('treats presence as off unless it is known to be on', () => {
    expect(presenceShown(null)).toBe(false)
    expect(presenceShown(undefined)).toBe(false)
    expect(presenceShown(true)).toBe(true)
  })
})
