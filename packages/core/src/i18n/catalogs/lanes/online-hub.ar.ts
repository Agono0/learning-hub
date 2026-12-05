/** The /online hub's own words, in Arabic. Keys that already exist elsewhere are not repeated here. */
export const ar: Record<string, string> = {
  'online.hub.subtitle':
    'غرف مذاكرة مباشرة، وغزوات جماعية للزعماء، ومكتبة مجتمعية للبطاقات والمسارات، ورفقاء مساءلة.',
  'online.hub.tabs.label': 'أقسام المركز',
  'online.hub.tab.rooms': 'غرف المذاكرة',
  'online.hub.tab.raids': 'غزوات الفريق',
  'online.hub.tab.guilds': 'عشائر المذاكرة',
  'online.hub.tab.library': 'مكتبة المجتمع',
  'online.hub.tab.buddies': 'الرفقاء والوارد',
  'online.hub.identity.devicekey': 'مفتاح الجهاز',
  'online.hub.you': 'أنت',

  'online.hub.rooms.defaultTitle': 'جلسة عمل مركّز',

  'online.hub.raid.title': 'غزوات الزعماء الجماعية',
  'online.hub.raid.subtitle':
    'كوّن فريقًا من المتعلمين لمواجهة زعماء عالميين. كل بطاقة يراجعها عضو في الفريق تلحق ضررًا مشتركًا بالزعيم!',
  'online.hub.raid.launch': 'ابدأ غزوة الفريق',
  'online.hub.raid.deal': 'ألحق ضرر المراجعة',
  'online.hub.raid.end': 'أنهِ الغزوة',
  'online.hub.raid.bossHp': 'صحة زعيم كولوسوس',
  'online.hub.raid.partyHp': 'صحة الفريق المشتركة',
  'online.hub.raid.members': 'أعضاء الفريق',
  'online.hub.raid.log': 'سجل معركة الغزوة',
  'online.hub.raid.boss.label': 'زعيم الغزوة',
  'online.hub.raid.live': ' · مباشر (عامل حقيقي)',
  'online.hub.raid.offline': ' · محاكاة دون اتصال',
  'online.hub.raid.offlineNotice':
    'محاكاة دون اتصال: عامل التفاعل غير متاح. شغّله بالأمر `npm run worker:deploy` للعب الجماعي الحقيقي.',
  'online.hub.raid.log.localStart': 'بدأت غزوة محلية ضد {boss}.',
  'online.hub.raid.log.created': 'أُنشئت الغزوة {id} على العامل المباشر.',
  'online.hub.raid.log.crit': 'حصل {who} على مراجعات حاسمة بأضرار {damage}!',
  'online.hub.raid.log.victory': '🏆 انتصار! هزم الفريق {boss}!',
  'online.hub.raid.bossMeta': '{title} · {hp} صحة',
  'online.hub.raid.dmg': '+{n} ضرر',

  'online.hub.library.subtitle':
    'اكتشف حزمًا منتقاة من المجتمع ودورات LHCF ونزّلها وشاركها باستيراد بنقرة واحدة.',
  'online.hub.library.search.label': 'ابحث في المكتبة',
  'online.hub.library.search.placeholder': 'ابحث بالعنوان أو المادة أو الوسم...',
  'online.hub.library.filter.label': 'تصفية النوع',
  'online.hub.library.filter.all': 'كل المواد',
  'online.hub.library.filter.deck': 'حزم البطاقات',
  'online.hub.library.filter.course': 'مناهج ودورات LHCF',
  'online.hub.library.unavailable.title': 'المكتبة غير متاحة',
  'online.hub.library.unavailable.body':
    'تعذر الوصول إلى مكتبة المجتمع. جرّب تضييق البحث أو عد لاحقًا.',
  'online.hub.library.empty.title': 'لا شيء في المكتبة بعد',
  'online.hub.library.empty.body':
    'لا توجد مواد مجتمعية مطابقة. امسح البحث أو شارك حزمتك من لوحة المشاركة.',
  'online.hub.library.imported': 'تم الاستيراد!',
  'online.hub.library.import': 'استورد إلى المكتبة',
  'online.hub.library.noDescription': 'لا يوجد وصف.',
  'online.hub.library.downloads':
    '{n, plural, zero {لا تنزيلات} one {تنزيل واحد} two {تنزيلان} few {# تنزيلات} many {# تنزيلًا} other {# تنزيل}}',

  'online.hub.buddies.title': 'تنبيهات رفيق المساءلة',
  'online.hub.buddies.subtitle':
    'ادعم رفقاءك في الدراسة بتذكيرات ودودة بالاستمرارية أو بدعوات لغرف المذاكرة.',
  'online.hub.buddies.send': 'أرسل تنبيه دراسة',
  'online.hub.buddies.alias.label': 'اسم الرفيق',
  'online.hub.buddies.alias.placeholder': 'مثال: سارة',
  'online.hub.buddies.cheer.label': 'رسالة تشجيع مخصصة (اختياري)',
  'online.hub.buddies.cheer.placeholder': 'حافظ على سلسلة أيامك!',
  'online.hub.inbox.title': 'الوارد وتنبيهات الدراسة',
  'online.hub.inbox.unavailable.title': 'الوارد غير متاح',
  'online.hub.inbox.unavailable.body': 'تعذر تحميل التنبيهات والدعوات.',
  'online.hub.inbox.empty.title': 'الوارد فارغ',
  'online.hub.inbox.empty.body':
    'لم تصلك تنبيهات أو دعوات بعد. أرسل تنبيه دراسة إلى رفيق من الأعلى.',
  'online.hub.inbox.markRead': 'تحديد كمقروء',

  'online.hub.clans.title': 'عشائر الدراسة وبيوت النقابات',
  'online.hub.clans.subtitle':
    'أسّس عشيرة دراسة أو انضم إليها. اجمعوا نقاط الاسترجاع لرفع مستوى عشيرتكم وفتح مزايا دراسة تعاونية.',
  'online.hub.clans.found': 'أسّس عشيرة دراسة',
  'online.hub.clans.foundAction': 'أسّس العشيرة',
  'online.hub.clans.closeForm': 'أغلق النموذج',
  'online.hub.clans.name.label': 'اسم العشيرة',
  'online.hub.clans.name.placeholder': 'مثال: علماء القاهرة',
  'online.hub.clans.tag.label': 'وسم العشيرة (2-6 أحرف)',
  'online.hub.clans.tag.placeholder': 'مثال: OXF',
  'online.hub.clans.mission.label': 'وصف المهمة',
  'online.hub.clans.mission.placeholder': 'مراجعة استدعاء يومية في العلوم والأدب',
  'online.hub.clans.unavailable.title': 'العشائر غير متاحة',
  'online.hub.clans.unavailable.body':
    'تعذر تحميل قائمة العشائر. تأسيس عشيرة يعمل بعد رجوع الخدمة.',
  'online.hub.clans.empty.title': 'لا توجد عشائر بعد',
  'online.hub.clans.empty.body': 'أسّس أول عشيرة دراسة وادعُ رفقاءك لجمع النقاط.',
  'online.hub.clans.contribute': 'ساهم بـ 100 نقطة',
  'online.hub.clans.join': 'انضم إلى العشيرة',
  'online.hub.clans.level': 'عشيرة المستوى {level}',
  'online.hub.clans.xpBonus': '+{pct}% نقاط',
}
