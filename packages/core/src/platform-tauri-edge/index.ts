/**
 * @file index.ts
 * @description Tauri capability files and the webview HTTP boundary
 * (spec 25, PLAT-922..925).
 *
 * Pure, no I/O. The capability files are the real security contract of the desktop and mobile
 * shells: `default.json` is the shared floor, `desktop.json` and `mobile.json` add only what their
 * platform needs, and every grant names the user-facing feature it serves (PLAT-922 rules 1 to 4).
 */

/** The capability files a Tauri shell ships (PLAT-922 rule 1). */
export const CAPABILITY_FILES = ['default', 'desktop', 'mobile'] as const
export type CapabilityFile = (typeof CAPABILITY_FILES)[number]

/** The shared floor every platform gets (PLAT-922 rule 1). */
export const DEFAULT_CAPABILITIES = [
  'core:default',
  'dialog:default',
  'dialog:allow-save',
  'fs:allow-write-file',
  'notification:default',
  'log:default',
  'http:default',
] as const

/** What the desktop file adds and which platforms carry it (PLAT-922 rule 2). */
export const DESKTOP_CAPABILITIES = ['window-state:default', 'updater:default'] as const
export const DESKTOP_PLATFORMS = ['windows', 'macOS', 'linux'] as const

/** What the mobile file adds and which platforms carry it (PLAT-922 rule 3). */
export const MOBILE_CAPABILITIES = ['haptics:default'] as const
export const MOBILE_PLATFORMS = ['android', 'iOS'] as const

/** The grants one capability file carries, with the platforms it applies to (PLAT-922). */
export interface CapabilitySet {
  file: CapabilityFile
  grants: readonly string[]
  platforms: readonly string[]
}

export function capabilitySet(file: CapabilityFile): CapabilitySet {
  switch (file) {
    case 'default':
      return { file, grants: DEFAULT_CAPABILITIES, platforms: ['all'] }
    case 'desktop':
      return {
        file,
        grants: [...DEFAULT_CAPABILITIES, ...DESKTOP_CAPABILITIES],
        platforms: DESKTOP_PLATFORMS,
      }
    case 'mobile':
      return {
        file,
        grants: [...DEFAULT_CAPABILITIES, ...MOBILE_CAPABILITIES],
        platforms: MOBILE_PLATFORMS,
      }
  }
}

/**
 * A mobile build never carries the updater or window-state grants, and a desktop build never
 * carries haptics (PLAT-922 rules 2 and 3).
 */
export function capabilityApplies(file: CapabilityFile, platform: string): boolean {
  const set = capabilitySet(file)
  return set.platforms.includes('all') || set.platforms.includes(platform)
}

/**
 * Adding a permission requires naming the user-facing feature it serves; a grant without a named
 * feature is rejected in review (PLAT-922 rule 4).
 */
export function permissionHasNamedFeature(permission: string, feature: string): boolean {
  return permission.trim().length > 0 && feature.trim().length > 0
}

/**
 * Widening a grant is security relevant and needs a note in the release's platform section
 * (PLAT-922 rule 5).
 */
export function grantWideningNeedsReleaseNote(widened: boolean): boolean {
  return widened === true
}

/** All three files scope to the main window; a second window gets its own entry (PLAT-922 rule 6). */
export const CAPABILITY_WINDOW_SCOPE = ['main'] as const

export function secondWindowNeedsOwnEntry(windowLabel: string): boolean {
  return windowLabel !== 'main'
}

/** The verbatim outbound HTTP allowlist patterns (PLAT-923 rule 1). */
export const HTTP_ALLOWLIST_PATTERNS = [
  'https://**',
  'http://**',
  'https://*',
  'http://*',
  'https://*:*',
  'http://*:*',
] as const

/** The two user-configured cases that may reach plain HTTP (PLAT-923 rule 2). */
export const PLAIN_HTTP_CONSUMERS = ['self-hosted-webdav-sync', 'lan-sync-peer'] as const
export type PlainHttpConsumer = (typeof PLAIN_HTTP_CONSUMERS)[number]

/**
 * Plain HTTP is allowed only when the destination came from explicit user configuration, never
 * from remote content (PLAT-923 rule 2).
 */
export function plainHttpAllowed(consumer: PlainHttpConsumer, configuredByUser: boolean): boolean {
  return (PLAIN_HTTP_CONSUMERS as readonly string[]).includes(consumer) && configuredByUser === true
}

/** Loopback stays allowed for the extension pairing server and the sync loopback opt-in (rule 4). */
export function loopbackAllowed(host: string): boolean {
  return host === '127.0.0.1' || host === 'localhost'
}

/** The grant is re-audited on every capability change and the audit lists exercised features (r5). */
export interface HttpAuditRecord {
  changedAt: string
  featuresSinceLastRelease: readonly string[]
}

export function httpAuditRecord(changedAt: string, features: readonly string[]): HttpAuditRecord {
  return { changedAt, featuresSinceLastRelease: features }
}

/** The generated Android project is checked in and hand edits live in documented points (PLAT-924). */
export const ANDROID_HAND_EDIT_POINTS = ['app-gradle', 'manifest', 'source-tree'] as const
export type AndroidHandEditPoint = (typeof ANDROID_HAND_EDIT_POINTS)[number]

/**
 * Regeneration is a reviewed operation, because generated changes can silently drop a hand edit
 * (PLAT-924 rule 2).
 */
export function regenerationReviewed(): true {
  return true
}

/** The Gradle wrapper ships with the project so CI needs no system Gradle (PLAT-924 rule 4). */
export function gradleWrapperShips(): true {
  return true
}

/** iOS support stays a known gap until a generated iOS project exists (PLAT-924 rule 5). */
export function iosProjectGenerated(): false {
  return false
}

/**
 * A stale generated state is fixed by regeneration plus re-applying hand edits, never by
 * committing local build output (PLAT-924 rule 6).
 */
export function staleBuildFix(): 'regenerate-and-reapply' {
  return 'regenerate-and-reapply'
}

/**
 * Why each grant exists, so a permission cannot appear without a purpose (PLAT-925 rules 1 to 6).
 * A grant outside this map has no documented purpose and is rejected in review.
 */
export const PLUGIN_GRANT_PURPOSES: Record<string, string> = {
  'dialog:allow-save': 'backup and file export: the user picks the destination',
  'fs:allow-write-file': 'write exactly the file the save dialog returned, no read access',
  'notification:default': 'focus and reminder notifications',
  'log:default': 'diagnostics logging',
  'window-state:default': 'window geometry only, never content',
  'updater:default': 'shell self-updater, desktop only',
  'haptics:default': 'review grading feedback on mobile',
}

export function grantPurpose(grant: string): string | null {
  return PLUGIN_GRANT_PURPOSES[grant] ?? null
}

/** A grant with no documented purpose is rejected (PLAT-925). */
export function grantHasPurpose(grant: string): boolean {
  return typeof PLUGIN_GRANT_PURPOSES[grant] === 'string'
}
