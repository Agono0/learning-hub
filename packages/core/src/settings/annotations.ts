/**
 * Learning HUB — registry annotations (SET-1, SET-2).
 *
 * Search words, parent rows and risky rows are facts about a setting, so they are applied to the
 * declaration itself by `defineRegistry` callers (see the end of `registry.ts`) and read from the
 * registry everywhere else. This file only holds the data, so a definition file does not have to
 * be edited to give a row its synonyms.
 *
 * Owner: SET-003 (`./registry`) declares the settings. DPT-008 (`../discover/checks`) requires two
 * synonyms per language; the registry check test fails when a row has fewer.
 */
import type { SettingDef } from './registry'

type Words = { en: string[]; ar: string[] }

/** Two or more synonyms per language for the rows whose declaration carries none. */
export const EXTRA_KEYWORDS: Readonly<Record<string, Words>> = {
  'ambient.background-audio': {
    en: ['keep playing', 'sound in background'],
    ar: ['تشغيل مستمر', 'صوت خلفي'],
  },
  'ambient.ducking': { en: ['lower volume', 'duck sounds'], ar: ['خفض الصوت', 'تخفيف الأصوات'] },
  'ambient.volume-cap': { en: ['loudest sound', 'max volume'], ar: ['اعلى صوت', 'سقف الصوت'] },
  'notice.break-reminder': {
    en: ['break over', 'rest ended'],
    ar: ['انتهاء الراحة', 'تنبيه الاستراحة'],
  },
  'notice.session-end': {
    en: ['session finished', 'timer ended'],
    ar: ['انتهاء الجلسة', 'انتهاء المؤقت'],
  },
  'notice.quiet-enabled': {
    en: ['do not disturb', 'mute notifications'],
    ar: ['عدم الازعاج', 'كتم الاشعارات'],
  },
  'notice.quiet-start': { en: ['mute from', 'silence begins'], ar: ['بدء الكتم', 'بداية الصمت'] },
  'notice.quiet-end': { en: ['mute until', 'silence ends'], ar: ['نهاية الكتم', 'انتهاء الصمت'] },
  'focus.cue.start': { en: ['begin sound', 'start chime'], ar: ['صوت البدء', 'جرس البداية'] },
  'focus.cue.end': { en: ['finish sound', 'end chime'], ar: ['صوت النهاية', 'جرس الانتهاء'] },
  'focus.cue.milestone': {
    en: ['halfway sound', 'progress chime'],
    ar: ['صوت التقدم', 'جرس المنتصف'],
  },
  'focus.cue.milestone-minutes': {
    en: ['chime interval', 'minutes between chimes'],
    ar: ['فاصل الجرس', 'دقائق بين النغمات'],
  },
  'focus.cue.volume': {
    en: ['chime loudness', 'cue sound level'],
    ar: ['علو النغمة', 'صوت الجرس'],
  },
  'focus.shared.enabled': {
    en: ['shared screen', 'public screen'],
    ar: ['شاشة مشتركة', 'شاشة عامة'],
  },
  'focus.shared.hide-title': {
    en: ['hide task name', 'private title'],
    ar: ['اخفاء اسم المهمة', 'عنوان خاص'],
  },
  'focus.scene.clock': { en: ['show time', 'scene clock'], ar: ['عرض الوقت', 'ساعة المشهد'] },
  'focus.scene.dim': {
    en: ['darken scene', 'scene brightness'],
    ar: ['اظلام المشهد', 'سطوع المشهد'],
  },
  'focus.scene.immersive': {
    en: ['immersive scene', 'full screen focus'],
    ar: ['مشهد غامر', 'تركيز بشاشة كاملة'],
  },
  'focus.scene.name': { en: ['scene title', 'rename scene'], ar: ['عنوان المشهد', 'تسمية المشهد'] },
  'focus.scene.window-morning': {
    en: ['morning time', 'sunrise window'],
    ar: ['وقت الصباح', 'بداية النهار'],
  },
  'focus.scene.window-afternoon': {
    en: ['afternoon time', 'midday window'],
    ar: ['وقت الظهيرة', 'منتصف النهار'],
  },
  'focus.scene.window-evening': {
    en: ['evening time', 'dusk window'],
    ar: ['وقت المساء', 'بداية الغروب'],
  },
  'focus.scene.window-night': {
    en: ['night time', 'dark window'],
    ar: ['وقت الليل', 'بداية العتمة'],
  },
  'practice.enabled': {
    en: ['prayer times', 'habit anchors'],
    ar: ['مواقيت الصلاة', 'مراسي العادات'],
  },
  'practice.method': {
    en: ['prayer method', 'calculation authority'],
    ar: ['طريقة المواقيت', 'جهة الحساب'],
  },
  'practice.city': {
    en: ['prayer city', 'location for times'],
    ar: ['مدينة المواقيت', 'موقع المواقيت'],
  },
  'practice.ramadan-from': {
    en: ['fasting begins', 'ramadan start'],
    ar: ['بدء الصيام', 'اول رمضان'],
  },
  'practice.ramadan-to': {
    en: ['fasting ends', 'ramadan finish'],
    ar: ['نهاية الصيام', 'اخر رمضان'],
  },
  'privacy.network.blocked': {
    en: ['offline categories', 'block connections'],
    ar: ['حظر الاتصال', 'فئات الاتصال'],
  },
  'privacy.lock.delay': { en: ['auto lock', 'lock timeout'], ar: ['قفل تلقائي', 'مدة القفل'] },
  'privacy.crash-reports.mode': {
    en: ['error reports', 'diagnostics sharing'],
    ar: ['تقارير الاخطاء', 'مشاركة التشخيص'],
  },
  'privacy.notify.show-titles': {
    en: ['notification text', 'lock screen titles'],
    ar: ['نص الاشعار', 'عناوين شاشة القفل'],
  },
  'device.profiles': {
    en: ['device profiles', 'people on this device'],
    ar: ['ملفات الجهاز', 'اشخاص على الجهاز'],
  },
  'device.active-profile': {
    en: ['current profile', 'switch profile'],
    ar: ['الملف الحالي', 'تبديل الملف'],
  },
  'privacy.notify.quiet-hours': {
    en: ['notification silence', 'night mute'],
    ar: ['صمت الاشعارات', 'كتم الليل'],
  },
  'voice.speech-consent': {
    en: ['microphone', 'dictation permission'],
    ar: ['ميكروفون', 'اذن الاملاء'],
  },
  'language.calendar': { en: ['hijri', 'gregorian'], ar: ['هجري', 'ميلادي'] },
  'audio.autoplay-cards': {
    en: ['read aloud', 'play card sound'],
    ar: ['قراءة بصوت عال', 'تشغيل صوت البطاقة'],
  },
  'audio.recording-quality': {
    en: ['microphone quality', 'bitrate'],
    ar: ['جودة الميكروفون', 'معدل البت'],
  },
  'vlm.card-audio-volume': {
    en: ['card loudness', 'card sound level'],
    ar: ['علو صوت البطاقة', 'مستوى البطاقة'],
  },
  'vlm.speech-volume': {
    en: ['voice loudness', 'speech level'],
    ar: ['علو الصوت', 'مستوى الكلام'],
  },
  'vlm.ui-sounds-volume': {
    en: ['click sounds', 'interface loudness'],
    ar: ['اصوات النقر', 'علو الواجهة'],
  },
  'vlm.safety-ceiling': {
    en: ['hearing protection', 'loudest allowed'],
    ar: ['حماية السمع', 'اعلى مستوى مسموح'],
  },
  'language.direction-override': {
    en: ['rtl', 'right to left', 'ltr'],
    ar: ['من اليمين', 'اتجاه الصفحة'],
  },
  'platform.shortcuts.global-capture': {
    en: ['global hotkey', 'capture anywhere'],
    ar: ['اختصار عام', 'التقاط من اي مكان'],
  },
  'calendar.weekend-auto': {
    en: ['days off', 'weekend days'],
    ar: ['ايام العطلة', 'نهاية الاسبوع'],
  },
  'calendar.date-format': {
    en: ['day month order', 'date style'],
    ar: ['ترتيب التاريخ', 'نمط التاريخ'],
  },
  'calendar.time-format': { en: ['12 hour', '24 hour'], ar: ['12 ساعة', '24 ساعة'] },
  'shortcuts.keep-chords': {
    en: ['ctrl shortcuts', 'cmd shortcuts'],
    ar: ['اختصارات ctrl', 'اختصارات cmd'],
  },
  'sync.backup-reminder': {
    en: ['backup nag', 'export reminder'],
    ar: ['تنبيه النسخ', 'تذكير التصدير'],
  },
  'discovery.advertise': {
    en: ['visible to devices', 'nearby discovery'],
    ar: ['ظاهر للاجهزة', 'اكتشاف قريب'],
  },
  'discovery.instance-name': {
    en: ['computer name', 'network name'],
    ar: ['اسم الحاسوب', 'اسم الشبكة'],
  },
  'discovery.background-scan': {
    en: ['search for devices', 'scan nearby'],
    ar: ['بحث عن اجهزة', 'مسح قريب'],
  },
  'discovery.advertise-screen-off': {
    en: ['findable asleep', 'screen off discovery'],
    ar: ['ظاهر اثناء الاطفاء', 'اكتشاف والشاشة مطفأة'],
  },
  'sync.session-budget-bytes': {
    en: ['data limit', 'transfer cap'],
    ar: ['حد البيانات', 'سقف النقل'],
  },
  'sync.attachments-on-demand': {
    en: ['download attachments later', 'lazy attachments'],
    ar: ['تنزيل المرفقات لاحقا', 'مرفقات عند الحاجة'],
  },
  'capture.scan.languages': {
    en: ['ocr language', 'text recognition language'],
    ar: ['لغة المسح', 'لغة التعرف على النص'],
  },
  'capture.scan.handwriting': {
    en: ['handwritten notes', 'pen text'],
    ar: ['خط اليد', 'كتابة يدوية'],
  },
  'capture.scan.keep-image': {
    en: ['keep scan photo', 'save original image'],
    ar: ['حفظ صورة المسح', 'الاحتفاظ بالصورة الأصلية'],
  },
  'appearance.editor-width': { en: ['line length', 'page width'], ar: ['عرض المحرر', 'عرض السطر'] },
}

/**
 * A child row that cannot work while its parent switch is off (BIN-005). Parents are boolean
 * registry ids; the registry test fails when one is renamed.
 */
export const PARENT_BY_SETTING: Readonly<Record<string, string>> = {
  'notice.quiet-start': 'notice.quiet-enabled',
  'notice.quiet-end': 'notice.quiet-enabled',
  'focus.shared.hide-title': 'focus.shared.enabled',
  'practice.method': 'practice.enabled',
  'practice.city': 'practice.enabled',
  'practice.ramadan-from': 'practice.enabled',
  'practice.ramadan-to': 'practice.enabled',
  'discovery.advertise-screen-off': 'discovery.advertise',
  'discovery.instance-name': 'discovery.advertise',
}

/**
 * Rows that can hide something or lock the reader out. A change applies, then counts down and
 * reverts itself unless it is confirmed (BIN-003).
 */
export const RISKY_SETTINGS: ReadonlySet<string> = new Set([
  'privacy.network.blocked',
  'language.direction-override',
  'platform.shortcuts.global-capture',
])

/**
 * Fills the extra synonyms, parent and risk flag into the definitions, in place, and returns them.
 * In place so a definition file's own export is the same object the registry holds.
 */
export function annotate(defs: readonly SettingDef[]): SettingDef[] {
  for (const def of defs) {
    const extra = EXTRA_KEYWORDS[def.id]
    if (extra) {
      def.keywords = {
        en: [...new Set([...(def.keywords?.en ?? []), ...extra.en])],
        ar: [...new Set([...(def.keywords?.ar ?? []), ...extra.ar])],
      }
    }
    const dependsOn = PARENT_BY_SETTING[def.id]
    if (dependsOn) def.dependsOn = dependsOn
    if (RISKY_SETTINGS.has(def.id)) def.risky = true
  }
  return [...defs]
}
