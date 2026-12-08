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
 */
import { DatabaseError } from '@learning-hub/core/databases/index'
import { currentAppLocale } from '@/lib/app-locale'
import { localizedCatalogText } from '@/lib/failure-words'
import { writeFailureText } from '@/lib/write-failure'

/**
 * @param locale the language the reader is reading, from the surface that knows it. Left out, it is
 * the language on the page, which is what a caller with no `locale` prop has.
 */
export function databaseRefusalText(
  err: unknown,
  what: string,
  locale: string = currentAppLocale(),
): string {
  if (err instanceof DatabaseError) {
    // A key resolves only in a catalog this reader's language actually has: a half-loaded catalog
    // would otherwise show a dotted key, and the English sentence is better than that.
    const words = err.messageKey ? localizedCatalogText(err.messageKey, locale) : null
    if (words) return words
    if (err.message.trim() !== '') return err.message
  }
  return writeFailureText(err, what)
}
