/**
 * Updater failure kinds and plain copy (spec 25/10 PLAT-156). The updater
 * plugin throws strings or Errors with free text, so the match is on common
 * wording and falls back to "other". Nothing here touches the running version.
 */
export type UpdateFailureKind = 'verification' | 'downgrade' | 'network' | 'other'

export function classifyUpdateError(err: unknown): UpdateFailureKind {
  const text = (err instanceof Error ? err.message : typeof err === 'string' ? err : '')
    .toLowerCase()
    .slice(0, 400)
  if (/signature|verif|checksum|hash|tamper/.test(text)) return 'verification'
  if (/downgrade|older|lower version|not newer/.test(text)) return 'downgrade'
  if (/network|timed? ?out|offline|dns|connect|fetch|unreachable|status code|http/.test(text))
    return 'network'
  return 'other'
}

export function updateFailureText(kind: UpdateFailureKind): string {
  switch (kind) {
    case 'verification':
      return 'The update did not pass its safety check, so it was not installed. Your current version is untouched. Try again.'
    case 'downgrade':
      return 'That package is older than the version you have, so it was not installed.'
    case 'network':
      return 'The update could not be downloaded. Check your connection and try again.'
    default:
      return 'The update could not be installed. Your current version is untouched. Try again.'
  }
}
