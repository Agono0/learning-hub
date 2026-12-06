export const ar: Record<string, string> = {
  'vaultepoch.title': 'عصر خزنة مساحة العمل',
  'vaultepoch.description':
    'إزالة شخص تبدأ عصرًا جديدًا: تُحذف أغلفة مفاتيحه، وينتقل كل جهاز باقٍ إلى العصر الجديد عند أول بلاغ بعده. يسجّل هذا القسم ما فعلته الإزالة وما كُتب بعدها. وهو لا يجعل المحتوى غير مقروء: محتوى مساحة العمل غير مشفّر بعد، والذي يمنع المحذوف من القراءة هو إنهاء جلساته وسحب وصوله إلى الصفحات.',
  'vaultepoch.readFailed': 'تعذّرت قراءة سجل العصور.',
  'vaultepoch.readFailedNote': 'ما دام غير مقروء، لا تدّعي هذه الشاشة شيئًا عن عصر مساحة العمل.',
  'vaultepoch.reveal.behind':
    'هذا الجهاز متأخر عن المحتوى: غلاف مفتاحه أقدم من العصر الذي كُتب تحته هذا العنصر. افتح الخزنة على هذا الجهاز وهو متصل لينتقل غلافه إلى العصر الساري.',
  'vaultepoch.current': 'العصر الساري',
  'vaultepoch.neverBumped': 'لم تنقل مساحة العمل عصرها قط، فكل ما فيها تحت العصر الأول.',
  'vaultepoch.movedAt': 'نُقل في {date}',
  'vaultepoch.movedBecause': 'لأن {reason}',
  'vaultepoch.reason.member_removed': 'عضوًا أُزيل',
  'vaultepoch.reason.custodian_removed': 'أمينًا للمفتاح أُزيل',
  'vaultepoch.reason.rotation': 'مفتاح مساحة العمل دُوِّر',
  'vaultepoch.wraps.title': 'أغلفة المفاتيح',
  'vaultepoch.wraps.description':
    'صف لكل شخص وجهاز، يُكتب عند فتح الخزنة على الجهاز. الصف يسجّل أن الجهاز عاد، لا ما يستطيع فتحه.',
  'vaultepoch.wraps.empty': 'لم يسجّل أي جهاز غلافًا بعد. يكتب الجهاز غلافه عند فتح الخزنة.',
  'vaultepoch.wraps.epoch': 'العصر',
  'vaultepoch.wraps.current': 'سارٍ',
  'vaultepoch.wraps.behind': 'متأخر',
  'vaultepoch.wraps.pending': 'معلّق',
  'vaultepoch.wraps.behindNote':
    'الجهاز المتأخر لم يبلّغ منذ انتقال العصر، فغلافه القديم هو ما يحمله.',
  'vaultepoch.thisDevice.title': 'هذا الجهاز',
  'vaultepoch.thisDevice.canRead': 'غلاف هذا الجهاز في العصر {epoch}، وهو العصر الساري.',
  'vaultepoch.thisDevice.cannotRead':
    'غلاف هذا الجهاز في العصر {epoch}، والعصر الساري هو {current}. لم يبلّغ منذ انتقال العصر.',
  'vaultepoch.thisDevice.none': 'لم يسجّل هذا الجهاز غلافًا لمساحة العمل هذه.',
  'vaultepoch.content.title': 'المحتوى حسب العصر',
  'vaultepoch.content.description': 'أعداد فقط. العصر على الصف يقول متى كُتب، لا ماذا يحمل.',
  'vaultepoch.content.empty': 'لا محتوى يحمل عصرًا بعد.',
  'vaultepoch.content.epoch': 'العصر',
  'vaultepoch.content.items': 'الصفوف',
  'vaultepoch.limit.aPersonWhoKeptACopyOfTheKeyOutsideTheWrapsStillHoldsIt':
    'من احتفظ بنسخة من المحتوى نفسه يظل يملك تلك النسخة.',
  'vaultepoch.limit.contentTheyCouldAlreadyReadStaysReadableToThem':
    'المحتوى الذي كان يمكنهم قراءته يبقى مقروءًا لهم.',
  'vaultepoch.limit.aDeviceThatNeverConnectsAgainKeepsItsOldWrap':
    'الجهاز الذي لا يتصل مرة أخرى يحتفظ بغلافه القديم.',
  'vaultepoch.limit.rotatingTheWorkspaceKeyItselfIsASeparateApprovedDecision':
    'تدوير مفتاح مساحة العمل قرار منفصل ومعتمد، ولا يوجد مفتاح مساحة عمل بعد.',
  'vaultepoch.limits.title': 'ما لا تفعله الإزالة',
}
