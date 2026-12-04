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

export const ar: Record<string, string> = {
  'billing.settle.title': 'تمت التسوية يدوياً',
  'billing.settle.body':
    'علّم الفاتورة على أنها مدفوعة عندما يصلك المبلغ خارج مزوّد الدفع، مثل التحويل البنكي أو النقد.',
  'billing.settle.effect':
    'هذا يوقف احتساب التأخر من اليوم الذي تحدده. لا يُبلغ أي مزوّد، ولا يغيّر أي مستند، ولا يمسّ أي خطة، ولا يسحب إشعار تأخر أُرسل من قبل.',
  'billing.settle.none': 'لا توجد فاتورة غير مدفوعة في هذه الصفحة لتعليمها.',
  'billing.settle.invoice': 'الفاتورة',
  'billing.settle.method': 'طريقة الدفع',
  'billing.settle.method.bank-transfer': 'تحويل بنكي',
  'billing.settle.method.cash': 'نقداً',
  'billing.settle.method.cheque': 'شيك',
  'billing.settle.method.other': 'أخرى',
  'billing.settle.date': 'يوم وصول المبلغ',
  'billing.settle.note': 'مرجع (اختياري)',
  'billing.settle.confirm': 'أنا المالك وقد وصل مبلغ هذه الفاتورة.',
  'billing.settle.mark': 'علّم كمسوّاة',
  'billing.settle.need.invoice': 'اختر فاتورة أولاً.',
  'billing.settle.need.date': 'اكتب يوماً ليس في المستقبل.',
  'billing.settle.need.confirm': 'ضع علامة في المربع للتأكيد.',
  'billing.settle.need.reason': 'اكتب سبب إزالة العلامة.',
  'billing.settle.marked': 'عُلّمت الفاتورة كمسوّاة يدوياً.',
  'billing.settle.settled': 'فواتير عُلّمت كمسوّاة يدوياً',
  'billing.settle.on': 'سُوّيت في {date}',
  'billing.settle.undo': 'أزل العلامة',
  'billing.settle.reason': 'لماذا تُزال العلامة؟',
  'billing.settle.reason.hint': 'يبقى في السجل، وتبقى العلامة الأولى أيضاً.',
  'billing.settle.confirmUndo': 'أنا المالك وأريد إزالة هذه العلامة.',
  'billing.settle.undoGo': 'أزل العلامة',
  'billing.settle.reversed': 'أُزيلت العلامة. يبقى الحدثان في السجل.',
  'billing.settle.badge': 'تمت التسوية يدوياً، {date}',
}
