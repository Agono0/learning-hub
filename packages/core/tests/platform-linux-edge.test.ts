import { describe, expect, it } from 'vitest'
import {
  LINUX_DISPLAY_SERVERS,
  LINUX_PACKAGE_FORMATS,
  LINUX_SESSION_MANAGERS,
  LINUX_TIERS,
  PORTAL_TIMEOUT_MS,
  PORTAL_VERSION_CAPABILITIES_VERIFIED,
  captureUsesServerRules,
  daemonQuirkRecord,
  dndFollowsDaemon,
  formatBugLabel,
  lidAndIdleRespectDesktopSettings,
  linuxSupportLevel,
  notificationFallback,
  packageInstallLocation,
  packageSandboxed,
  packageUpdateMechanism,
  portalAccess,
  portalTimeoutError,
  sandboxPermissionNote,
  serverCapabilities,
  suspendIntegration,
  tierListReviewedPerRelease,
  unsupportedWaylandFeature,
} from '../src/platform-linux-edge'

describe('Linux distribution tiers (PLAT-834)', () => {
  it('maps each tier to its coverage (rules 1 to 3)', () => {
    expect(LINUX_TIERS).toEqual(['tier-1', 'tier-2', 'other'])
    expect(linuxSupportLevel('tier-1')).toBe('ci-and-lab')
    expect(linuxSupportLevel('tier-2')).toBe('best-effort')
    expect(linuxSupportLevel('other')).toBe('triage-only')
  })

  it('reviews the tier lists every release (rule 4)', () => {
    expect(tierListReviewedPerRelease()).toBe(true)
  })
})

describe('Linux package formats (PLAT-836)', () => {
  it('documents an update mechanism per format (rule 1)', () => {
    expect(LINUX_PACKAGE_FORMATS).toEqual(['deb', 'rpm', 'appimage', 'flatpak', 'snap'])
    expect(packageUpdateMechanism('deb')).toBe('distro-repository')
    expect(packageUpdateMechanism('flatpak')).toBe('sandbox-runtime')
    expect(packageUpdateMechanism('appimage')).toBe('self-update')
  })

  it('records the sandbox permission model and what it costs sync (rule 2)', () => {
    expect(packageSandboxed('flatpak')).toBe(true)
    expect(packageSandboxed('deb')).toBe(false)
    expect(sandboxPermissionNote('snap')).toEqual({
      sandboxed: true,
      networkAccess: 'declared',
      filesystemScope: 'declared',
    })
  })

  it('installs system-wide or per user per format (rule 3)', () => {
    expect(packageInstallLocation('rpm')).toBe('system')
    expect(packageInstallLocation('appimage')).toBe('per-user')
  })

  it('labels a format-specific bug with the format (rule 4)', () => {
    expect(formatBugLabel('snap')).toBe('linux/snap')
  })
})

describe('Wayland versus X11 (PLAT-837)', () => {
  it('asks the server what it supports before offering a feature (rule 1)', () => {
    expect(LINUX_DISPLAY_SERVERS).toEqual(['wayland', 'x11'])
    expect(serverCapabilities('wayland').globalShortcuts).toBe(false)
    expect(serverCapabilities('x11').globalShortcuts).toBe(true)
  })

  it('degrades a missing feature instead of failing (rule 2)', () => {
    expect(unsupportedWaylandFeature('globalShortcuts')).toBe('in-app-shortcuts-only')
    expect(unsupportedWaylandFeature('windowControl')).toBe('in-app-window-control-only')
  })

  it('documents the X11 fallback and keeps capture per server (rules 3 and 4)', () => {
    expect(captureUsesServerRules('wayland')).toBe(true)
    expect(captureUsesServerRules('x11')).toBe(true)
  })
})

describe('XDG portals (PLAT-838)', () => {
  it('routes a sandboxed build through the portal (rule 1)', () => {
    expect(portalAccess(false, true)).toBe('direct')
    expect(portalAccess(true, true)).toBe('portal')
  })

  it('degrades a denied portal with guidance (rule 2)', () => {
    expect(portalAccess(true, false)).toBe('degraded-with-guidance')
  })

  it('keeps portal version capabilities unverified (rule 3)', () => {
    expect(PORTAL_VERSION_CAPABILITIES_VERIFIED).toBe(false)
  })

  it('times a hung portal out with a typed error (rule 4)', () => {
    expect(PORTAL_TIMEOUT_MS).toBe(5000)
    expect(portalTimeoutError()).toEqual({ code: 'portal-timeout', retryable: true })
  })
})

describe('Linux notification servers (PLAT-839)', () => {
  it('detects capabilities and degrades what the daemon lacks (rules 1 and 2)', () => {
    expect(notificationFallback({ actions: true, images: false, persistence: false })).toEqual({
      actions: 'inline',
      images: 'none',
      persistence: 'none',
    })
    expect(notificationFallback({ actions: false, images: true, persistence: true })).toEqual({
      actions: 'in-app',
      images: 'inline',
      persistence: 'inline',
    })
  })

  it('follows the daemon for do-not-disturb and records quirks per desktop (rules 3 and 4)', () => {
    expect(dndFollowsDaemon()).toBe(true)
    expect(daemonQuirkRecord('GNOME')).toEqual({ desktopEnvironment: 'GNOME', recorded: true })
  })
})

describe('Linux suspend and power (PLAT-841)', () => {
  it('records the session manager and revalidates on resume (rules 1, 2 and 4)', () => {
    expect(LINUX_SESSION_MANAGERS).toEqual(['systemd-logind', 'elogind', 'other'])
    expect(suspendIntegration('elogind')).toEqual({
      manager: 'elogind',
      revalidateOnResume: true,
    })
  })

  it('respects the desktop lid and idle settings (rule 3)', () => {
    expect(lidAndIdleRespectDesktopSettings()).toBe(true)
  })
})
