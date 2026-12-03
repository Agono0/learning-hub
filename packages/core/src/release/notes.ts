/**
 * Release notes (spec 22/03 REL-408).
 *
 * A release note says what shipped and what did not. The second half is the
 * part that gets skipped, so it is required by the type: a note cannot be
 * built without a "Not done" list, and an empty list must be an explicit,
 * recorded statement rather than an omission.
 */

import type { ReleaseChannel } from './version'

export interface ReleaseNotesInput {
  readonly version: string
  readonly channel: ReleaseChannel
  readonly added: readonly string[]
  readonly fixed: readonly string[]
  /** What this release does not do yet. May be empty only with `notDoneReviewed`. */
  readonly notDone: readonly string[]
  /** True when a person looked at the gaps and confirmed the list is complete. */
  readonly notDoneReviewed: boolean
  /** Optional known issues with a workaround, kept separate from gaps. */
  readonly knownIssues?: readonly string[]
}

export const EMPTY_GAP_STATEMENT = 'Nothing known: this list was reviewed and no gap was left open.'

/**
 * Build the markdown body for a GitHub release. Throws when the "Not done"
 * list is empty and nobody confirmed that it is complete.
 */
export function buildReleaseNotes(input: ReleaseNotesInput): string {
  if (input.notDone.length === 0 && !input.notDoneReviewed) {
    throw new Error(
      'Release notes need a "Not done" list, or notDoneReviewed: true when the list was checked and is empty',
    )
  }
  const section = (title: string, items: readonly string[]): string[] =>
    items.length === 0
      ? [`## ${title}`, '', '- Nothing.', '']
      : [`## ${title}`, '', ...items.map((i) => `- ${i}`), '']
  const gaps = input.notDone.length === 0 ? [EMPTY_GAP_STATEMENT] : input.notDone
  const lines: string[] = [
    `# ${input.version} (${input.channel})`,
    '',
    ...section('Added', input.added),
    ...section('Fixed', input.fixed),
    ...section('Not done', gaps),
  ]
  if (input.knownIssues && input.knownIssues.length > 0) {
    lines.push(...section('Known issues', input.knownIssues))
  }
  return lines.join('\n').trimEnd() + '\n'
}

export interface ReleaseNoteCheck {
  readonly ok: boolean
  readonly missingSections: string[]
}

/** Check a note that already exists, e.g. one a workflow wrote. */
export function checkReleaseNotes(markdown: string): ReleaseNoteCheck {
  const required = ['## Added', '## Fixed', '## Not done']
  const missingSections = required.filter((heading) => !markdown.includes(heading))
  const notDoneBody = markdown.split('## Not done')[1] ?? ''
  if (!notDoneBody.trim()) missingSections.push('## Not done body')
  return { ok: missingSections.length === 0, missingSections }
}
