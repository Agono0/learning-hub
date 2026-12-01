/**
 * Message keys owned by the ambient focus and site blocking lane (specs 08 and 37), scene task strip
 * (AMB-040). Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across
 * the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'ambient.tasks.title': 'On the scene',
  'ambient.tasks.empty': 'No open tasks. Add the one thing you are here to finish.',
  'ambient.tasks.add': 'Add a task',
  'ambient.tasks.addPlaceholder': 'What are you finishing?',
  'ambient.tasks.addSubmit': 'Add',
  'ambient.tasks.cancel': 'Cancel',
  'ambient.tasks.complete': 'Mark {title} done',
  'ambient.tasks.setCurrent': 'Work on {title}',
  'ambient.tasks.current': 'Working on',
  'ambient.tasks.hidden': '{count} more waiting',
  'ambient.tasks.progress': '{done} done, {open} open',
  'ambient.tasks.error': 'Could not load your tasks. Your scene is unchanged.',
  'ambient.tasks.retry': 'Try again',
}

export const ar: Record<string, string> = {
  'ambient.tasks.title': 'على المشهد',
  'ambient.tasks.empty': 'لا توجد مهام مفتوحة. أضف الشيء الواحد الذي جئت لإنجازه.',
  'ambient.tasks.add': 'إضافة مهمة',
  'ambient.tasks.addPlaceholder': 'ما الذي تنهيه الآن؟',
  'ambient.tasks.addSubmit': 'إضافة',
  'ambient.tasks.cancel': 'إلغاء',
  'ambient.tasks.complete': 'إتمام {title}',
  'ambient.tasks.setCurrent': 'العمل على {title}',
  'ambient.tasks.current': 'تعمل على',
  'ambient.tasks.hidden': '{count} مهمة أخرى في الانتظار',
  'ambient.tasks.progress': '{done} منجزة، {open} مفتوحة',
  'ambient.tasks.error': 'تعذر تحميل مهامك. لم يتغير مشهدك.',
  'ambient.tasks.retry': 'حاول مرة أخرى',
}
