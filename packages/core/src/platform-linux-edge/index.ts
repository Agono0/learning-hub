/**
 * @file index.ts
 * @description Linux distribution, packaging, display server and portal rules
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 * (spec 25, PLAT-834, PLAT-836..839, PLAT-841).
 *
 * Pure, no I/O. Linux support is a tier list, not a promise (PLAT-834), and every distro difference
 * that changes behavior is detected at runtime and degraded with guidance instead of assumed
 * (PLAT-837 rule 2, PLAT-838 rule 2).
 */

/** Support tiers a distribution can sit in (PLAT-834 rule 1). */
export const LINUX_TIERS = ['tier-1', 'tier-2', 'other'] as const
export type LinuxTier = (typeof LINUX_TIERS)[number]

/**
 * Tier one gets CI and lab coverage, tier two best-effort support with documented gaps, and any
 * other distribution still gets a triage path rather than a dismissal (PLAT-834 rules 1 to 3).
 */
export function linuxSupportLevel(tier: LinuxTier): 'ci-and-lab' | 'best-effort' | 'triage-only' {
  switch (tier) {
    case 'tier-1':
      return 'ci-and-lab'
    case 'tier-2':
      return 'best-effort'
    case 'other':
      return 'triage-only'
  }
}

/** Tier lists are reviewed every release (PLAT-834 rule 4). */
export function tierListReviewedPerRelease(): true {
  return true
}

/** Package formats the Linux build can ship (PLAT-836). */
export const LINUX_PACKAGE_FORMATS = ['deb', 'rpm', 'appimage', 'flatpak', 'snap'] as const
export type LinuxPackageFormat = (typeof LINUX_PACKAGE_FORMATS)[number]

/**
 * Each format documents its own update mechanism (PLAT-836 rule 1). A sandboxed format updates
 * through its runtime, an image format updates itself, and distro packages update with the distro.
 */
export function packageUpdateMechanism(
  format: LinuxPackageFormat,
): 'distro-repository' | 'sandbox-runtime' | 'self-update' {
  switch (format) {
    case 'deb':
    case 'rpm':
      return 'distro-repository'
    case 'flatpak':
    case 'snap':
      return 'sandbox-runtime'
    case 'appimage':
      return 'self-update'
  }
}

/** Whether a format sandboxes the app and therefore narrows what it can reach (PLAT-836 rule 2). */
export function packageSandboxed(format: LinuxPackageFormat): boolean {
  return format === 'flatpak' || format === 'snap'
}

/**
 * A sandboxed format records its permission model and what that model costs sync (PLAT-836
 * rule 2): network access and filesystem scope are the two that change discovery and storage.
 */
export interface SandboxPermissionNote {
  sandboxed: boolean
  networkAccess: 'declared' | 'full'
  filesystemScope: 'declared' | 'full'
}

export function sandboxPermissionNote(format: LinuxPackageFormat): SandboxPermissionNote {
  return packageSandboxed(format)
    ? { sandboxed: true, networkAccess: 'declared', filesystemScope: 'declared' }
    : { sandboxed: false, networkAccess: 'full', filesystemScope: 'full' }
}

/** Install locations follow the shared storage rules (PLAT-836 rule 3, PLAT-164). */
export function packageInstallLocation(format: LinuxPackageFormat): 'system' | 'per-user' {
  return format === 'deb' || format === 'rpm' ? 'system' : 'per-user'
}

/** A format-specific bug keeps its format label (PLAT-836 rule 4). */
export function formatBugLabel(format: LinuxPackageFormat): string {
  return `linux/${format}`
}

/** Display servers the app can run under (PLAT-837). */
export const LINUX_DISPLAY_SERVERS = ['wayland', 'x11'] as const
export type LinuxDisplayServer = (typeof LINUX_DISPLAY_SERVERS)[number]

/**
 * Clipboard, global shortcuts and window features differ per server, so each feature asks the
 * server what it supports before offering it (PLAT-837 rule 1).
 */
export interface ServerCapabilities {
  server: LinuxDisplayServer
  globalShortcuts: boolean
  clipboard: boolean
  windowControl: boolean
  screenCapture: boolean
}

export function serverCapabilities(server: LinuxDisplayServer): ServerCapabilities {
  return server === 'wayland'
    ? {
        server,
        globalShortcuts: false,
        clipboard: true,
        windowControl: false,
        screenCapture: true,
      }
    : { server, globalShortcuts: true, clipboard: true, windowControl: true, screenCapture: true }
}

/**
 * A feature the server cannot provide degrades at runtime instead of failing (PLAT-837 rule 2).
 * The result says what the user gets, so the UI never promises a missing capability.
 */
export function unsupportedWaylandFeature(
  feature: 'globalShortcuts' | 'windowControl',
): 'in-app-shortcuts-only' | 'in-app-window-control-only' {
  return feature === 'globalShortcuts' ? 'in-app-shortcuts-only' : 'in-app-window-control-only'
}

/** Wayland-first distributions document the X11 fallback path (PLAT-837 rule 3). */
export function x11FallbackDocumented(): true {
  return true
}

/** Capture follows the per-server rules rather than assuming a screenshot API (PLAT-837 rule 4). */
export function captureUsesServerRules(server: LinuxDisplayServer): boolean {
  return server === 'wayland' || server === 'x11'
}

/** XDG portal behaviors that differ per version and are unverified here (PLAT-838). */
export const PORTAL_VERSION_CAPABILITIES_VERIFIED = false

/**
 * A sandboxed build reaches the system through the portal, and a denied portal degrades the
 * feature with guidance rather than a dead button (PLAT-838 rules 1 and 2).
 */
export function portalAccess(
  sandboxed: boolean,
  granted: boolean,
): 'direct' | 'portal' | 'degraded-with-guidance' {
  if (!sandboxed) return 'direct'
  return granted ? 'portal' : 'degraded-with-guidance'
}

/** A portal call that hangs times out with a typed error (PLAT-838 rule 4). */
export const PORTAL_TIMEOUT_MS = 5_000

export function portalTimeoutError(): { code: 'portal-timeout'; retryable: true } {
  return { code: 'portal-timeout', retryable: true }
}

/** Notification capabilities a Linux daemon may or may not offer (PLAT-839 rule 1). */
export interface DaemonCapabilities {
  actions: boolean
  images: boolean
  persistence: boolean
}

/**
 * Unsupported notification features degrade per the honest-degradation rules instead of being
 * sent and lost (PLAT-839 rule 2).
 */
export function notificationFallback(caps: DaemonCapabilities): {
  actions: 'inline' | 'in-app'
  images: 'inline' | 'none'
  persistence: 'inline' | 'none'
} {
  return {
    actions: caps.actions ? 'inline' : 'in-app',
    images: caps.images ? 'inline' : 'none',
    persistence: caps.persistence ? 'inline' : 'none',
  }
}

/** Do-not-disturb follows the desktop daemon's own conventions (PLAT-839 rule 3). */
export function dndFollowsDaemon(): true {
  return true
}

/** Daemon quirks are recorded per desktop environment (PLAT-839 rule 4). */
export function daemonQuirkRecord(desktopEnvironment: string): {
  desktopEnvironment: string
  recorded: true
} {
  return { desktopEnvironment, recorded: true }
}

/** Session managers that change how suspend is integrated (PLAT-841 rule 2). */
export const LINUX_SESSION_MANAGERS = ['systemd-logind', 'elogind', 'other'] as const
export type LinuxSessionManager = (typeof LINUX_SESSION_MANAGERS)[number]

/**
 * Suspend integration records per session manager, and resume revalidates like every other
 * platform (PLAT-841 rules 1, 2 and 4).
 */
export function suspendIntegration(manager: LinuxSessionManager): {
  manager: LinuxSessionManager
  revalidateOnResume: true
} {
  return { manager, revalidateOnResume: true }
}

/** Lid and idle behavior respect the desktop's settings rather than overriding them (rule 3). */
export function lidAndIdleRespectDesktopSettings(): true {
  return true
}
