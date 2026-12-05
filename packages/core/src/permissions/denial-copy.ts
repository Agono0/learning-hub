/**
 * Denial copy (spec 11.38: PRM-420, PRM-422, PRM-423, PRM-426, PRM-428, PRM-429).
 *
 * One table is the single source for every denial message. Web, native, CLI and the API error
 * body all read it, so one code gives one message everywhere (PRM-422 rule 1).
 *
 * The rules this module holds:
 *
 * - Every denial has three parts, each its own sentence: what happened, why in one clause, and
 *   the next step (PRM-420 rules 1 to 3, PRM-423 rule 2).
 * - The internal code is never the main text. It travels in the body and in a collapsed line.
 * - A missing item and a denied item produce the same sentences (PRM-421 rule 4, PRM-385).
 * - Arabic is written per code, not converted from English. The echoed item id keeps its
 *   left-to-right direction inside the Arabic sentence (PRM-423 rule 4).
 * - A layer failure is never a denial (PRM-426). Only a decision from the layer makes a denial.
 * - A review date per code is a release gate (PRM-428 rule 5). A code with no review date is
 *   listed by {@link releaseGaps}, so the gap is visible instead of hidden.
 */

export type CopyLang = 'en' | 'ar'

/** Codes that carry a denial message. Every code here has a row in {@link DENIAL_COPY}. */
export const DENIAL_CODES = [
  'role_insufficient',
  'not_shared',
  'delegation_out_of_scope',
  'delegation_ended',
  'delegation_lost_permission',
] as const

export type DenialCode = (typeof DENIAL_CODES)[number]

/** The four next-step kinds the copy may offer (PRM-420 rule 3). */
export type NextStepKind = 'ask_owner' | 'request_access' | 'open_elsewhere' | 'none'

export interface CopyParts {
  readonly what: string
  readonly why: string
  readonly next: string
}

/** Values filled into a template. `action` is a verb phrase in each language. */
export interface CopyVars {
  readonly action: { readonly en: string; readonly ar: string }
  readonly item: string
  readonly date?: string
}

export interface DenialCopyEntry {
  readonly code: DenialCode
  readonly nextKind: NextStepKind
  /** Calendar date (YYYY-MM-DD) of the last Arabic and English review, or null when not reviewed yet. */
  readonly reviewedAt: string | null
  readonly en: CopyParts
  readonly ar: CopyParts
}

/** PRM-423 rule 5: a message part is capped at 160 Arabic characters. */
export const ARABIC_PART_CAP = 160

const LRI = '⁦'
const PDI = '⁩'

/** Wraps a left-to-right run (an id, a code) so the surrounding Arabic sentence keeps its order. */
export function ltrRun(text: string): string {
  return `${LRI}${text}${PDI}`
}

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match: string, key: string) =>
    key in values ? values[key] : match,
  )
}

/**
 * The table. Templates use `{action}`, `{item}` and `{date}`. Review dates are null until a
 * reviewer records them; see {@link releaseGaps}.
 */
export const DENIAL_COPY: readonly DenialCopyEntry[] = [
  {
    code: 'role_insufficient',
    nextKind: 'ask_owner',
    reviewedAt: null,
    en: {
      what: "You can't {action} {item}.",
      why: 'Your role in this workspace does not include this action.',
      next: 'Ask an owner of this workspace to change your role.',
    },
    ar: {
      what: 'لا يمكنك {action} {item}.',
      why: 'دورك في مساحة العمل لا يتضمن هذا الإجراء.',
      next: 'اطلب من أحد مالكي مساحة العمل تغيير دورك.',
    },
  },
  {
    code: 'not_shared',
    nextKind: 'request_access',
    reviewedAt: null,
    en: {
      what: "We can't show {item}.",
      why: "This item isn't available to your account.",
      next: "Ask the item's owner for access.",
    },
    ar: {
      what: 'لا يمكننا عرض {item}.',
      why: 'هذا العنصر غير متاح لحسابك.',
      next: 'اطلب من مالك العنصر الوصول إليه.',
    },
  },
  {
    code: 'delegation_out_of_scope',
    nextKind: 'request_access',
    reviewedAt: null,
    en: {
      what: "You can't {action} {item} under this delegation.",
      why: 'This action is outside what the delegation covers.',
      next: 'Ask the person who delegated to you to widen it.',
    },
    ar: {
      what: 'لا يمكنك {action} {item} ضمن هذا التفويض.',
      why: 'هذا الإجراء خارج ما يشمله التفويض.',
      next: 'اطلب من الشخص الذي فوّضك توسيع التفويض.',
    },
  },
  {
    code: 'delegation_ended',
    nextKind: 'request_access',
    reviewedAt: null,
    en: {
      what: "You can't {action} {item} now.",
      why: 'The delegation ended on {date}.',
      next: 'Ask the person who delegated to you for a new one.',
    },
    ar: {
      what: 'لا يمكنك {action} {item} الآن.',
      why: 'انتهى التفويض في {date}.',
      next: 'اطلب من الشخص الذي فوّضك تفويضاً جديداً.',
    },
  },
  {
    code: 'delegation_lost_permission',
    nextKind: 'request_access',
    reviewedAt: null,
    en: {
      what: "You can't {action} {item} now.",
      why: 'The person who delegated to you no longer has this permission.',
      next: 'Ask the person who delegated to you to review it.',
    },
    ar: {
      what: 'لا يمكنك {action} {item} الآن.',
      why: 'الشخص الذي فوّضك لم يعد يملك هذا الإذن.',
      next: 'اطلب من الشخص الذي فوّضك مراجعة الأمر.',
    },
  },
]

const ENTRY_BY_CODE: ReadonlyMap<string, DenialCopyEntry> = new Map(
  DENIAL_COPY.map((entry) => [entry.code, entry]),
)

export function isDenialCode(code: string): code is DenialCode {
  return ENTRY_BY_CODE.has(code)
}

/** The three filled parts for a code, or null when the code has no row. */
export function denialParts(code: string, lang: CopyLang, vars: CopyVars): CopyParts | null {
  const entry = ENTRY_BY_CODE.get(code)
  if (!entry) return null
  const values: Record<string, string> =
    lang === 'ar'
      ? { action: vars.action.ar, item: ltrRun(vars.item), date: vars.date ?? '' }
      : { action: vars.action.en, item: vars.item, date: vars.date ?? '' }
  const template = entry[lang]
  return {
    what: fill(template.what, values),
    why: fill(template.why, values),
    next: fill(template.next, values),
  }
}

/**
 * The denial for an item that does not exist and for one that is denied (PRM-421 rule 4).
 * Both callers use this, so the two messages are the same string by construction.
 */
export function missingItemParts(item: string, lang: CopyLang): CopyParts {
  const parts = denialParts('not_shared', lang, {
    action: { en: '', ar: '' },
    item,
  })
  if (!parts) throw new Error('not_shared copy row is missing')
  return parts
}

export interface DenialBody {
  readonly code: string
  readonly message: string
  readonly request_id: string
}

/** The API error body (PRM-422 rule 3): code, base message and request id. */
export function denialBody(input: {
  code: string
  lang: CopyLang
  vars: CopyVars
  requestId: string
}): DenialBody | null {
  const parts = denialParts(input.code, input.lang, input.vars)
  if (!parts) return null
  return {
    code: input.code,
    message: `${parts.what} ${parts.why} ${parts.next}`,
    request_id: input.requestId,
  }
}

export interface ClientDenialView {
  readonly known: boolean
  readonly text: string
  readonly code: string
  readonly requestId: string
}

/**
 * What a client shows for an error body (PRM-422 rules 4 and 5). A known code renders the table.
 * An unknown code renders the base message from the body and the code, never a generic line.
 */
export function clientDenialView(body: DenialBody, knownCodes: readonly string[]): ClientDenialView {
  return {
    known: knownCodes.includes(body.code),
    text: body.message,
    code: body.code,
    requestId: body.request_id,
  }
}

const FORBIDDEN_CLAIMS: readonly RegExp[] = [
  /\bsafe\b/i,
  /\bimpossible\b/i,
  /\bcannot be identified\b/i,
  /\bguarantee/i,
  /آمن/,
  /مستحيل/,
  /لا يمكن تحديد هوية/,
]

export interface CopyProblem {
  readonly code: DenialCode
  readonly lang: CopyLang | 'both'
  readonly problem: string
}

/**
 * Checks one row against the copy rules (PRM-428 rules 1 to 3, PRM-423 rules 2 and 5). It does
 * not check the review date; {@link releaseGaps} does that.
 */
export function copyProblems(entry: DenialCopyEntry): CopyProblem[] {
  const out: CopyProblem[] = []
  for (const lang of ['en', 'ar'] as const) {
    const parts = entry[lang]
    const named: Array<[string, string]> = [
      ['what', parts.what],
      ['why', parts.why],
      ['next', parts.next],
    ]
    for (const [name, text] of named) {
      if (text.trim() === '') out.push({ code: entry.code, lang, problem: `${name} is empty` })
      if (text.trim().toLowerCase() === 'forbidden') {
        out.push({ code: entry.code, lang, problem: `${name} is the bare word forbidden` })
      }
      if (lang === 'ar' && Array.from(text).length > ARABIC_PART_CAP) {
        out.push({ code: entry.code, lang, problem: `${name} is over ${ARABIC_PART_CAP} characters` })
      }
      if (FORBIDDEN_CLAIMS.some((re) => re.test(text))) {
        out.push({ code: entry.code, lang, problem: `${name} makes a claim the system cannot keep` })
      }
    }
  }
  return out
}

/** Every row that is not ready for release: a copy problem, or no review date (PRM-428 rule 5). */
export function releaseGaps(table: readonly DenialCopyEntry[] = DENIAL_COPY): CopyProblem[] {
  const gaps: CopyProblem[] = []
  for (const entry of table) {
    gaps.push(...copyProblems(entry))
    if (entry.reviewedAt === null) {
      gaps.push({ code: entry.code, lang: 'both', problem: 'review date missing' })
    }
  }
  return gaps
}

export type LayerOutcome =
  | { readonly kind: 'allowed' }
  | { readonly kind: 'decision_denied'; readonly code: DenialCode }
  | { readonly kind: 'unavailable'; readonly reason: 'timeout' | 'server_error' | 'network' | 'layer_failure' }

export type OutcomeView =
  | { readonly view: 'none' }
  | { readonly view: 'denial'; readonly code: DenialCode }
  | { readonly view: 'error' }

/** PRM-426: only a decision becomes a denial. Every failure is an error with a retry. */
export function outcomeView(outcome: LayerOutcome): OutcomeView {
  if (outcome.kind === 'allowed') return { view: 'none' }
  if (outcome.kind === 'decision_denied') return { view: 'denial', code: outcome.code }
  return { view: 'error' }
}

/** The error state copy. It names the failure in one clause and never suggests asking an owner. */
export const ERROR_COPY: Readonly<Record<CopyLang, CopyParts>> = {
  en: {
    what: 'We could not check your access just now.',
    why: 'The check failed before it reached a decision.',
    next: 'Try again in a moment.',
  },
  ar: {
    what: 'تعذّر التحقق من صلاحيتك الآن.',
    why: 'فشل التحقق قبل الوصول إلى قرار.',
    next: 'حاول مرة أخرى بعد لحظة.',
  },
}

/** Chrome strings for the denial component. They are not denial copy. */
export const DENIAL_CHROME: Readonly<Record<CopyLang, { icon: string; details: string; action: Record<string, string> }>> = {
  en: {
    icon: 'Access denied',
    details: 'Details',
    action: { ask_owner: 'Ask an owner', request_access: 'Request access', open_elsewhere: 'Open in another workspace' },
  },
  ar: {
    icon: 'تم رفض الوصول',
    details: 'التفاصيل',
    action: { ask_owner: 'اسأل أحد المالكين', request_access: 'اطلب الوصول', open_elsewhere: 'افتح في مساحة عمل أخرى' },
  },
}
