export const ar: Record<string, string> = {
  'capture.storage.value':
    'المستخدم {used, number} {usedUnit} من {total, number} {totalUnit}',
  'capture.storage.unit.b': 'بايت',
  'capture.storage.unit.kb': 'ك.ب',
  'capture.storage.unit.mb': 'م.ب',
  'capture.storage.unit.gb': 'ج.ب',
  'capture.storage.unit.tb': 'ت.ب',
  'capture.storage.unknown': 'لا يعرض هذا المتصفح مقدار التخزين المستخدم.',
  'capture.storage.consequence':
    'تبقى اللقطات على هذا الجهاز حتى تُرسل. إن امتلأ، تُحفظ اللقطة الجديدة في هذه الصفحة فقط.',
  'capture.storage.warnConsequence':
    'التخزين ممتلئ بنسبة {percent}%. امسح الذاكرة المؤقتة للاستخدام دون اتصال الآن لتستمر اللقطات الجديدة في الحفظ.',
  'capture.storage.clear': 'مسح الذاكرة المؤقتة دون اتصال',
  'capture.storage.openShare': 'افتح عناصر التحكم في الذاكرة المؤقتة دون اتصال',
  'capture.storage.freed': 'تم المسح. تحرّر {size}.',
  'capture.storage.clearedNoChange': 'تم المسح. لم يُبلغ المتصفح بعد عن مساحة محرَّرة.',
  'capture.storage.clearUnavailable': 'لا توجد ذاكرة مؤقتة دون اتصال لمسحها على هذا الجهاز.',
  'capture.diagnostics.outboxSize': 'صندوق الإرسال: {size} محفوظة على هذا الجهاز.',
  'capture.diagnostics.handoffSize': 'تسليم المشاركة: {size} محفوظة على هذا الجهاز.',
  // S22: سطر ملخص إعادة الاتصال لتصريف صندوق الإرسال (كان نصًا مباشرًا في reconcile.ts).
  'capture.storage.reconnect.summary':
    '{sent, plural, zero {لم يُرسَل شيء} one {أُرسَل عنصر واحد} two {أُرسَل عنصران} few {أُرسِلت # عناصر} many {أُرسِل # عنصرًا} other {أُرسِل # عنصر}}، {waiting, plural, zero {لا شيء ينتظر} one {عنصر واحد ينتظر} two {عنصران ينتظران} few {# عناصر تنتظر} many {# عنصرًا ينتظر} other {# عنصر ينتظر}}، {failed, plural, zero {لا فشل} one {فشل عنصر واحد} two {فشل عنصران} few {فشلت # عناصر} many {فشل # عنصرًا} other {فشل # عنصر}}، {merged, plural, zero {لا دمج} one {دُمج عنصر واحد} two {دُمج عنصران} few {دُمجت # عناصر} many {دُمج # عنصرًا} other {دُمج # عنصر}}',
  'capture.storage.reconnect.summaryReason':
    '{sent, plural, zero {لم يُرسَل شيء} one {أُرسَل عنصر واحد} two {أُرسَل عنصران} few {أُرسِلت # عناصر} many {أُرسِل # عنصرًا} other {أُرسِل # عنصر}}، {waiting, plural, zero {لا شيء ينتظر} one {عنصر واحد ينتظر} two {عنصران ينتظران} few {# عناصر تنتظر} many {# عنصرًا ينتظر} other {# عنصر ينتظر}}، {failed, plural, zero {لا فشل} one {فشل عنصر واحد ({reason})} two {فشل عنصران ({reason})} few {فشلت # عناصر ({reason})} many {فشل # عنصرًا ({reason})} other {فشل # عنصر ({reason})}}، {merged, plural, zero {لا دمج} one {دُمج عنصر واحد} two {دُمج عنصران} few {دُمجت # عناصر} many {دُمج # عنصرًا} other {دُمج # عنصر}}',
  'capture.storage.reconnect.reason.tooLarge': 'كبير جدًا',
  'capture.storage.reconnect.reason.rejected': 'مرفوض',
}
