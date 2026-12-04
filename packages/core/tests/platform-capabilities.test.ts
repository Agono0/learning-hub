import { describe, expect, it } from 'vitest'
import {
  buildCapabilityReport,
  previewBadge,
  previewDateEntry,
  previewDelivery,
  previewDrop,
  previewLock,
  previewLockScreen,
  previewManualDate,
  previewNavigation,
  previewPaste,
  previewPrint,
  previewRedaction,
  previewTimeEntry,
  type CapabilityInput,
} from '../src/platform-capabilities'

const BASE: CapabilityInput = {
  formFactor: 'web',
  os: 'linux',
  deviceLanguage: 'en-GB',
  languageOverride: null,
  shippedLanguages: ['en', 'ar'],
  region: 'EG',
  appLockEnabled: true,
  idleTimeoutMinutes: 15,
  lockAfterBackgroundMs: 60_000,
  deviceIntegrity: 'unmodified',
  enterpriseMandatesBlock: false,
  permission: 'granted',
  lockScreenSetting: 'sender-only',
  dueCount: 12,
  launcherSupportsBadges: true,
  printerAvailable: false,
}

function statement(input: CapabilityInput, sectionId: string, itemId: string): string {
  const section = buildCapabilityReport(input).sections.find((s) => s.id === sectionId)
  const found = section?.items.find((i) => i.id === itemId)
  if (!found) throw new Error(`no item ${sectionId}/${itemId}`)
  return `${found.statement} ${found.detail ?? ''}`
}

describe('capability report', () => {
  it('states the lock rules from the lock module', () => {
    expect(statement({ ...BASE, idleTimeoutMinutes: 999 }, 'lock', 'idle-timeout')).toContain(
      '60 minutes',
    )
    expect(statement({ ...BASE, lockAfterBackgroundMs: 0 }, 'lock', 'background-lock')).toContain(
      'locks it at once',
    )
  })

  it('reports the device policy and the sync classes it pauses', () => {
    const modified = statement({ ...BASE, deviceIntegrity: 'modified' }, 'lock', 'device-integrity')
    expect(modified).toContain('warned about')
    expect(modified).toContain('No sync class is paused')
  })

  it('blocks a rooted device only under an enterprise policy', () => {
    expect(
      statement({ ...BASE, enterpriseMandatesBlock: true }, 'lock', 'rooted-policy'),
    ).toContain('blocks')
    expect(statement(BASE, 'lock', 'rooted-policy')).toContain('warning')
  })

  it('names the secret store for the OS', () => {
    expect(statement({ ...BASE, os: 'android' }, 'security', 'secret-store')).toContain('keystore')
    expect(statement({ ...BASE, os: 'ios' }, 'security', 'secret-store')).toContain('keychain')
  })

  it('resolves the language and falls back to a shipped one', () => {
    const sections = buildCapabilityReport({
      ...BASE,
      deviceLanguage: 'fr-FR',
      shippedLanguages: ['en'],
    })
    expect(sections.sections.find((s) => s.id === 'locale')?.summary).toContain('en')
  })

  it('states the print path per form factor and the PDF pass plan', () => {
    expect(statement({ ...BASE, formFactor: 'desktop' }, 'print', 'print-path')).toContain(
      'system-dialog',
    )
    expect(statement({ ...BASE, formFactor: 'android' }, 'print', 'print-path')).toContain(
      'platform-sheet',
    )
    expect(statement(BASE, 'print', 'pdf-passes')).toContain('3 passes')
  })

  it('reports the badge and what the lock screen may show', () => {
    expect(statement({ ...BASE, dueCount: 150 }, 'notifications', 'badge')).toContain('99+')
    expect(
      statement(
        { ...BASE, lockScreenSetting: 'full', appLockEnabled: true },
        'notifications',
        'lock-screen',
      ),
    ).toContain('generic-count')
  })
})

describe('what-if previews', () => {
  it('folds Arabic-Indic digits before parsing a time', () => {
    const preview = previewTimeEntry({ text: '٧:٣٠', localeUses12Hour: true, override: null })
    expect(preview.foldedDigits).toBe(true)
    expect(preview.normalizedInput).toBe('7:30')
    expect(preview.hour).toBe(7)
    expect(preview.minute).toBe(30)
    expect(preview.cycle).toBe('h12')
  })

  it('refuses a time it cannot read instead of guessing', () => {
    expect(
      previewTimeEntry({ text: 'quarter past', localeUses12Hour: false, override: 'h23' }).ok,
    ).toBe(false)
  })

  it('reads an ambiguous date by the region order', () => {
    expect(previewDateEntry({ first: 3, second: 4, region: 'US' }).resolved).toEqual({
      month: 3,
      day: 4,
    })
    expect(previewDateEntry({ first: 3, second: 4, region: 'EG' }).resolved).toEqual({
      month: 4,
      day: 3,
    })
  })

  it('clamps an impossible manual date and says it corrected', () => {
    const corrected = previewManualDate({ year: 2026, month: 2, day: 31 })
    expect(corrected.corrected).toBe(true)
    expect(corrected.date?.day).toBe(28)
    expect(previewManualDate({ year: 2026, month: 13, day: 1 }).ok).toBe(false)
  })

  it('redacts a secret-shaped string', () => {
    const preview = previewRedaction({ text: 'use sk_abcdefghijklmnop now' })
    expect(preview.looksSecret).toBe(true)
    expect(preview.redacted).not.toContain('sk_abcdefghijklmnop')
    expect(previewRedaction({ text: 'a plain sentence' }).looksSecret).toBe(false)
  })

  it('decides where a link opens', () => {
    const appOrigin = 'https://app.example'
    expect(
      previewNavigation({ url: 'https://app.example/lesson', appOrigin, whitelist: [] }).decision,
    ).toBe('navigate-in-app')
    expect(
      previewNavigation({ url: 'https://docs.example/x', appOrigin, whitelist: ['example'] })
        .decision,
    ).toBe('open-system-browser')
    expect(
      previewNavigation({ url: 'https://elsewhere.test/x', appOrigin, whitelist: ['example'] })
        .decision,
    ).toBe('block')
  })
})

describe('print, delivery, badge, paste, drop and lock previews', () => {
  it('plans a long PDF in passes and explains the degradation', () => {
    const preview = previewPrint({
      formFactor: 'ios',
      pageCount: 120,
      printerAvailable: false,
      localContent: true,
    })
    expect(preview.passes).toEqual([
      { from: 1, to: 50 },
      { from: 51, to: 100 },
      { from: 101, to: 120 },
    ])
    expect(preview.explainDegradation).toBe(true)
    expect(preview.destination).toBe('save-as-pdf')
    expect(preview.offline).toBe('print')
    expect(
      previewPrint({
        formFactor: 'web',
        pageCount: 10,
        printerAvailable: true,
        localContent: false,
      }).offline,
    ).toBe('explain-cloud-only')
  })

  it('caps a sharing burst, throttles sync and always posts security', () => {
    const burst = previewDelivery({
      cls: 'sharing',
      postsInLastHour: 5,
      lastSyncPostAt: null,
      now: 1_000_000,
      sameClassInWindow: 4,
    })
    expect(burst.decision).toBe('drop-logged')
    expect(burst.collapse).toBe(true)
    expect(burst.groupKey).toBe('lh.sharing')
    expect(
      previewDelivery({
        cls: 'sync',
        postsInLastHour: 0,
        lastSyncPostAt: 900_000,
        now: 1_000_000,
        sameClassInWindow: 0,
      }).decision,
    ).toBe('throttle')
    expect(
      previewDelivery({
        cls: 'security',
        postsInLastHour: 99,
        lastSyncPostAt: null,
        now: 0,
        sameClassInWindow: 0,
      }).decision,
    ).toBe('post')
  })

  it('clamps a badge past the cap and agrees with the in-app count below it', () => {
    const big = previewBadge({ dueCount: 150, launcherSupportsBadges: true })
    expect(big.badge.count).toBe(99)
    expect(big.badge.display).toBe('99+')
    const small = previewBadge({ dueCount: 7, launcherSupportsBadges: false })
    expect(small.badge.display).toBe('7')
    expect(small.supported).toBe(false)
    expect(small.consistent).toBe(true)
  })

  it('strips markup from a paste and truncates past the limit', () => {
    const paste = previewPaste({ markup: '<b>Bold</b><script>alert(1)</script> text' })
    expect(paste.plain).toBe('Bold text')
    expect(paste.removedMarkup).toBe(true)
    expect(previewPaste({ markup: 'abcdef', limitBytes: 3 }).truncated).toBe(true)
  })

  it('refuses a drop of the wrong type before any upload', () => {
    const bad = previewDrop({
      surface: 'web-drop-zone',
      type: 'video/mp4',
      sizeBytes: 10,
      acceptedTypes: ['application/pdf'],
      limitBytes: 1000,
      dragKind: 'file',
    })
    expect(bad.validation.ok).toBe(false)
    expect(bad.validation.error?.kind).toBe('unsupported-type')
    expect(bad.dragOut).toBe('file')
  })

  it('locks on idle, pauses the input after the failure budget and skips a short background', () => {
    const now = 10_000_000
    const lock = previewLock({
      idleTimeoutMinutes: 999,
      idleForMs: 61 * 60_000,
      failures: 5,
      lastFailureAt: now,
      now,
      backgroundDelayMs: 60_000,
      backgroundedForMs: 30_000,
      inSystemDialog: false,
      deviceIntegrity: 'unmodified',
      enterpriseMandatesBlock: false,
    })
    expect(lock.timeoutMinutes).toBe(60)
    expect(lock.locksNow).toBe(true)
    expect(lock.unlockAllowed).toBe(false)
    expect(lock.retryInMs).toBe(30_000)
    expect(lock.skipsReturn).toBe(true)
  })

  it('keeps a sync notification to a generic count whatever the setting', () => {
    expect(
      previewLockScreen({ cls: 'sync', sensitive: false, setting: 'full', appLockEnabled: false })
        .content,
    ).toBe('generic-count')
    expect(
      previewLockScreen({
        cls: 'reminder',
        sensitive: false,
        setting: 'full',
        appLockEnabled: false,
      }).content,
    ).toBe('content')
  })
})
