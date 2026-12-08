/**
 * The words on the published form page, in English and Arabic (FFM-007
 * Arabic note, FFM-006 Arabic note). The form's own labels, help and consent
 * text come from the owner and are never translated here. Numbers use the
 * language's digits and size units use its words.
 *
 * Stays a local map rather than a lane: its keys are families (units, files, counts) that the plural
 * helpers below walk as groups, so flattening them would lose the grouping those helpers iterate.
 * Reviewed 2026-12-08 and kept under the keep-nested branch.
 */
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { pluralCategory, type PluralCategory } from '@learning-hub/core/i18n/plural'

export type FormLang = 'en' | 'ar'

export interface FormStrings {
  lang: FormLang
  dir: 'ltr' | 'rtl'
  num: (n: number) => string
  loading: string
  notAvailable: string
  notAvailableBody: string
  incompleteLink: string
  closed: { switch: string; date: string; count: string }
  /** SOP-002 rule 1: the pre-opening answer. The moment arrives already
   * formatted in the form's own zone, so this only supplies the sentence. */
  opensAt: (moment: string, zone: string) => string
  /** SOP-002 rule 1: what the page says instead of the questions. */
  opensAtHint: string
  sensitive: string
  errorsToFix: (n: number) => string
  errorPrefix: string
  required: string
  requiredMsg: (label: string) => string
  chooseOne: string
  yes: string
  send: string
  sentTitle: string
  sentBody: (title: string) => string
  reference: string
  attachFiles: string
  files: string
  waiting: string
  uploading: string
  uploaded: string
  failed: (reason: string) => string
  retry: (name: string) => string
  remove: (name: string) => string
  uploadingName: (name: string) => string
  sendBlocked: string
  honeypotLabel: string
  /** The credit line on the page footer (PMK-001); the owner's page, our name. */
  madeWith: string
  madeWithLink: string
  tooManyTries: string
  sendFailed: string
  noScriptLink: string
  checkAnswers: string
  uploadFailedNetwork: string
  /** FFM-004: the save control, what a save says, and what a returning device offers. */
  draftSave: string
  draftSaved: string
  draftSaveFailed: string
  draftClosed: string
  draftFoundTitle: string
  draftFoundBody: string
  draftUse: string
  draftDiscard: string
  /** RSF-001: the rating row. One point, announced as "4 of 5". */
  ratingPoint: (point: number, scale: number) => string
  ratingScale: (scale: number) => string
  /** WSC-001: the welcome screen's start button when the owner wrote no label. */
  start: string
  limits: (maxFiles: number, maxBytes: number, types: string[]) => string
  /** TMF-001 rule 1: the disclosure, before anyone starts. */
  timedTitle: (minutes: number) => string
  timedAtZero: string
  timedCannotPause: string
  /** TMF-001 rule 3: the quiet countdown and its one raised-voice moment. */
  timedRemaining: (clock: string) => string
  clockText: (ms: number) => string
  timedFinalMinute: string
  timedExpired: string
  /** FPF-002: shown on a field the link filled; the person can still change it. */
  prefilledHint: string
  timedSentByClock: string
  timedAttemptSpent: string
  timedStartFailed: string
  bytes: (n: number) => string
  refusal: {
    tooLarge: (maxBytes: number) => string
    tooMany: (n: number) => string
    typeNotAccepted: (types: string[]) => string
    markup: string
    mismatch: string
    empty: string
    other: string
  }
}

const MIME_LABEL: Record<string, string> = {
  'image/png': 'PNG',
  'image/jpeg': 'JPEG',
  'image/gif': 'GIF',
  'image/webp': 'WebP',
  'application/pdf': 'PDF',
}
const typeList = (types: string[], sep: string) => types.map((m) => MIME_LABEL[m] ?? m).join(sep)

/** Minutes and seconds left, in the reader's digits: 4:05, never 245. */
function clockText(ms: number, num: (x: number) => string) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${num(minutes)}:${seconds < 10 ? num(0) : ''}${num(seconds)}`
}

function sizeText(n: number, num: (x: number) => string, units: [string, string, string]) {
  if (n >= 1024 * 1024) {
    const v = n / (1024 * 1024)
    return `${num(v >= 10 ? Math.round(v) : Math.round(v * 10) / 10)} ${units[0]}`
  }
  if (n >= 1024) return `${num(Math.round(n / 1024))} ${units[1]}`
  return `${num(n)} ${units[2]}`
}

const enNum = (n: number) => formatNumber(n, 'en')
/** Arabic-Indic digits and the Arabic separators, which ar-EG resolves to. */
const arNum = (n: number) => formatNumber(n, 'ar', undefined, 'arab')

/**
 * The counted noun, chosen by the CLDR category Arabic actually has (FMT-004). A
 * `n === 1 ? singular : plural` ternary collapses six categories into two and is wrong twice
 * over: two takes the dual ("ملفين", not "ملفات") and eleven and above take the singular
 * accusative ("ملفًا"), which is the same word as one and the opposite of what a plural rule
 * guesses. The number itself is written separately, in the reader's digits.
 */
type ArCountForms = Record<PluralCategory, string>
const arCount = (n: number, forms: ArCountForms) => forms[pluralCategory('ar', n)]

const en: FormStrings = {
  lang: 'en',
  dir: 'ltr',
  num: enNum,
  loading: 'Loading the form',
  notAvailable: 'This form is not available',
  notAvailableBody: 'The link may be wrong or the form may not be published.',
  incompleteLink: 'The link is incomplete.',
  opensAt: (moment, zone) => `This form opens on ${moment} (${zone}). Please come back then.`,
  opensAtHint: 'The questions appear once the form opens.',
  closed: {
    switch: 'This form is no longer accepting responses.',
    date: 'This form closed on its closing date.',
    count: 'This form reached its response limit.',
  },
  sensitive:
    'This form collects sensitive information. Share only what you are comfortable sharing.',
  errorsToFix: (n) => `${n} ${n === 1 ? 'error' : 'errors'} to fix`,
  errorPrefix: 'Error',
  required: 'required',
  requiredMsg: (l) => `${l} is required`,
  chooseOne: 'Choose one',
  yes: 'Yes',
  send: 'Send response',
  sentTitle: 'Response sent',
  sentBody: (t) => `Thank you. Your response to ${t} was received.`,
  reference: 'Reference',
  attachFiles: 'Attach files',
  files: 'Files',
  waiting: 'Waiting',
  uploading: 'Uploading',
  uploaded: 'Uploaded',
  failed: (r) => `Failed: ${r}`,
  retry: (n) => `Retry ${n}`,
  remove: (n) => `Remove ${n}`,
  uploadingName: (n) => `Uploading ${n}`,
  sendBlocked: 'Send is available when every file is uploaded. Retry or remove a failed file.',
  honeypotLabel: 'Leave this empty',
  // Attribution only, never 'powered by' (PMK-002 rule 1): a respondent
  // must never think their answers go to the platform.
  madeWith: 'Made with',
  madeWithLink: 'Learning HUB',
  tooManyTries: 'Too many tries. Wait a moment and send again.',
  sendFailed: 'The form could not be sent. Your answers are still here, try again.',
  noScriptLink: 'Scripts are off. Open the version of this form that works without them.',
  checkAnswers: 'The form could not be sent. Check your answers.',
  uploadFailedNetwork: 'The file could not be uploaded. Check your connection and retry.',
  draftSave: 'Save and finish later',
  draftSaved: 'Saved on this device. You can carry on where you left off when you come back.',
  draftSaveFailed: 'The draft could not be saved. Check your connection and try again.',
  draftClosed: 'This form cannot save a draft.',
  draftFoundTitle: 'You have saved answers',
  draftFoundBody:
    'This device has answers you saved for this form. Use them to carry on, or start again.',
  draftUse: 'Use my saved answers',
  draftDiscard: 'Start again',
  ratingPoint: (p, scale) => `${enNum(p)} of ${enNum(scale)}`,
  ratingScale: (scale) => `Out of ${enNum(scale)}`,
  start: 'Start',
  bytes: (n) => sizeText(n, enNum, ['MB', 'KB', 'B']),
  limits: (f, b, types) =>
    `Up to ${f} ${f === 1 ? 'file' : 'files'}, ${sizeText(b, enNum, ['MB', 'KB', 'B'])} each. Accepted: ${typeList(types, ', ')}.`,
  timedTitle: (m) => `This form has a ${m === 1 ? 'one-minute' : `${enNum(m)}-minute`} limit`,
  timedAtZero: 'When the time runs out, the answers you have written are sent as they are.',
  timedCannotPause: 'The clock starts when you begin answering and cannot be paused.',
  timedRemaining: (clock) => `Time left ${clock}`,
  clockText: (ms) => clockText(ms, enNum),
  timedFinalMinute: 'Less than a minute left.',
  timedExpired: 'The time is up. Send now to keep what you have written.',
  prefilledHint: 'Filled in from your link. You can change it.',
  timedSentByClock: 'The clock reached zero, so the answers you had written were sent.',
  timedAttemptSpent: 'This attempt is closed. Open the form link again to start a new one.',
  timedStartFailed: 'The clock could not start. Check your connection and try again.',
  refusal: {
    tooLarge: (b) => `This file is larger than ${sizeText(b, enNum, ['MB', 'KB', 'B'])}.`,
    tooMany: (n) => `You can attach at most ${n} files.`,
    typeNotAccepted: (t) => `This file type is not accepted. Use ${typeList(t, ', ')}.`,
    markup: 'Web page and SVG files are not accepted.',
    mismatch: 'The file does not match its type.',
    empty: 'The file is empty.',
    other: 'The file could not be uploaded.',
  },
}

const arUnits: [string, string, string] = ['ميغابايت', 'كيلوبايت', 'بايت']
/** The counted nouns this module states, one map per noun (FMT-004). */
const arFiles = { zero: 'ملف', one: 'ملف', two: 'ملفين', few: 'ملفات', many: 'ملفًا', other: 'ملف' }
const arErrors = { zero: 'خطأ', one: 'خطأ', two: 'خطآن', few: 'أخطاء', many: 'خطأ', other: 'خطأ' }
const arMinutes = {
  zero: 'دقيقة',
  one: 'دقيقة',
  two: 'دقيقتان',
  few: 'دقائق',
  many: 'دقيقة',
  other: 'دقيقة',
}
const ar: FormStrings = {
  lang: 'ar',
  dir: 'rtl',
  num: arNum,
  loading: 'جارٍ تحميل النموذج',
  notAvailable: 'هذا النموذج غير متاح',
  notAvailableBody: 'ربما الرابط غير صحيح أو النموذج غير منشور.',
  incompleteLink: 'الرابط غير مكتمل.',
  opensAt: (moment, zone) => `يفتح هذا النموذج في ${moment} (${zone}). عُد حينها.`,
  opensAtHint: 'تظهر الأسئلة عند فتح النموذج.',
  closed: {
    switch: 'هذا النموذج لم يعد يقبل الردود.',
    date: 'أُغلق هذا النموذج في تاريخ الإغلاق.',
    count: 'وصل هذا النموذج إلى الحد الأقصى للردود.',
  },
  sensitive: 'يجمع هذا النموذج معلومات حساسة. شارك فقط ما ترتاح لمشاركته.',
  errorsToFix: (n) => `${arNum(n)} ${arCount(n, arErrors)} للتصحيح`,
  errorPrefix: 'خطأ',
  required: 'مطلوب',
  // No label: Arabic would have to agree with the field's gender, and the form schema does not
  // carry one. "This field is required" is true of every field and sits beside the field it names.
  requiredMsg: () => 'هذا الحقل مطلوب',
  chooseOne: 'اختر واحدًا',
  yes: 'نعم',
  send: 'إرسال الرد',
  sentTitle: 'تم إرسال الرد',
  sentBody: (t) => `شكرًا لك. تم استلام ردك على ${t}.`,
  reference: 'المرجع',
  attachFiles: 'إرفاق ملفات',
  files: 'الملفات',
  waiting: 'في الانتظار',
  uploading: 'جارٍ الرفع',
  uploaded: 'تم الرفع',
  failed: (r) => `فشل: ${r}`,
  retry: (n) => `إعادة المحاولة ${n}`,
  remove: (n) => `إزالة ${n}`,
  uploadingName: (n) => `جارٍ رفع ${n}`,
  sendBlocked: 'يتوفر الإرسال بعد رفع كل الملفات. أعد المحاولة أو أزل الملف الذي فشل.',
  honeypotLabel: 'اتركه فارغًا',
  madeWith: 'صُنع بـ',
  madeWithLink: 'Learning HUB',
  tooManyTries: 'محاولات كثيرة. انتظر قليلًا ثم أرسل مرة أخرى.',
  sendFailed: 'تعذّر إرسال النموذج. إجاباتك ما زالت هنا، حاول مرة أخرى.',
  noScriptLink: 'السكربتات متوقفة. افتح نسخة النموذج التي تعمل بدونها.',
  checkAnswers: 'تعذّر إرسال النموذج. راجع إجاباتك.',
  uploadFailedNetwork: 'تعذّر رفع الملف. تحقق من الاتصال وأعد المحاولة.',
  draftSave: 'حفظ ومتابعة لاحقًا',
  draftSaved: 'حُفظت على هذا الجهاز. يمكنك المتابعة من حيث توقفت عند عودتك.',
  draftSaveFailed: 'تعذّر حفظ المسودة. تحقق من الاتصال وأعد المحاولة.',
  draftClosed: 'لا يمكن حفظ مسودة لهذا النموذج.',
  draftFoundTitle: 'لديك إجابات محفوظة',
  draftFoundBody: 'على هذا الجهاز إجابات حفظتها لهذا النموذج. تابع منها أو ابدأ من جديد.',
  draftUse: 'استخدام إجاباتي المحفوظة',
  draftDiscard: 'البدء من جديد',
  ratingPoint: (p, scale) => `${arNum(p)} من ${arNum(scale)}`,
  ratingScale: (scale) => `من أصل ${arNum(scale)}`,
  start: 'ابدأ',
  bytes: (n) => sizeText(n, arNum, arUnits),
  limits: (f, b, types) =>
    `حتى ${arNum(f)} ${arCount(f, arFiles)}، ${sizeText(b, arNum, arUnits)} لكل ملف. المقبول: ${typeList(types, '، ')}.`,
  timedTitle: (m) => `لهذا النموذج حد زمني ${arNum(m)} ${arCount(m, arMinutes)}`,
  timedAtZero: 'عند انتهاء الوقت تُرسَل الإجابات التي كتبتها كما هي.',
  timedCannotPause: 'تبدأ الساعة عند أول إجابة ولا يمكن إيقافها مؤقتًا.',
  timedRemaining: (clock) => `الوقت المتبقي ${clock}`,
  clockText: (ms) => clockText(ms, arNum),
  timedFinalMinute: 'بقي أقل من دقيقة.',
  timedExpired: 'انتهى الوقت. أرسل الآن لتحتفظ بما كتبته.',
  prefilledHint: 'تمت تعبئته من رابطك. يمكنك تغييره.',
  timedSentByClock: 'وصلت الساعة إلى الصفر، لذا أُرسلت الإجابات التي كتبتها.',
  timedAttemptSpent: 'انتهت هذه المحاولة. افتح رابط النموذج من جديد لبدء محاولة أخرى.',
  timedStartFailed: 'تعذّر بدء الساعة. تحقق من الاتصال وأعد المحاولة.',
  refusal: {
    tooLarge: (b) => `حجم هذا الملف أكبر من ${sizeText(b, arNum, arUnits)}.`,
    tooMany: (n) => `يمكنك إرفاق ${arNum(n)} ${arCount(n, arFiles)} كحد أقصى.`,
    typeNotAccepted: (t) => `نوع هذا الملف غير مقبول. استخدم ${typeList(t, '، ')}.`,
    markup: 'ملفات صفحات الويب وSVG غير مقبولة.',
    mismatch: 'الملف لا يطابق نوعه.',
    empty: 'الملف فارغ.',
    other: 'تعذّر رفع الملف.',
  },
}

export const FORM_STRINGS: Record<FormLang, FormStrings> = { en, ar }

/** Strings for a form language code; anything but Arabic reads English. */
export function formStrings(language: string | undefined): FormStrings {
  return (language ?? 'en').toLowerCase().startsWith('ar') ? ar : en
}

/**
 * The page language for a visitor (DBS-304 rule 1): the workspace language wins, and a `lang`
 * parameter overrides it per visitor so one shared link can cross language communities. An
 * override that names a language this page cannot render is ignored rather than guessed at, so a
 * stray `?lang=fr` never lands the visitor on a half-translated page.
 */
export function resolveFormLanguage(
  formLanguage: string | undefined,
  override: string | null | undefined,
): string | undefined {
  const asked = override?.trim().toLowerCase()
  if (!asked) return formLanguage
  if (asked === 'en' || asked.startsWith('en-')) return 'en'
  if (asked === 'ar' || asked.startsWith('ar-')) return 'ar'
  return formLanguage
}
