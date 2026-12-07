/**
 * Pure helpers for the owner's form tools (FFM-008 UI, FRS-005 panel,
 * FFM-006 rule 10): read a version diff as sentences, total the abuse
 * counters, and state the daily storage line. No React, no fetch.
 */
import type { VersionDiff } from '@learning-hub/core/forms'
import { formatBytes } from './form-fill'

/** One line per change, with labels (not ids) where the field is known. */
export function describeDiff(diff: VersionDiff, labelOf: (fieldId: string) => string): string[] {
  const lines: string[] = []
  for (const id of diff.added) lines.push(`Added: ${labelOf(id)}`)
  for (const id of diff.removed) lines.push(`Removed: ${labelOf(id)}`)
  for (const c of diff.changed)
    lines.push(
      c.before === c.after
        ? `Changed: ${c.after} (required flag, help or rules)`
        : `Renamed or changed: ${c.before} to ${c.after}`,
    )
  return lines
}

/** The isolation the rest of the app uses for a figure inside a sentence (see
 * `lib/studio-a11y.ts`): a left-to-right run that the bidi algorithm cannot reorder. */
const LRI = '\u2066'
const PDI = '\u2069'

const figure = (text: string): string => `${LRI}${text}${PDI}`

/** One reader-facing label per kind the intake router emits. A kind with no entry here
 * prints as its own code, which is how `rate_limited` reached readers (#3346). */
export const ABUSE_KIND_LABEL: Record<string, string> = {
  honeypot: 'Hidden field filled',
  rate_limited: 'Too many requests',
  // Rows written before the router renamed this kind are still in the log; without the
  // entry they would print as the bare code.
  rate: 'Too many requests',
  duplicate: 'Identical repeat',
  validation: 'Failed validation',
  storage_cap: 'Daily upload cap reached',
  plan_limit: 'Plan storage limit reached',
}

/**
 * Which catalog code a refusal kind gets. A kind this build does not know falls back to `other`, never
 * the raw code. The caller writes the template inside `t(` so the surface subset generator sees the
 * family; a key returned from here would be invisible to it and the row would paint English.
 */
export function abuseKindCode(kind: string): string {
  return Object.prototype.hasOwnProperty.call(ABUSE_KIND_LABEL, kind) ? kind : 'other'
}

/** The owner-action codes the form routes write to the log. */
const OWNER_ACTIONS = ['embed.settings.changed', 'form.burst.purged', 'form.deletion.resolved']

/** Which catalog code an owner action gets; an unknown one falls back to `other`. See `abuseKindCode`. */
export function abuseActionCode(action: string): string {
  return OWNER_ACTIONS.includes(action) ? action : 'other'
}

/** Counters per kind over all days, biggest first (FRS-005 rule 7: counts
 * only, never who). */
export function abuseTotals(
  rows: { kind: string; count: number }[],
): { kind: string; label: string; count: number }[] {
  const by = new Map<string, number>()
  for (const r of rows) by.set(r.kind, (by.get(r.kind) ?? 0) + r.count)
  return [...by.entries()]
    .map(([kind, count]) => ({ kind, label: ABUSE_KIND_LABEL[kind] ?? kind, count }))
    .sort((a, b) => b.count - a.count)
}

/** "12 MB of 100 MB used today (12%)". The cap is for the builder only.
 *
 * Each figure is its own left-to-right run. Built as one unisolated string, an Arabic
 * paragraph moved the count to the visual end of the line - "MB of 50 MB used today (24%)
 * 12" - which reads as 50 MB used of 12 total (#3346). */
export function storageLine(usedBytes: number, capBytes: number): string {
  const pct = capBytes > 0 ? Math.min(100, Math.round((usedBytes / capBytes) * 100)) : 0
  const used = figure(formatBytes(usedBytes))
  const cap = figure(formatBytes(capBytes))
  const share = figure(`${pct}%`)
  return `${used} of ${cap} used today (${share})`
}

/** The state a form is in, as a word a reader can read. The workspace badge printed the
 * enum itself (`published`) next to a list chip that said the same state in the page's
 * language, so one state had two renderings and only one of them was a word (#3346). */
const FORM_STATE_LABEL: Record<string, string> = {
  draft: 'Draft',
  published: 'Published',
  scheduled: 'Scheduled',
  closed: 'Closed',
}

export const formStateLabel = (state: string): string => FORM_STATE_LABEL[state] ?? state

/** The published link a builder copies. The web target serves the page at
 * `/f?l=<id>` (a static export cannot host a dynamic `/f/:id` segment). */
export const publicLink = (origin: string, publicId: string) =>
  `${origin}/f?l=${encodeURIComponent(publicId)}`
