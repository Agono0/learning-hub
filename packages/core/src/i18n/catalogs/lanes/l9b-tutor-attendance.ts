/**
 * Message keys for the tutoring attendance and weekly cap panel (spec SOC-403, SOC-408, SOC-402
 * rule 7). Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l9.attend.title': 'Join and cancel',
  'l9.attend.intro':
    'Join a session room from ten minutes before the start. Attendance is the join the room recorded. Nothing you say in the room is stored here.',
  'l9.attend.loading': 'Loading your sessions',
  'l9.attend.error': 'Your sessions did not load. Try again in a moment.',
  'l9.attend.empty': 'No upcoming sessions.',
  'l9.attend.join': 'Join room',
  'l9.attend.cancel': 'Cancel booking',
  'l9.attend.joined': 'You joined the room.',
  'l9.attend.joinedLate': 'You joined the room. It counts as late.',
  'l9.attend.cancelled': 'Booking cancelled.',
  'l9.attend.cancelledLate': 'Booking cancelled. It was late notice.',
  'l9.attend.err.notParty': 'This session is not yours.',
  'l9.attend.err.notFound': 'That session was not found.',
  'l9.attend.err.cancelled': 'This session was cancelled.',
  'l9.attend.err.tooEarly': 'The room is not open yet.',
  'l9.attend.err.closed': 'The room is closed for this session.',
  'l9.attend.err.alreadyStarted': 'The session has already started, so it cannot be cancelled.',
  'l9.attend.err.alreadyCancelled': 'This booking is already cancelled.',
  'l9.attend.err.generic': 'That did not work. Nothing was changed.',
  'l9.cap.title': 'Weekly limit as a tutor',
  'l9.cap.intro':
    'Set how many sessions you accept in a week. Requests over the limit wait for next week. Leave it empty for no limit.',
  'l9.cap.label': 'Sessions per week',
  'l9.cap.save': 'Save limit',
  'l9.cap.saved': 'Limit saved.',
  'l9.cap.none': 'No limit is set.',
  'l9.cap.current': 'Limit: {cap} a week. Slots left this week: {left}.',
  'l9.cap.err.bad': 'Use a whole number from 1 to 50, or leave it empty.',
  'l9.cap.err.generic': 'The limit did not save. Try again in a moment.',
}

export const ar: Record<string, string> = {
  'l9.attend.title': 'الانضمام والإلغاء',
  'l9.attend.intro':
    'انضم إلى غرفة الجلسة قبل البدء بعشر دقائق. الحضور هو الانضمام الذي سجلته الغرفة. لا يُحفظ هنا شيء مما تقوله داخلها.',
  'l9.attend.loading': 'جارٍ تحميل جلساتك',
  'l9.attend.error': 'لم تُحمّل جلساتك. حاول بعد قليل.',
  'l9.attend.empty': 'لا جلسات قادمة.',
  'l9.attend.join': 'انضم إلى الغرفة',
  'l9.attend.cancel': 'إلغاء الحجز',
  'l9.attend.joined': 'انضممت إلى الغرفة.',
  'l9.attend.joinedLate': 'انضممت إلى الغرفة. يُحسب ذلك تأخراً.',
  'l9.attend.cancelled': 'أُلغي الحجز.',
  'l9.attend.cancelledLate': 'أُلغي الحجز. كان الإشعار متأخراً.',
  'l9.attend.err.notParty': 'هذه الجلسة ليست لك.',
  'l9.attend.err.notFound': 'لم نجد هذه الجلسة.',
  'l9.attend.err.cancelled': 'أُلغيت هذه الجلسة.',
  'l9.attend.err.tooEarly': 'الغرفة لم تُفتح بعد.',
  'l9.attend.err.closed': 'أُغلقت الغرفة لهذه الجلسة.',
  'l9.attend.err.alreadyStarted': 'بدأت الجلسة فلا يمكن إلغاؤها.',
  'l9.attend.err.alreadyCancelled': 'هذا الحجز ملغى بالفعل.',
  'l9.attend.err.generic': 'لم ينجح ذلك. لم يتغير شيء.',
  'l9.cap.title': 'الحد الأسبوعي كمعلّم',
  'l9.cap.intro':
    'حدد عدد الجلسات التي تقبلها في الأسبوع. الطلبات فوق الحد تنتظر الأسبوع التالي. اتركه فارغاً لعدم وجود حد.',
  'l9.cap.label': 'الجلسات في الأسبوع',
  'l9.cap.save': 'حفظ الحد',
  'l9.cap.saved': 'حُفظ الحد.',
  'l9.cap.none': 'لا يوجد حد.',
  'l9.cap.current': 'الحد: {cap} في الأسبوع. المقاعد المتبقية هذا الأسبوع: {left}.',
  'l9.cap.err.bad': 'استخدم عدداً صحيحاً من 1 إلى 50، أو اتركه فارغاً.',
  'l9.cap.err.generic': 'لم يُحفظ الحد. حاول بعد قليل.',
}
