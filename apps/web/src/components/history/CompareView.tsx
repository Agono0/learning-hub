'use client'
import React, { useState } from 'react'
import type { DiffEntry, VersionDiff } from '@learning-hub/core/history/index'

/** Equal once every run of whitespace is one space: a whitespace-only edit is not a text edit. */
function sameWordsButWhitespace(entry: DiffEntry): boolean {
  if (entry.before === undefined || entry.after === undefined) return false
  const squash = (text: string) => text.replace(/\s+/g, ' ').trim()
  return squash(entry.before) === squash(entry.after)
}

/** HIS-025 rule 4: formatting-only and whitespace-only edits are grouped, not mixed with text. */
export function isFormattingOnly(entry: DiffEntry): boolean {
  return entry.formattingOnly === true || sameWordsButWhitespace(entry)
}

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
        {entries.slice(0, 50).map((e) => {
          // A block the diff could split carries word spans; an empty list is treated as none.
          const spans = e.words && e.words.length > 0 ? e.words : null
          return (
            <li
              key={`${title}-${e.id}`}
              className="rounded-lg border border-neutral-200 p-2 text-sm dark:border-neutral-700"
            >
              <span className="text-xs uppercase opacity-60">{e.type}</span>
              {spans && (
                <p dir="auto" className="whitespace-pre-wrap break-words">
                  {spans.map((span, index) =>
                    span.op === 'same' ? (
                      <span key={index}>{span.text}</span>
                    ) : span.op === 'add' ? (
                      <ins
                        key={index}
                        className="bg-status-success-strong/15 text-status-success-text no-underline"
                      >
                        {span.text}
                      </ins>
                    ) : (
                      <del key={index} className="bg-danger-soft text-danger-text">
                        {span.text}
                      </del>
                    ),
                  )}
                </p>
              )}
              {!spans && side !== 'after' && e.before !== undefined && (
                <p dir="auto" className="whitespace-pre-wrap break-words opacity-80">
                  {side === 'both' ? 'Before: ' : ''}
                  {e.before || '(no text)'}
                </p>
              )}
              {!spans && side !== 'before' && e.after !== undefined && (
                <p dir="auto" className="whitespace-pre-wrap break-words">
                  {side === 'both' ? 'After: ' : ''}
                  {e.after || '(no text)'}
                </p>
              )}
            </li>
          )
        })}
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
  // Formatting-only changes stay hidden until the reader asks for them, so a restyle does not bury
  // the text edits it came with (HIS-025 rule 4).
  const [showFormatting, setShowFormatting] = useState(false)
  const textChanges = diff.changed.filter((entry) => !isFormattingOnly(entry))
  const formattingOnly = diff.changed.filter(isFormattingOnly)
  const total = diff.added.length + diff.removed.length + diff.moved.length + diff.changed.length
  return (
    <div aria-label={`Changes from ${fromLabel} to ${toLabel}`}>
      <p className="text-sm">
        {fromLabel} to {toLabel}: {diff.added.length} added, {diff.removed.length} removed,{' '}
        {textChanges.length} changed, {diff.moved.length} moved, {diff.unchanged} unchanged.
      </p>
      {formattingOnly.length > 0 && (
        <p className="mt-1 text-sm opacity-70">
          {formattingOnly.length} block{formattingOnly.length === 1 ? '' : 's'} changed formatting
          only.
        </p>
      )}
      {total === 0 && <p className="mt-2 text-sm opacity-70">No block differences.</p>}
      <Section title="Added" entries={diff.added} side="after" />
      <Section title="Removed" entries={diff.removed} side="before" />
      <Section title="Changed" entries={textChanges} side="both" />
      <Section title="Moved" entries={diff.moved} side="both" />
      {formattingOnly.length > 0 && (
        <section className="mt-3">
          <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={showFormatting}
              onChange={(event) => setShowFormatting(event.target.checked)}
            />
            Show formatting
          </label>
          {showFormatting && (
            <Section title="Formatting only" entries={formattingOnly} side="both" />
          )}
        </section>
      )}
      <p className="mt-3 text-xs opacity-70">
        Blocks are matched by id. A paragraph edited in the Markdown box shows as one removed and
        one added block.
      </p>
    </div>
  )
}
