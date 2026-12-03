/**
 * Message keys for the tutoring counter-proposal panel (spec SOC-402 rules 5 and 7). Keys must be
 * unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l9.counter.title': 'Suggest another time',
  'l9.counter.intro':
    'On a pending request, either side can suggest another start time and length. After two suggestions in a row the request ends and reads as expired.',
  'l9.counter.loading': 'Loading your requests',
  'l9.counter.error': 'Your requests did not load. Try again in a moment.',
  'l9.counter.empty': 'No pending requests.',
  'l9.counter.start': 'New start',
  'l9.counter.minutes': 'Length',
  'l9.counter.minutesValue': '{n} minutes',
  'l9.counter.send': 'Suggest this time',
  'l9.counter.accept': 'Accept their time',
  'l9.counter.theirs': 'Their suggestion: {when}, {n} minutes.',
  'l9.counter.mine': 'Your suggestion: {when}, {n} minutes. Waiting for a reply.',
  'l9.counter.sent': 'Suggestion sent.',
  'l9.counter.ended': 'Suggestion sent. That was the second in a row, so the request ended.',
  'l9.counter.accepted': 'Time accepted. The session is booked.',
  'l9.counter.err.notParty': 'This request is not yours.',
  'l9.counter.err.notPending': 'This request is no longer pending.',
  'l9.counter.err.expired': 'This request has expired.',
  'l9.counter.err.badTime': 'Pick a start time in the future.',
  'l9.counter.err.limit': 'Two suggestions in a row already ended this request.',
  'l9.counter.err.noOpenCounter': 'There is no suggestion to accept.',
  'l9.counter.err.ownCounter': 'You cannot accept your own suggestion.',
  'l9.counter.err.generic': 'That did not work. Nothing was changed.',
  'l9.statement.title': 'Before you ask a tutor',
  'l9.statement.selfDeclared':
    'What a tutor lists about themselves is self-declared. The app does not check it.',
  'l9.statement.noVerification':
    'The app does not verify qualifications or identity, and it shows no quality badge, rating or ranking.',
  'l9.statement.noPayment': 'No payment is taken here. Sessions have no price in the app.',
  'l9.statement.safeguarding':
    'The app cannot make a session safe. Use the report button in a session if something is wrong.',
  'l9.statement.paused':
    'New requests are paused until {until}. Three missed sessions inside 90 days pause them for 14 days. You missed {count}. Cancelling in time never counts as missed.',
}

export const ar: Record<string, string> = {
  'l9.counter.title': 'اقتراح وقت آخر',
  'l9.counter.intro':
    'في الطلب المعلّق يمكن لأي طرف اقتراح وقت بدء ومدة أخرى. بعد اقتراحين متتاليين ينتهي الطلب ويظهر كمنتهي الصلاحية.',
  'l9.counter.loading': 'جارٍ تحميل طلباتك',
  'l9.counter.error': 'لم تُحمّل طلباتك. حاول بعد قليل.',
  'l9.counter.empty': 'لا طلبات معلّقة.',
  'l9.counter.start': 'البدء الجديد',
  'l9.counter.minutes': 'المدة',
  'l9.counter.minutesValue': '{n} دقيقة',
  'l9.counter.send': 'اقترح هذا الوقت',
  'l9.counter.accept': 'قبول وقتهم',
  'l9.counter.theirs': 'اقتراحهم: {when}، {n} دقيقة.',
  'l9.counter.mine': 'اقتراحك: {when}، {n} دقيقة. بانتظار الرد.',
  'l9.counter.sent': 'أُرسل الاقتراح.',
  'l9.counter.ended': 'أُرسل الاقتراح. كان الثاني على التوالي فانتهى الطلب.',
  'l9.counter.accepted': 'قُبل الوقت. حُجزت الجلسة.',
  'l9.counter.err.notParty': 'هذا الطلب ليس لك.',
  'l9.counter.err.notPending': 'لم يعد هذا الطلب معلّقاً.',
  'l9.counter.err.expired': 'انتهت صلاحية هذا الطلب.',
  'l9.counter.err.badTime': 'اختر وقت بدء في المستقبل.',
  'l9.counter.err.limit': 'اقتراحان متتاليان أنهيا هذا الطلب بالفعل.',
  'l9.counter.err.noOpenCounter': 'لا يوجد اقتراح لقبوله.',
  'l9.counter.err.ownCounter': 'لا يمكنك قبول اقتراحك أنت.',
  'l9.counter.err.generic': 'لم ينجح ذلك. لم يتغير شيء.',
  'l9.statement.title': 'قبل أن تطلب معلّماً',
  'l9.statement.selfDeclared': 'ما يذكره المعلّم عن نفسه هو إفادة ذاتية. لا يتحقق التطبيق منه.',
  'l9.statement.noVerification':
    'لا يتحقق التطبيق من المؤهلات أو الهوية، ولا يعرض شارة جودة أو تقييماً أو ترتيباً.',
  'l9.statement.noPayment': 'لا يُؤخذ أي دفع هنا. ليس للجلسات سعر في التطبيق.',
  'l9.statement.safeguarding':
    'لا يستطيع التطبيق جعل الجلسة آمنة. استخدم زر الإبلاغ داخل الجلسة إذا حدث ما يقلق.',
  'l9.statement.paused':
    'الطلبات الجديدة متوقفة حتى {until}. ثلاث جلسات فائتة خلال 90 يوماً توقفها 14 يوماً. فاتتك {count}. الإلغاء في الوقت لا يُحسب فوات.',
}
