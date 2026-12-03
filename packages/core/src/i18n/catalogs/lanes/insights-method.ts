/**
 * The learning insights method note (spec 38, LSI-803 and LSI-401): how days are paired, the
 * night-before exception, and the three checks with their chance limit.
 *
 * These three sentences used to live in `packages/core/src/insights.ts` as English constants and
 * travelled to the screen as data on the report, which meant an Arabic screen showed English.
 * They are catalog keys now and the surfaces translate them, so core ships the pairing mode, not
 * a sentence.
 *
 * Its own file rather than a line in `l10b-inbox-insights.ts`: that file's header says no other
 * lane edits it, and this change is not L10b's.
 */
export const en: Record<string, string> = {
  'insights.method.pairing':
    "Each pair uses the same local day: sleep, exercise and mood logged for a day are matched with that day's reviews, never the next day's.",
  'insights.method.pairing.nightBefore':
    'The one exception is the night-before pair, which is labelled as such.',
  'insights.method.checks':
    'Every pair is checked three ways: Pearson r, a rank correlation that ignores how extreme a day is, and a p value that accounts for how many days you have. All pairs are tested at once, so one of them can look notable by chance.',
}

export const ar: Record<string, string> = {
  'insights.method.pairing':
    'كل زوج يستخدم اليوم المحلي نفسه: النوم والحركة والمزاج المسجَّلة في يوم تُقابل بمراجعات ذلك اليوم نفسه، لا بمراجعات اليوم التالي.',
  'insights.method.pairing.nightBefore': 'الاستثناء الوحيد هو زوج الليلة السابقة، وهو موسوم بذلك.',
  'insights.method.checks':
    'يُفحص كل زوج بثلاث طرق: معامل ارتباط بيرسون r، وارتباط رتبي يتجاهل مدى تطرف اليوم، وقيمة p تراعي عدد الأيام المتاحة لك. وتُختبر كل الأزواج دفعة واحدة، فقد يبدو أحدها لافتًا بحكم المصادفة.',
}
