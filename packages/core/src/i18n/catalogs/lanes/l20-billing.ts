/**
 * Message keys owned by the billing screen and its settings section (spec 15, BIL-001, BIL-003,
 * IVL-001, YBS-001). Add this lane's keys here, in both locales, and nowhere else. Keys must be
 * unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'billing.title': 'Billing',
  'billing.subtitle': 'What this workspace is billed, and every invoice recorded against it.',
  'billing.loading': 'Loading the billing records…',
  'billing.error': 'The billing records could not be loaded.',
  'billing.retry': 'Try again',
  'billing.owner-only': 'The billing screen is for the workspace owner and the billing contacts.',
  'billing.owner-only.names': 'Ask {owners} to open billing for you.',
  'billing.owner-only.hint':
    'The workspace owner can open this screen, and can give you access from the member list.',
  'billing.owner-only.members': 'See the workspace members',
  'billing.record-only':
    'These are records. Nothing on this screen charges a card, starts a payment or stores card details.',
  'billing.currency': 'Billing currency',
  'billing.timezone': 'Billing timezone',
  'billing.plan': 'Plan',
  'billing.plan.free': 'Free',
  'billing.plan.paid': 'Paid',
  'billing.seats': 'Seats',
  'billing.seats.value': '{used} of {limit}',
  'billing.seats.unlimited': '{used}, no limit on this plan',
  'billing.next-due': 'Next due',
  'billing.next-due.none': 'Nothing is due',
  'billing.year': 'Year',
  'billing.count.invoices':
    '{count, plural, zero {no invoices} one {# invoice} two {# invoices} few {# invoices} many {# invoices} other {# invoices}}',
  'billing.count.invoices.one': '1 invoice',
  'billing.count.invoices.zero': 'No invoices',
  'billing.count.due':
    '{count, plural, zero {none due} one {# due} two {# due} few {# due} many {# due} other {# due}}',
  'billing.count.overdue':
    '{count, plural, zero {none overdue} one {# overdue} two {# overdue} few {# overdue} many {# overdue} other {# overdue}}',
  'billing.empty': 'No invoice has been recorded yet',
  'billing.empty.hint':
    'When an invoice is recorded for this workspace it appears here with its lines.',
  'billing.filtered-empty': 'No invoice matches these filters',
  'billing.filtered-empty.hint':
    'Clear the search or the status filter to see every invoice again.',
  'billing.clear-filters': 'Clear filters',
  'billing.search': 'Search invoices',
  'billing.search.placeholder': 'An invoice number or a buyer reference',
  'billing.filter.status': 'Status',
  'billing.filter.all-statuses': 'Every status',
  'billing.col.number': 'Number',
  'billing.col.issued': 'Issued',
  'billing.col.status': 'Status',
  'billing.col.amount': 'Amount',
  'billing.col.due': 'Due',
  'billing.status.draft': 'Draft',
  'billing.status.open': 'Open',
  'billing.status.paid': 'Paid',
  'billing.status.void': 'Void',
  'billing.status.corrected': 'Corrected',
  'billing.status.past-due': 'Past due',
  'billing.payment.paid': 'Paid',
  'billing.payment.due': 'Due',
  'billing.payment.overdue':
    'Overdue by {days, plural, zero {no days} one {# day} two {# days} few {# days} many {# days} other {# days}}',
  'billing.totals': 'This year',
  'billing.totals.net': 'Net',
  'billing.totals.tax': 'Tax',
  'billing.totals.gross': 'Gross',
  'billing.totals.none': 'No invoice was recorded in this year.',
  'billing.corrections': 'Corrections and disputes',
  'billing.settings.title': 'Billing settings',
  'billing.settings.subtitle':
    'The currency and the timezone every invoice and usage window is counted in.',
  'billing.settings.loading': 'Loading the billing settings…',
  'billing.settings.error': 'The billing settings could not be loaded.',
  'billing.settings.currency.locked':
    'An invoice already exists, so the currency changes through support: a converted total is not the same total.',
  'billing.settings.currency.hint': 'Three-letter code, set before the first invoice.',
  'billing.settings.timezone.hint':
    'Future usage windows are counted in this timezone; past usage never moves.',
  'billing.settings.save': 'Save',
  'billing.settings.saved': 'Saved.',
  'billing.settings.invalid':
    'That value was refused. A currency is a three-letter code; a timezone is a named zone like Africa/Cairo.',
  'billing.settings.open': 'Open the billing screen',
  'billing.settings.failed': 'The change could not be saved. Try again in a moment.',
  'billing.settings.workspace.missing':
    'Open a page first. Billing settings belong to a workspace.',
  'billing.records.title': 'Billing records',
  'billing.records.subtitle':
    'Invoice numbering, the seller block, retention, the invoice mail and the archive, read from the rules that own them.',
  'billing.records.loading': 'Loading the billing records…',
  'billing.records.error': 'The billing records could not be loaded.',
  'billing.records.refused': 'That was refused.',
  'billing.records.issued': 'Recorded invoice {number}.',
  'billing.records.voided': 'The invoice was voided.',
  'billing.records.void.reason': 'Voided from the billing screen.',
  'billing.records.void.action': 'Void',
  'billing.records.next': 'Next number {number}',
  'billing.records.buyer.one': 'Billing goes to {primary}',
  'billing.records.buyer.two': 'Billing goes to {primary} and {second}.',
  'billing.records.refusal.void-owner': 'Only the owner can void an invoice.',
  'billing.records.refusal.void-reauthenticate': 'Sign in again to confirm a billing change.',
  'billing.records.refusal.void-already': 'This invoice is already void.',
  'billing.records.refusal.void-paid':
    'A paid or settled invoice cannot be voided; request a refund instead.',
  'billing.records.refusal.void-in-flight':
    'A payment attempt is in flight; wait for it to settle, then void.',
  'billing.records.refusal.void-refund-open':
    'Refund request {id} is open on this invoice; withdraw one of the two before voiding.',
  'billing.records.refusal.void-reason': 'A void needs a recorded reason.',
  'billing.records.refusal.correction-reason': 'A correction needs a stated reason: {reasons}.',
  'billing.records.refusal.correction-not-issued':
    'A correction is issued against an issued invoice. A draft is corrected before it is issued.',
  'billing.records.refusal.correction-position':
    'State the corrected position in words as well as figures.',
  'billing.records.refusal.currency-owner': 'Only the owner changes the billing currency.',
  'billing.records.refusal.currency-same': 'That is already the billing currency.',
  'billing.records.refusal.currency-unsupported':
    'The provider does not bill this plan in {currency}.',
  'billing.records.refusal.currency-no-price':
    'The price book has no price for this plan in that currency.',
  'billing.records.refusal.currency-window':
    'A currency change is allowed once every {months} months; the next is available on {from}.',
  'billing.records.refusal.plan-owner-already':
    'The owner already changes the plan; the ask is for members who cannot.',
  'billing.records.refusal.plan-limit': 'The ask names the limit that blocked you.',
  'billing.records.refusal.plan-why': 'Add one line on why you need it.',
  'billing.records.refusal.plan-target': 'Name the plan that would lift the limit.',
  'billing.records.refusal.plan-price':
    'The ask states the price difference from the current price book.',
  'billing.records.refusal.plan-approve-owner': 'Only the owner approves a plan change.',
  'billing.records.refusal.ledger-role':
    'The charges ledger needs the billing role; a member cannot export it.',
  'billing.records.refusal.seller':
    'The seller block is missing {fields}. The invoice refuses rather than printing an invalid document.',
  'billing.records.refusal.reference-too-long': 'A reference is at most {max} characters.',
  'billing.records.refusal.reference-characters':
    'A reference may use letters, digits, spaces and ordinary punctuation only.',
  'billing.records.refusal.reference-who': 'The billing contact or an owner sets the reference.',
  'billing.records.refusal.reference-set': 'That reference is already set.',
  'billing.records.refusal.language-shipped': 'An invoice language must be one the app ships.',
  'billing.records.refusal.language-owner': 'Only the owner picks the invoice language.',
  'billing.records.refusal.line-description': 'Every line needs a description.',
  'billing.records.refusal.line-amount': 'The line "{description}" needs a positive whole amount.',
  'billing.records.refusal.no-lines': 'An invoice needs at least one line.',
  'billing.records.refusal.numbering': 'The record could not be numbered: {detail}.',
  'billing.records.refusal.recipient-owner': 'Only the owner edits the invoice recipient list.',
  'billing.records.refusal.recipient-reauth':
    'Changing who receives invoices needs a fresh sign-in.',
  'billing.records.refusal.recipient-format': 'That does not look like an email address.',
  'billing.records.refusal.recipient-duplicate': 'That address is already on the list.',
  'billing.records.refusal.recipient-limit': 'The list holds at most {max} addresses.',
  'billing.records.refusal.recipient-missing': 'That address is not on the list.',
  'billing.records.refusal.recipient-token': 'The confirmation link does not match.',
  'billing.records.refusal.exemption-owner': 'Only the owner files a tax-exemption claim.',
  'billing.records.refusal.exemption-kind': 'State the exemption kind.',
  'billing.records.refusal.exemption-authority': "State the issuing authority's identifier.",
  'billing.records.refusal.exemption-evidence':
    'Attach the evidence reference; a claim without evidence cannot be verified.',
  'billing.records.refusal.exemption-pending': 'Only a pending claim can be verified or rejected.',
  'billing.records.refusal.charge-team': 'Only the team can issue a one-off charge.',
  'billing.records.refusal.charge-description': 'A one-off charge needs a description.',
  'billing.records.refusal.charge-amount': 'The amount must be a positive whole amount.',
  'billing.records.refusal.charge-reason': 'A one-off charge needs a recorded reason.',
  'billing.records.refusal.charge-placement':
    'Choose whether it is its own invoice or a line on the next recurring invoice.',
  'billing.records.refusal.contact-owner': 'Only the workspace owner can change who is billed to.',
  'billing.records.refusal.contact-unverified':
    'The address {email} is not verified, so notices to it would bounce.',
  'billing.records.refusal.contact-duplicate': 'The second contact is the same person.',
  'billing.records.refusal.contact-paused': '{email} is not verified, so notices are paused.',
  'billing.records.refusal.tax-id-shape': 'A {country} tax identifier is {shape}.',
  'billing.records.tax-id.unchecked':
    'This country’s tax identifier format is not checked; the identifier is shown as given.',
  'billing.records.tax-id.as-given': 'The tax identifier is shown on the invoice as given.',
  'billing.records.refusal.summary-allowed': 'Billing documents are theirs to download.',
  'billing.records.refusal.summary-roles':
    'Billing documents are available to the owner and the billing contacts.',
  'billing.records.refusal.archive-roles':
    'Only the owner and the billing contact download the invoice archive.',
  'common.list.separator': ', ',
  'billing.records.seller.field.legalName': 'legal name',
  'billing.records.seller.field.address': 'address',
  'billing.records.seller.field.registration': 'registration number',
  'billing.records.seller.field.contact': 'contact',
  'billing.records.seller.ok': 'Seller block complete: {name}',
  'billing.records.seller.missing': 'Seller block incomplete: {fields}',
  'billing.records.currency.window':
    'The billing currency can be changed once every {months} months.',
  'billing.records.currency.window-next':
    'The billing currency was last changed on {on}; the next change is available on {from}.',
  'billing.records.planask.member': 'Your owner decides. You will see their answer here.',
  'billing.records.planask.owner':
    'The price shown is the current one and can change before you act.',
  'billing.records.mail': 'Invoice mail replies go to {address}.',
  'billing.records.issue.title': 'Record an invoice',
  'billing.records.issue.description': 'Line',
  'billing.records.issue.amount': 'Amount in {currency}',
  'billing.records.issue.taxRate': 'Tax rate the provider assessed, in percent',
  'billing.records.issue.exemption': 'Tax exemption',
  'billing.records.issue.reference': 'Buyer reference',
  'billing.records.issue.language': 'Document language',
  'billing.records.issue.confirm': 'This record is correct and may be numbered.',
  'billing.records.issue.submit': 'Record it',
  'billing.records.list.title': 'Recorded invoices',
  'billing.records.list.empty': 'No invoice is recorded yet.',
  'billing.records.method.none': 'No payment method on file.',
  'billing.records.method.stored': '{brand} ending {last4}, expires {expiry}',
  'billing.records.mail.to': 'Invoice mail replies go to:',
  'billing.records.mail.follows': 'Billing mail follows the invoice language ({language}).',
  'billing.records.mail.override':
    'Billing mail is written in {mail}, while invoices stay in {invoice}.',
  'billing.records.retention.no-jurisdiction':
    'No seller jurisdiction is configured for this workspace, so no keep-until date can be computed. Billing records are still outside the retention engine: nothing in this tree deletes one.',
  'billing.records.retention.legal':
    'Invoices, credit notes and charges outlive the workspace. The retention engine never selects them: only the legal period ends a billing record.',
  'billing.records.exemption.none': 'none claimed',
  'billing.records.exemption.pending': 'pending review',
  'billing.records.exemption.verified': 'verified',
  'billing.records.exemption.rejected': 'rejected',
  'billing.records.delivery': 'Mail: {state}',
  'billing.records.delivery.not-sent': 'The invoice has not been sent yet.',
  'billing.records.delivery.bounced': 'The invoice could not be delivered: {kind}.',
  'billing.records.delivery.complained':
    'The recipient marked this mail as spam; no further mail goes to that address until the billing contact changes.',
  'billing.records.delivery.complained-resend':
    'The recipient marked this mail as spam; change the billing contact instead of resending.',
  'billing.records.delivery.only-billing-contact': 'An invoice is sent to the billing contact.',
  'billing.records.delivery.state.sending': 'sending',
  'billing.records.delivery.state.sent': 'sent',
  'billing.records.delivery.state.delivered': 'delivered',
  'billing.records.delivery.state.bounced': 'bounced',
  'billing.records.delivery.state.complained': 'marked as spam',
  'billing.records.delivery.state.not-sent': 'not sent',
  'billing.records.state.paid': 'paid',
  'billing.records.state.hand-settled': 'settled by hand',
  'billing.records.state.unpaid': 'unpaid',
  'billing.records.state.void': 'void',
  'billing.records.archive.preset.this-year': 'this year',
  'billing.records.archive.preset.last-year': 'last year',
  'billing.records.archive.preset.this-quarter': 'this quarter',
  'billing.records.archive.preset.last-quarter': 'last quarter',
  'billing.records.archive.preset.all': 'all time',
  'stepup.unavailable':
    'Proving it is you is not available in this build yet, so nothing was recorded and no attempt was counted.',
}
