/**
 * Message keys for zones: an exam in another zone (PLN-272) and a device in another zone
 * from the account's planning zone (PLN-275).
 *
 * Both features exist because two clocks disagree, so every line here names the zone it is
 * talking about. A line that says "9:00" without a zone is the bug these strings prevent.
 */
export const en: Record<string, string> = {
  'l26.tz.deviceLine':
    'This device is on {device}. Your days follow your planning zone, {planning}, so the app and your phone can disagree about the date.',
  'l26.tz.drift':
    'This device clock is {minutes} minutes away from the server, more than the {bound} we allow. Nothing is blocked; some times may look off.',
  'l26.tz.examLine': 'Exam time: {time} ({zone})',
  'l26.tz.localLine': 'In your planning zone: {time} ({zone})',
  'l26.tz.dayLine': 'That is {examDay} at the exam and {localDay} where you are.',
  'l26.tz.zoneUnstated':
    'No zone was given for this exam, so it is being read in your planning zone ({zone}).',
  'l26.tz.reminderBody': 'Exam at {time} ({zone}), which is {localTime} in {planningZone}.',
}

export const ar: Record<string, string> = {
  'l26.tz.deviceLine':
    'هذا الجهاز على {device}. أيامك تتبع منطقة تخطيطك، {planning}، لذلك قد يختلف التطبيق عن هاتفك في التاريخ.',
  'l26.tz.drift':
    'ساعة هذا الجهاز تختلف عن الخادم بمقدار {minutes} دقيقة، وهو أكثر من {bound} المسموح. لا شيء متوقف؛ قد تبدو بعض الأوقات غير دقيقة.',
  'l26.tz.examLine': 'وقت الاختبار: {time} ({zone})',
  'l26.tz.localLine': 'في منطقة تخطيطك: {time} ({zone})',
  'l26.tz.dayLine': 'أي {examDay} في الاختبار و{localDay} حيث أنت.',
  'l26.tz.zoneUnstated': 'لم تُذكر منطقة لهذا الاختبار، لذا يُقرأ في منطقة تخطيطك ({zone}).',
  'l26.tz.reminderBody': 'الاختبار في {time} ({zone})، أي {localTime} في {planningZone}.',
}
