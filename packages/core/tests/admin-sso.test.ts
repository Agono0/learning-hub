import { describe, expect, it } from 'vitest'
import {
  SSO_PROTOCOLS,
  activateConnection,
  deactivateConnection,
  expiryWarning,
  invitesOutsideProvider,
  joinUnderSso,
  logProviderFailure,
  outagePage,
  providerRemovalNote,
  setupFields,
  storedNotice,
} from '../src/admin/sso'

describe('single sign-on for a workspace (SSO-001 to SSO-003)', () => {
  it('gives both protocols a field-by-field setup in both directions', () => {
    expect(SSO_PROTOCOLS).toEqual(['saml', 'oidc'])
    const saml = setupFields('saml')
    expect(saml.map((f) => f.direction)).toContain('paste from your provider')
    expect(saml.map((f) => f.direction)).toContain('copy back to your provider')
    expect(saml.map((f) => f.field)).toContain('ACS URL')
    const oidc = setupFields('oidc')
    expect(oidc.map((f) => f.field)).toContain('Redirect URI')
    expect(oidc.find((f) => f.field === 'Client secret')?.detail).toContain('never shown again')
  })

  it('keeps the connection off until a test sign-in passes, and shows the attributes sent', () => {
    const blocked = activateConnection({
      protocol: 'oidc',
      testPassed: false,
      attributesSent: { email: 'a@example.com' },
      expiresAt: '2027-01-01',
    })
    expect(blocked.activated).toBe(false)
    expect(blocked.attributesShown).toEqual(['email: a@example.com'])
    if (blocked.activated) throw new Error('expected the gate to hold')

    const passed = activateConnection({
      protocol: 'saml',
      testPassed: true,
      attributesSent: { email: 'a@example.com', groups: 'staff' },
      expiresAt: '2027-01-01',
    })
    expect(passed.activated).toBe(true)
    if (!passed.activated) throw new Error('expected activation')
    expect(passed.attributesShown).toContain('groups: staff')
    expect(passed.audit).toBe('workspace.sso.activated')
  })

  it('says passwords never live in the connection', () => {
    expect(storedNotice().line).toContain('Member passwords never live here')
  })

  it('audits deactivation and states the consequence', () => {
    const off = deactivateConnection({ actorId: 'owner-1', at: '2026-07-01T00:00:00Z' })
    expect(off.audited).toBe(true)
    expect(off.action).toBe('workspace.sso.deactivated')
    expect(off.line).toContain('ordinary sign-in')
  })

  it('warns ahead of the certificate or secret expiry', () => {
    const soon = expiryWarning({
      expiresAt: '2026-07-10T00:00:00Z',
      now: '2026-07-01T00:00:00Z',
      daysAhead: 14,
    })
    expect(soon.warning).toBe(true)
    expect(soon.daysLeft).toBe(9)
    expect(soon.line).toContain('broken product')
    const later = expiryWarning({
      expiresAt: '2027-01-01T00:00:00Z',
      now: '2026-07-01T00:00:00Z',
      daysAhead: 14,
    })
    expect(later.warning).toBe(false)
  })

  it('maps a provider group to a workspace role at join, and refuses an unmapped user with a stated page', () => {
    const joined = joinUnderSso({
      workspaceName: 'Nile Study',
      mapping: [{ group: 'staff', role: 'member' }],
      providerGroups: ['staff'],
      workspaceRoles: ['owner', 'admin', 'member'],
    })
    expect(joined.ok).toBe(true)
    if (!joined.ok) throw new Error('expected a join')
    expect(joined.role).toBe('member')
    expect(joined.origin).toBe('sso')

    const refused = joinUnderSso({
      workspaceName: 'Nile Study',
      mapping: [{ group: 'staff', role: 'member' }],
      providerGroups: ['contractors'],
      workspaceRoles: ['owner', 'admin', 'member'],
    })
    expect(refused.ok).toBe(false)
    if (refused.ok) throw new Error('expected a refusal')
    expect(refused.page).toBe('No access to Nile Study')
    expect(refused.reason).toContain('not in a group')
  })

  it('keeps provider removal and workspace removal apart', () => {
    const note = providerRemovalNote()
    expect(note.line).toContain('does not end their workspace sessions')
    expect(note.tools).toEqual(['remove the member in the workspace', 'end their sessions'])
    expect(invitesOutsideProvider({ allowed: true }).line).toContain('exception you turned on')
    expect(invitesOutsideProvider({ allowed: false }).line).toContain(
      'Only people in your provider',
    )
  })

  it('names the provider and the time on an outage, keeps sessions, and offers no password fallback', () => {
    const page = outagePage({
      providerName: 'Okta',
      at: '2026-07-01T08:15:00Z',
      workspaceName: 'Nile Study',
    })
    expect(page.line).toContain('Okta could not be reached')
    expect(page.line).toContain('2026-07-01T08:15:00Z')
    expect(page.sessionContinuity).toContain('keep working until they expire')
    expect(page.ownerException).toContain('ordinary credentials')
    expect(page.passwordFallback).toBe(false)
    expect(page.paths).toHaveLength(3)
    expect(logProviderFailure({ workspaceId: 'w1', at: '2026-07-01T08:15:00Z' }).signal).toBe(
      'workspace.sso.provider_failed',
    )
  })
})
