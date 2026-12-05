/**
 * Chrome for `/tasks/finish-day`, Arabic. MSA, short and plain, unreviewed by a native reader.
 *
 * The two outcome sentences select on their count: «مهمة واحدة»، «مهمتان»، «# مهام»، «# مهمة».
 * `other` carries no tanwin, so 100 reads «100 مهمة».
 */
export const ar: Record<string, string> = {
  'dayclose.title': 'إنهاء اليوم',
  'dayclose.subtitle': 'أغلق يومك، وأرشف ما اكتمل، وجهّز الغد',
  'dayclose.closed':
    '{count, plural, zero {أُغلق اليوم دون مهام، والوقت المسجّل {tracked}} one {أُغلق اليوم، وأُنجزت مهمة واحدة، والوقت المسجّل {tracked}} two {أُغلق اليوم، وأُنجزت مهمتان، والوقت المسجّل {tracked}} few {أُغلق اليوم، وأُنجزت # مهام، والوقت المسجّل {tracked}} many {أُغلق اليوم، وأُنجزت # مهمة، والوقت المسجّل {tracked}} other {أُغلق اليوم، وأُنجزت # مهمة، والوقت المسجّل {tracked}}}',
  'dayclose.archive':
    '{count, plural, zero {لم تنقل الأرشفة التلقائية أي مهمة إلى الأرشيف، ورقّت {promoted}. تبقى القوائم صادقة دون جهد منك.} one {نقلت الأرشفة التلقائية مهمة واحدة إلى الأرشيف ورقّت {promoted}. تبقى القوائم صادقة دون جهد منك.} two {نقلت الأرشفة التلقائية مهمتين إلى الأرشيف ورقّت {promoted}. تبقى القوائم صادقة دون جهد منك.} few {نقلت الأرشفة التلقائية # مهام إلى الأرشيف ورقّت {promoted}. تبقى القوائم صادقة دون جهد منك.} many {نقلت الأرشفة التلقائية # مهمة إلى الأرشيف ورقّت {promoted}. تبقى القوائم صادقة دون جهد منك.} other {نقلت الأرشفة التلقائية # مهمة إلى الأرشيف ورقّت {promoted}. تبقى القوائم صادقة دون جهد منك.}}',
  'dayclose.closeTheDay': 'إغلاق اليوم',
  'dayclose.closeDate': 'إغلاق {date}',
  'dayclose.back': 'العودة إلى المهام',
  'dayclose.loadWhat': 'مهام اليوم',
  'dayclose.stillOpenTitle': 'اليوم ما زال مفتوحًا',
  'dayclose.stillOpenBody':
    'يجمع الملخص ما أكملته وما سجّلته، ويفرز مسار الأرشفة التلقائية المهام المكتملة، ويُخطّط الغد أدناه.',
  'dayclose.completedToday': 'ما اكتمل اليوم',
  'dayclose.completedNone': 'لم يكتمل شيء اليوم — وهذه معلومة صادقة أيضًا، لا فشل.',
  'dayclose.stillOpenSection': 'ما زال مفتوحًا اليوم',
  'dayclose.clear': 'اليوم خالٍ تمامًا.',
  'dayclose.tomorrow': '→ غدًا',
  'dayclose.planTomorrow': 'تخطيط الغد',
}
