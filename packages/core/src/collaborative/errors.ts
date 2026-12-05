/**
 * Collaboration error taxonomy (COL-018).
 *
 * One fixed code per failure, one sentence per interface language and one recovery action. The UI
 * never shows a raw socket error. An unknown server code falls back to `server_unavailable` and the
 * raw code stays in the local log, never in front of the user.
 */

export const COLLAB_ERROR_CODES = [
  'page_forbidden',
  'session_full_readonly',
  'op_too_large',
  'unsupported_envelope',
  'slow_down',
  'signature_expired',
  'page_archived',
  'server_unavailable',
  'offline_queue_full',
] as const

export type CollabErrorCode = (typeof COLLAB_ERROR_CODES)[number]

/** What the user can do about the failure. */
export type CollabErrorAction =
  | 'retry'
  | 'join-read-only'
  | 'update-app'
  | 'wait'
  | 'sign-in-again'
  | 'export-and-free-space'
  | 'open-read-only-copy'
  | 'leave'

export interface CollabErrorSpec {
  code: CollabErrorCode
  /** English sentence shown to the user. */
  en: string
  /** Arabic sentence shown to the user. */
  ar: string
  action: CollabErrorAction
  /** The session cannot recover; the queue is kept and the user is offered export. */
  terminal: boolean
  /** The local queue survives this error. Always true today. */
  keepsQueue: boolean
  /** The server may send this with the error; used for `slow_down` and `server_unavailable`. */
  retryAfterMs?: number
}

export const COLLAB_ERRORS: Record<CollabErrorCode, CollabErrorSpec> = {
  page_forbidden: {
    code: 'page_forbidden',
    en: 'You no longer have access to this page.',
    ar: 'لم يعد لديك وصول إلى هذه الصفحة.',
    action: 'leave',
    terminal: true,
    keepsQueue: true,
  },
  session_full_readonly: {
    code: 'session_full_readonly',
    en: 'The page is full for editors, so you joined read-only.',
    ar: 'الصفحة ممتلئة للمحررين، لذا انضممت للقراءة فقط.',
    action: 'join-read-only',
    terminal: false,
    keepsQueue: true,
  },
  op_too_large: {
    code: 'op_too_large',
    en: 'This change is larger than the allowed limit. Try splitting it.',
    ar: 'هذا التغيير أكبر من الحد المسموح. جرّب تقسيمه.',
    action: 'retry',
    terminal: false,
    keepsQueue: true,
  },
  unsupported_envelope: {
    code: 'unsupported_envelope',
    en: 'This app version does not support this update type. Update the app.',
    ar: 'هذا الإصدار من التطبيق لا يدعم هذا النوع من التحديثات. حدّث التطبيق.',
    action: 'update-app',
    terminal: true,
    keepsQueue: true,
  },
  slow_down: {
    code: 'slow_down',
    en: 'You are sending faster than allowed. Wait a moment.',
    ar: 'أنت ترسل بسرعة أكبر من المسموح. انتظر قليلاً.',
    action: 'wait',
    terminal: false,
    keepsQueue: true,
  },
  signature_expired: {
    code: 'signature_expired',
    en: 'The signed request expired. Sign in again.',
    ar: 'انتهت صلاحية الطلب الموقّع. سجّل الدخول مرة أخرى.',
    action: 'sign-in-again',
    terminal: false,
    keepsQueue: true,
  },
  page_archived: {
    code: 'page_archived',
    en: 'This page is archived. Open a read-only copy.',
    ar: 'هذه الصفحة مؤرشفة. افتح نسخة للقراءة فقط.',
    action: 'open-read-only-copy',
    terminal: true,
    keepsQueue: true,
  },
  server_unavailable: {
    code: 'server_unavailable',
    en: 'Could not reach the server. Retrying.',
    ar: 'تعذّر الاتصال بالخادم. نعيد المحاولة.',
    action: 'retry',
    terminal: false,
    keepsQueue: true,
  },
  offline_queue_full: {
    code: 'offline_queue_full',
    en: 'The offline change queue is full. Export your changes and free space.',
    ar: 'قائمة التغييرات غير المتصلة ممتلئة. صدّر التغييرات وحرّر مساحة.',
    action: 'export-and-free-space',
    terminal: true,
    keepsQueue: true,
  },
}

export function isCollabErrorCode(code: string): code is CollabErrorCode {
  return (COLLAB_ERROR_CODES as readonly string[]).includes(code)
}

/** Look up a code. Anything unknown becomes `server_unavailable` (rule 8). */
export function collabError(code: string): CollabErrorSpec {
  return isCollabErrorCode(code) ? COLLAB_ERRORS[code] : COLLAB_ERRORS.server_unavailable
}

/** A server error payload carries `{code, retryAfterMs?}`; the raw code never reaches the user. */
export function errorFromServer(payload: unknown): CollabErrorSpec {
  const body = (payload ?? {}) as { code?: unknown; retryAfterMs?: unknown }
  const spec = collabError(typeof body.code === 'string' ? body.code : '')
  const retryAfterMs =
    typeof body.retryAfterMs === 'number' && Number.isFinite(body.retryAfterMs)
      ? Math.max(0, body.retryAfterMs)
      : undefined
  return retryAfterMs === undefined ? spec : { ...spec, retryAfterMs }
}

/** Codes that end the session and keep the queue for export (rules 5 and 6). */
export function isTerminal(code: string): boolean {
  return collabError(code).terminal
}

/** The recovery action for a code. */
export function actionFor(code: string): CollabErrorAction {
  return collabError(code).action
}
