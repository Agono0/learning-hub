/** "This device" report (spec 25): the report answers with the rule module's own verdict. */
import { describe, expect, it } from 'vitest'
import {
  buildDeviceReport,
  defaultDeviceSnapshot,
  deviceReportRowCount,
  deviceReportRowIds,
  findInReport,
  nextReportMatch,
  shellKindOf,
  visibleReport,
  type DeviceSection,
  type DeviceSnapshot,
} from '../src/platform-report'
import { VERSION_FLOORS } from '../src/platform-versions'

const snapshot = (overrides: Partial<DeviceSnapshot> = {}): DeviceSnapshot => ({
  ...defaultDeviceSnapshot(),
  nowMs: 1_000,
  ...overrides,
})

const valueOf = (sections: readonly DeviceSection[], rowId: string): string | undefined =>
  sections.flatMap((section) => section.rows).find((row) => row.id === rowId)?.value

describe('device report shape', () => {
  it('covers every part of the device and never loses a row', () => {
    const sections = buildDeviceReport(snapshot())
    expect(sections.map((section) => section.id)).toEqual([
      'connection',
      'layout',
      'motion',
      'input',
      'updates',
      'storage',
      'browser',
      'security',
      'automation',
      'floor',
    ])
    expect(deviceReportRowCount(sections)).toBeGreaterThan(150)
    expect(deviceReportRowIds(sections)).toHaveLength(deviceReportRowCount(sections))
    for (const section of sections) expect(section.rows.length).toBeGreaterThan(0)
  })

  it('names every row with a catalog key, never a sentence', () => {
    for (const section of buildDeviceReport(snapshot())) {
      expect(section.titleKey.startsWith('platform.device.section.')).toBe(true)
      for (const row of section.rows)
        expect(row.labelKey.startsWith('platform.device.row.')).toBe(true)
    }
  })
})

describe('layout follows the width it is given', () => {
  it('is single pane below 840, two pane from 840, three pane from 1280', () => {
    expect(
      valueOf(buildDeviceReport(snapshot({ viewportWidthPx: 390 })), 'layout.panes'),
    ).toContain('single')
    expect(
      valueOf(buildDeviceReport(snapshot({ viewportWidthPx: 900 })), 'layout.panes'),
    ).toContain('two-pane')
    expect(
      valueOf(buildDeviceReport(snapshot({ viewportWidthPx: 1440 })), 'layout.panes'),
    ).toContain('three-pane')
  })

  it('flips the row swipe edge in Arabic and keeps the tab order logical', () => {
    const ltr = buildDeviceReport(snapshot({ rtl: false }))
    const rtl = buildDeviceReport(snapshot({ rtl: true }))
    expect(valueOf(ltr, 'input.swipe-edge')).toContain('leading')
    expect(valueOf(rtl, 'input.swipe-edge')).toContain('trailing')
    // The stored x is counted from the inline start, so the reading order does not change with the
    // direction: only the geometry mirrors. Ordering by physical x would reverse Arabic reading.
    expect(valueOf(ltr, 'layout.focus-order')).toBe('primary → secondary → footer')
    expect(valueOf(rtl, 'layout.focus-order')).toBe('primary → secondary → footer')
    expect(valueOf(rtl, 'layout.rtl')).toContain('mirrors=true')
  })

  it('renders counts in the digits the locale asks for', () => {
    expect(valueOf(buildDeviceReport(snapshot({ locale: 'ar-EG' })), 'layout.numerals')).toContain(
      'arab',
    )
    expect(valueOf(buildDeviceReport(snapshot({ locale: 'en' })), 'layout.numerals')).toContain(
      'latn',
    )
  })
})

describe('install prompt', () => {
  const promptOf = (overrides: Partial<DeviceSnapshot>): string | undefined =>
    valueOf(buildDeviceReport(snapshot(overrides)), 'updates.install-prompt')

  it('waits for the third visit', () => {
    expect(promptOf({ visits: 2 })).toContain('held')
    expect(promptOf({ visits: 3 })).toContain('allowed')
  })

  it('stays quiet for 90 days after a dismissal', () => {
    expect(promptOf({ visits: 9, installPromptDismissedDaysAgo: 10 })).toContain('held')
    expect(promptOf({ visits: 9, installPromptDismissedDaysAgo: 91 })).toContain('allowed')
  })

  it('never asks an installed app to install itself', () => {
    expect(promptOf({ visits: 9, installed: true })).toContain('held')
  })
})

describe('updates never land in the middle of a session', () => {
  it('queues while a session is running and applies otherwise', () => {
    expect(valueOf(buildDeviceReport(snapshot({ sessionActive: true })), 'updates.session')).toBe(
      'queued',
    )
    expect(valueOf(buildDeviceReport(snapshot({ sessionActive: false })), 'updates.session')).toBe(
      'applies-now',
    )
  })

  it('reports the channel it was given', () => {
    expect(
      valueOf(buildDeviceReport(snapshot({ updateChannel: 'nightly' })), 'updates.channel'),
    ).toContain('nightly')
    expect(
      valueOf(buildDeviceReport(snapshot({ updateChannel: 'nightly' })), 'updates.data-root'),
    ).toBe('learning-hub-beta')
  })
})

describe('recovery reads the crash counts it is handed', () => {
  it('turns safe mode on at the third launch crash in the window', () => {
    expect(
      valueOf(buildDeviceReport(snapshot({ launchCrashesInWindow: 2 })), 'storage.safe-mode'),
    ).toBe('off')
    expect(
      valueOf(buildDeviceReport(snapshot({ launchCrashesInWindow: 3 })), 'storage.safe-mode'),
    ).toBe('on')
  })

  it('names a crash loop at its own threshold', () => {
    expect(
      valueOf(buildDeviceReport(snapshot({ crashesInCrashLoopWindow: 2 })), 'storage.crash-loop'),
    ).toBe('no-loop')
    expect(
      valueOf(buildDeviceReport(snapshot({ crashesInCrashLoopWindow: 3 })), 'storage.crash-loop'),
    ).toBe('loop')
  })

  it('stops prefetching when free space is under the floor', () => {
    const under = buildDeviceReport(snapshot({ freeDiskBytes: 512 * 1024 * 1024 }))
    const over = buildDeviceReport(snapshot({ freeDiskBytes: 4 * 1024 * 1024 * 1024 }))
    expect(valueOf(under, 'storage.prefetch')).toBe('stop')
    expect(valueOf(over, 'storage.prefetch')).toBe('prefetch')
  })
})

describe('links, keys and restricted devices', () => {
  it('keeps an app link in the app and sends an outside link to the browser', () => {
    const sections = buildDeviceReport(snapshot({ appOrigin: 'https://hub.test' }))
    expect(valueOf(sections, 'browser.inside')).toBe('app-origin')
    expect(valueOf(sections, 'browser.outside')).toBe('system-browser')
  })

  it('reads the restricted mode the device reports', () => {
    expect(valueOf(buildDeviceReport(snapshot()), 'security.hardened')).toBe('standard')
    expect(
      valueOf(
        buildDeviceReport(snapshot({ hardened: { iosLockdownMode: true } })),
        'security.hardened',
      ),
    ).toBe('ios-lockdown')
    expect(
      valueOf(
        buildDeviceReport(snapshot({ hardened: { androidAdvancedProtection: true } })),
        'security.hardened',
      ),
    ).toBe('android-advanced-protection')
  })

  it('re-asks for biometrics after the re-auth window', () => {
    expect(
      valueOf(buildDeviceReport(snapshot({ daysSinceBiometricUnlock: 3 })), 'security.biometric'),
    ).toBe('unlocks')
    expect(
      valueOf(buildDeviceReport(snapshot({ daysSinceBiometricUnlock: 30 })), 'security.biometric'),
    ).toBe('re-asks')
  })
})

describe('privacy filter', () => {
  it('drops the sign-in and vault rows before anything renders, and the count follows', () => {
    const sections = buildDeviceReport(snapshot())
    const securityRows = sections.find((section) => section.id === 'security')!.rows.length
    const hidden = visibleReport(sections, { canReadPage: (id) => id !== 'security' })
    expect(hidden.some((section) => section.id === 'security')).toBe(false)
    expect(deviceReportRowCount(hidden)).toBe(deviceReportRowCount(sections) - securityRows)
  })

  it('keeps every row when nothing is restricted', () => {
    const sections = buildDeviceReport(snapshot())
    expect(deviceReportRowCount(visibleReport(sections, { canReadPage: () => true }))).toBe(
      deviceReportRowCount(sections),
    )
  })
})

describe('find', () => {
  it('counts the matches in what is rendered and names their rows', () => {
    const sections = buildDeviceReport(snapshot())
    const result = findInReport(sections, 'update')
    expect(result.total).toBeGreaterThan(0)
    expect(result.matches.every((match) => match.blockId.includes('.'))).toBe(true)
  })

  it('finds nothing in an empty query and wraps the next match', () => {
    const sections = buildDeviceReport(snapshot())
    expect(findInReport(sections, '').total).toBe(0)
    expect(nextReportMatch(3, 2, 1)).toBe(0)
    expect(nextReportMatch(3, 0, -1)).toBe(2)
  })
})

describe('shell detection', () => {
  it('names the shell without gating on it', () => {
    expect(shellKindOf('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')).toBe('ios')
    expect(shellKindOf('Mozilla/5.0 (Linux; Android 14; Pixel 8)')).toBe('android')
    expect(shellKindOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('desktop')
    expect(shellKindOf(null)).toBe('web')
  })
})

describe('updates.support row', () => {
  const support = (overrides: Partial<DeviceSnapshot> = {}): string | undefined =>
    valueOf(buildDeviceReport(snapshot(overrides)), 'updates.support')

  it('reads unknown when the shell reported no version', () => {
    // On main this row passed the floor as the current version, so every device read `supported`.
    expect(support()).toBe('unknown')
    expect(support({ shell: 'android', osVersion: null })).toBe('unknown')
    expect(support({ shell: 'ios', osVersion: Number.NaN })).toBe('unknown')
  })

  it('answers from the version the shell reported', () => {
    expect(support({ shell: 'android', osVersion: VERSION_FLOORS.androidApi })).toBe('supported')
    expect(support({ shell: 'android', osVersion: VERSION_FLOORS.androidApi - 1 })).toBe(
      'warn-ends-soon',
    )
    expect(support({ shell: 'android', osVersion: VERSION_FLOORS.androidApi - 2 })).toBe(
      'below-floor-final-version',
    )
    expect(support({ shell: 'ios', osVersion: VERSION_FLOORS.iosMajor - 1 })).toBe('warn-ends-soon')
    expect(support({ shell: 'desktop', osVersion: VERSION_FLOORS.macosMajor - 1 })).toBe(
      'warn-ends-soon',
    )
  })

  it('keeps the row a note rather than a pass when it cannot tell', () => {
    const rows = buildDeviceReport(snapshot()).flatMap((section) => section.rows)
    expect(rows.find((row) => row.id === 'updates.support')?.tone).toBe('note')
  })
})

describe('rows the shell did not report', () => {
  const rowOf = (sections: readonly DeviceSection[], id: string) =>
    sections.flatMap((section) => section.rows).find((row) => row.id === id)

  it('says not-reported for every measurement the snapshot leaves null', () => {
    // Each of these rows used to answer from a default: no crash loop, safe mode off, the reader
    // unlocked a moment ago, the build is fresh, the device is unpaired. None of that was measured.
    const sections = buildDeviceReport(defaultDeviceSnapshot())
    for (const id of [
      'storage.safe-mode',
      'storage.crash-loop',
      'security.biometric',
      'automation.internal-build',
      'security.paired',
      'floor.build-age',
    ]) {
      expect(valueOf(sections, id)).toBe('not-reported')
      expect(rowOf(sections, id)?.tone).toBe('note')
    }
  })

  it('answers from the value when the shell does report one', () => {
    const sections = buildDeviceReport(
      snapshot({
        launchCrashesInWindow: 0,
        crashesInCrashLoopWindow: 0,
        daysSinceBiometricUnlock: 2,
        buildAgeDays: 5,
        paired: true,
      }),
    )
    expect(valueOf(sections, 'storage.safe-mode')).toBe('off')
    expect(valueOf(sections, 'storage.crash-loop')).toBe('no-loop')
    expect(valueOf(sections, 'security.biometric')).toBe('unlocks')
    expect(valueOf(sections, 'automation.internal-build')).toBe('runs')
    expect(valueOf(sections, 'security.paired')).toBe('paired')
    expect(valueOf(sections, 'floor.build-age')).toBe('5d')
    expect(rowOf(sections, 'storage.safe-mode')?.tone).toBe('ok')
  })
})
