/**
 * Consent for the microphone, the camera and the clipboard (spec 17.06, CAP-008).
 *
 * The prompt names the feature and what is recorded. A denial disables only that capture kind and
 * shows how to re-enable it. The clipboard is read only on an explicit paste. A permission revoked in
 * system settings is noticed on the next use, and nothing records before the person presses record.
 *
 * `consentGate` is the wired half (CAP-23): the answer a device remembered turns one press into
 * "ask", "start", "declined" or "reEnable", so the microphone and the camera each ask once per
 * device and a decline or a revocation has a way back instead of a silent no-op.
 */

export type CapturePermission = 'microphone' | 'camera' | 'clipboard'

/** The prompt text names the feature and what it records (rule 1). */
export function consentPrompt(feature: CapturePermission): { template: string; records: string } {
  if (feature === 'microphone') {
    return { template: 'capture.consent.microphone', records: 'a voice note you start yourself' }
  }
  if (feature === 'camera') {
    return { template: 'capture.consent.camera', records: 'the page you frame for a scan' }
  }
  return { template: 'capture.consent.clipboard', records: 'the text you paste' }
}

/** A denial disables one kind and leaves the rest alone, with a way back (rule 2). */
export function afterDenial(
  feature: CapturePermission,
  enabled: CapturePermission[],
): { disabled: CapturePermission[]; enabled: CapturePermission[]; reEnable: string } {
  return {
    disabled: [feature],
    enabled: enabled.filter((item) => item !== feature),
    reEnable: `capture.consent.reEnable.${feature}`,
  }
}

/** The clipboard is read on an explicit paste only (rule 3). */
export function clipboardRead(explicitPaste: boolean): { read: boolean; background: false } {
  return { read: explicitPaste, background: false }
}

/** A revoked permission is noticed on the next use (rule 4). */
export function revokedOnUse(
  granted: boolean,
  lastKnownGranted: boolean,
): { revoked: boolean; updateState: boolean } {
  return { revoked: lastKnownGranted && !granted, updateState: granted !== lastKnownGranted }
}

/** Nothing records before the press (rule 5). */
export function recordingAllowed(pressed: boolean): boolean {
  return pressed
}

/* ------------------------------------------------------------------ */
/* The remembered answer, so the question is asked once per device.    */
/* ------------------------------------------------------------------ */

/** The three capture kinds, in the order a settings row lists them. */
export const CONSENT_FEATURES: readonly CapturePermission[] = ['microphone', 'camera', 'clipboard']

/**
 * What the device remembered about one kind's question.
 *
 * `declined` is our own question answered "not now": the kind stays off until the person turns it
 * back on here. `blocked` is the browser's own refusal (or a permission revoked in the browser's
 * settings afterwards): the way back is the device settings, not this screen. Keeping them apart is
 * what stops a "not now" from telling someone to go hunting in a settings page that never changed.
 */
export type ConsentRecord = 'granted' | 'declined' | 'blocked'

/** The record an answer writes. `allowed` is the only one that lets a press record. */
export function consentRecordFor(answer: 'allowed' | 'declined' | 'refused'): ConsentRecord {
  if (answer === 'allowed') return 'granted'
  if (answer === 'refused') return 'blocked'
  return 'declined'
}

export interface ConsentGate {
  /** What this press does: ask the question, start, or show the way back instead of starting. */
  action: 'ask' | 'start' | 'declined' | 'reEnable'
  /** True when the kind's own control is off until the person turns it back on. */
  disabled: boolean
  /** The sentence to show, or null when the press can go ahead without one. */
  line: string | null
}

/**
 * What a press does, from the answer the device remembered (rules 1, 2 and 4 wired).
 *
 * No answer yet asks the question once. A granted answer starts without asking again, which is the
 * "once per device" half of rule 1. A declined answer leaves that one kind disabled and names the
 * way back on this screen. A blocked answer says where the permission is actually turned back on.
 * Nothing here records anything: the caller only ever gets an action.
 */
export function consentGate(feature: CapturePermission, record: ConsentRecord | null): ConsentGate {
  if (record === 'granted') return { action: 'start', disabled: false, line: null }
  if (record === 'declined')
    return { action: 'declined', disabled: true, line: `capture.consent.declined.${feature}` }
  if (record === 'blocked')
    return { action: 'reEnable', disabled: true, line: `capture.consent.reEnable.${feature}` }
  return { action: 'ask', disabled: false, line: consentPrompt(feature).template }
}
