/**
 * The language of billing mail (MLL-001 to MLL-003, spec 15.83).
 *
 * Which language billing mail arrives in, and who decides. The invoice document's
 * language is chosen per workspace; the mail carrying it is a separate artifact
 * with its own choice, and the two agree by default without being chained.
 *
 * The rules this module holds:
 *
 * - The default follows the invoice language (rule 1): a French invoice inside an
 *   English mail is a small absurdity the settings should not require two trips
 *   to fix.
 * - The override is one per-workspace setting, not per mail kind (rule 2).
 * - The setting applies to future mail only (rule 3): a sent mail's language is a
 *   fact about a sent mail.
 * - Figures, dates and currency inside the mail follow the workspace's billing
 *   format rules whatever the mail language (rule 4).
 */
import { message, type Message } from '../i18n/message'

/**
 * The languages the app ships. Kept local rather than imported so this module
 * stands alone: the invoice language arrives as a value from the invoice
 * generator, and the mail language only needs to agree with it by default.
 */
export const BILLING_MAIL_LANGUAGES = ['en', 'ar'] as const
export type BillingMailLanguage = (typeof BILLING_MAIL_LANGUAGES)[number]

export const BILLING_MAIL_KINDS = [
  'invoice',
  'renewal-reminder',
  'payment-failed',
  'receipt',
  'plan-warning',
  'void-notice',
] as const
export type BillingMailKind = (typeof BILLING_MAIL_KINDS)[number]

export type MailLanguageDecision =
  | {
      ok: true
      language: BillingMailLanguage
      source: 'invoice-language-default' | 'workspace-override'
      /** Rule 3. */
      appliesToFutureMailOnly: true
      /** Rule 4: formatting is a separate axis. */
      figuresFollowBillingFormat: true
    }
  | { ok: false; reason: string }

/** Resolve the mail language: the override if set, else the invoice language. */
export function resolveMailLanguage(input: {
  override: string | null
  invoiceLanguage: BillingMailLanguage
}): MailLanguageDecision {
  if (input.override === null) {
    return {
      ok: true,
      language: input.invoiceLanguage,
      source: 'invoice-language-default',
      appliesToFutureMailOnly: true,
      figuresFollowBillingFormat: true,
    }
  }
  if (!(BILLING_MAIL_LANGUAGES as readonly string[]).includes(input.override)) {
    return { ok: false, reason: 'billing mail must be written in a language the app ships' }
  }
  return {
    ok: true,
    language: input.override as BillingMailLanguage,
    source: 'workspace-override',
    appliesToFutureMailOnly: true,
    figuresFollowBillingFormat: true,
  }
}

export type MailLanguageChangeDecision =
  | {
      ok: true
      language: BillingMailLanguage | null
      audit: { action: 'workspace.billing_mail_language_changed'; to: BillingMailLanguage | null }
      appliesToFutureMailOnly: true
    }
  | { ok: false; reason: string }

/** Change the override. Owner only; null returns to following the invoice language. */
export function decideMailLanguageChange(input: {
  actorIsOwner: boolean
  next: string | null
}): MailLanguageChangeDecision {
  if (!input.actorIsOwner)
    return { ok: false, reason: 'only the owner changes the billing mail language' }
  if (input.next === null) {
    return {
      ok: true,
      language: null,
      audit: { action: 'workspace.billing_mail_language_changed', to: null },
      appliesToFutureMailOnly: true,
    }
  }
  if (!(BILLING_MAIL_LANGUAGES as readonly string[]).includes(input.next)) {
    return { ok: false, reason: 'billing mail must be written in a language the app ships' }
  }
  return {
    ok: true,
    language: input.next as BillingMailLanguage,
    audit: {
      action: 'workspace.billing_mail_language_changed',
      to: input.next as BillingMailLanguage,
    },
    appliesToFutureMailOnly: true,
  }
}

/** The settings control's own line, stating the default (rule 1). */
export function mailLanguageNote(input: {
  override: BillingMailLanguage | null
  invoiceLanguage: BillingMailLanguage
}): Message {
  return input.override === null
    ? message('billing.records.mail.follows', { language: input.invoiceLanguage })
    : message('billing.records.mail.override', {
        mail: input.override,
        invoice: input.invoiceLanguage,
      })
}

/**
 * One rendered mail: the language applies to the words, and the figures are
 * handed in already formatted by the billing rules (rule 4).
 */
export function renderMail(input: {
  language: BillingMailLanguage
  kind: BillingMailKind
  subject: Record<BillingMailLanguage, string>
  formattedFigures: readonly string[]
}): { subject: string; language: BillingMailLanguage; kind: BillingMailKind; figures: string[] } {
  return {
    subject: input.subject[input.language],
    language: input.language,
    kind: input.kind,
    figures: [...input.formattedFigures],
  }
}
