/**
 * The mail provider adapter the deletion notices were missing (#3808, REL-1903 rule 6).
 *
 * The tree carries no mail library on purpose: a provider brings a domain, a reputation, bounce
 * handling and credentials, and those are the owner's decisions, not a dependency someone adds in a
 * fix. What is left once the provider is a decision is one HTTP POST, and that is what this file is:
 * an operator configures the endpoint, the key and the From address in the environment, and the
 * adapter sends the message the notifier built.
 *
 * The body is the shape most providers accept (`from`, `to`, `subject`, `text`), so an adapter that
 * speaks a different shape is a second small function rather than a rewrite of the callers.
 *
 * Two rules, both of them the notifier's contract:
 *
 *   - nothing configured means no transport at all (`createPinnedMailTransport` returns null), so the
 *     notifier throws "mail is not configured" and the sweep puts the reminder claim back instead of
 *     spending it on a message nobody sent;
 *   - a response that is not 2xx throws. A provider that accepts the connection and rejects the
 *     message is a delivery that did not happen, and reporting it as sent would be the same false
 *     promise in a quieter form.
 *
 * The POST goes through the address-pinned transport (`./pinned-fetch`), so the endpoint is resolved
 * and checked the same way every other delivery in this tree is: a hostname that answers with a
 * private address is refused rather than dialled.
 */
import { createPinnedNodePost, type PinnedFetchOptions } from './pinned-fetch'
import type { MailMessage, MailTransport } from '../deletion/mail'

export type { MailMessage, MailTransport }

/** The endpoint that accepts a send. A provider's own API URL, set by the operator. */
export const MAIL_URL_ENV = 'MAIL_API_URL'
/** The bearer token for that endpoint. */
export const MAIL_KEY_ENV = 'MAIL_API_KEY'
/** The From address the provider has verified. */
export const MAIL_FROM_ENV = 'MAIL_FROM'

/** How long a send may take before it counts as not delivered. */
export const MAIL_TIMEOUT_MS = 15_000

/**
 * What is missing from the environment, as a sentence an operator can act on, or null when the
 * adapter can be built. A half-configured sender is a worse promise than an honest gap, so this
 * names every missing variable rather than failing on the first.
 */
export function mailConfigProblem(env: Record<string, string | undefined>): string | null {
  const missing = [MAIL_URL_ENV, MAIL_KEY_ENV, MAIL_FROM_ENV].filter((name) => {
    const value = env[name]
    return value === undefined || value.trim() === ''
  })
  if (missing.length === 0) return null
  return `mail is not configured on this host: set ${missing.join(', ')} to send the deletion notices by mail`
}

/** True when the adapter can be built. The notifier's own check, stated once. */
export function mailConfigured(env: Record<string, string | undefined>): boolean {
  return mailConfigProblem(env) === null
}

/**
 * The adapter, or null when the environment does not configure one.
 *
 * `post` exists so a test can pin the request without a network: the shape sent is the contract, and
 * it is the one thing a provider integration gets wrong quietly.
 */
export function createPinnedMailTransport(
  env: Record<string, string | undefined>,
  opts: PinnedFetchOptions & {
    readonly post?: (url: string, init?: RequestInit) => Promise<Response>
    readonly timeoutMs?: number
  } = {},
): MailTransport | null {
  const problem = mailConfigProblem(env)
  if (problem !== null) return null
  const url = (env[MAIL_URL_ENV] ?? '').trim()
  const key = (env[MAIL_KEY_ENV] ?? '').trim()
  const from = (env[MAIL_FROM_ENV] ?? '').trim()
  const post = opts.post ?? createPinnedNodePost(opts)
  const timeoutMs = opts.timeoutMs ?? MAIL_TIMEOUT_MS
  return {
    async send(message: MailMessage) {
      const response = await post(url, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          from,
          to: message.to,
          subject: message.subject,
          text: message.text,
        }),
        redirect: 'manual',
        signal: AbortSignal.timeout(timeoutMs),
      })
      if (!response.ok) {
        throw new Error(
          `the mail provider answered ${response.status}, so the message was not accepted`,
        )
      }
      return { status: response.status }
    },
  }
}
