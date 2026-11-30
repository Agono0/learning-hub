'use client'
import React, { useMemo } from 'react'

export interface MentionCandidate {
  id: string
  name: string
  /** A short second line, such as an email or a role. */
  hint?: string
}

/**
 * The word being typed after an `@`, or null when the caret is not in a mention. The caret is a
 * code point index so Arabic and emoji names keep their offsets.
 */
export function mentionQuery(text: string, caret: number): string | null {
  const chars = [...text]
  const at = Math.max(0, Math.min(caret, chars.length))
  let start = at - 1
  while (start >= 0 && !/\s/.test(chars[start]!)) start -= 1
  const word = chars.slice(start + 1, at).join('')
  if (!word.startsWith('@')) return null
  return word.slice(1)
}

/** People whose name or hint holds the query, case and accent insensitive, capped for the popover. */
export function filterMentions(
  people: readonly MentionCandidate[],
  query: string,
  limit = 6,
): MentionCandidate[] {
  const needle = query.trim().toLocaleLowerCase()
  const matches = needle
    ? people.filter(
        (person) =>
          person.name.toLocaleLowerCase().includes(needle) ||
          (person.hint ?? '').toLocaleLowerCase().includes(needle),
      )
    : [...people]
  return matches.slice(0, limit)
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
      aria-label="People you can mention"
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
