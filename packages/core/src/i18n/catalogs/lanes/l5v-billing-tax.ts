/**
 * Message keys for the billing and tax panel: the tax identity and billing address, kept in the
 * vault and shown on the billing screen (spec 15.16 BCT-002). Add this lane's keys here, in both
 * locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'tax.title': 'Billing and tax',
  'tax.subtitle': 'The tax identifier and billing address that appear on this workspace invoices.',
  'tax.where.title': 'Kept in Secrets',
  'tax.where.body':
    'These fields identify your money and your tax identity, so they are sealed with the key that protects your secrets and never written to a database table. They are readable only while Secrets are unlocked, and only by you and a billing contact.',
  'tax.locked.body':
    'Secrets are locked, so there is nothing to show or change. Unlock them to see or edit the tax details.',
  'tax.locked.action': 'Open Secrets',
  'tax.none.body':
    'Secrets are not set up on this device yet. Set them up to add the tax details, and only you can open them.',
  'tax.none.action': 'Set up Secrets',
  'tax.field.country': 'Country',
  'tax.country.other': 'Another country (not checked)',
  'tax.field.taxId': 'Tax identifier',
  'tax.field.legalName': 'Legal name',
  'tax.field.line1': 'Address line 1',
  'tax.field.line2': 'Address line 2',
  'tax.field.city': 'City',
  'tax.field.region': 'Region',
  'tax.field.postalCode': 'Postal code',
  'tax.refused': 'That was not accepted: expected {expected}.',
  'tax.action': 'Save tax details',
  'tax.checked': 'Format checked',
  'tax.unchecked': 'Not checked',
  'tax.saved': 'Saved in Secrets.',
  'tax.expected.country': 'a country and at least an address',
  'tax.expected.locked': 'Secrets to be unlocked',
}
