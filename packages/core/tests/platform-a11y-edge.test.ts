import { describe, expect, it } from 'vitest'
import {
  AT_SPI_ROLES_VERIFIED_PER_TOOLKIT,
  CONTRAST_MODES,
  OEM_READER_VARIANTS,
  SCREEN_READERS,
  UIA_PROPERTIES_VERIFIED_PER_CONTROL,
  WCAG_TARGETS_VERIFIED,
  accentColorAllowed,
  altTextSyncsWithItem,
  announceOncePerTransition,
  auditFinding,
  auditFindingComplete,
  auditScope,
  colorOnlyIconNeedsAlternative,
  contrastFailureElement,
  contrastPlan,
  coverageGap,
  coverageRegressionBlocksRelease,
  essentialProgressKeepsNonMotion,
  gestureHasCustomAction,
  increaseContrastRaisesDividers,
  keyboardLayoutRemapsShortcuts,
  keyboardPlan,
  labelExposesMoreThanScreen,
  linuxReaderGapDocumented,
  linuxRegressionShipsAsKnownIssue,
  mediaAccessibility,
  missingAltTextFlagsAudit,
  motionAlternative,
  narratorQuirkRecorded,
  oemReaderSmokeTested,
  parallaxAllowed,
  readerContract,
  readerCoverage,
  scanModeReachesAllContent,
  webView2ExposesUia,
} from '../src/platform-a11y-edge'

describe('VoiceOver and TalkBack coverage (PLAT-485, PLAT-486)', () => {
  it('keeps a contract per reader (rules 1 to 3)', () => {
    expect(SCREEN_READERS).toEqual(['voiceover', 'talkback', 'narrator', 'orca'])
    expect(readerContract('voiceover')).toEqual({
      reader: 'voiceover',
      swipeOrderMatchesVisual: true,
      announcesStateTransitions: true,
      customActionsForGestures: true,
    })
  })

  it('gives a gesture-only action a custom action (PLAT-485 rule 3)', () => {
    expect(gestureHasCustomAction(true)).toBe(true)
    expect(gestureHasCustomAction(false)).toBe(false)
  })

  it('announces once per transition, not per tick (PLAT-485 rule 2, PLAT-486 rule 3)', () => {
    expect(announceOncePerTransition('syncing', 'syncing').announce).toBe(false)
    expect(announceOncePerTransition('syncing', 'done')).toEqual({ announce: true, text: 'done' })
  })

  it('never exposes more than the screen shows (PLAT-485 rule 4)', () => {
    expect(labelExposesMoreThanScreen()).toBe(false)
  })

  it('smoke-tests OEM reader variants (PLAT-486 rule 4)', () => {
    expect(OEM_READER_VARIANTS).toEqual(['samsung-voice-assistant'])
    expect(oemReaderSmokeTested('samsung-voice-assistant')).toBe(true)
  })
})

describe('Narrator, UIA and Orca (PLAT-487, PLAT-488, PLAT-917)', () => {
  it('keeps UIA and AT-SPI coverage unverified where the spec says so', () => {
    expect(UIA_PROPERTIES_VERIFIED_PER_CONTROL).toBe(false)
    expect(AT_SPI_ROLES_VERIFIED_PER_TOOLKIT).toBe(false)
  })

  it('reaches all content in scan mode and exposes UIA from WebView2 (PLAT-487 r3, PLAT-917 r2)', () => {
    expect(scanModeReachesAllContent()).toBe(true)
    expect(webView2ExposesUia()).toBe(true)
  })

  it('records Narrator quirks in the lab (PLAT-917 rule 3)', () => {
    expect(narratorQuirkRecorded('scan mode skips list headers')).toEqual({
      quirk: 'scan mode skips list headers',
      recorded: true,
    })
  })

  it('documents a Linux gap and ships a regression as a known issue (PLAT-488 r3, r4)', () => {
    expect(linuxReaderGapDocumented()).toBe(true)
    expect(linuxRegressionShipsAsKnownIssue()).toBe('known-issue')
  })
})

describe('Contrast and forced colors (PLAT-491, PLAT-921)', () => {
  it('renders contrast modes with system colors and visible focus (rules 1 and 2)', () => {
    expect(CONTRAST_MODES).toEqual([
      'windows-high-contrast',
      'web-forced-colors',
      'increase-contrast',
    ])
    expect(contrastPlan()).toEqual({
      systemColorsOnly: true,
      focusVisible: true,
      selectionVisible: true,
    })
  })

  it('gives a color-only icon an alternative (rule 3)', () => {
    expect(colorOnlyIconNeedsAlternative(true)).toBe(true)
    expect(colorOnlyIconNeedsAlternative(false)).toBe(false)
  })

  it('raises divider contrast under increase-contrast (rule 4)', () => {
    expect(increaseContrastRaisesDividers()).toBe(true)
  })

  it('keeps WCAG targets unverified and validates an accent color (PLAT-921 rules 1 and 3)', () => {
    expect(WCAG_TARGETS_VERIFIED).toBe(false)
    expect(accentColorAllowed(4.6, 4.5)).toBe(true)
    expect(accentColorAllowed(3.1, 4.5)).toBe(false)
  })

  it('reports a contrast failure per element (PLAT-921 rule 4)', () => {
    expect(contrastFailureElement('totals row')).toEqual({ element: 'totals row', reported: true })
  })
})

describe('Motion sensitivity (PLAT-764, PLAT-916)', () => {
  it('replaces motion with a fade or instant change (PLAT-916 rules 1 and 2)', () => {
    expect(motionAlternative('reduced')).toBe('fade')
    expect(motionAlternative('full')).toBe('animate')
  })

  it('keeps a non-motion form for essential progress (PLAT-764 rule 3)', () => {
    expect(essentialProgressKeepsNonMotion()).toBe(true)
  })

  it('never runs parallax behind the setting (PLAT-764 rule 2, PLAT-916 rule 3)', () => {
    expect(parallaxAllowed('reduced')).toBe(false)
    expect(parallaxAllowed('full')).toBe(true)
  })
})

describe('Screen reader coverage gaps (PLAT-767)', () => {
  it('records tested flows per reader (rule 1)', () => {
    expect(readerCoverage('orca', ['settings', 'review'])).toEqual({
      reader: 'orca',
      testedFlows: ['settings', 'review'],
    })
  })

  it('records a gap with a workaround and a target fix (rule 2)', () => {
    expect(coverageGap('talkback', 'use the list action', 'next release')).toEqual({
      reader: 'talkback',
      workaround: 'use the list action',
      targetFix: 'next release',
    })
  })

  it('blocks release on a coverage regression (rule 4)', () => {
    expect(coverageRegressionBlocksRelease(true)).toBe(true)
    expect(coverageRegressionBlocksRelease(false)).toBe(false)
  })
})

describe('Audit process (PLAT-769, PLAT-920)', () => {
  it('gives every finding an owner and a target release (PLAT-769 rule 3)', () => {
    expect(auditFindingComplete(auditFinding('a11y-1', 'rana', 'v2.3', 'major'))).toBe(true)
    expect(auditFindingComplete(auditFinding('a11y-2', ' ', 'v2.3', 'minor'))).toBe(false)
  })

  it('covers new screens plus a rotating sample (PLAT-920 rule 1)', () => {
    expect(auditScope(4, 6)).toEqual({ covers: 10 })
  })
})

describe('Media accessibility (PLAT-607)', () => {
  it('keeps alt text on a meaningful image and flags a missing one', () => {
    const image = mediaAccessibility({ altText: 'Screenshot of the panel' })
    expect(image.altText).toBe('Screenshot of the panel')
    expect(missingAltTextFlagsAudit(image)).toBe(false)
    expect(missingAltTextFlagsAudit(mediaAccessibility({}))).toBe(true)
  })

  it('marks decorative media and skips it for readers (rule 3)', () => {
    const decorative = mediaAccessibility({ decorative: true, altText: 'ignored' })
    expect(decorative).toEqual({ altText: null, decorative: true, captions: false })
    expect(missingAltTextFlagsAudit(decorative)).toBe(false)
  })

  it('supports captions and syncs alt text with the item (rules 2 and 4)', () => {
    expect(mediaAccessibility({ captions: true }).captions).toBe(true)
    expect(altTextSyncsWithItem()).toBe(true)
  })
})

describe('External keyboard discovery (PLAT-919)', () => {
  it('switches hints without losing state (rules 1 and 2)', () => {
    expect(keyboardPlan(true)).toEqual({
      shortcutHints: true,
      touchAffordances: false,
      stateLost: false,
    })
    expect(keyboardPlan(false).touchAffordances).toBe(true)
  })

  it('remaps shortcuts on a layout change (rule 3)', () => {
    expect(keyboardLayoutRemapsShortcuts()).toBe(true)
  })
})
