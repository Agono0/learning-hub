/**
 * The states a /scene session lands in besides "a scene was chosen and it plays" (spec 08, files
 * 74, 79, 83, 87, 55 and 66). Pure rules; the screen and the page read them and nothing here
 * touches a DOM.
 *
 * Ids named in a comment sit on the line that enforces them. An id that is not in this file or in
 * the component that calls it is not enforced by this slice.
 */

/** AMB-7203 rule 3, AMB-8101 rule 3: a third failure in a row offers no further retry. */
export const SCENE_RETRY_LIMIT = 3

export type RetryOffer = 'retry' | 'none'

/**
 * AMB-7203 rule 1 and AMB-8101 rule 1: a failure offers one more try started by the user.
 * AMB-7203 rule 2 and AMB-8101 rule 2: nothing here schedules a retry, so there is no timer to
 * test for; the page reads this once per render and the user's tap is the only caller of refetch.
 */
export function retryOffer(failures: number): RetryOffer {
  return failures >= SCENE_RETRY_LIMIT ? 'none' : 'retry'
}

export type SceneRestore<T extends { id: string }> =
  | { kind: 'saved'; row: T }
  | { kind: 'first'; row: T }
  | { kind: 'saved-missing' }
  | { kind: 'empty' }

/**
 * Which scene the screen opens on. A saved choice that is no longer installed is never swapped for
 * another scene (AMB-7201 rule 3: no silent substitute; AMB-5802 rule 5: never picks another
 * installed scene in place of the removed one). With no saved choice at all the first installed
 * scene opens, which is the first-run path.
 */
export function restoreScene<T extends { id: string }>(
  savedId: string | null,
  rows: readonly T[],
): SceneRestore<T> {
  if (rows.length === 0) return { kind: 'empty' }
  if (savedId === null || savedId === '') return { kind: 'first', row: rows[0] as T }
  const saved = rows.find((row) => row.id === savedId)
  return saved ? { kind: 'saved', row: saved } : { kind: 'saved-missing' }
}
