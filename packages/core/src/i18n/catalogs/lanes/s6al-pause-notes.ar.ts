/**
 * Slice S6-AL, section 6: the Arabic map for the two lines a paused subscription states. Placeholders
 * and plural categories match the English file, and the sentence order is the Arabic one.
 */
export const ar: Record<string, string> = {
  's6al.billing.pauseRetention': 'تبقى بياناتك على جدول الاحتفاظ المعتاد أثناء الإيقاف.',
  's6al.billing.pauseReminder':
    '{count, plural, zero {يُذكَّر مسؤول الفوترة في اليوم نفسه قبل الاستئناف، بتاريخ {date}.} one {يُذكَّر مسؤول الفوترة قبل الاستئناف بيوم واحد، بتاريخ {date}.} two {يُذكَّر مسؤول الفوترة قبل الاستئناف بيومين، بتاريخ {date}.} few {يُذكَّر مسؤول الفوترة قبل الاستئناف بـ # أيام، بتاريخ {date}.} many {يُذكَّر مسؤول الفوترة قبل الاستئناف بـ # يومًا، بتاريخ {date}.} other {يُذكَّر مسؤول الفوترة قبل الاستئناف بـ # يوم، بتاريخ {date}.}}',
}
