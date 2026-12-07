/**
 * The words on the published form page, in English and Arabic (FFM-007
 * Arabic note, FFM-006 Arabic note). The form's own labels, help and consent
 * text come from the owner and are never translated here. Numbers use the
 * language's digits and size units use its words.
 *
 * The copy itself lives in the `l29-published-form` lane, so `check:arabic`,
 * `check-i18n-parity` and the plural ratchet see it; it used to sit here as two
 * hand-written objects that no gate could reach. The lane is imported rather
 * than loaded: this page renders in the visitor's language, taken from the form
 * and the `?lang=` override, not from the account's setting, so the Arabic has
 * to be in the route's bundle before the module renders. Waiting for a lane
 * chunk after mount would flash English first, which is the thing this module
 * exists to prevent.
 */
import { layerCatalogs, type Translator } from '@learning-hub/core/i18n/index'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { en as publishedFormEn } from '@learning-hub/core/i18n/catalogs/lanes/l29-published-form'
import { ar as publishedFormAr } from '@learning-hub/core/i18n/catalogs/lanes/l29-published-form.ar'
import { createAppTranslator } from '@/lib/app-translator'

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
  madeWith: string
  madeWithLink: string
  tooManyTries: string
  sendFailed: string
  noScriptLink: string
  checkAnswers: string
  uploadFailedNetwork: string
  ratingPoint: (point: number, scale: number) => string
  ratingScale: (scale: number) => string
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

/** The product name, which is the same word in both languages and so is not catalog copy. */
const MADE_WITH_LINK = 'Learning HUB'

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

/** One view per module, so the translator memo sees the same object every render. */
const FORM_CATALOGS = layerCatalogs({ en: publishedFormEn, ar: publishedFormAr })

const translators = new Map<FormLang, Translator>()

/** The translator for a form language, built once. Digits follow the language, not the account. */
function translatorFor(lang: FormLang): Translator {
  const cached = translators.get(lang)
  if (cached) return cached
  const built = createAppTranslator(lang, lang === 'ar' ? 'arab' : 'latn', {
    catalogs: FORM_CATALOGS,
  })
  translators.set(lang, built)
  return built
}

function build(lang: FormLang): FormStrings {
  const { t, dir } = translatorFor(lang)
  const num = lang === 'ar' ? arNum : enNum
  const units: [string, string, string] = [
    t('form.unit.mb'),
    t('form.unit.kb'),
    t('form.unit.b'),
  ]
  const size = (n: number) => sizeText(n, num, units)
  const list = (types: string[]) => typeList(types, lang === 'ar' ? '، ' : ', ')
  return {
    lang,
    dir,
    num,
    loading: t('form.loading'),
    notAvailable: t('form.notAvailable'),
    notAvailableBody: t('form.notAvailableBody'),
    incompleteLink: t('form.incompleteLink'),
    opensAt: (moment, zone) => t('form.opensAt', { moment, zone }),
    opensAtHint: t('form.opensAtHint'),
    closed: {
      switch: t('form.closed.switch'),
      date: t('form.closed.date'),
      count: t('form.closed.count'),
    },
    sensitive: t('form.sensitive'),
    errorsToFix: (n) => t('form.errorsToFix', { count: n }),
    errorPrefix: t('form.errorPrefix'),
    required: t('form.required'),
    requiredMsg: (label) => t('form.requiredMsg', { label }),
    chooseOne: t('form.chooseOne'),
    yes: t('form.yes'),
    send: t('form.send'),
    sentTitle: t('form.sentTitle'),
    sentBody: (title) => t('form.sentBody', { title }),
    reference: t('form.reference'),
    attachFiles: t('form.attachFiles'),
    files: t('form.files'),
    waiting: t('form.waiting'),
    uploading: t('form.uploading'),
    uploaded: t('form.uploaded'),
    failed: (reason) => t('form.failed', { reason }),
    retry: (name) => t('form.retry', { name }),
    remove: (name) => t('form.remove', { name }),
    uploadingName: (name) => t('form.uploadingName', { name }),
    sendBlocked: t('form.sendBlocked'),
    honeypotLabel: t('form.honeypotLabel'),
    // Attribution only, never 'powered by' (PMK-002 rule 1): a respondent
    // must never think their answers go to the platform.
    madeWith: t('form.madeWith'),
    madeWithLink: MADE_WITH_LINK,
    tooManyTries: t('form.tooManyTries'),
    sendFailed: t('form.sendFailed'),
    noScriptLink: t('form.noScriptLink'),
    checkAnswers: t('form.checkAnswers'),
    uploadFailedNetwork: t('form.uploadFailedNetwork'),
    ratingPoint: (point, scale) => t('form.ratingPoint', { point, scale }),
    ratingScale: (scale) => t('form.ratingScale', { scale }),
    start: t('form.start'),
    bytes: size,
    limits: (maxFiles, maxBytes, types) =>
      t('form.limits', { files: maxFiles, size: size(maxBytes), types: list(types) }),
    timedTitle: (minutes) => t('form.timedTitle', { minutes }),
    timedAtZero: t('form.timedAtZero'),
    timedCannotPause: t('form.timedCannotPause'),
    timedRemaining: (clock) => t('form.timedRemaining', { clock }),
    clockText: (ms) => clockText(ms, num),
    timedFinalMinute: t('form.timedFinalMinute'),
    timedExpired: t('form.timedExpired'),
    prefilledHint: t('form.prefilledHint'),
    timedSentByClock: t('form.timedSentByClock'),
    timedAttemptSpent: t('form.timedAttemptSpent'),
    timedStartFailed: t('form.timedStartFailed'),
    refusal: {
      tooLarge: (maxBytes) => t('form.refusal.tooLarge', { size: size(maxBytes) }),
      tooMany: (n) => t('form.refusal.tooMany', { count: n }),
      typeNotAccepted: (types) => t('form.refusal.typeNotAccepted', { types: list(types) }),
      markup: t('form.refusal.markup'),
      mismatch: t('form.refusal.mismatch'),
      empty: t('form.refusal.empty'),
      other: t('form.refusal.other'),
    },
  }
}

export const FORM_STRINGS: Record<FormLang, FormStrings> = { en: build('en'), ar: build('ar') }

/** Strings for a form language code; anything but Arabic reads English. */
export function formStrings(language: string | undefined): FormStrings {
  return (language ?? 'en').toLowerCase().startsWith('ar') ? FORM_STRINGS.ar : FORM_STRINGS.en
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
