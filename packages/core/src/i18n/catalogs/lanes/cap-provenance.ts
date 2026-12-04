/**
 * Message keys owned by lane cap-provenance (CAP-35, where a capture came from). Add this lane's keys
 * here, in both locales, and nowhere else. The unknown app words are `capture.provenance.unknownApp`,
 * owned by lane a16-capture-routing, and are not repeated.
 */
export const en: Record<string, string> = {
  'capture.provenance.label': 'Where this came from',
  'capture.provenance.sharedFrom': 'Shared from',
  'capture.provenance.sharedFromUnknown': 'Shared from an unknown app',
  'capture.provenance.mailFrom': 'Mailed from',
}
