/**
 * The guest-mode seam: the workspace setting the published page reads is off by default, and the
 * guest rules it turns on are the module's own - a two-hour session that cannot capture.
 */
import { describe, expect, it } from 'vitest'
import {
  WORKSPACE_SETTINGS,
  resolveWorkspaceSetting,
} from '@learning-hub/core/workspace/settings'
import {
  GUEST_SESSION_MS,
  canStartGuest,
  guestCanCapture,
  guestExpired,
  startGuest,
} from '@learning-hub/core/privacy/guest'

describe('guest mode setting', () => {
  it('is a workspace boolean that starts off', () => {
    const setting = WORKSPACE_SETTINGS.find((entry) => entry.key === 'guestSessions')
    expect(setting).toBeDefined()
    expect(setting?.type).toBe('boolean')
    expect(setting?.default).toBe(false)
    expect(setting?.effect).toContain('guest mode')
    // Fail-closed: a workspace with no value, or one whose settings could not be read, refuses
    // guests rather than admitting them.
    expect(
      resolveWorkspaceSetting<boolean>({
        key: 'guestSessions',
        workspaceValue: undefined,
        memberValue: undefined,
      }),
    ).toBe(false)
  })

  it('refuses guests on a page that has not allowed them', () => {
    expect(canStartGuest({ allowsGuests: false })).toBe(false)
    expect(canStartGuest({ allowsGuests: true })).toBe(true)
  })

  it('ends a guest session at two hours and never lets it capture', () => {
    const session = startGuest(0)
    expect(guestExpired(session, GUEST_SESSION_MS - 1)).toBe(false)
    expect(guestExpired(session, GUEST_SESSION_MS)).toBe(true)
    expect(guestCanCapture()).toBe(false)
  })
})
