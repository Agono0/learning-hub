import { describe, expect, it } from 'vitest'
import {
  BADGE_CLEAR_MS,
  CAPTURE_COMMANDS,
  CAPTURE_ERROR_CODES,
  CAPTURE_ERRORS,
  CARD_FRONT_MAX,
  MESSAGE_MIN_VISIBLE_MS,
  PORT_MAX,
  PORT_MIN,
  PROPOSED_FIXES,
  RESERVED_SHORTCUTS,
  TITLE_MAX,
  acceptSuggestion,
  altInExport,
  altRows,
  altState,
  audit,
  badgePlan,
  buildCaptureMessage,
  cameraAnnouncement,
  cancelReturns,
  captureErrorFor,
  captureTitle,
  commandAction,
  contrastBetween,
  cutNotice,
  deckChoice,
  destinationAnnouncement,
  errorRing,
  fixedPairs,
  hexToRgb,
  isCaptureErrorCode,
  keyboardHint,
  lastCaptureLine,
  liveRegion,
  manifestCommands,
  motionRules,
  movesPageFocus,
  pairingText,
  popupControls,
  popupFirstFocus,
  portExplanation,
  redact,
  relativeLuminance,
  resultSignal,
  saveAnnouncement,
  shareTargetAnnouncement,
  sheetStructure,
  shortcutConflicts,
  textIconPair,
  validatePairing,
  voiceNoteAnnouncement,
  webSheetFocus,
  type ErrorEntry,
} from '../src/capture'

const T0 = 1_700_000_000_000

describe('CAX-001 keyboard only', () => {
  it('declares two commands with descriptions and no new permission', () => {
    const manifest = manifestCommands()
    expect(Object.keys(manifest.commands)).toHaveLength(2)
    expect(manifest.commands['save-page-to-reader']?.suggested_key.default).toBe('Alt+Shift+S')
    expect(manifest.addsPermissions).toEqual([])
    expect(manifest.rebindable).toBe(true)
    expect(manifest.manifestEditRequired).toBe('apps/extension/manifest.json')
  })

  it('never suggests a reserved browser key and never repeats one', () => {
    expect(shortcutConflicts()).toEqual([])
    expect(shortcutConflicts([{ name: 'a', key: 'ctrl+w' }])).toEqual([
      { name: 'a', key: 'ctrl+w', reason: 'reserved' },
    ])
    expect(
      shortcutConflicts([
        { name: 'a', key: 'Alt+Shift+S' },
        { name: 'b', key: 'alt+shift+s' },
      ]),
    ).toEqual([{ name: 'b', key: 'alt+shift+s', reason: 'duplicate' }])
    expect(RESERVED_SHORTCUTS).toContain('Ctrl+W')
    expect(CAPTURE_COMMANDS).toHaveLength(2)
  })

  it('routes each command to the builder the context menu uses', () => {
    expect(commandAction('save-page-to-reader')).toBe('ingest')
    expect(commandAction('create-card-from-selection')).toBe('card')
    expect(commandAction('something-else')).toBeNull()
  })

  it('puts the save button first in the tab order and keeps a hint line', () => {
    const controls = popupControls()
    expect(controls[0]?.id).toBe('save-page')
    expect(controls.filter((control) => control.firstTabStop)).toHaveLength(1)
    expect(keyboardHint().mentionsMenuKey).toBe(true)
    expect(keyboardHint().template).toBe('capture.a11y.hint.keyboard')
  })
})

describe('CAX-002 announcement', () => {
  it('builds a polite status message with the title and the place', () => {
    const message = buildCaptureMessage({ kind: 'success', title: 'Notes', place: 'Reader' })
    expect(message.role).toBe('status')
    expect(message.polite).toBe(true)
    expect(message.params).toEqual({ title: 'Notes', place: 'Reader' })
    expect(message.takesFocus).toBe(false)
    expect(message.minVisibleMs).toBeGreaterThanOrEqual(MESSAGE_MIN_VISIBLE_MS)
  })

  it('uses an alert with the code for a failure', () => {
    const message = buildCaptureMessage({ kind: 'failure', code: 'no_backend' })
    expect(message.role).toBe('alert')
    expect(message.polite).toBe(false)
    expect(message.template).toBe('capture.a11y.error.no_backend')
  })

  it('says saved for later when the queue holds it and names the cut length', () => {
    expect(buildCaptureMessage({ kind: 'offline' }).template).toBe(
      'capture.a11y.result.savedForLater',
    )
    const cut = buildCaptureMessage({ kind: 'cut', kept: CARD_FRONT_MAX })
    expect(cut.template).toBe('capture.a11y.result.cut')
    expect(cut.params).toEqual({ kept: CARD_FRONT_MAX })
  })

  it('sets a two character badge and clears it after four seconds', () => {
    expect(badgePlan(true)).toEqual({
      text: 'OK',
      clearAfterMs: BADGE_CLEAR_MS,
      sameTextInPopup: true,
    })
    expect(badgePlan(false).text).toBe('!')
  })

  it('keeps a last capture line for the next popup open', () => {
    const line = lastCaptureLine({ at: T0, ok: true, title: 'Notes', place: 'Reader' })
    expect(line.template).toBe('capture.a11y.lastCapture.saved')
    expect(line.text).toContain('Reader')
    expect(lastCaptureLine({ at: T0, ok: false, title: 'x', place: 'y' }).template).toBe(
      'capture.a11y.lastCapture.failed',
    )
  })

  it('never claims connected before a check answers', () => {
    expect(pairingText('saved')).toEqual({
      template: 'capture.a11y.pairing.saved',
      claimsConnected: false,
      params: {},
    })
    expect(pairingText('connected', 47615).claimsConnected).toBe(true)
    expect(pairingText('connected', 47615).params).toEqual({ port: 47615 })
    expect(pairingText('no-answer', 47615).claimsConnected).toBe(false)
  })

  it('has a live region that exists at load', () => {
    expect(liveRegion()).toEqual({ role: 'status', presentAtLoad: true, polite: true })
  })
})

describe('CAX-003 focus', () => {
  it('focuses the token field when nothing is saved and the button when it is', () => {
    expect(popupFirstFocus({ hasToken: false })).toEqual({ target: 'token', reason: 'no_token' })
    expect(popupFirstFocus({ hasToken: true })).toEqual({
      target: 'save-pairing',
      reason: 'token_saved',
    })
  })

  it('never moves page focus from the extension', () => {
    expect(movesPageFocus()).toEqual({ extension: false, webSheet: true })
  })

  it('gives every capture a signal the user can perceive', () => {
    expect(resultSignal(true)).toEqual({ badge: 'OK', notification: false })
    expect(resultSignal(false)).toEqual({ badge: '!', notification: true })
  })

  it('traps focus in a modal preview and returns it to the opener', () => {
    expect(webSheetFocus({ modalOpen: true })).toEqual({
      trap: true,
      onClose: 'opener',
      afterSave: 'status',
    })
    expect(webSheetFocus({ modalOpen: false }).trap).toBe(false)
  })
})

describe('CAX-004 limits and validation', () => {
  it('announces a cut selection instead of losing its end', () => {
    expect(cutNotice(1500)).toEqual({
      cut: true,
      kept: CARD_FRONT_MAX,
      template: 'capture.a11y.result.cut',
    })
    expect(cutNotice(900).cut).toBe(false)
  })

  it('trims and cuts the title and leaves an empty one out', () => {
    expect(captureTitle('  Notes  ')).toEqual({ title: 'Notes', cut: false })
    expect(captureTitle('   ')).toEqual({ title: null, cut: false })
    expect(captureTitle('x'.repeat(TITLE_MAX + 5)).cut).toBe(true)
    expect(captureTitle('x'.repeat(TITLE_MAX + 5)).title).toHaveLength(TITLE_MAX)
  })

  it('marks an empty token and a bad port and focuses the first bad field', () => {
    const empty = validatePairing({ token: '  ', port: 47615 })
    expect(empty.ok).toBe(false)
    expect(empty.errors[0]).toEqual({
      field: 'token',
      template: 'capture.a11y.pairing.tokenEmpty',
      ariaInvalid: true,
      describedBy: 'token-error',
    })
    expect(empty.focus).toBe('token')
    const port = validatePairing({ token: 'abc', port: 80 })
    expect(port.errors.map((error) => error.field)).toEqual(['port'])
    expect(port.focus).toBe('port')
    expect(PORT_MIN).toBeLessThan(47615)
    expect(PORT_MAX).toBe(65535)
  })

  it('accepts a valid pairing and offers a deck by name', () => {
    expect(validatePairing({ token: 'abc', port: 47615 })).toEqual({
      ok: true,
      errors: [],
      focus: null,
    })
    expect(deckChoice([{ id: 3, name: 'Biology' }])).toEqual({
      defaultId: 3,
      label: 'Biology',
      changeable: true,
      editsTagsHere: false,
    })
    expect(deckChoice([]).defaultId).toBeNull()
  })
})

describe('CAX-005 alt text', () => {
  it('keeps source alt text verbatim', () => {
    expect(
      altState({ alt: 'A chart', decorative: false, suggested: null, accepted: false }),
    ).toEqual({
      state: 'source',
      text: 'A chart',
      skipByReader: false,
      editable: true,
      template: 'capture.a11y.alt.fromSource',
      labelledAsSuggestion: false,
    })
  })

  it('marks a missing alt as missing rather than inventing one', () => {
    const missing = altState({ alt: null, decorative: false, suggested: null, accepted: false })
    expect(missing.state).toBe('missing')
    expect(missing.text).toBeNull()
    expect(missing.editable).toBe(true)
  })

  it('skips a decorative image and labels a suggestion until it is accepted', () => {
    expect(
      altState({ alt: null, decorative: true, suggested: null, accepted: false }).skipByReader,
    ).toBe(true)
    const offered = altState({
      alt: null,
      decorative: false,
      suggested: 'A dog',
      accepted: false,
    })
    expect(offered.state).toBe('missing')
    expect(offered.labelledAsSuggestion).toBe(true)
    const accepted = altState({
      alt: null,
      decorative: false,
      suggested: 'A dog',
      accepted: acceptSuggestion('A dog').accepted,
    })
    expect(accepted.state).toBe('suggested')
    expect(accepted.text).toBe('A dog')
  })

  it('lists one row per image and exports alt text', () => {
    expect(altRows([{ id: 'a', alt: null, decorative: false }])).toEqual([
      { id: 'a', state: 'missing', field: true },
    ])
    expect(altInExport()).toEqual({ export: true, readingView: true })
  })
})

describe('CAX-006 contrast and motion', () => {
  it('computes the documented ratios', () => {
    expect(Math.round(contrastBetween('#b0b0c4', '#09090f') * 100) / 100).toBe(9.32)
    expect(Math.round(contrastBetween('#b0b0c4', '#12121c') * 100) / 100).toBe(8.73)
    expect(Math.round(contrastBetween('#8a8aa3', '#09090f') * 100) / 100).toBe(5.9)
    expect(Math.round(contrastBetween('#34d399', '#12121c') * 100) / 100).toBe(9.68)
    expect(hexToRgb('#09090f')).toEqual({ r: 9 / 255, g: 9 / 255, b: 15 / 255 })
    expect(hexToRgb('nope')).toBeNull()
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5)
  })

  it('names exactly the pairs that fail today', () => {
    expect(audit().failures).toEqual([
      'white-on-primary-start',
      'input-border-on-bg',
      'input-border-on-card',
      'footnote-on-card',
    ])
    const start = audit().rows.find((row) => row.name === 'white-on-primary-start')
    expect(start?.ratio).toBe(4.47)
    expect(start?.passes).toBe(false)
  })

  it('passes every pair once the two colors are fixed', () => {
    const fixed = audit(fixedPairs())
    expect(fixed.failures).toEqual([])
    expect(PROPOSED_FIXES.buttonGradientStart).toBe('#5558e8')
    expect(contrastBetween('#ffffff', PROPOSED_FIXES.buttonGradientStart)).toBeGreaterThanOrEqual(
      4.5,
    )
    expect(contrastBetween(PROPOSED_FIXES.inputBorder, '#12121c')).toBeGreaterThanOrEqual(3)
  })

  it('records which motion and forced colors rules are missing', () => {
    expect(motionRules()).toEqual({
      popupReduced: true,
      blockedReduced: false,
      forcedColors: false,
    })
  })
})

describe('CAX-007 mobile sheet', () => {
  it('announces the share target with its name and count', () => {
    expect(shareTargetAnnouncement('Learning HUB', 3)).toEqual({
      template: 'capture.a11y.sheet.shareTarget',
      params: { name: 'Learning HUB', count: 3 },
    })
  })

  it('has one heading and a reading order that ends at save and cancel', () => {
    const structure = sheetStructure()
    expect(structure.headings).toBe(1)
    expect(structure.readingOrder[0]).toBe('destination')
    expect(structure.readingOrder.slice(-2)).toEqual(['save', 'cancel'])
    expect(structure.grouped).toBe(true)
  })

  it('names the folder and its contents, the camera action and its reason', () => {
    expect(destinationAnnouncement('Biology', 4).params).toEqual({ folder: 'Biology', inside: 4 })
    expect(cameraAnnouncement().plainReason).toBe(true)
    expect(cameraAnnouncement().permissionTemplate).toBe('capture.a11y.sheet.cameraReason')
  })

  it('announces recording start and stop with seconds', () => {
    expect(voiceNoteAnnouncement('started', 0)).toEqual({
      template: 'capture.a11y.sheet.voice.started',
      params: { seconds: 0 },
    })
    expect(voiceNoteAnnouncement('stopped', 12_400).params).toEqual({ seconds: 12 })
  })

  it('closes on save without moving focus behind the sheet and cancels back to the app', () => {
    expect(saveAnnouncement(true)).toEqual({
      template: 'capture.a11y.result.saved',
      closesSheet: true,
      focusBehind: false,
    })
    expect(cancelReturns()).toEqual({ to: 'source-app', restoresFocus: true })
  })
})

describe('CAX-008 error wording', () => {
  it('has seven codes, each with a sentence, a next step and an alert role', () => {
    expect(CAPTURE_ERROR_CODES).toHaveLength(7)
    for (const code of CAPTURE_ERROR_CODES) {
      const copy = CAPTURE_ERRORS[code]
      expect(copy.sentence).toBe(`capture.a11y.error.${code}.sentence`)
      expect(copy.nextStep).toBe(`capture.a11y.error.${code}.next`)
      expect(copy.role).toBe('alert')
    }
    expect(captureErrorFor('too_large').nothingSaved).toBe(true)
    expect(isCaptureErrorCode('rejected')).toBe(true)
    expect(isCaptureErrorCode('other')).toBe(false)
  })

  it('says nothing was saved except when the page was kept as a bookmark', () => {
    const saved = CAPTURE_ERROR_CODES.filter((code) => !CAPTURE_ERRORS[code].nothingSaved)
    expect(saved).toEqual(['unreadable'])
  })

  it('explains a replaced port instead of swapping it silently', () => {
    expect(portExplanation('abc', 47615)).toEqual({
      used: 47615,
      template: 'capture.a11y.pairing.portRange',
      params: { value: 'abc', fallback: 47615, min: 1024, max: 65535 },
    })
    expect(portExplanation('70000', 47615).template).toBe('capture.a11y.pairing.portRange')
    expect(portExplanation('47615', 47615)).toEqual({
      used: 47615,
      template: '',
      params: { value: '47615', fallback: 47615, min: 1024, max: 65535 },
    })
  })

  it('keeps the last twenty codes and never keeps page text', () => {
    let ring: ErrorEntry[] = []
    for (let index = 0; index < 25; index += 1) {
      ring = errorRing(ring, { at: T0 + index, code: 'no_backend' })
    }
    expect(ring).toHaveLength(20)
    expect(ring[19]?.at).toBe(T0 + 24)
    expect(Object.keys(ring[0] ?? {})).toEqual(['at', 'code'])
  })

  it('redacts a token and a stack trace and keeps a text icon pair', () => {
    expect(redact('failed with secret-token-123', 'secret-token-123')).toBe(
      'failed with [redacted]',
    )
    expect(redact('boom at handler (/app/x.ts:12:9)', '')).not.toContain(':12:9')
    expect(textIconPair()).toEqual({ icon: true, colorAlone: false })
  })
})
