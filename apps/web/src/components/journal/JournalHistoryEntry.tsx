'use client'

import { useState } from 'react'
import type { HistoryEntry } from '@/lib/journal-history'
import { useAppTranslator } from '@/lib/use-app-translator'
import './journal-lane-catalogs'

/** The top of the mood scale, passed as a value so the digit follows the reader's numerals. */
const MOOD_SCALE = 5

/** Parent keys by entry identity so reveal never follows selection to another day. */
export function JournalHistoryEntry({ entry }: { entry: HistoryEntry }) {
  const { t } = useAppTranslator()
  const [showWorry, setShowWorry] = useState(false)
  const notRecorded = t('worklog.history.entry.notRecorded')
  return (
    <article
      className="panel min-w-0 space-y-4"
      aria-label={t('worklog.history.entry.aria', { date: entry.date })}
    >
      <h2 className="font-semibold">{t('worklog.history.entry.title', { date: entry.date })}</h2>
      <p className="text-xs text-secondary">{t('worklog.history.entry.readOnly')}</p>
      <p>
        {t('worklog.history.entry.mood')}:{' '}
        {entry.mood === null
          ? notRecorded
          : t('worklog.history.entry.moodValue', { mood: entry.mood, scale: MOOD_SCALE })}
      </p>
      <section aria-label={t('worklog.history.wins')}>
        <h3 className="font-semibold">{t('worklog.history.entry.wins')}</h3>
        <p className="whitespace-pre-wrap break-words">{entry.smallWins || notRecorded}</p>
      </section>
      <section aria-label={t('worklog.history.gratitude')}>
        <h3 className="font-semibold">{t('worklog.history.entry.gratitude')}</h3>
        <p className="whitespace-pre-wrap break-words">{entry.gratitude || notRecorded}</p>
      </section>
      <section aria-label={t('worklog.history.worry')} className="space-y-2">
        <h3 className="font-semibold">{t('worklog.history.entry.worry')}</h3>
        <p className="text-xs text-secondary">{t('worklog.history.entry.worryNote')}</p>
        <button
          className="btn-ghost"
          aria-expanded={showWorry}
          onClick={() => setShowWorry((value) => !value)}
        >
          {showWorry
            ? t('worklog.history.entry.hideWorry')
            : t('worklog.history.entry.revealWorry')}
        </button>
        {showWorry && (
          <p className="whitespace-pre-wrap break-words">{entry.worryDump || notRecorded}</p>
        )}
      </section>
    </article>
  )
}
