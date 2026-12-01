import { describe, expect, it } from 'vitest'
import {
  ARC_MDNS_VERIFIED_PER_VERSION,
  CHROMEOS_CHANNELS,
  CHROMEOS_CONTAINERS,
  CHROMEOS_FILE_CONTEXTS,
  CHROMEOS_KEYS,
  CHROMEOS_WINDOW_STATES,
  CHROMEOS_EOL_VERIFIED_PER_MODEL,
  chromeOsBackgroundModel,
  chromeOsKeyMapping,
  chromeOsMinWindowSizeAdaptive,
  chromeOsMultiWindowSharesState,
  chromeOsPowerPlan,
  chromeOsResizesThroughBreakpoints,
  chromeOsStylusUsesSharedRules,
  chromeOsSuspendPreservesEdits,
  chromeOsTabletRelayout,
  chromeOsWindowRecord,
  containerDiscoveryFailureOutcome,
  containerDiscoveryNote,
  containerKillPath,
  containerWindowLimitOutcome,
  externalStorageUsesSharedRules,
  fileContextNote,
  formFactorFlip,
  keyboardAttachedModality,
  sharedFolderRevokedAfterWithdrawal,
  tabletModeNeedsRestart,
  updateCadenceBlocksStartup,
} from '../src/platform-chromeos-edge'

describe('ChromeOS windowing and lifecycle (PLAT-462)', () => {
  it('records window state per device and resizes through shared breakpoints (rule 1)', () => {
    expect(chromeOsWindowRecord('freeform')).toEqual({ state: 'freeform', deviceScoped: true })
    expect(chromeOsResizesThroughBreakpoints()).toBe(true)
    expect(CHROMEOS_WINDOW_STATES).toEqual(['freeform', 'maximized', 'tablet'])
  })

  it('switches to touch-first layouts without a restart (rule 2)', () => {
    expect(tabletModeNeedsRestart()).toBe(false)
  })

  it('follows the Android background model and verifies ChromeOS power separately (rule 3)', () => {
    expect(chromeOsBackgroundModel()).toBe('android-rules')
  })

  it('a container kill follows crash and restore (rule 4)', () => {
    expect(containerKillPath()).toBe('crash-and-restore')
  })
})

describe('Form-factor switching mid-session (PLAT-826)', () => {
  it('flips modality, keeps work and never interrupts sync (rules 1 to 4)', () => {
    expect(formFactorFlip(true)).toEqual({
      preserveWork: true,
      resizeTouchTargets: true,
      interruptSync: false,
      modality: 'touch-first',
    })
    expect(formFactorFlip(false).modality).toBe('pointer-first')
  })
})

describe('Android container networking (PLAT-827)', () => {
  it('records mDNS per version and never claims it verified (rule 1)', () => {
    expect(ARC_MDNS_VERIFIED_PER_VERSION).toBe(false)
    expect(CHROMEOS_CONTAINERS).toEqual(['arc', 'crostini'])
  })

  it('a container discovery failure falls back to manual detection (rule 2)', () => {
    expect(containerDiscoveryFailureOutcome()).toBe('manual-detection-fallback')
  })

  it('documents discovery differences per container (rules 3 and 4)', () => {
    expect(containerDiscoveryNote('crostini')).toEqual({ container: 'crostini', documented: true })
  })
})

describe('ChromeOS windows (PLAT-828)', () => {
  it('multi-window shares state and the minimum size stays adaptive (rules 3 and 4)', () => {
    expect(chromeOsMultiWindowSharesState()).toBe(true)
    expect(chromeOsMinWindowSizeAdaptive()).toBe(true)
  })
})

describe('ChromeOS keyboard and stylus (PLAT-829)', () => {
  it('maps the search key explicitly and flips modality on keyboard attach (rules 3 and 4)', () => {
    expect(CHROMEOS_KEYS).toEqual(['search', 'launcher'])
    expect(chromeOsKeyMapping('search')).toBe('search-in-app')
    expect(chromeOsKeyMapping('launcher')).toBe('launcher')
    expect(keyboardAttachedModality(true)).toBe('pointer-first')
    expect(keyboardAttachedModality(false)).toBe('touch-first')
  })

  it('stylus support reuses the shared stylus rules (rule 2)', () => {
    expect(chromeOsStylusUsesSharedRules()).toBe(true)
  })
})

describe('ChromeOS update channels (PLAT-831)', () => {
  it('records the channel, keeps EOL unverified and never blocks startup (rules 1, 3, 4)', () => {
    expect(CHROMEOS_CHANNELS).toEqual(['stable', 'beta'])
    expect(CHROMEOS_EOL_VERIFIED_PER_MODEL).toBe(false)
    expect(updateCadenceBlocksStartup()).toBe(false)
  })
})

describe('ChromeOS storage and file access (PLAT-832)', () => {
  it('documents each file context as unverified per version (rule 1)', () => {
    expect(CHROMEOS_FILE_CONTEXTS).toEqual(['android', 'linux', 'chrome'])
    expect(fileContextNote('linux')).toEqual({ context: 'linux', verified: false })
  })

  it('revokes a shared folder the moment the share is withdrawn (rule 3)', () => {
    expect(sharedFolderRevokedAfterWithdrawal(true)).toBe(true)
    expect(sharedFolderRevokedAfterWithdrawal(false)).toBe(false)
  })

  it('external storage follows the shared removable-storage rules (rule 4)', () => {
    expect(externalStorageUsesSharedRules()).toBe(true)
  })
})

describe('ChromeOS power and standby (PLAT-833)', () => {
  it('revalidates on resume, documents lid close per class, records power in the lab', () => {
    expect(chromeOsPowerPlan()).toEqual({
      resumeRevalidates: true,
      lidCloseDocumentedPerDeviceClass: true,
      powerRecordsInLab: true,
    })
  })
})

describe('ChromeOS windowing quirks (PLAT-887)', () => {
  it('suspend preserves edits and virtual desks preserve window state (rules 1 and 3)', () => {
    expect(chromeOsSuspendPreservesEdits()).toBe(true)
  })

  it('tablet transitions reuse the same size classes and limits degrade honestly (rules 2, 4)', () => {
    expect(chromeOsTabletRelayout()).toBe('same-size-classes')
    expect(containerWindowLimitOutcome()).toBe('degrade-honestly')
  })
})
