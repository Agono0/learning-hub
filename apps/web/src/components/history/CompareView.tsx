'use client'
import React from 'react'
import type { DiffEntry, VersionDiff } from '@learning-hub/core/history/index'

function Section({
  title,
  entries,
  side,
}: {
  title: string
  entries: DiffEntry[]
  side: 'before' | 'after' | 'both'
}) {
  if (entries.length === 0) return null
  return (
    <section className="mt-3">
      <h4 className="text-sm font-medium">
        {title} ({entries.length})
      </h4>
      <ul className="mt-1 space-y-1">
        {entries.slice(0, 50).map((e) => (
          <li
            key={`${title}-${e.id}`}
            className="rounded-lg border border-neutral-200 p-2 text-sm dark:border-neutral-700"
          >
            <span className="text-xs uppercase opacity-60">{e.type}</span>
            {side !== 'after' && e.before !== undefined && (
              <p dir="auto" className="whitespace-pre-wrap break-words opacity-80">
                {side === 'both' ? 'Before: ' : ''}
                {e.before || '(no text)'}
              </p>
            )}
            {side !== 'before' && e.after !== undefined && (
              <p dir="auto" className="whitespace-pre-wrap break-words">
                {side === 'both' ? 'After: ' : ''}
                {e.after || '(no text)'}
              </p>
            )}
          </li>
        ))}
      </ul>
      {entries.length > 50 && (
        <p className="mt-1 text-xs opacity-70">Showing the first 50 of {entries.length}.</p>
      )}
    </section>
  )
}

/** Block level comparison of two versions, matched by block id. */
export function CompareView({
  diff,
  fromLabel,
  toLabel,
}: {
  diff: VersionDiff
  fromLabel: string
  toLabel: string
}) {
  const total = diff.added.length + diff.removed.length + diff.moved.length + diff.changed.length
  return (
    <div aria-label={`Changes from ${fromLabel} to ${toLabel}`}>
      <p className="text-sm">
        {fromLabel} to {toLabel}: {diff.added.length} added, {diff.removed.length} removed,{' '}
        {diff.changed.length} changed, {diff.moved.length} moved, {diff.unchanged} unchanged.
      </p>
      {total === 0 && <p className="mt-2 text-sm opacity-70">No block differences.</p>}
      <Section title="Added" entries={diff.added} side="after" />
      <Section title="Removed" entries={diff.removed} side="before" />
      <Section title="Changed" entries={diff.changed} side="both" />
      <Section title="Moved" entries={diff.moved} side="both" />
      <p className="mt-3 text-xs opacity-70">
        Blocks are matched by id. A paragraph edited in the Markdown box shows as one removed and
        one added block.
      </p>
    </div>
  )
}
