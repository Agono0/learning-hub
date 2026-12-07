/**
 * The app side of a crash report (spec 22/23 REL-2501 … REL-2508).
 *
 * Pure decisions and builders: when to show the one crash screen, what a
 * report holds and how it is trimmed, when to send, hold or drop it, and what
 * the person is told. The worker's schema in `apps/worker/src/telemetry.ts`
 * stays the authority on bounds; `CLIENT_CRASH_LIMITS` mirrors it and a worker
 * test asserts the two are equal.
 */

const HOUR_MS = 3_600_000

export const CLIENT_CRASH_LIMITS = {
  errorName: 120,
  errorMessage: 2000,
  stack: 16000,
  component: 200,
  appVersion: 64,
  deviceAbi: 64,
  breadcrumbs: 50,
  breadcrumbText: 500,
  bodyBytes: 64 * 1024,
} as const

/** A held or queued report older than this is dropped, not sent late (proposal). */
export const HOLD_HOURS = 24
export const SEND_TIMEOUT_MS = 8000
export const MAX_SEND_RETRIES = 1

/* ---------------------------------------------------------------- REL-2501 / 2504 */

export type CrashScreenDecision = 'show' | 'after-onboarding' | 'none'

export interface CrashScreenInput {
  readonly crashId: string
  readonly screenOff: boolean
  readonly alreadyAskedFor: ReadonlySet<string>
  readonly inOnboarding: boolean
}

/** One screen per crash; nothing at all when the setting is off. */
export function crashScreenDecision(input: CrashScreenInput): CrashScreenDecision {
  if (input.screenOff) return 'none'
  if (input.alreadyAskedFor.has(input.crashId)) return 'none'
  return input.inOnboarding ? 'after-onboarding' : 'show'
}

export type CrashChoice = 'send' | 'not-now'

/** Consent is never pre-ticked and there is no standing auto-send. */
export function mayBuildReport(choice: CrashChoice | null): boolean {
  return choice === 'send'
}

/* ---------------------------------------------------------------- REL-2502 */

export interface CrashInput {
  readonly errorName: string
  readonly errorMessage: string
  readonly stack?: string
  readonly component?: string
  readonly appVersion: string
  readonly platform: 'android' | 'windows' | 'web' | 'other'
  readonly deviceAbi?: string
  readonly breadcrumbs?: readonly string[]
  /** Anything else in scope. It is ignored: the report is built from the fields above only. */
  readonly [extra: string]: unknown
}

export interface CrashPayload {
  readonly errorName: string
  readonly errorMessage: string
  readonly stack: string
  readonly component?: string
  readonly appVersion: string
  readonly platform: CrashInput['platform']
  readonly deviceAbi?: string
  readonly breadcrumbs: readonly string[]
}

/** Field names the screen lists, in the order the payload carries them. */
export const REPORT_FIELDS = [
  'errorName',
  'errorMessage',
  'stack',
  'component',
  'appVersion',
  'platform',
  'deviceAbi',
  'breadcrumbs',
] as const

const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/g
const LONG_ID =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b|\b[0-9a-f]{24,}\b/gi

/** The same idea the worker applies: no addresses, no long identifiers. */
export function stripIdentifiers(text: string): string {
  return text.replace(EMAIL, '[email]').replace(LONG_ID, '[id]')
}

function clip(text: string, max: number): string {
  return text.length <= max ? text : text.slice(0, max)
}

function bodyBytes(payload: CrashPayload): number {
  return new TextEncoder().encode(JSON.stringify(payload)).length
}

/** Build from an allow list of fields, trimmed to the bounds, under the body cap. */
export function buildReport(input: CrashInput): CrashPayload {
  const limits = CLIENT_CRASH_LIMITS
  let payload: CrashPayload = {
    errorName: clip(stripIdentifiers(input.errorName), limits.errorName),
    errorMessage: clip(stripIdentifiers(input.errorMessage), limits.errorMessage),
    stack: clip(stripIdentifiers(input.stack ?? ''), limits.stack),
    component: input.component === undefined ? undefined : clip(input.component, limits.component),
    appVersion: clip(input.appVersion, limits.appVersion),
    platform: input.platform,
    deviceAbi: input.deviceAbi === undefined ? undefined : clip(input.deviceAbi, limits.deviceAbi),
    breadcrumbs: (input.breadcrumbs ?? [])
      .slice(-limits.breadcrumbs)
      .map((b) => clip(stripIdentifiers(b), limits.breadcrumbText)),
  }
  // Over the body cap: trim the stack first, then the oldest breadcrumbs.
  while (bodyBytes(payload) > limits.bodyBytes && payload.stack.length > 0) {
    payload = { ...payload, stack: payload.stack.slice(0, Math.floor(payload.stack.length / 2)) }
  }
  while (bodyBytes(payload) > limits.bodyBytes && payload.breadcrumbs.length > 0) {
    payload = { ...payload, breadcrumbs: payload.breadcrumbs.slice(1) }
  }
  return payload
}

/** Keys outside the declared list, so an added field is caught. */
export function undeclaredFields(payload: object): string[] {
  const allowed = new Set<string>(REPORT_FIELDS)
  return Object.keys(payload).filter((key) => !allowed.has(key))
}

/* ---------------------------------------------------------------- REL-2503 / 2505 */

export type SendDecision =
  | { readonly action: 'send' }
  | { readonly action: 'hold'; readonly reason: 'offline' }
  | { readonly action: 'skip'; readonly reason: 'metered-connection' | 'screen-off' }
  | { readonly action: 'drop'; readonly reason: 'expired' | 'failed-twice' }

export interface SendContext {
  readonly online: boolean
  readonly metered: boolean
  readonly avoidMetered: boolean
  readonly screenOff: boolean
  readonly createdAt: number
  readonly now: number
  readonly failures: number
}

export function decideSend(ctx: SendContext): SendDecision {
  if (ctx.screenOff) return { action: 'skip', reason: 'screen-off' }
  if (ctx.now - ctx.createdAt > HOLD_HOURS * HOUR_MS) return { action: 'drop', reason: 'expired' }
  if (ctx.failures > MAX_SEND_RETRIES) return { action: 'drop', reason: 'failed-twice' }
  if (!ctx.online) return { action: 'hold', reason: 'offline' }
  if (ctx.metered && ctx.avoidMetered) return { action: 'skip', reason: 'metered-connection' }
  return { action: 'send' }
}

export type SendResult =
  | { readonly state: 'sent'; readonly reference: string; readonly at: number }
  | { readonly state: 'not-recorded'; readonly retry: false }
  | { readonly state: 'refused'; readonly retry: false }
  | { readonly state: 'network-failure'; readonly retry: boolean }

/** "Sent" only when the worker answered with success. A rate limit is "not recorded", not a network problem. */
export function interpretResponse(
  response: { readonly status: number; readonly fingerprint?: string } | null,
  failuresSoFar: number,
  now: number,
): SendResult {
  if (response === null)
    return { state: 'network-failure', retry: failuresSoFar < MAX_SEND_RETRIES }
  if (response.status >= 200 && response.status < 300 && response.fingerprint) {
    return { state: 'sent', reference: response.fingerprint, at: now }
  }
  if (response.status === 429) return { state: 'not-recorded', retry: false }
  return { state: 'refused', retry: false }
}

/** A report held offline is sent once; asked-about state is not reset. */
export function nextAfterHold(
  held: { readonly crashId: string; readonly createdAt: number } | null,
  online: boolean,
  now: number,
): 'send-once' | 'wait' | 'drop' | 'none' {
  if (!held) return 'none'
  if (now - held.createdAt > HOLD_HOURS * HOUR_MS) return 'drop'
  return online ? 'send-once' : 'wait'
}

/* ---------------------------------------------------------------- copy (EN + AR) */

export type CrashLocale = 'en' | 'ar'

export interface CrashCopy {
  readonly title: string
  readonly body: string
  readonly send: string
  readonly notNow: string
  readonly fieldsHeading: string
  readonly fieldLabels: Readonly<Record<(typeof REPORT_FIELDS)[number], string>>
  readonly noTicket: string
  readonly cannotWithdraw: string
  readonly errorTextNote: string
  readonly supportLine: string
  readonly notSentMetered: string
  readonly notRecorded: string
  readonly heldOffline: string
  /**
   * The error boundary's own chrome, not the report. It lives here with the rest of the screen's
   * words because the document-replacing boundary (`app/global-error.tsx`) is drawn when the shell
   * that carries the catalogs may already be gone: it needs words it can render synchronously, in
   * the reader's language, without waiting on a catalog chunk.
   */
  readonly boundaryTitle: string
  readonly boundaryBody: string
  readonly boundaryBodyShort: string
  readonly digestLabel: string
  readonly retry: string
  readonly dashboard: string
}

export const CRASH_COPY: Readonly<Record<CrashLocale, CrashCopy>> = {
  en: {
    title: 'The app closed unexpectedly',
    body: 'A report would help us fix this. It carries no account and none of your content.',
    send: 'Send report',
    notNow: 'Not now',
    fieldsHeading: 'What is sent',
    fieldLabels: {
      errorName: 'The kind of error',
      errorMessage: 'The error message',
      stack: 'Where in the code it happened',
      component: 'Which part of the app',
      appVersion: 'The app version',
      platform: 'Your platform',
      deviceAbi: 'Your device type',
      breadcrumbs: 'Labels of the last steps the app took',
    },
    noTicket: 'Sending a report does not open a support ticket and nobody will reply to it.',
    cannotWithdraw: 'A report cannot be edited or withdrawn after it is sent.',
    errorTextNote: 'The error text below may be in another language.',
    supportLine: 'If you want an answer, contact support and quote the reference.',
    notSentMetered: 'The report was not sent because you asked the app to avoid mobile data.',
    notRecorded: 'The report was not recorded because too many reports came from this connection.',
    heldOffline:
      'You are offline. We can keep the report for 24 hours and send it when you are back online.',
    boundaryTitle: 'Something went wrong',
    boundaryBody: 'An unexpected error interrupted this page. Your data is safe — try again.',
    boundaryBodyShort: 'The app hit an unexpected error.',
    digestLabel: 'digest',
    retry: 'Try again',
    dashboard: 'Dashboard',
  },
  ar: {
    title: 'أُغلق التطبيق بشكل غير متوقع',
    body: 'سيساعدنا التقرير على إصلاح المشكلة. لا يحتوي على حسابك ولا على أي من محتواك.',
    send: 'إرسال التقرير',
    notNow: 'ليس الآن',
    fieldsHeading: 'ما الذي يُرسل',
    fieldLabels: {
      errorName: 'نوع الخطأ',
      errorMessage: 'رسالة الخطأ',
      stack: 'موضع الخطأ في الشيفرة',
      component: 'أي جزء من التطبيق',
      appVersion: 'إصدار التطبيق',
      platform: 'منصتك',
      deviceAbi: 'نوع جهازك',
      breadcrumbs: 'تسميات آخر الخطوات التي نفذها التطبيق',
    },
    noTicket: 'إرسال التقرير لا يفتح تذكرة دعم ولن يرد عليه أحد.',
    cannotWithdraw: 'لا يمكن تعديل التقرير أو سحبه بعد إرساله.',
    errorTextNote: 'قد يكون نص الخطأ أدناه بلغة أخرى.',
    supportLine: 'إذا أردت إجابة، تواصل مع الدعم واذكر الرقم المرجعي.',
    notSentMetered: 'لم يُرسل التقرير لأنك طلبت من التطبيق تجنب بيانات الجوال.',
    notRecorded: 'لم يُسجل التقرير لأن عدد التقارير من هذا الاتصال كان كبيرا.',
    boundaryTitle: 'حدث خطأ ما',
    boundaryBody: 'أوقف خطأ غير متوقع هذه الصفحة. بياناتك في أمان، حاول مرة أخرى.',
    boundaryBodyShort: 'واجه التطبيق خطأ غير متوقع.',
    digestLabel: 'البصمة',
    retry: 'حاول مرة أخرى',
    dashboard: 'لوحة التحكم',
    heldOffline: 'أنت غير متصل. يمكننا الاحتفاظ بالتقرير يوما كاملا وإرساله عند عودة الاتصال.',
  },
}

/** Copy for a locale, falling back to English. */
export function crashCopy(locale: string): CrashCopy {
  return locale === 'ar' ? CRASH_COPY.ar : CRASH_COPY.en
}

/** True when a pair of locales carry the same fields, so neither language drops a line. */
export function copyKeysMatch(): boolean {
  const a = Object.keys(CRASH_COPY.en).sort().join()
  const b = Object.keys(CRASH_COPY.ar).sort().join()
  const fa = Object.keys(CRASH_COPY.en.fieldLabels).sort().join()
  const fb = Object.keys(CRASH_COPY.ar.fieldLabels).sort().join()
  return a === b && fa === fb
}
