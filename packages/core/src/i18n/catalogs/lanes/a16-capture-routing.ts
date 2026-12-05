/**
 * Message keys owned by lane A16: routing, privacy and abuse (spec 17.06, CAP-001..CAP-012). Both
 * locales live here and nowhere else; keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.provenance.unknownApp': 'unknown app',
  'capture.privacy.notSaved': 'Not saved. That capture could not be sent and was removed.',
  'capture.privacy.queueFull': 'The queue is full. That capture was not stored.',
  'capture.device.guestWarning': 'Items captured as a guest are removed when you sign out.',
  'capture.device.notice': 'This is a shared device.',
  'capture.device.noticeGuest': 'A guest can capture, and the items leave when the session ends.',
  'capture.device.noticeKiosk':
    'A kiosk session cannot install the clipper or use a capture address.',
  'capture.consent.microphone': 'The microphone records a voice note you start yourself.',
  'capture.consent.camera': 'The camera takes the page you frame for a scan.',
  'capture.consent.clipboard': 'The clipboard is read only when you paste.',
  'capture.consent.reEnable.microphone': 'Turn the microphone back on in your device settings.',
  'capture.consent.reEnable.camera': 'Turn the camera back on in your device settings.',
  'capture.consent.reEnable.clipboard': 'Turn clipboard access back on in your device settings.',
  'capture.abuse.reported': 'Repeated failed capture attempts were reported on this account.',
  'capture.policy.tooLarge': 'That file is larger than the {cap} limit for this kind.',
}
