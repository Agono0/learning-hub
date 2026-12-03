/**
 * Sharing a reading item without leaking annotations (spec 18/09 RDX-004).
 *
 * Sharing a book shares the file and nothing else. Annotations, statistics and transcripts are separate rows with
 * their own audience, because the file is what the reader meant to lend and the marginalia is what they forgot they
 * had written. Statistics are never shared with anyone but the reader unless they choose it, a shared transcript is
 * marked as machine made where it appears, and revoking the file revokes the derived shares made in the same dialog:
 * a transcript of a book nobody can open is not a share anyone intended to keep.
 */

export type ShareKind = 'file' | 'annotations' | 'statistics' | 'transcripts'

export const SHARE_KINDS: readonly ShareKind[] = [
  'file',
  'annotations',
  'statistics',
  'transcripts',
]

export type Audience = 'none' | 'link' | 'people'

export interface ShareChoices {
  file: Audience
  annotations: Audience
  statistics: Audience
  transcripts: Audience
}

/** Only the file is shared by default; everything else starts private. */
export function defaultShare(): ShareChoices {
  return { file: 'none', annotations: 'none', statistics: 'none', transcripts: 'none' }
}

/** Choosing the file in the dialog is the common case, so this is the one-line default the dialog starts from. */
export function shareFileOnly(audience: Audience = 'link'): ShareChoices {
  return { ...defaultShare(), file: audience }
}

export interface ShareRow {
  kind: ShareKind
  audience: Audience
  /** Statistics can be turned on, but the row says they were private by default. */
  noteKey: string | null
}

export function shareRows(choices: ShareChoices): ShareRow[] {
  return SHARE_KINDS.map((kind) => ({
    kind,
    audience: choices[kind],
    noteKey:
      kind === 'statistics' && choices.statistics !== 'none' ? 'l6.share.statsExplicit' : null,
  }))
}

/** A shared transcript says it is machine made wherever it is shown. */
export function transcriptMark(choices: ShareChoices): string | null {
  return choices.transcripts === 'none' ? null : 'l6.share.machineMade'
}

/**
 * Revoking the file revokes the derived shares made in the same dialog. It never revokes a share the reader made
 * separately for an annotation, which is a different decision with a different audience.
 */
export function revokeFile(
  choices: ShareChoices,
  madeInSameDialog: readonly ShareKind[],
): ShareChoices {
  const next: ShareChoices = { ...choices, file: 'none' }
  for (const kind of madeInSameDialog) {
    if (kind !== 'file') next[kind] = 'none'
  }
  return next
}

/** One sentence saying what a recipient will see, built from what is actually shared. */
export function summarySentence(choices: ShareChoices): string {
  const shared = SHARE_KINDS.filter((kind) => choices[kind] !== 'none')
  if (shared.length === 0) return 'l6.share.summary.nothing'
  if (shared.length === 1 && shared[0] === 'file') return 'l6.share.summary.fileOnly'
  return 'l6.share.summary.more'
}
