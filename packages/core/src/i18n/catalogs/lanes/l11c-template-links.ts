/**
 * Message keys owned by lane 11c for links that leave a template (spec 49, VTB-360). Kept in their
 * own lane file so the template builder lane file is not edited in parallel.
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l11c.link.confirm': 'This opens an external page. Allow it once on this device?',
  'l11c.link.text': 'Link text',
  'l11c.link.address': 'Address',
  'l11c.link.mismatch':
    'The text names a different site than this address. Check the address before you open it.',
  'l11c.link.refused.invalid': 'The address is not a readable web address.',
  'l11c.link.refused.notHttps': 'Only secure https addresses can be opened.',
  'l11c.link.refused.queryTooLong': 'The address has a query part that is too long to open.',
}
