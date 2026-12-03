import { describe, expect, it } from 'vitest'
import {
  CUSTOM_BIDI_SCOPE_VERIFIED,
  MIXED_DPI_ALIGNMENT_VERIFIED,
  SECRET_CLIPBOARD_CLEAR_MS,
  UPDATE_CHANNELS,
  WEBVIEW_A11Y_TREE_VERIFIED_PER_VERSION,
  WEBVIEW_STACKS,
  WINDOWS_MINIMUM,
  accessibilityRevokedOutcome,
  accountSwitchingSharesState,
  automationFormatsPerLocale,
  automationParityGapNote,
  auxiliaryWindowCapabilitiesExplicit,
  boundaryNeedsIsolate,
  channelSkipsVerification,
  channelSwitchPath,
  clipboardStrategy,
  criticalVulnerabilityBlocksRelease,
  deepLinkDestructiveConfirms,
  deltaFailureFallback,
  dependencyPhonesHome,
  desktopSwitchResetsState,
  dpiChangeRerenders,
  fileAccessApiRequired,
  focusCrossesChromeAndContent,
  forceWebRememberedGlobally,
  installerBlockNamesFloor,
  intentFailureTyped,
  itemDirection,
  linkToDeletedContent,
  linkWhileSignedOut,
  localeForcesOther,
  lockfileDriftFails,
  longIntentTimesOutCleanly,
  loopbackFromRequestInput,
  mcpExposesDeviceLocal,
  newWindowDesktop,
  notificationUsesUiKeys,
  perWebviewVisualTests,
  permissionCheckedOnUse,
  policyAuditEntry,
  policyKeyDoc,
  policyKeyDocComplete,
  reliesOnWkWebviewException,
  secretClipboardClears,
  shareStrategy,
  switchingEndsOutgoingSync,
  syncAttemptRecord,
  telemetryAllowed,
  textScalingAndZoomCompose,
  toolError,
  transcodeShownInPicker,
  transportErrorCode,
  truncationKeepsMeaning,
  unknownDeepLinkTarget,
  updateTelemetry,
  updateVerificationSkippedOnResume,
  uploadAccepted,
  webviewCrashOutcome,
  webviewTooOldOutcome,
  windowsInstallable,
  zoomStatePersists,
} from '../src/platform-shell-edge'

describe('Web clipboard, file and share APIs (PLAT-087)', () => {
  it('uses the async clipboard and falls back for older browsers (rule 1)', () => {
    expect(clipboardStrategy(true)).toBe('async-api')
    expect(clipboardStrategy(false)).toBe('fallback')
  })

  it('clears a copied secret after the timeout (rule 1)', () => {
    expect(SECRET_CLIPBOARD_CLEAR_MS).toBe(60_000)
    expect(secretClipboardClears(true)).toBe(true)
    expect(secretClipboardClears(false)).toBe(false)
  })

  it('offers the system share sheet or copy (rule 3)', () => {
    expect(shareStrategy(true)).toBe('system-sheet')
    expect(shareStrategy(false)).toBe('copy')
  })

  it('never requires the File System Access API (rule 4)', () => {
    expect(fileAccessApiRequired()).toBe(false)
  })
})

describe('CLI and MCP surfaces (PLAT-105, PLAT-106)', () => {
  it('never takes loopback from request input (PLAT-105 rule 2)', () => {
    expect(loopbackFromRequestInput()).toBe(false)
  })

  it('records every sync attempt with a shared code (PLAT-105 rules 3 and 4)', () => {
    expect(syncAttemptRecord(false, 'timeout')).toEqual({ ok: false, code: 'timeout' })
    expect(transportErrorCode('timeout')).toEqual({ code: 'timeout', shared: true })
  })

  it('returns a structured tool error and never device-local data (PLAT-106 rules 2 and 4)', () => {
    expect(toolError('invalid_input', 'pageId is required')).toEqual({
      ok: false,
      error: { code: 'invalid_input', message: 'pageId is required' },
    })
    expect(mcpExposesDeviceLocal()).toBe(false)
  })
})

describe('Updater channels (PLAT-123, PLAT-127)', () => {
  it('never skips verification on resume and falls back to the full file (PLAT-123)', () => {
    expect(updateVerificationSkippedOnResume()).toBe(false)
    expect(deltaFailureFallback()).toBe('full-file')
  })

  it('switches nightly to stable through a clean install (PLAT-127 rule 3)', () => {
    expect(UPDATE_CHANNELS).toEqual(['nightly', 'stable'])
    expect(channelSwitchPath('nightly', 'stable')).toBe('clean-install')
    expect(channelSwitchPath('stable', 'stable')).toBe('in-place')
  })

  it('verifies nightly artifacts like stable ones (PLAT-127 rule 4)', () => {
    expect(channelSkipsVerification('nightly')).toBe(false)
  })
})

describe('Webview differences (PLAT-133, PLAT-134, PLAT-584)', () => {
  it('lists the stacks and warns on a too-old webview (PLAT-133 rules 1, 2)', () => {
    expect(WEBVIEW_STACKS).toEqual(['webview2', 'android-webview', 'wkwebview', 'webkitgtk'])
    expect(webviewTooOldOutcome()).toBe('dated-warning-with-update-path')
  })

  it('never relies on the WKWebView exception and tests visuals per stack (PLAT-133 rules 3, 5)', () => {
    expect(reliesOnWkWebviewException()).toBe(false)
    expect(perWebviewVisualTests()).toBe(true)
  })

  it('keeps auxiliary capabilities explicit and reloads after a crash (PLAT-134 rules 2, 4)', () => {
    expect(auxiliaryWindowCapabilitiesExplicit()).toBe(true)
    expect(webviewCrashOutcome()).toBe('reload-affordance')
  })

  it('keeps the a11y tree verified per version and focus crossing seamless (PLAT-584)', () => {
    expect(WEBVIEW_A11Y_TREE_VERIFIED_PER_VERSION).toBe(false)
    expect(focusCrossesChromeAndContent()).toBe(true)
  })
})

describe('Windows version support (PLAT-192)', () => {
  it('blocks below the floor and names it (rules 1 and 4)', () => {
    expect(WINDOWS_MINIMUM).toBe('10-22H2')
    expect(windowsInstallable('10-22H2')).toBe(true)
    expect(windowsInstallable('10-21H2')).toBe(false)
    expect(installerBlockNamesFloor()).toBe(true)
  })
})

describe('Universal links (PLAT-200, PLAT-707)', () => {
  it('continues to the destination after sign-in and names deleted content (rules 2, 3)', () => {
    expect(linkWhileSignedOut()).toBe('sign-in-then-destination')
    expect(linkToDeletedContent()).toBe('named-state')
  })

  it('never remembers a forced web experience and falls back home on unknown targets', () => {
    expect(forceWebRememberedGlobally()).toBe(false)
    expect(unknownDeepLinkTarget()).toBe('home')
  })

  it('confirms a destructive deep-link action in-app (PLAT-707 rule 2)', () => {
    expect(deepLinkDestructiveConfirms()).toBe(true)
  })
})

describe('Supply chain and media (PLAT-262, PLAT-362)', () => {
  it('fails on lockfile drift and blocks on a critical finding (rules 1 and 3)', () => {
    expect(lockfileDriftFails()).toBe(true)
    expect(criticalVulnerabilityBlocksRelease()).toBe(true)
  })

  it('needs a spec entry before a dependency phones home (rule 4)', () => {
    expect(dependencyPhonesHome(true)).toBe(true)
    expect(dependencyPhonesHome(false)).toBe(false)
  })

  it('rejects an oversize upload before it starts and shows a transcode (PLAT-362 rules 2, 3)', () => {
    expect(uploadAccepted(4_000_000, 10_000_000)).toBe(true)
    expect(uploadAccepted(20_000_000, 10_000_000)).toBe(false)
    expect(transcodeShownInPicker(true)).toBe(true)
  })
})

describe('Localization and direction (PLAT-521, PLAT-526, PLAT-672)', () => {
  it('localizes notifications through UI keys and front-loads meaning (PLAT-521)', () => {
    expect(notificationUsesUiKeys()).toBe(true)
    expect(truncationKeepsMeaning()).toBe('front-load-key-info')
  })

  it('uses isolates at direction boundaries and keeps custom bidi scope unverified (PLAT-526)', () => {
    expect(boundaryNeedsIsolate()).toBe(true)
    expect(CUSTOM_BIDI_SCOPE_VERIFIED).toBe(false)
  })

  it('never lets one locale force the other and follows each item direction (PLAT-672)', () => {
    expect(localeForcesOther()).toBe(false)
    expect(itemDirection('rtl')).toBe('rtl')
  })
})

describe('Display and window behavior (PLAT-563, PLAT-566, PLAT-583)', () => {
  it('re-renders on DPI change with mixed-DPI alignment unverified (PLAT-563)', () => {
    expect(dpiChangeRerenders()).toBe(true)
    expect(MIXED_DPI_ALIGNMENT_VERIFIED).toBe(false)
  })

  it('opens new windows on the current desktop and resets nothing on a switch (PLAT-566)', () => {
    expect(newWindowDesktop()).toBe('current')
    expect(desktopSwitchResetsState()).toBe(false)
  })

  it('persists zoom per window and composes with text scaling once (PLAT-583)', () => {
    expect(zoomStatePersists()).toBe(true)
    expect(textScalingAndZoomCompose()).toBe('compose-once')
  })
})

describe('Accounts and permissions (PLAT-572, PLAT-701)', () => {
  it('separates accounts and ends the outgoing sync (PLAT-572 rules 1 and 2)', () => {
    expect(accountSwitchingSharesState()).toBe(false)
    expect(switchingEndsOutgoingSync()).toBe(true)
  })

  it('degrades on a revoked accessibility grant and checks on use (PLAT-701)', () => {
    expect(accessibilityRevokedOutcome()).toEqual({ degraded: true, deepLink: true })
    expect(permissionCheckedOnUse()).toBe(true)
  })
})

describe('Telemetry and policy (PLAT-591, PLAT-622, PLAT-625)', () => {
  it('records update outcomes without personal data and honours opt-out (PLAT-591)', () => {
    expect(updateTelemetry('1.2.3', 1_200, 'ok')).toEqual({
      version: '1.2.3',
      durationMs: 1_200,
      outcome: 'ok',
      personalData: false,
    })
    expect(telemetryAllowed(true)).toBe(false)
  })

  it('logs policy actions and exports them (PLAT-622 rules 1 and 2)', () => {
    expect(policyAuditEntry('2026-12-01T18:00:00Z', 'reject', 'sync.enabled')).toEqual({
      at: '2026-12-01T18:00:00Z',
      action: 'reject',
      key: 'sync.enabled',
    })
  })

  it('documents every policy key completely (PLAT-625 rule 1)', () => {
    const doc = policyKeyDoc({
      key: 'sync.enabled',
      type: 'boolean',
      defaultValue: 'true',
      platforms: ['windows'],
      behavior: 'turns sync off',
    })
    expect(policyKeyDocComplete(doc)).toBe(true)
    expect(policyKeyDocComplete({ ...doc, behavior: ' ' })).toBe(false)
  })
})

describe('Automation (PLAT-704, PLAT-710, PLAT-713)', () => {
  it('records parity gaps per platform (PLAT-704 rule 3)', () => {
    expect(automationParityGapNote('linux')).toEqual({ platform: 'linux', note: true })
  })

  it('returns typed intent errors and times out cleanly (PLAT-710)', () => {
    expect(intentFailureTyped('unsupported')).toEqual({ code: 'unsupported', typed: true })
    expect(longIntentTimesOutCleanly()).toBe(true)
  })

  it('formats automation output per locale (PLAT-713 rule 3)', () => {
    expect(automationFormatsPerLocale()).toBe(true)
  })
})
