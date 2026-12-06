'use client'

import { useState } from 'react'
import type { HistoryEntry } from '@/lib/journal-history'

/** Parent keys by entry identity so reveal never follows selection to another day. */
export function JournalHistoryEntry({ entry }: { entry: HistoryEntry }) {
  const [showWorry, setShowWorry] = useState(false)
  return (
    <article className="panel min-w-0 space-y-4" aria-label={`Saved reflection ${entry.date}`}>
      <h2 className="font-semibold">Saved reflection: {entry.date}</h2>
      <p className="text-xs text-secondary">
        Read-only. This view does not change today's entry or award rewards.
      </p>
      <p>Mood: {entry.mood === null ? 'Not recorded' : `${entry.mood} of 5 (recorded)`}</p>
      <section lang="en" aria-label="Saved small wins">
        <h3 className="font-semibold">Small wins</h3>
        <p className="whitespace-pre-wrap break-words">{entry.smallWins || 'Not recorded'}</p>
      </section>
      <section lang="en" aria-label="Saved gratitude">
        <h3 className="font-semibold">Gratitude</h3>
        <p className="whitespace-pre-wrap break-words">{entry.gratitude || 'Not recorded'}</p>
      </section>
      <section lang="en" aria-label="Saved worry text" className="space-y-2">
        <h3 className="font-semibold">Worry text</h3>
        <p className="text-xs text-secondary">
          Hidden for display only, not encryption or access control. Month search includes this
          field.
        </p>
        <button
          className="btn-ghost"
          aria-expanded={showWorry}
          onClick={() => setShowWorry((value) => !value)}
        >
          {showWorry ? 'Hide worry text' : 'Reveal worry text'}
        </button>
        {showWorry && (
          <p className="whitespace-pre-wrap break-words">{entry.worryDump || 'Not recorded'}</p>
        )}
      </section>
    </article>
  )
}
