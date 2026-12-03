/**
 * Message keys owned by lane 7d for highlight resurfacing (spec 18.68 HLX-001 to HLX-004).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l7d.resurface.explain': 'Shown because you have not seen it for {days} days',
  'l7d.resurface.explainOne': 'Shown because you have not seen it for a day',
  'l7d.resurface.explainToday': 'Shown because you saw it earlier today',
  'l7d.resurface.explainNew': 'Shown because you have not read it again yet',
  'l7d.resurface.empty': 'Nothing to revisit today',
  'l7d.resurface.openLibrary': 'Open the library',
  'l7d.resurface.kept': 'Kept',
  'l7d.resurface.discarded': 'Discarded, undo available',
  'l7d.resurface.suggestLabel': 'Suggested by simple rules, not by AI',
  'l7d.resurface.suggestCount': '{n} suggested',
  'l7d.resurface.clozeCount': '{n} cards made, {m} dropped because the answer was not in the text',
}

export const ar: Record<string, string> = {
  'l7d.resurface.explain': 'يظهر لأنك لم تره منذ {days} يومًا',
  'l7d.resurface.explainOne': 'يظهر لأنك لم تره منذ يوم',
  'l7d.resurface.explainToday': 'يظهر لأنك رأيته في وقت سابق اليوم',
  'l7d.resurface.explainNew': 'يظهر لأنك لم تعد قراءته بعد',
  'l7d.resurface.empty': 'لا شيء لتعود إليه اليوم',
  'l7d.resurface.openLibrary': 'افتح المكتبة',
  'l7d.resurface.kept': 'محفوظ',
  'l7d.resurface.discarded': 'تم الاستبعاد، يمكنك التراجع',
  'l7d.resurface.suggestLabel': 'مقترح بقواعد بسيطة، لا بالذكاء الاصطناعي',
  'l7d.resurface.suggestCount': '{n} مقترحًا',
  'l7d.resurface.clozeCount': '{n} بطاقة جاهزة، و{m} مستبعدة لأن الإجابة لم تكن في النص',
}
