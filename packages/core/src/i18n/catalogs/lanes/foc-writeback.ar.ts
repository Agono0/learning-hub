/**
 * The Arabic half of the write-back lane. Each line is a sentence of its own in Arabic, not a word
 * for word copy of the English.
 */
export const ar: Record<string, string> = {
  'focWriteBack.planned': 'المخطط {n} د',
  'focWriteBack.done': 'أُنجز {n} د',
  'focWriteBack.partial': 'قيد التنفيذ، {n} د حتى الآن',
  'focWriteBack.pending':
    'لم يُحفظ وقت الجلسة على هذه الفترة بعد. ستُعاد المحاولة عند فتح هذه الصفحة مرة أخرى.',
  'focWriteBack.unassigned': '{n} د خارج أي فترة',
}
