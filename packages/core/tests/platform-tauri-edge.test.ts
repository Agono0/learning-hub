import { describe, expect, it } from 'vitest'
import {
  ANDROID_HAND_EDIT_POINTS,
  CAPABILITY_FILES,
  CAPABILITY_WINDOW_SCOPE,
  DEFAULT_CAPABILITIES,
  DESKTOP_CAPABILITIES,
  DESKTOP_PLATFORMS,
  HTTP_ALLOWLIST_PATTERNS,
  MOBILE_CAPABILITIES,
  MOBILE_PLATFORMS,
  PLAIN_HTTP_CONSUMERS,
  capabilityApplies,
  capabilitySet,
  gradleWrapperShips,
  grantHasPurpose,
  grantPurpose,
  grantWideningNeedsReleaseNote,
  httpAuditRecord,
  iosProjectGenerated,
  loopbackAllowed,
  permissionHasNamedFeature,
  plainHttpAllowed,
  regenerationReviewed,
  secondWindowNeedsOwnEntry,
  staleBuildFix,
} from '../src/platform-tauri-edge'

describe('Tauri capability files (PLAT-922)', () => {
  it('grants the shared floor from default.json (rule 1)', () => {
    expect(CAPABILITY_FILES).toEqual(['default', 'desktop', 'mobile'])
    expect(DEFAULT_CAPABILITIES).toEqual([
      'core:default',
      'dialog:default',
      'dialog:allow-save',
      'fs:allow-write-file',
      'notification:default',
      'log:default',
      'http:default',
    ])
  })

  it('adds desktop grants for desktop platforms only (rule 2)', () => {
    expect(DESKTOP_CAPABILITIES).toEqual(['window-state:default', 'updater:default'])
    expect(DESKTOP_PLATFORMS).toEqual(['windows', 'macOS', 'linux'])
    expect(capabilityApplies('desktop', 'windows')).toBe(true)
    expect(capabilityApplies('desktop', 'android')).toBe(false)
  })

  it('adds haptics for mobile platforms only (rule 3)', () => {
    expect(MOBILE_CAPABILITIES).toEqual(['haptics:default'])
    expect(MOBILE_PLATFORMS).toEqual(['android', 'iOS'])
    expect(capabilityApplies('mobile', 'iOS')).toBe(true)
    expect(capabilityApplies('mobile', 'linux')).toBe(false)
    expect(capabilityApplies('default', 'linux')).toBe(true)
  })

  it('builds each set from the shared floor plus its own grants', () => {
    expect(capabilitySet('desktop').grants).toContain('updater:default')
    expect(capabilitySet('desktop').grants).toContain('core:default')
    expect(capabilitySet('mobile').grants).not.toContain('updater:default')
  })

  it('requires a named feature for every permission (rule 4)', () => {
    expect(permissionHasNamedFeature('fs:allow-write-file', 'save an export')).toBe(true)
    expect(permissionHasNamedFeature('fs:allow-write-file', '  ')).toBe(false)
  })

  it('needs a release note when a grant widens (rule 5)', () => {
    expect(grantWideningNeedsReleaseNote(true)).toBe(true)
    expect(grantWideningNeedsReleaseNote(false)).toBe(false)
  })

  it('scopes every file to the main window and gives a second window its own entry (rule 6)', () => {
    expect(CAPABILITY_WINDOW_SCOPE).toEqual(['main'])
    expect(secondWindowNeedsOwnEntry('main')).toBe(false)
    expect(secondWindowNeedsOwnEntry('preview')).toBe(true)
  })
})

describe('Webview outbound HTTP boundary (PLAT-923)', () => {
  it('keeps the verbatim allowlist patterns (rule 1)', () => {
    expect(HTTP_ALLOWLIST_PATTERNS).toEqual([
      'https://**',
      'http://**',
      'https://*',
      'http://*',
      'https://*:*',
      'http://*:*',
    ])
  })

  it('allows plain HTTP only for user-configured destinations (rule 2)', () => {
    expect(PLAIN_HTTP_CONSUMERS).toEqual(['self-hosted-webdav-sync', 'lan-sync-peer'])
    expect(plainHttpAllowed('self-hosted-webdav-sync', true)).toBe(true)
    expect(plainHttpAllowed('self-hosted-webdav-sync', false)).toBe(false)
  })

  it('keeps loopback allowed for pairing and sync opt-in (rule 4)', () => {
    expect(loopbackAllowed('127.0.0.1')).toBe(true)
    expect(loopbackAllowed('localhost')).toBe(true)
    expect(loopbackAllowed('example.com')).toBe(false)
  })

  it('records an audit of exercised features on change (rule 5)', () => {
    expect(httpAuditRecord('2026-12-01', ['ai-provider'])).toEqual({
      changedAt: '2026-12-01',
      featuresSinceLastRelease: ['ai-provider'],
    })
  })
})

describe('Generated Android project contract (PLAT-924)', () => {
  it('keeps hand edits in documented extension points and reviews regeneration (rules 1 and 2)', () => {
    expect(ANDROID_HAND_EDIT_POINTS).toEqual(['app-gradle', 'manifest', 'source-tree'])
    expect(regenerationReviewed()).toBe(true)
  })

  it('ships the Gradle wrapper (rule 4)', () => {
    expect(gradleWrapperShips()).toBe(true)
  })

  it('treats iOS as a known gap until a project is generated (rule 5)', () => {
    expect(iosProjectGenerated()).toBe(false)
  })

  it('fixes stale generated state by regeneration, never by committing output (rule 6)', () => {
    expect(staleBuildFix()).toBe('regenerate-and-reapply')
  })
})

describe('Tauri plugin grant purposes (PLAT-925)', () => {
  it('documents a purpose for every shipped grant (rules 1 to 6)', () => {
    expect(grantPurpose('dialog:allow-save')).toContain('destination')
    expect(grantHasPurpose('updater:default')).toBe(true)
    expect(grantHasPurpose('haptics:default')).toBe(true)
  })

  it('rejects a grant with no documented purpose', () => {
    expect(grantHasPurpose('fs:allow-read-file')).toBe(false)
    expect(grantPurpose('fs:allow-read-file')).toBeNull()
  })
})
