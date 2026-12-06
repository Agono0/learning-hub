/**
 * What to say when a database view refuses a change the person asked for.
 *
 * `writeFailureText` is built from the error's classification and never from its message, because
 * a message can be a server body or a transport detail. A `DatabaseError` thrown by the core's own
 * checks (a date range that ends before it starts, a milestone with no duration) is neither: it is
 * the reason the change was refused, written for the person, and it is thrown before any write.
 * Dropping it turned a refusal into "Couldn't save that change. Try again", which is wrong twice:
 * it does not say why, and a retry cannot fix it. Anything else still goes through the shared words.
 */
import { DatabaseError } from '@learning-hub/core/databases/index'
import { writeFailureText } from '@/lib/write-failure'

export function databaseRefusalText(err: unknown, what: string): string {
  if (err instanceof DatabaseError && err.message.trim() !== '') return err.message
  return writeFailureText(err, what)
}
