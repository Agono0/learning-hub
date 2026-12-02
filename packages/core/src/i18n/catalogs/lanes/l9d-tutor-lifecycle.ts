/**
 * Message keys for a tutor stopping and returning (spec SOC-1106), and for the two refusals the ask
 * route can now answer with (spec SOC-1107 rules 1 and 2). Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts). Nothing here promises a learner a replacement session or a
 * penalty for anyone: a stop declines open requests and keeps every session already held.
 */
export const en: Record<string, string> = {
  'l9.lifecycle.title': 'Tutoring availability',
  'l9.lifecycle.intro':
    'Stopping clears your windows and declines the requests waiting on you. Sessions already held stay as they are.',
  'l9.lifecycle.stop': 'Stop tutoring',
  'l9.lifecycle.stopped': 'You are not tutoring right now. {count} open requests were declined.',
  'l9.lifecycle.resume': 'Return to tutoring',
  'l9.lifecycle.resumeHint':
    'Set at least one window first. Returning never restores the old ones.',
  'l9.lifecycle.err.notTutor': 'This account has no tutor profile yet.',
  'l9.lifecycle.err.noWindows': 'Set at least one availability window before returning.',
  'l9.lifecycle.err.generic': 'That did not go through. Try again in a moment.',
  'l9.lifecycle.history': 'Stopped {stopped}, {count} declined',
  'l9.lifecycle.blockTitle': 'Learners you do not take',
  'l9.lifecycle.blockHint':
    'A blocked learner is not told. They see the same answer as a decline, and you can lift it any time.',
  'l9.lifecycle.blockHandle': 'Handle',
  'l9.lifecycle.block': 'Block',
  'l9.lifecycle.unblock': 'Lift',
  'l9.lifecycle.blockEmpty': 'Nobody is blocked.',
  'l9.ask.err.paused':
    "New requests are paused until {until}. That is after {count} missed sessions in the last 90 days; cancelling in good time doesn't count against you.",
  'l9.ask.err.askLimit':
    'You have used all {limit} asks for the next seven days. You can ask again after {resets}.',
  'l9.tutor.err.overlapNamed': 'That overlaps your {day} time, {from} to {to}.',
  'l9.ask.nudge':
    'Five tutors declined in the last seven days. The course material and the discussion search may answer faster than another ask.',
  'l9.ask.nudgeDismiss': 'Dismiss',
  'l9.tutor.find.window': '{mine} your time, {theirs} tutor time ({zone}).',
}

export const ar: Record<string, string> = {
  'l9.lifecycle.title': 'توفّر التدريس',
  'l9.lifecycle.intro':
    'الإيقاف يمسح أوقاتك ويرفض الطلبات المنتظرة عليك. الجلسات التي تمّت تبقى كما هي.',
  'l9.lifecycle.stop': 'أوقف التدريس',
  'l9.lifecycle.stopped': 'أنت لا تُدرّس الآن. تم رفض {count} طلبًا منتظرًا.',
  'l9.lifecycle.resume': 'عُد إلى التدريس',
  'l9.lifecycle.resumeHint': 'اضبط وقتًا واحدًا على الأقل أولًا. العودة لا تُعيد الأوقات القديمة.',
  'l9.lifecycle.err.notTutor': 'لا يوجد ملف مدرّس على هذا الحساب بعد.',
  'l9.lifecycle.err.noWindows': 'اضبط وقت توفّر واحدًا على الأقل قبل العودة.',
  'l9.lifecycle.err.generic': 'لم يكتمل ذلك. حاول بعد قليل.',
  'l9.lifecycle.history': 'توقّف {stopped}، ورُفض {count}',
  'l9.lifecycle.blockTitle': 'متعلمون لا تستقبلهم',
  'l9.lifecycle.blockHint':
    'المتعلم المحجوب لا يُبلَّغ. يرى الجواب نفسه الذي يراه عند الرفض، ويمكنك رفع الحجب في أي وقت.',
  'l9.lifecycle.blockHandle': 'المعرّف',
  'l9.lifecycle.block': 'احجب',
  'l9.lifecycle.unblock': 'ارفع الحجب',
  'l9.lifecycle.blockEmpty': 'لا أحد محجوب.',
  'l9.ask.err.paused':
    'الطلبات الجديدة متوقفة حتى {until}. وذلك بعد {count} جلسات فائتة في آخر 90 يومًا؛ الإلغاء في الوقت المناسب لا يُحسب عليك.',
  'l9.ask.err.askLimit':
    'استخدمت كل الطلبات المتاحة لك وعددها {limit} للسبعة أيام القادمة. يمكنك الطلب مرة أخرى بعد {resets}.',
  'l9.tutor.err.overlapNamed': 'هذا يتقاطع مع وقتك يوم {day}، من {from} إلى {to}.',
  'l9.ask.nudge':
    'رفض خمسة معلمين خلال آخر سبعة أيام. قد تجيبك مادة الدورة والبحث في النقاشات أسرع من طلب آخر.',
  'l9.ask.nudgeDismiss': 'تجاهل',
  'l9.tutor.find.window': '{mine} بتوقيتك، {theirs} بتوقيت المدرّس ({zone}).',
}
