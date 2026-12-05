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

export const ABUSE_KIND_LABEL: Record<string, string> = {
  honeypot: 'Hidden field filled',
  rate: 'Too many requests',
  duplicate: 'Identical repeat',
  validation: 'Failed validation',
  storage_cap: 'Daily upload cap reached',
  plan_limit: 'Plan storage limit reached',
}

/** The catalog key for a refusal kind. A kind this build does not know gets a generic label, never the raw code. */
export function abuseKindKey(kind: string): string {
  return Object.prototype.hasOwnProperty.call(ABUSE_KIND_LABEL, kind)
    ? `l7.forms.abuse.kind.${kind}`
    : 'l7.forms.abuse.kind.other'
}

/** The owner-action codes the form routes write to the log. */
const OWNER_ACTIONS = ['embed.settings.changed', 'form.burst.purged', 'form.deletion.resolved']

/** The catalog key for an owner-action code; an unknown code gets a generic label, never the raw code. */
export function abuseActionKey(action: string): string {
  return OWNER_ACTIONS.includes(action)
    ? `l7.forms.abuse.action.${action}`
    : 'l7.forms.abuse.action.other'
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

/** "12 MB of 100 MB used today (12%)". The cap is for the builder only. */
export function storageLine(usedBytes: number, capBytes: number): string {
  const pct = capBytes > 0 ? Math.min(100, Math.round((usedBytes / capBytes) * 100)) : 0
  return `${formatBytes(usedBytes)} of ${formatBytes(capBytes)} used today (${pct}%)`
}

/** The published link a builder copies. The web target serves the page at
 * `/f?l=<id>` (a static export cannot host a dynamic `/f/:id` segment). */
export const publicLink = (origin: string, publicId: string) =>
  `${origin}/f?l=${encodeURIComponent(publicId)}`
