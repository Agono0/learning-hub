'use client'
import React, { useMemo } from 'react'
import {
  foldName,
  mentionQuery as coreMentionQuery,
  rankCandidates,
  type MentionPerson,
} from '@learning-hub/core/comments/mention-picker'
import { useAppTranslator } from '@/lib/use-app-translator'
import './pages-lane-catalogs'

export interface MentionCandidate {
  id: string
  name: string
  /** A short second line, such as an email or a role. */
  hint?: string
}

/**
 * The word being typed after an `@`, or null when the caret is not in a mention. Core owns the
 * rule (PGS-315): the trigger only counts at the start of the comment or after a space, so an
 * email address typed mid-sentence does not open the picker, and the caret is a code point index
 * so Arabic and emoji names keep their offsets.
 */
export function mentionQuery(text: string, caret: number): string | null {
  return coreMentionQuery(text, caret)
}

/** A candidate as core ranks people: access first, then recent interaction. */
function asPerson(candidate: MentionCandidate): MentionPerson {
  return {
    id: candidate.id,
    displayName: candidate.name,
    lastKnownName: candidate.name,
    hasPageAccess: true,
    lastInteractionAt: 0,
  }
}

/**
 * People whose name holds the query, ranked by core (`rankCandidates`: Arabic letter form folding,
 * so a name typed without its hamza still matches, names that start with the query first, then
 * the most recent interaction). A hint match, such as an email or a role, is appended after the
 * name matches because core does not read hints.
 */
export function filterMentions(
  people: readonly MentionCandidate[],
  query: string,
  limit = 6,
): MentionCandidate[] {
  const byId = new Map(people.map((person) => [person.id, person]))
  const ranked = rankCandidates(people.map(asPerson), query, limit)
    .map((person) => byId.get(person.id))
    .filter((person): person is MentionCandidate => person !== undefined)
  if (ranked.length >= limit) return ranked
  const needle = foldName(query)
  if (needle === '') return ranked
  const seen = new Set(ranked.map((person) => person.id))
  const byHint = people.filter(
    (person) =>
      !seen.has(person.id) && person.hint !== undefined && foldName(person.hint).includes(needle),
  )
  return [...ranked, ...byHint].slice(0, limit)
}

/**
 * The mention popover: a listbox the composer keeps focus in, with the active row announced. It
 * sits above the composer, so a long thread never pushes it off screen.
 */
export function MentionPicker({
  people,
  query,
  activeIndex,
  onPick,
}: {
  people: readonly MentionCandidate[]
  query: string
  activeIndex: number
  onPick: (person: MentionCandidate) => void
}) {
  const { t } = useAppTranslator()
  const matches = useMemo(() => filterMentions(people, query), [people, query])
  if (matches.length === 0) {
    return (
      <div
        data-testid="mention-picker-empty"
        role="status"
        className="rounded-xl border border-neutral-200/70 bg-white/80 px-3 py-2 text-sm text-neutral-500 dark:border-neutral-700/70 dark:bg-neutral-900/70 dark:text-neutral-400"
      >
        No one here matches that name.
      </div>
    )
  }
  return (
    <ul
      role="listbox"
      aria-label={t('links.mentions.picker')}
      data-testid="mention-picker"
      className="max-h-64 overflow-y-auto rounded-xl border border-neutral-200/70 bg-white/85 p-1 shadow-sm backdrop-blur dark:border-neutral-700/70 dark:bg-neutral-900/80"
    >
      {matches.map((person, index) => (
        <li
          key={person.id}
          id={`mention-option-${person.id}`}
          role="option"
          aria-selected={index === activeIndex}
          onMouseDown={(event) => {
            event.preventDefault()
            onPick(person)
          }}
          className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-sm ${
            index === activeIndex
              ? 'bg-neutral-900/5 text-neutral-900 dark:bg-white/10 dark:text-neutral-50'
              : 'text-neutral-700 dark:text-neutral-300'
          }`}
        >
          <span className="truncate text-start">{person.name}</span>
          {person.hint ? (
            <span className="truncate text-xs text-neutral-500 dark:text-neutral-400">
              {person.hint}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
