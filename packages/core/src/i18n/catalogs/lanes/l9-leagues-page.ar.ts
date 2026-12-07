/**
 * Message keys owned by the /leagues page's own chrome: the section headings, the panel labels and
 * the empty states a person reads before any data arrives. Add this lane's keys here, in both
 * locales, and nowhere else: no other lane edits this file, so parallel PRs never conflict on the
 * catalog. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const ar: Record<string, string> = {
  'leagues.page.digest.title': 'الملخّص الأسبوعي',
  'leagues.page.overview.yourLeagues': 'دورياتك',
  'leagues.page.overview.create': 'أنشئ دوريًا',
  'leagues.page.overview.join': 'انضم إلى دوري',
  'leagues.page.transfer.title': 'التصدير والاستيراد',
  'leagues.page.standings.friendlyPoints': 'نقاط الأصدقاء (مُبلَّغ عنها ذاتيًا)',
  'leagues.page.standings.roundControl': 'التحكم في الجولة',
  'leagues.page.profile.thisRound': 'هذه الجولة',
  'leagues.page.profile.duels': 'المبارزات',
  'leagues.page.profile.eloTrajectory': 'مسار تصنيف Elo',
  'leagues.page.division.standings': 'الترتيب',
  'leagues.page.division.empty': 'قسم فارغ.',
  'leagues.page.division.roundWinners': 'الفائزون في الجولة',
  'leagues.page.division.movement': 'الحركة',
  'leagues.page.headToHead.title': 'المواجهات المباشرة',
  'leagues.page.duels.pickLeague': 'اختر دوريًا',
  'leagues.page.duels.pickLeagueBody': 'المبارزات تجري داخل موسم دوري.',
  'leagues.page.duels.newDuel': 'مبارزة جديدة',
  'leagues.page.duels.playDuel': 'العب مبارزة',
  'leagues.page.duels.loading': 'جارٍ تحميل المبارزة…',
  'leagues.page.duels.noPrompts': 'لا توجد أسئلة في هذه المبارزة.',
  'leagues.page.tournaments.pickLeagueBody': 'تُبنى البطولات من منافسي الدوري.',
  'leagues.page.tournaments.new': 'بطولة جديدة',
  'leagues.page.tournaments.recordResult': 'سجّل نتيجة مباراة',
  'leagues.page.title': 'الدوريات',
  'leagues.page.subtitle': 'دوريات محلية ودّية: ارتقِ من البرونزية إلى الماسية عبر جولات أسبوعية، وخُض مبارزات الاستدعاء، والعب في جدول البطولة.',
  'leagues.page.practice.title': 'دوريات التمرين',
  'leagues.page.practice.body': 'لعب محلي وودّي على هذا الجهاز — بلا تأثيرات مصنّفة (يبقى تصنيف Elo عند خط الأساس)، والنتائج ودّية أو مُبلَّغ عنها ذاتيًا ما لم تُزامَن من نشاط دراسي حقيقي. تصل المنافسة الموثّقة عندما تتصل الدوريات بحسابات على الإنترنت.',
  'leagues.page.tabs.label': 'أقسام الدوري',
  'leagues.page.tabs.overview': 'نظرة عامة',
  'leagues.page.tabs.standings': 'الترتيب',
  'leagues.page.tabs.duels': 'المبارزات',
  'leagues.page.tabs.tournaments': 'البطولات',
  'leagues.page.empty.noLeagues': 'لا توجد دوريات بعد',
  'leagues.page.empty.noLeaguesBody': 'أنشئ موسمًا وادعُ زملاء الدراسة — الجميع يبدأ من البرونزية.',
  'leagues.page.standings.pickLeagueBody': 'أنشئ دوريًا أو اختره من تبويب النظرة العامة أولًا.',
}
