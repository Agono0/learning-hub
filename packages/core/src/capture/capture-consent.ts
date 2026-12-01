/**
 * Consent for the microphone, the camera and the clipboard (spec 17.06, CAP-008).
 *
 * The prompt names the feature and what is recorded. A denial disables only that capture kind and
 * shows how to re-enable it. The clipboard is read only on an explicit paste. A permission revoked in
 * system settings is noticed on the next use, and nothing records before the person presses record.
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
