/**
 * The Arabic half of the start path lane. Each line is a sentence of its own in Arabic, not a word
 * for word copy of the English: the state is the same, the phrasing is how someone would say it.
 */
export const ar: Record<string, string> = {
  'focStart.start.audioBlocked': 'الصوت محجوب هنا. تستمر الجلسة صامتة حتى تسمح به.',
  'focStart.start.audioFailed': 'لم يبدأ الصوت. تستمر الجلسة صامتة.',
  'focStart.start.offline': 'أنت بلا اتصال. تبقى هذه الجلسة على هذا الجهاز وتُزامن عند عودتك.',
  'focStart.start.plannerLoading': 'خطتك ما زالت تُحمّل. يمكنك بدء جلسة عادية الآن.',
  'focStart.start.sceneFailed': 'لم يُحمّل ذلك المشهد. يُعرض المشهد الافتراضي.',
  'focStart.start.retry': 'حاول مرة أخرى',

  'focStart.discard.refusedStrictLock':
    'قفل تركيز صارم يعمل الآن. أنهِ الجلسة من شاشة القفل بدلًا من ذلك.',
  'focStart.discard.roomLeft': 'لقد تركت الغرفة.',
}
