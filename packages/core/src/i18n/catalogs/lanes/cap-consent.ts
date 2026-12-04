/**
 * Message keys owned by lane cap-consent (section 4, CAP-23, CAP-24, CAP-34): the consent question
 * for the microphone and the camera, the shared-device notice and the sign-out line that says how
 * many captures left with the session. Arabic twin: ./cap-consent.ar.ts.
 *
 * The rule sentences themselves already live in lane A16 (`capture.consent.microphone`,
 * `capture.device.notice` and friends). Only the words these three surfaces add are here.
 */
export const en: Record<string, string> = {
  'capture.consent.title': 'One question before this starts',
  'capture.consent.allow': 'Allow',
  'capture.consent.notNow': 'Not now',
  'capture.consent.askAgain': 'Turn it back on',
  'capture.consent.declined.microphone': 'The microphone stays off until you turn it back on.',
  'capture.consent.declined.camera': 'The camera stays off until you turn it back on.',
  'capture.consent.declined.clipboard': 'The clipboard stays unread until you turn it back on.',
  'capture.device.kioskNoCapture': 'A kiosk session does not capture. Sign in to capture here.',
  'capture.device.kioskNoAddress':
    'A kiosk session has no capture address. Sign in to see it and to install the clipper.',
  'capture.device.signOutCaptures':
    '{count, plural, one {# capture left the device} other {# captures left the device}}',
}
