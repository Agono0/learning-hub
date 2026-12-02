/**
 * Message keys owned by lane 7f for the observed reading defects (spec 18.77 HLQ-001 to HLQ-003).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l7f.reading.finished': 'You finished this source',
  'l7f.reading.empty': 'Nothing to read',
  'l7f.extract.found': 'Found {found} of {seen} sentences',
  'l7f.extract.none': 'No sentence scored. The picker looks for definitions, causes and numbers.',
  'l7f.resurface.repaired': '{n} review dates could not be read and were treated as never reviewed',
}

export const ar: Record<string, string> = {
  'l7f.reading.finished': 'أنهيت هذا المصدر',
  'l7f.reading.empty': 'لا شيء للقراءة',
  'l7f.extract.found': 'وُجد {found} من {seen} جملة',
  'l7f.extract.none': 'لم تحصل أي جملة على نقاط. يبحث المنتقي عن التعريفات والأسباب والأرقام.',
  'l7f.resurface.repaired': '{n} من تواريخ المراجعة لم يمكن قراءتها وعُوملت كأنها لم تُراجع',
}
