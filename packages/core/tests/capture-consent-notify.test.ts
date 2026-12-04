/**
 * The wired half of consent, capture notices and shared devices (CAP-23, CAP-24, CAP-34).
 *
 * The rule sentences and the pure answers were already pinned by capture-routing-privacy.test.ts and
 * capture-settings.test.ts. What is new here is the decision a *press* gets from a remembered answer,
 * the summary quiet hours owe, and the three shared-device answers the surfaces now read. Every case
 * is a state a person can actually be in, not a shape of the module.
 */
import { describe, expect, it } from 'vitest'
import {
  CONSENT_FEATURES,
  addressVisible,
  captureControl,
  consentGate,
  consentRecordFor,
  guestCaptureCount,
  queueQuietNotice,
  quietSummaryDue,
  revokedOnUse,
  sharedDeviceNotice,
  type QuietSummary,
} from '../src/capture'

const MINUTE = 60_000

describe('the remembered consent answer', () => {
  it('asks once, then starts without asking again', () => {
    expect(consentGate('microphone', null)).toEqual({
      action: 'ask',
      disabled: false,
      line: 'capture.consent.microphone',
    })
    expect(consentGate('microphone', 'granted')).toEqual({
      action: 'start',
      disabled: false,
      line: null,
    })
  })

  it('keeps one kind off after "not now", with a way back on this screen', () => {
    const gate = consentGate('camera', 'declined')
    expect(gate.action).toBe('declined')
    expect(gate.disabled).toBe(true)
    // The way back is ours, not the device settings: the browser was never asked.
    expect(gate.line).toBe('capture.consent.declined.camera')
  })

  it('sends a browser refusal to the device settings instead', () => {
    const gate = consentGate('camera', 'blocked')
    expect(gate.action).toBe('reEnable')
    expect(gate.disabled).toBe(true)
    expect(gate.line).toBe('capture.consent.reEnable.camera')
  })

  it('answers per kind: one kind declined leaves the other two asking', () => {
    expect(consentGate('microphone', 'declined').action).toBe('declined')
    expect(consentGate('camera', null).action).toBe('ask')
    expect(consentGate('clipboard', null).action).toBe('ask')
    expect(CONSENT_FEATURES).toEqual(['microphone', 'camera', 'clipboard'])
  })

  it('writes the record the answer means', () => {
    expect(consentRecordFor('allowed')).toBe('granted')
    expect(consentRecordFor('declined')).toBe('declined')
    expect(consentRecordFor('refused')).toBe('blocked')
  })

  it('notices a permission revoked in the browser, and one granted again', () => {
    // Granted before, refused now: revoked, and the state is worth updating.
    expect(revokedOnUse(false, true)).toEqual({ revoked: true, updateState: true })
    // Refused before, granted now: not a revocation, but still a state change.
    expect(revokedOnUse(true, false)).toEqual({ revoked: false, updateState: true })
    // Nothing changed either way.
    expect(revokedOnUse(true, true)).toEqual({ revoked: false, updateState: false })
    expect(revokedOnUse(false, false)).toEqual({ revoked: false, updateState: false })
  })
})

describe('the summary quiet hours owe', () => {
  const T0 = Date.parse('2026-12-04T23:40:00Z')

  it('counts one per held notice, never one per retry', () => {
    let summary: QuietSummary | null = null
    summary = queueQuietNotice(summary, T0)
    summary = queueQuietNotice(summary, T0 + MINUTE)
    summary = queueQuietNotice(summary, T0 + 2 * MINUTE)
    expect(summary).toEqual({ count: 3, since: T0 })
  })

  it('keeps the first time, so the summary knows when it started', () => {
    const later = queueQuietNotice({ count: 1, since: T0 + MINUTE }, T0)
    expect(later.since).toBe(T0)
    expect(later.count).toBe(2)
  })

  it('waits while the centre still suppresses, and goes out once it delivers', () => {
    const summary = { count: 2, since: T0 }
    expect(quietSummaryDue(summary, true)).toEqual({ send: false, count: 2 })
    expect(quietSummaryDue(summary, false)).toEqual({ send: true, count: 2 })
    expect(quietSummaryDue(null, false)).toEqual({ send: false, count: 0 })
    expect(quietSummaryDue({ count: 0, since: T0 }, false)).toEqual({ send: false, count: 0 })
  })
})

describe('a shared device', () => {
  it('offers capture to an account and a guest, and to nobody in a kiosk', () => {
    expect(captureControl('account')).toEqual({ shown: true, line: null })
    expect(captureControl('guest')).toEqual({
      shown: true,
      line: 'capture.device.guestWarning',
    })
    expect(captureControl('kiosk')).toEqual({
      shown: false,
      line: 'capture.device.kioskNoCapture',
    })
  })

  it('hides the address and the clipper install in a kiosk only', () => {
    expect(addressVisible('kiosk')).toEqual({ address: false, clipperInstall: false })
    expect(addressVisible('guest')).toEqual({ address: true, clipperInstall: true })
    expect(addressVisible('account')).toEqual({ address: true, clipperInstall: true })
  })

  it('counts the captures a sign-out removed and says nothing when there were none', () => {
    const cleared = [
      'reading.position',
      'capture.outbox.guest.web-1',
      'capture.outbox.row.web-2',
      'lh.clip.queue.v1',
    ]
    expect(guestCaptureCount(cleared)).toEqual({
      count: 2,
      line: 'capture.device.signOutCaptures',
    })
    expect(guestCaptureCount(['reading.position'])).toEqual({ count: 0, line: null })
  })

  it('states both rules on the screen a session starts from', () => {
    const notice = sharedDeviceNotice()
    expect(notice.template).toBe('capture.device.notice')
    expect(notice.lines).toEqual(['capture.device.noticeGuest', 'capture.device.noticeKiosk'])
  })
})
