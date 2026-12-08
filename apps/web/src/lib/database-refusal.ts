/**
 * What to say when a database view refuses a change the person asked for.
 *
 * `writeFailureText` is built from the error's classification and never from its message, because
 * a message can be a server body or a transport detail. A `DatabaseError` thrown by the core's own
 * checks (a date range that ends before it starts, a milestone with no duration) is neither: it is
 * the reason the change was refused, written for the person, and it is thrown before any write.
 * Dropping it turned a refusal into "Couldn't save that change. Try again", which is wrong twice:
 * it does not say why, and a retry cannot fix it. Anything else still goes through the shared words.
 *
 * The message itself is English, because core writes it for a log line and an API body as well as
 * for a screen. A refusal that is meant to be read carries a catalog key beside it
 * (`DatabaseError.messageKey`, `packages/core/src/databases/refusals.ts`), and this is where the
 * reader's language wins: the key resolves in the reader's own catalog when that catalog is in
 * memory, and the English message is what shows when it is not (#3391). A refusal with no key keeps
 * the message, which is every other refusal in `packages/core/src/databases` today.
 *
 * The same refusal reaches a view two ways. A check the core runs in the browser throws a
 * `DatabaseError`; a check the server runs answers with the API's refusal, and the key rides in the
 * answer's `detail` beside the code (`apps/web/src/server/handlers/databases/route.ts`). Both are
 * read here, so the sentence follows the reader's language whichever side refused the change.
 */
import { DatabaseError } from '@learning-hub/core/databases/index'
import { currentAppLocale } from '@/lib/app-locale'
import { localizedCatalogText } from '@/lib/failure-words'
import { HubApiError } from '@/lib/transport'
import { writeFailureText } from '@/lib/write-failure'

/**
 * The catalog key a refusal carries, or null when it carries none. A key that is not a non-empty
 * string is no key: a dotted name on screen is worse than the words this file already has.
 */
function refusalKey(err: unknown): string | null {
  const key =
    err instanceof DatabaseError
      ? err.messageKey
      : err instanceof HubApiError && err.detail && typeof err.detail === 'object'
        ? (err.detail as { messageKey?: unknown }).messageKey
        : undefined
  return typeof key === 'string' && key !== '' ? key : null
}

/**
 * @param locale the language the reader is reading, from the surface that knows it. Left out, it is
 * the language on the page, which is what a caller with no `locale` prop has.
 */
export function databaseRefusalText(
  err: unknown,
  what: string,
  locale: string = currentAppLocale(),
): string {
  // A key resolves only in a catalog this reader's language actually has: a half-loaded catalog
  // would otherwise show a dotted key, and the English sentence is better than that.
  const key = refusalKey(err)
  const words = key ? localizedCatalogText(key, locale) : null
  if (words) return words
  if (err instanceof DatabaseError && err.message.trim() !== '') return err.message
  return writeFailureText(err, what)
}

/**
 * The words for one refusal inside a bulk plan, in the reader's language when that language has a
 * catalog for it.
 *
 * A bulk change refuses row by row, and each reason is a `BulkRefusal`: the core's English message
 * plus, when the refusal is one a person reads, the catalog key beside it
 * (`packages/core/src/databases/bulk-rows.ts`). The panel printed `message` alone, so a reader in
 * Arabic got the reason in English under an Arabic frame. Same rule as above: the key wins only
 * when this reader's language actually has it, and a refusal with no key keeps its message.
 */
export function bulkRefusalText(
  row: { message: string; messageKey?: string },
  locale: string = currentAppLocale(),
): string {
  const words = row.messageKey ? localizedCatalogText(row.messageKey, locale) : null
  return words ?? row.message
}

/**
 * The error a refused bulk plan becomes where a view shows the answer as a failure.
 *
 * A plan that refused rows answers 200 with the rows it refused and why, and a view that shows that
 * as a failure throws. Building the error from the messages alone dropped the key that came with
 * them, so the surface had a plain error with no key and `databaseRefusalText` above fell back to
 * the shared words: the reason reached the reader in English under an Arabic frame, which is the
 * defect #3391 is about. The messages are still joined as before, and the key rides with them.
 *
 * One sentence stands for the whole action, so a key is used only when every refused row carries
 * that same key. A plan with no key, or with rows refused for different reasons, stays the plain
 * error it was and keeps the words that surface already had.
 */
export function refusedPlanError(refused: { message: string; messageKey?: string }[]): Error {
  const message = refused.map((row) => row.message).join('; ')
  const keys = new Set(refused.map((row) => row.messageKey ?? ''))
  const [onlyKey] = [...keys]
  if (keys.size !== 1 || !onlyKey) return new Error(message)
  return new DatabaseError('invalid_value', message, onlyKey)
}
