/**
 * Plain language permission messages (spec PGS-325).
 *
 * Every refusal on a page is a short fixed message: the action, the reason and
 * one next step. The messages live in this one catalog with stable ids, written
 * as full sentences in English and Arabic rather than translated word by word.
 * A message never names a person the viewer cannot see; the lock message falls
 * back to a role instead. A plan limit names the limit and points at the plan
 * page. Every message is announced through a live region, so it is never shown
 * only as color. A server refusal maps to the same id as the client check, so the
 * text never differs between the two.
 */

export type PermissionMessageId =
  | 'page.denied.view'
  | 'page.unavailable.view'
  | 'page.denied.comment'
  | 'page.denied.edit'
  | 'page.locked.partial'
  | 'page.locked.full'
  | 'plan.limit.reached'
  | 'access.request.pending'
  | 'page.unavailable.retry'

export interface MessageText {
  action: string
  reason: string
  nextStep: string
}

export interface PermissionMessage {
  id: PermissionMessageId
  /** A refusal about a page is announced politely; a lock is announced at once. */
  announce: 'polite' | 'assertive'
  en: MessageText
  ar: MessageText
}

export const PERMISSION_MESSAGES: Readonly<Record<PermissionMessageId, PermissionMessage>> = {
  'page.denied.view': {
    id: 'page.denied.view',
    announce: 'polite',
    en: {
      action: 'Open this page',
      reason: 'You do not have access to it.',
      nextStep: 'Ask the owner for access, or request it from this screen.',
    },
    ar: {
      action: 'فتح هذه الصفحة',
      reason: 'لا تملك صلاحية الوصول إليها.',
      nextStep: 'اطلب من المالك منحك صلاحية، أو اطلبها من هذه الشاشة.',
    },
  },
  'page.unavailable.view': {
    id: 'page.unavailable.view',
    announce: 'polite',
    en: {
      action: 'This page could not be shown',
      reason: 'Reload to try again.',
      nextStep: "If it keeps happening, the page's owner should be told.",
    },
    ar: {
      action: 'تعذّر عرض هذه الصفحة',
      reason: 'أعد التحميل لتجربة مرة أخرى.',
      nextStep: 'إذا تكرر ذلك، فليُبلِغ مالكُ الصفحة.',
    },
  },
  'page.denied.comment': {
    id: 'page.denied.comment',
    announce: 'polite',
    en: {
      action: 'Comment on this page',
      reason: 'Your access lets you view only.',
      nextStep: 'Ask the owner for comment access.',
    },
    ar: {
      action: 'التعليق في هذه الصفحة',
      reason: 'صلاحيتك تتيح العرض فقط.',
      nextStep: 'اطلب من المالك صلاحية التعليق.',
    },
  },
  'page.denied.edit': {
    id: 'page.denied.edit',
    announce: 'polite',
    en: {
      action: 'Edit this page',
      reason: 'Your access does not include editing.',
      nextStep: 'Suggest the change instead, or ask the owner for edit access.',
    },
    ar: {
      action: 'تحرير هذه الصفحة',
      reason: 'صلاحيتك لا تشمل التحرير.',
      nextStep: 'اقترح التغيير بدلا من ذلك، أو اطلب من المالك صلاحية التحرير.',
    },
  },
  'page.locked.partial': {
    id: 'page.locked.partial',
    announce: 'assertive',
    en: {
      action: 'Change this page',
      reason: 'The page is partly locked, so editing is paused.',
      nextStep: 'Ask {who} to unlock it.',
    },
    ar: {
      action: 'تغيير هذه الصفحة',
      reason: 'الصفحة مقفلة جزئيا، والتحرير متوقف.',
      nextStep: 'اطلب من {who} إلغاء القفل.',
    },
  },
  'page.locked.full': {
    id: 'page.locked.full',
    announce: 'assertive',
    en: {
      action: 'Comment or edit on this page',
      reason: 'The page is fully locked, so changes and comments are paused.',
      nextStep: 'Ask {who} to unlock it.',
    },
    ar: {
      action: 'التعليق أو التحرير في هذه الصفحة',
      reason: 'الصفحة مقفلة بالكامل، والتغييرات والتعليقات متوقفة.',
      nextStep: 'اطلب من {who} إلغاء القفل.',
    },
  },
  'plan.limit.reached': {
    id: 'plan.limit.reached',
    announce: 'polite',
    en: {
      action: 'Add another person',
      reason: 'Your plan allows up to {limit}.',
      nextStep: 'Open the plan page to raise the limit.',
    },
    ar: {
      action: 'إضافة شخص آخر',
      reason: 'خطتك تتيح حتى {limit}.',
      nextStep: 'افتح صفحة الخطة لرفع الحد.',
    },
  },
  'access.request.pending': {
    id: 'access.request.pending',
    announce: 'polite',
    en: {
      action: 'Open this page',
      reason: 'Your request is waiting for the owner.',
      nextStep: 'You will hear as soon as it is decided.',
    },
    ar: {
      action: 'فتح هذه الصفحة',
      reason: 'طلبك في انتظار قرار المالك.',
      nextStep: 'سيصلك إشعار بمجرد البت فيه.',
    },
  },
  'page.unavailable.retry': {
    id: 'page.unavailable.retry',
    announce: 'polite',
    en: {
      action: 'Open this page',
      reason: 'The page did not load. The connection or the server failed, not the page.',
      nextStep: 'Try again in a moment.',
    },
    ar: {
      action: 'فتح هذه الصفحة',
      reason: 'لم تُحمَّل الصفحة. تعطّل الاتصال أو الخادم، والصفحة نفسها قد تكون سليمة.',
      nextStep: 'حاول مرة أخرى بعد لحظات.',
    },
  },
}

/** Generic stand-ins used when the viewer may not see the person's name. */
const GENERIC_WHO: Record<'en' | 'ar', string> = { en: 'a manager', ar: 'أحد المديرين' }

export interface ResolvedMessage {
  id: PermissionMessageId
  action: string
  reason: string
  nextStep: string
  announce: 'polite' | 'assertive'
}

function fill(template: string, params: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => {
    const value = params[key]
    return value === undefined ? '' : String(value)
  })
}

/**
 * One message, in one language, with its placeholders filled. A viewer who may
 * not see the person gets the generic role, so no hidden name is ever shown.
 */
export function messageFor(input: {
  id: PermissionMessageId
  language?: 'en' | 'ar'
  params?: Readonly<Record<string, string | number>>
  viewerCanSeePeople?: boolean
  ownerName?: string
}): ResolvedMessage {
  const language = input.language ?? 'en'
  const message = PERMISSION_MESSAGES[input.id]
  const text = message[language]
  const params: Record<string, string | number> = { ...(input.params ?? {}) }
  const namesAPerson = input.id === 'page.locked.partial' || input.id === 'page.locked.full'
  if (namesAPerson) {
    params.who =
      input.viewerCanSeePeople === true && input.ownerName ? input.ownerName : GENERIC_WHO[language]
  }
  return {
    id: message.id,
    action: fill(text.action, params),
    reason: fill(text.reason, params),
    nextStep: fill(text.nextStep, params),
    announce: message.announce,
  }
}

/** A lock message names the lock type, and the owner only when the viewer may know. */
export function lockMessage(input: {
  lock: 'partial' | 'full'
  viewerCanSeeOwner: boolean
  ownerName?: string
  language?: 'en' | 'ar'
}): ResolvedMessage {
  return messageFor({
    id: input.lock === 'full' ? 'page.locked.full' : 'page.locked.partial',
    language: input.language,
    viewerCanSeePeople: input.viewerCanSeeOwner,
    ownerName: input.ownerName,
  })
}

/** A plan limit message names the limit and points at the plan page. */
export function planLimitMessage(input: {
  limit: number
  language?: 'en' | 'ar'
}): ResolvedMessage & { planHref: string } {
  const resolved = messageFor({
    id: 'plan.limit.reached',
    language: input.language,
    params: { limit: input.limit },
  })
  return { ...resolved, planHref: '/settings/plan' }
}

export type ServerErrorCode =
  | 'no_access'
  | 'no_comment'
  | 'no_edit'
  | 'page_locked'
  | 'page_locked_full'
  | 'plan_limit'
  | 'request_pending'

const SERVER_CODES: Readonly<Record<ServerErrorCode, PermissionMessageId>> = {
  no_access: 'page.denied.view',
  no_comment: 'page.denied.comment',
  no_edit: 'page.denied.edit',
  page_locked: 'page.locked.partial',
  page_locked_full: 'page.locked.full',
  plan_limit: 'plan.limit.reached',
  request_pending: 'access.request.pending',
}

/** A server refusal maps to the same catalog id as the client check. */
export function messageIdForServerCode(code: string): PermissionMessageId | null {
  return (SERVER_CODES as Record<string, PermissionMessageId>)[code] ?? null
}

/** A live region announcement carries the message, never color alone. */
export function announcementFor(message: ResolvedMessage): {
  politeness: 'polite' | 'assertive'
  text: string
} {
  return {
    politeness: message.announce,
    text: `${message.action}. ${message.reason} ${message.nextStep}`,
  }
}
