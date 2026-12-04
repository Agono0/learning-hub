'use client'

/**
 * The glossary's three views, kept presentational so each one can be rendered in a test without a
 * network (spec 18.57, TXM-002 to TXM-007).
 *
 * - `HighlightedText` is TXM-002: a text with the known terms underlined. The offsets come from
 *   `findTermMatches`, which folds Arabic diacritics and letter variants and maps every hit back to
 *   the offsets of the text the reader sees, so the underline lands on the word and not near it.
 * - `CourseGlossaryView` is TXM-004: one entry per folded spelling, every source document kept, and
 *   two different definitions shown as a conflict rather than one silently winning.
 * - `LookupView` is TXM-003: a lookup answer, or the fallback sentence when the platform has no
 *   dictionary for the language. It is never a blank panel.
 */
import type { ReactNode } from 'react'
import {
  findTermMatches,
  type GlossaryEntry,
  type Term,
  type TermMatch,
} from '@learning-hub/core/terms'
import { Badge, Callout, EmptyState, Panel } from '@/ui'

export interface HighlightedTextProps {
  text: string
  terms: Term[]
  /** The underlined hits, already computed by `findTermMatches` when the caller holds them. */
  matches?: TermMatch[]
  onPick?: (termId: string) => void
  /** Accessible name of a hit: the term it points at, so a screen reader hears a name not a word. */
  hitLabel?: (term: string) => string
}

/** TXM-002: the known terms in a text, underlined lightly and reachable by keyboard. */
export function HighlightedText({ text, terms, matches, onPick, hitLabel }: HighlightedTextProps) {
  const hits = matches ?? []
  if (hits.length === 0) return <span>{text}</span>
  const byId = new Map(terms.map((term) => [term.id, term]))
  const parts: ReactNode[] = []
  let cursor = 0
  hits.forEach((hit, index) => {
    if (hit.start > cursor)
      parts.push(<span key={`plain-${index}`}>{text.slice(cursor, hit.start)}</span>)
    const word = text.slice(hit.start, hit.end)
    const known = byId.get(hit.termId)
    parts.push(
      <button
        key={`hit-${index}`}
        type="button"
        className="underline decoration-dotted decoration-1 underline-offset-2 text-start hover:text-neutral-900 dark:hover:text-neutral-100"
        aria-label={hitLabel && known ? hitLabel(known.term) : known?.term}
        onClick={() => onPick?.(hit.termId)}
      >
        {word}
      </button>,
    )
    cursor = hit.end
  })
  if (cursor < text.length) parts.push(<span key="tail">{text.slice(cursor)}</span>)
  return <span>{parts}</span>
}

export interface CourseGlossaryLabels {
  count: (entries: number, conflicts: number) => string
  conflict: string
  sources: string
  empty: string
  emptyHint: string
}

export interface CourseGlossaryViewProps {
  entries: GlossaryEntry[]
  conflicts: number
  terms: Term[]
  labels: CourseGlossaryLabels
  onPick?: (termId: string) => void
}

/** TXM-004: a course's glossary, merged across the documents that name the course. */
export function CourseGlossaryView({
  entries,
  conflicts,
  terms,
  labels,
  onPick,
}: CourseGlossaryViewProps) {
  if (entries.length === 0) {
    return <EmptyState title={labels.empty} description={labels.emptyHint} />
  }
  return (
    <div className="space-y-3">
      <p className="text-xs text-neutral-500">{labels.count(entries.length, conflicts)}</p>
      <ul className="space-y-2">
        {entries.map((entry) => (
          <li key={entry.key}>
            <Panel className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-medium">{entry.term}</h3>
                {entry.conflict ? <Badge tone="warning">{labels.conflict}</Badge> : null}
              </div>
              <ul className="space-y-1">
                {entry.definitions.map((definition, index) => (
                  <li
                    key={`${entry.key}-${index}`}
                    className="text-sm text-neutral-600 dark:text-neutral-300"
                  >
                    {definition.definition ? (
                      <HighlightedText
                        text={definition.definition}
                        terms={otherTerms(entry, terms)}
                        matches={findTermMatches(definition.definition, otherTerms(entry, terms))}
                        onPick={onPick}
                      />
                    ) : (
                      '—'
                    )}
                  </li>
                ))}
              </ul>
              {entry.sources.length > 0 ? (
                <p className="text-xs text-neutral-500">
                  {labels.sources}: {entry.sources.join(' · ')}
                </p>
              ) : null}
            </Panel>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** A term is not underlined inside its own definition; the others in the entry still are. */
function otherTerms(entry: GlossaryEntry, terms: Term[]): Term[] {
  const own = new Set(entry.definitions.flatMap((definition) => definition.termIds))
  return terms.filter((term) => !own.has(term.id))
}

export interface LookupLabels {
  title: string
  fallback: string
  none: string
  found: string
}

export interface LookupAnswer {
  plan: { status: 'lookup' | 'fallback'; term: string; language: string }
  matches: { id: string; term: string; definition: string }[]
}

/** TXM-003: the answer to a lookup, or the fallback sentence instead of a blank panel. */
export function LookupView({ answer, labels }: { answer: LookupAnswer; labels: LookupLabels }) {
  if (answer.plan.status === 'fallback') {
    return (
      <Callout tone="neutral" title={labels.title}>
        {labels.fallback}
      </Callout>
    )
  }
  if (answer.matches.length === 0) {
    return (
      <Callout tone="neutral" title={labels.title}>
        {labels.none}
      </Callout>
    )
  }
  return (
    <Panel className="space-y-2">
      <h3 className="text-sm font-medium">{labels.found}</h3>
      <ul className="space-y-2">
        {answer.matches.map((match) => (
          <li key={match.id} className="text-sm">
            <span className="font-medium">{match.term}</span>
            <p className="text-neutral-600 dark:text-neutral-300">{match.definition || '—'}</p>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
