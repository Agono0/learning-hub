/**
 * Message keys for invoices settled by hand (spec 15.64, MKP-001 to MKP-003): the panel on the
 * billing screen. Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'billing.settle.title': 'Settled by hand',
  'billing.settle.body':
    'Mark an invoice as paid when the money reached you outside the provider, for example by bank transfer or in cash.',
  'billing.settle.effect':
    'This ends overdue counting from the day you give. It tells no provider, changes no document, touches no plan and does not take back an overdue notice already sent.',
  'billing.settle.none': 'No unpaid invoice on this page to mark.',
  'billing.settle.invoice': 'Invoice',
  'billing.settle.method': 'How it was paid',
  'billing.settle.method.bank-transfer': 'Bank transfer',
  'billing.settle.method.cash': 'Cash',
  'billing.settle.method.cheque': 'Cheque',
  'billing.settle.method.other': 'Other',
  'billing.settle.date': 'Day the money arrived',
  'billing.settle.note': 'Reference (optional)',
  'billing.settle.confirm': 'I am the owner and the money for this invoice has arrived.',
  'billing.settle.mark': 'Mark as settled',
  'billing.settle.need.invoice': 'Choose an invoice first.',
  'billing.settle.need.date': 'Give a day that is not in the future.',
  'billing.settle.need.confirm': 'Tick the box to confirm.',
  'billing.settle.need.reason': 'Say why the mark is being removed.',
  'billing.settle.marked': 'Marked as settled by hand.',
  'billing.settle.settled': 'Marked settled by hand',
  'billing.settle.on': 'settled on {date}',
  'billing.settle.undo': 'Remove the mark',
  'billing.settle.reason': 'Why is the mark being removed?',
  'billing.settle.reason.hint': 'Kept on the record. The first mark stays too.',
  'billing.settle.confirmUndo': 'I am the owner and I want to remove this mark.',
  'billing.settle.undoGo': 'Remove mark',
  'billing.settle.reversed': 'The mark was removed. Both events stay on the record.',
  'billing.settle.badge': 'Settled by hand, {date}',
}
