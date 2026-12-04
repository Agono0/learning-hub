/**
 * Message keys owned by lane A16 for the Scanning section of Settings → Capture and the scan
 * defaults (spec 17.07 CST-006, CAP-17). Add this lane's keys here, in both locales, and nowhere
 * else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.scan.settings.title': 'Scanning',
  'capture.scan.settings.order': 'Language order',
  'capture.scan.settings.orderHint':
    'The first language is tried first. Mixed detection follows the last one.',
  'capture.scan.settings.orderValue': '{order}, then mixed detection',
  'capture.scan.settings.orderNone': 'Mixed detection',
  'capture.scan.settings.empty': 'No language chosen. Scans use mixed detection.',
  'capture.scan.settings.add': 'Add a language',
  'capture.scan.settings.addAction': 'Add',
  'capture.scan.settings.remove': 'Remove {language}',
  'capture.scan.settings.earlier': 'Move {language} earlier',
  'capture.scan.settings.later': 'Move {language} later',
  'capture.scan.settings.handwriting': 'Handwriting by default',
  'capture.scan.settings.handwritingOn': 'On',
  'capture.scan.settings.handwritingOff': 'Off',
  'capture.scan.settings.keepImage': 'Keep the image',
  'capture.scan.settings.keepValueOn': 'The image is kept',
  'capture.scan.settings.keepValueOff': 'The image is not kept',
  'capture.scan.settings.keepLocked': 'The image is always kept for handwriting.',
  'capture.scan.settings.packValue': '{language}: not installed, {size}',
  'capture.scan.settings.newScansOnly':
    'A change applies to the next scan. A scan already started keeps its own settings.',
  'capture.scan.registry.languages.label': 'Scan language order',
  'capture.scan.registry.languages.description':
    'Languages a scan tries first, in order. Mixed detection follows.',
  'capture.scan.registry.handwriting.label': 'Scan handwriting by default',
  'capture.scan.registry.handwriting.description':
    'Starts new scans in handwriting mode. Handwriting is read less accurately than printed text.',
  'capture.scan.registry.keepImage.label': 'Keep the scanned image',
  'capture.scan.registry.keepImage.description':
    'Keeps the photo with its text. It is always kept for handwriting.',
}
