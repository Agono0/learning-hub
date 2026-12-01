/**
 * Store submission checklist (spec 22/07 REL-802).
 *
 * The list a build must satisfy before it goes to a store. Each item names the
 * evidence that proves it, so "done" is a fact somebody can check rather than a
 * memory. A blocking item without evidence stops the submission.
 */

export interface ChecklistItem {
  readonly id: string
  readonly area: 'build' | 'store-listing' | 'privacy' | 'accessibility' | 'release-notes'
  /** What must be true. */
  readonly requirement: string
  /** The evidence a person records, e.g. a path or a URL. */
  readonly evidence: string
  /** A missing blocking item stops the submission; the rest are warnings. */
  readonly blocking: boolean
}

export const STORE_CHECKLIST: readonly ChecklistItem[] = [
  {
    id: 'signed-build',
    area: 'build',
    requirement:
      'The uploaded artefact is signed with the release key and its version code is above the last one.',
    evidence: 'the signing log and the version code in the store console',
    blocking: true,
  },
  {
    id: 'version-code',
    area: 'build',
    requirement: 'The version code follows the single-source rule (REL-803).',
    evidence: 'the build identity line in the release workflow log',
    blocking: true,
  },
  {
    id: 'store-channel-build',
    area: 'build',
    requirement: 'The store build is built for the store channel, so the in-app updater is off.',
    evidence: 'the channel in the build identity',
    blocking: true,
  },
  {
    id: 'listing-text',
    area: 'store-listing',
    requirement: 'Title, short description and screenshots match this build and both languages.',
    evidence: 'the store listing draft',
    blocking: true,
  },
  {
    id: 'data-safety',
    area: 'privacy',
    requirement:
      'The data-safety form lists exactly what the app collects, and telemetry can be switched off.',
    evidence: 'the data-safety form and the settings screen',
    blocking: true,
  },
  {
    id: 'content-rating',
    area: 'store-listing',
    requirement: 'The content rating questionnaire is answered for this build.',
    evidence: 'the rating certificate',
    blocking: false,
  },
  {
    id: 'accessibility-statement',
    area: 'accessibility',
    requirement: 'The accessibility statement names what works and what does not.',
    evidence: 'docs/accessibility.md',
    blocking: false,
  },
  {
    id: 'release-notes-gaps',
    area: 'release-notes',
    requirement: 'The release notes include a reviewed "Not done" section.',
    evidence: 'the release notes text',
    blocking: true,
  },
]

export type ChecklistEvidence = Readonly<Record<string, string | undefined>>

export interface SubmissionVerdict {
  readonly ready: boolean
  /** Blocking items with no evidence. */
  readonly missing: readonly ChecklistItem[]
  /** Non-blocking items with no evidence; the submission may proceed. */
  readonly warnings: readonly ChecklistItem[]
}

/**
 * Evaluate recorded evidence. An item counts as done only with a non-empty
 * evidence string; an empty string is the same as absent, so a placeholder
 * cannot pass.
 */
export function evaluateStoreSubmission(evidence: ChecklistEvidence): SubmissionVerdict {
  const missing: ChecklistItem[] = []
  const warnings: ChecklistItem[] = []
  for (const item of STORE_CHECKLIST) {
    const recorded = evidence[item.id]?.trim()
    if (recorded) continue
    if (item.blocking) missing.push(item)
    else warnings.push(item)
  }
  return { ready: missing.length === 0, missing, warnings }
}
