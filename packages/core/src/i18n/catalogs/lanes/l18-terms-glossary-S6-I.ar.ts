/**
 * Arabic for the glossary keys section 6 slice I adds. Every key in `l18-terms-glossary-S6-I.en.ts`
 * appears here with the same placeholders, so the parity check finds one set of keys and not two.
 */
export const ar: Record<string, string> = {
  'terms.tabs.label': 'عرض المفردات',
  'terms.tab.terms': 'المصطلحات',
  'terms.tab.course': 'قاموس المقرر',
  'terms.tab.lookup': 'ابحث عن كلمة',
  'terms.card.make': 'أنشئ بطاقة',
  'terms.card.made':
    '{count, plural, zero {لم تُضف أي بطاقة إلى {deck}.} one {أُضيفت بطاقة واحدة إلى {deck}.} two {أُضيفت بطاقتان إلى {deck}.} few {أُضيفت # بطاقات إلى {deck}.} many {أُضيفت # بطاقة إلى {deck}.} other {أُضيفت # بطاقة إلى {deck}.}}',
  'terms.card.exists': 'لهذا المصطلح بطاقة بالفعل، فلم يُضف شيء مرتين.',
  'terms.card.refused': 'المصطلح بلا تعريف لا يصير بطاقة. أضف تعريفًا أولًا.',
  'terms.card.error': 'تعذّر إنشاء البطاقة.',
  'terms.csv.export': 'صدّر CSV',
  'terms.csv.import': 'استورد CSV',
  'terms.csv.import.hint':
    'ملف CSV عموده الأول المصطلح. يُتخطّى سطر العناوين، ويُذكر السطر الذي لا مصطلح فيه برقمه.',
  'terms.csv.imported': 'المُضاف: {added, plural, zero {لا سطر} one {سطر واحد} two {سطران} few {# أسطر} many {# سطرًا} other {# سطر}}، والموجود: {existing, plural, zero {لا سطر} one {سطر واحد} two {سطران} few {# أسطر} many {# سطرًا} other {# سطر}}، وتعذّرت قراءة {errors, plural, zero {لا سطر} one {سطر واحد} two {سطران} few {# أسطر} many {# سطرًا} other {# سطر}}.',
  'terms.course.pick': 'المقرر',
  'terms.course.empty': 'لا مصطلح يذكر هذا المقرر بعد',
  'terms.course.empty.hint': 'قاموس المقرر يجمع مصطلحات كل مستند مرتبط بالمقرر.',
  'terms.course.conflict': 'تعريفان',
  'terms.course.sources': 'المصادر',
  'terms.course.count':
    '{count, plural, zero {لا مداخل} one {مدخل واحد} two {مدخلان} few {# مداخل} many {# مدخلًا} other {# مدخل}}، منها {conflicts} بأكثر من تعريف',
  'terms.lookup.title': 'ابحث عن كلمة',
  'terms.lookup.placeholder': 'كلمة من قاموسك',
  'terms.lookup.action': 'ابحث',
  'terms.lookup.fallback': 'لا يوجد للمنصة قاموس بهذه اللغة بعد، فليس هنا ما يُبحث فيه.',
  'terms.lookup.none': 'لا مصطلح في هذا القاموس يطابق هذه الكلمة.',
  'terms.lookup.found': 'من قاموسك',
}
