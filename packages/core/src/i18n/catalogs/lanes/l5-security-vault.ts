/**
 * Message keys owned by L5 permissions, security, private vault (spec 11, 27). Add this lane's keys here, in both
 * locales, and nowhere else: no other lane edits this file, so parallel PRs never conflict on the
 * catalog. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'region.title': 'Where a session runs',
  'region.subtitle':
    'A session keeps the city and country it runs in. A request from somewhere else asks you to confirm instead of ending the session, and so does a jump no aircraft could make.',
  'region.pick.session': 'Session',
  'region.pick.sessionHint':
    'There is no sign-in yet, so paste the session id to look at. Nothing here changes a session except answering a check.',
  'region.pick.sessionPlaceholder': 'session id',
  'region.current': 'Last region',
  'region.currentNone': 'This session has not reported a region yet.',
  'region.seen': 'seen {time}',
  'region.confirmedBadge': 'Confirmed by you',
  'region.unconfirmedBadge': 'Not confirmed yet',
  'region.history': 'Checks raised',
  'region.historyNone': 'No checks so far.',
  'region.policy':
    'The region is kept {days} days and then dropped. An unanswered check waits {minutes} minutes.',
  'region.answer.me': 'It was me',
  'region.answer.notMe': 'Not me',
  'region.answer.kept': 'Confirmed. The session continues from here.',
  'region.answer.ended': 'The session ends now, and it is marked suspicious.',
  'region.reason.new_region': 'This session is being used from a new region',
  'region.reason.impossible_travel':
    'This session moved further than anyone could travel that fast',
  'region.state.pending': 'Waiting for you',
  'region.state.confirmed': 'Confirmed',
  'region.state.failed': 'Refused',
  'region.state.expired': 'Unanswered',
  'region.line.from': 'From {from} to {to}',
  'region.line.first': 'First seen in {to}',
  'region.jump': '{km} km in {minutes} minutes',
  'region.error.title': 'Nothing loaded',
  'region.error.body': 'The session region could not be read. Nothing changed.',
  'region.error.retry': 'Try again',
  'region.error.answer': 'The answer was not recorded. Try again.',
  'region.empty.title': 'Paste a session id',
  'region.empty.body':
    'Once a session id is in, you see the region it last ran in and any check waiting for you.',
  'region.nav': 'Session regions',
}

export const ar: Record<string, string> = {
  'region.title': 'أين تعمل الجلسة',
  'region.subtitle':
    'تحفظ الجلسة المدينة والدولة التي تعمل فيها. الطلب من مكان آخر يطلب منك التأكيد بدل إنهاء الجلسة، وكذلك الانتقال الذي لا تستطيعه أي طائرة.',
  'region.pick.session': 'الجلسة',
  'region.pick.sessionHint':
    'لا يوجد تسجيل دخول بعد، لذلك ألصق معرّف الجلسة للنظر. لا شيء هنا يغيّر جلسة إلا الإجابة على فحص.',
  'region.pick.sessionPlaceholder': 'معرّف الجلسة',
  'region.current': 'آخر منطقة',
  'region.currentNone': 'لم تُبلّغ هذه الجلسة عن منطقة بعد.',
  'region.seen': 'شوهدت {time}',
  'region.confirmedBadge': 'أكّدتها أنت',
  'region.unconfirmedBadge': 'لم تُؤكَّد بعد',
  'region.history': 'الفحوص المرفوعة',
  'region.historyNone': 'لا فحوص حتى الآن.',
  'region.policy': 'تُحفظ المنطقة {days} يومًا ثم تُحذف. الفحص غير المجاب ينتظر {minutes} دقيقة.',
  'region.answer.me': 'كنت أنا',
  'region.answer.notMe': 'لست أنا',
  'region.answer.kept': 'تم التأكيد. تستمر الجلسة من هنا.',
  'region.answer.ended': 'تنتهي الجلسة الآن، وتُعلَّم مشبوهة.',
  'region.reason.new_region': 'تُستخدم هذه الجلسة من منطقة جديدة',
  'region.reason.impossible_travel': 'تحرّكت هذه الجلسة أبعد مما يستطيع أحد قطعه بهذه السرعة',
  'region.state.pending': 'بانتظارك',
  'region.state.confirmed': 'مؤكَّدة',
  'region.state.failed': 'مرفوضة',
  'region.state.expired': 'بلا جواب',
  'region.line.from': 'من {from} إلى {to}',
  'region.line.first': 'أول ظهور في {to}',
  'region.jump': '{km} كم في {minutes} دقيقة',
  'region.error.title': 'لم يُحمَّل شيء',
  'region.error.body': 'تعذّرت قراءة منطقة الجلسة. لم يتغيّر شيء.',
  'region.error.retry': 'أعد المحاولة',
  'region.error.answer': 'لم تُسجَّل الإجابة. جرّب مرة أخرى.',
  'region.empty.title': 'ألصق معرّف جلسة',
  'region.empty.body': 'بعد إدخال معرّف الجلسة ترى المنطقة التي عملت فيها آخر مرة وأي فحص ينتظرك.',
  'region.nav': 'مناطق الجلسات',
}
