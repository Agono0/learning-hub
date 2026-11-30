/**
 * Message keys owned by L6 learning integration, capture, reading, planning (spec 10, 17, 18, 19). Add this lane's keys here, in both
 * locales, and nowhere else: no other lane edits this file, so parallel PRs never conflict on the
 * catalog. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l6.ink.title': 'Ink',
  'l6.ink.subtitle':
    'Write or sketch with a pen. Strokes stay editable, and everything saves on this device.',
  'l6.ink.download': 'Download SVG',
  'l6.ink.clear': 'Clear page',
  'l6.ink.readError': 'Your saved page could not be read, so you are starting with a blank one.',
  'l6.ink.saveError':
    'This device has no room left to save the page. Download it as SVG to keep it.',
  'l6.ink.pen': 'Pen',
  'l6.ink.highlighter': 'Highlighter',
  'l6.ink.strokeEraser': 'Erase whole stroke',
  'l6.ink.pixelEraser': 'Erase where you touch',
  'l6.ink.select': 'Select and move',
  'l6.ink.undo': 'Undo',
  'l6.ink.redo': 'Redo',
  'l6.ink.tools': 'Ink tools',
  'l6.ink.page': 'Ink page',
  'l6.ink.emptyPage': 'Empty ink page',
  'l6.ink.emptyHint': 'Start writing or sketching here. Your strokes stay editable.',
  'l6.ink.emptyReadOnly': 'Nothing drawn on this page.',
  'l6.ink.fine': 'Fine',
  'l6.ink.medium': 'Medium',
  'l6.ink.thick': 'Thick',
  'l6.ink.duplicate': 'Duplicate',
  'l6.ink.larger': 'Larger',
  'l6.ink.smaller': 'Smaller',
  'l6.ink.delete': 'Delete',
  'l6.ink.selected': '{n} selected',
}

export const ar: Record<string, string> = {
  'l6.ink.title': 'الحبر',
  'l6.ink.subtitle': 'اكتب أو ارسم بالقلم. تبقى الخطوط قابلة للتعديل ويُحفظ كل شيء على هذا الجهاز.',
  'l6.ink.download': 'تنزيل SVG',
  'l6.ink.clear': 'مسح الصفحة',
  'l6.ink.readError': 'تعذّرت قراءة صفحتك المحفوظة، لذا ستبدأ بصفحة فارغة.',
  'l6.ink.saveError':
    'لا توجد مساحة كافية على هذا الجهاز لحفظ الصفحة. نزّلها بصيغة SVG للاحتفاظ بها.',
  'l6.ink.pen': 'قلم',
  'l6.ink.highlighter': 'قلم تمييز',
  'l6.ink.strokeEraser': 'مسح الخط كاملاً',
  'l6.ink.pixelEraser': 'مسح موضع اللمس',
  'l6.ink.select': 'تحديد ونقل',
  'l6.ink.undo': 'تراجع',
  'l6.ink.redo': 'إعادة',
  'l6.ink.tools': 'أدوات الحبر',
  'l6.ink.page': 'صفحة الحبر',
  'l6.ink.emptyPage': 'صفحة حبر فارغة',
  'l6.ink.emptyHint': 'ابدأ الكتابة أو الرسم هنا. تبقى خطوطك قابلة للتعديل.',
  'l6.ink.emptyReadOnly': 'لا يوجد رسم في هذه الصفحة.',
  'l6.ink.fine': 'رفيع',
  'l6.ink.medium': 'متوسط',
  'l6.ink.thick': 'سميك',
  'l6.ink.duplicate': 'تكرار',
  'l6.ink.larger': 'أكبر',
  'l6.ink.smaller': 'أصغر',
  'l6.ink.delete': 'حذف',
  'l6.ink.selected': '{n} محدد',
}
