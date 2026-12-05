/**
 * Message keys owned by the billing integrity slice (S3, B1 and B3): the seller block on
 * `/settings/billing` and the step-up gate on the money marks. The `stepup.action.billing.*` keys
 * are here rather than in the security lane because they name billing actions and only this lane
 * adds them; the rest of the proof screen's copy (`stepup.field.*`, `stepup.method.*`,
 * `stepup.submit`, `stepup.error.*`) is read from `l5-security-vault`.
 *
 * Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'bil-integrity.seller.title': 'The seller block',
  'bil-integrity.seller.body':
    'These four values print in the seller block of every invoice: the legal name, the registered address, the registration or tax number and a contact line. An invoice cannot be numbered until all four are filled in.',
  'bil-integrity.seller.hint': 'Printed exactly as written, with no reformatting.',
  'bil-integrity.seller.legalName': 'Legal name',
  'bil-integrity.seller.address': 'Registered address',
  'bil-integrity.seller.registration': 'Registration or tax number',
  'bil-integrity.seller.contact': 'Contact line',
  'bil-integrity.seller.save': 'Save the seller block',
  'bil-integrity.seller.saved': 'The seller block was saved.',
  'bil-integrity.seller.error': 'The seller block could not be saved.',
  'bil-integrity.seller.missing': 'Numbering is refused until all four are present: {fields}',
  'bil-integrity.seller.ok': 'The seller block is complete: {name}',
  'bil-integrity.seller.future':
    'A correction applies to invoices issued from now on. An invoice already issued keeps what it was issued with.',
  'bil-integrity.settle.proof.title': 'Prove it is you before this is recorded',
  'bil-integrity.settle.proof.body':
    'Marking an invoice settled, or removing the mark, changes what the invoice says about money, so it needs a fresh proof for this action alone. A proof stands for five minutes.',
  'bil-integrity.settle.proof.needed': 'Nothing was recorded: this action needs a fresh proof.',
  'bil-integrity.settle.proof.session':
    'This device has no signed-in session, so a proof cannot be asked for here. Open this screen in the browser.',
  'stepup.action.billing.settle': 'Marking an invoice settled by hand',
  'stepup.action.billing.reverse': 'Removing a hand-settled mark',
  'stepup.action.billing.void': 'Voiding an invoice',
  'stepup.action.billing.correct': 'Correcting an invoice',
}
