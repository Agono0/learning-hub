/**
 * Message keys owned by lane A16 for the web clipper (spec 17.01, CLP-001 to CLP-012). Add this
 * lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.destination.dropped':
    'That destination was deleted, so the last one you used is selected.',
  'capture.outcome.saved': 'Saved to Reader',
  'capture.outcome.bookmarkOnly': 'Saved as bookmark only: page could not be read',
  'capture.outcome.noBackend': 'Not saved: no Learning HUB running',
  'capture.outcome.tooLarge': 'Page too large (over 5 MB)',
  'capture.outcome.couldNotRead': 'Could not read this page',
  'capture.outcome.cannotSave': 'Cannot save this page type',
  'capture.note.publicPage': 'Saved from the public page, not from what you see.',
  'capture.note.wallRespected': 'This page shows a wall, so only the visible text was saved.',
  'capture.note.archiveOptOut': 'This page asks not to be archived. It is saved for you only.',
  'capture.partial.paywall': 'Partial: this page showed a paywall',
  'capture.partial.signIn': 'Partial: this page asked you to sign in',
  'capture.install.allSites': 'All sites: needed to block any site you list.',
  'capture.sanitize.removed': 'Some parts of the page were removed before saving.',
  'capture.duplicate.suggest': 'You already saved this page. Open it, add another, or update it?',
  'capture.draft.emptyFront': 'Select some text first.',
  'capture.draft.emptyBack': 'Add a sentence for the back of the card.',
  'capture.permission.declarativeNetRequest': 'Block the sites you listed.',
  'capture.permission.declarativeNetRequestWithHostAccess':
    'Apply those blocks on the sites you listed.',
  'capture.permission.storage': 'Remember your list and your clip queue.',
  'capture.permission.alarms': 'End a focus session on time.',
  'capture.permission.tabs':
    'See the address of the open tab so the blocker can compare it with your list.',
  'capture.permission.contextMenus':
    'Add Save to Reader and Create flashcard to the right click menu.',
  'capture.permission.webNavigation': 'Notice when a page loads.',
  'capture.permission.allSites':
    'Read and change all your data on all websites. The blocker needs this to block any site you list.',
  'capture.permission.blockedPage': 'The blocked page can be opened from any site.',
  'highlight.pageChanged': 'Page changed since you highlighted this.',
}

export const ar: Record<string, string> = {
  'capture.destination.dropped': 'حُذفت تلك الوجهة، لذا اختيرت آخر وجهة استخدمتها.',
  'capture.outcome.saved': 'حُفظ في القارئ',
  'capture.outcome.bookmarkOnly': 'حُفظ كإشارة مرجعية فقط: تعذّرت قراءة الصفحة',
  'capture.outcome.noBackend': 'لم يُحفظ: لا يعمل Learning HUB',
  'capture.outcome.tooLarge': 'الصفحة أكبر من الحد (أكثر من 5 ميغابايت)',
  'capture.outcome.couldNotRead': 'تعذّرت قراءة هذه الصفحة',
  'capture.outcome.cannotSave': 'لا يمكن حفظ هذا النوع من الصفحات',
  'capture.note.publicPage': 'حُفظ من الصفحة العامة، لا مما تراه أنت.',
  'capture.note.wallRespected': 'تعرض هذه الصفحة حاجزًا، لذا حُفظ النص الظاهر فقط.',
  'capture.note.archiveOptOut': 'تطلب هذه الصفحة ألا تُؤرشف. حُفظت لك وحدك.',
  'capture.partial.paywall': 'جزئي: عرضت هذه الصفحة حاجز اشتراك',
  'capture.partial.signIn': 'جزئي: طلبت هذه الصفحة تسجيل الدخول',
  'capture.install.allSites': 'كل المواقع: لازمة لحجب أي موقع تضيفه إلى قائمتك.',
  'capture.sanitize.removed': 'أُزيلت بعض أجزاء الصفحة قبل الحفظ.',
  'capture.duplicate.suggest': 'سبق أن حفظت هذه الصفحة. أتريد فتحها أم إضافة أخرى أم تحديثها؟',
  'capture.draft.emptyFront': 'حدّد نصًا أولًا.',
  'capture.draft.emptyBack': 'أضف جملة لظهر البطاقة.',
  'capture.permission.declarativeNetRequest': 'احجب المواقع التي أضفتها إلى قائمتك.',
  'capture.permission.declarativeNetRequestWithHostAccess':
    'طبّق هذا الحجب على المواقع التي أضفتها.',
  'capture.permission.storage': 'تذكّر قائمتك وقائمة الحفظ المؤجلة.',
  'capture.permission.alarms': 'أنهِ جلسة التركيز في وقتها.',
  'capture.permission.tabs': 'اطّلع على عنوان التبويب المفتوح ليقارنه الحاجب بقائمتك.',
  'capture.permission.contextMenus': 'أضف حفظ في القارئ وإنشاء بطاقة إلى قائمة النقر الأيمن.',
  'capture.permission.webNavigation': 'لاحظ تحميل الصفحات.',
  'capture.permission.allSites':
    'قراءة وتغيير كل بياناتك في جميع المواقع. يحتاج الحاجب هذا لحجب أي موقع تضيفه.',
  'capture.permission.blockedPage': 'يمكن فتح صفحة الحجب من أي موقع.',
  'highlight.pageChanged': 'تغيّرت الصفحة منذ أن أضفت هذا التظليل.',
}
