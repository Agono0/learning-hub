'use client'

/**
 * Time left in the book (18/30 PRG-002).
 *
 * The estimate uses the reader's own pace, computed from their past sessions on this device, and
 * says so. With fewer than three usable sessions it falls back to an average and labels it as an
 * average, because an unlabeled guess presented as "your pace" is a lie the reader cannot check.
 * Sessions under thirty seconds are glances, not reading, and would poison the average. The estimate
 * is hidden when the reader turns it off and never shown in an exam, where the clock is not a
 * reading aid.
 */
import React from 'react'
import { estimate, type ReadingSession } from '@learning-hub/core/reading/pace'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import './reading-lane-catalogs'

export interface ReaderPaceLineProps {
  remainingWords: number
  sessions: readonly ReadingSession[]
  enabled: boolean
  exam?: boolean
  className?: string
}

export function ReaderPaceLine({
  remainingWords,
  sessions,
  enabled,
  exam = false,
  className,
}: ReaderPaceLineProps) {
  const { t } = useReadingTranslator()
  const time = estimate(remainingWords, sessions, { enabled, exam })
  if (!time) return null
  return (
    <p className={className} data-pace-line data-pace-source={time.source}>
      {t(time.labelKey, { minutes: time.minutes })}
    </p>
  )
}
