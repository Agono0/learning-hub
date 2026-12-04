'use client'

/**
 * Where the reader's eyes left off (18/42 PTN-006).
 *
 * After an interruption the reader comes back to a page and has to find the line again. The marker
 * is a bar plus a word rather than a colour alone, because a coloured bar says nothing to a reader
 * who cannot see it, and it points at the last paragraph that was on screen, which is what the
 * stored position already holds. Nothing here tracks eyes. When the page has changed there is
 * nothing to point at yet, so no marker is drawn rather than an old one pointing at a paragraph that
 * has moved. Turning the marker off keeps the position record.
 */
import React from 'react'
import {
  markerFor,
  resumeAnnouncement,
  type ReadingMarker,
} from '@learning-hub/core/reading/marker'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import './reading-lane-catalogs'

export interface ReaderResumeMarkerProps {
  stored: { paragraphId: string | null; page: number } | null
  currentPage: number
  enabled: boolean
  className?: string
}

export function ReaderResumeMarker({
  stored,
  currentPage,
  enabled,
  className,
}: ReaderResumeMarkerProps) {
  const { t } = useReadingTranslator()
  const marker: ReadingMarker | null = markerFor(stored, currentPage, { enabled })
  if (!marker) return null
  return (
    <div className={className} data-resume-marker>
      <div className="flex items-center gap-2" aria-live="polite">
        <span aria-hidden className="h-4 w-1 rounded bg-ac-text/70" />
        <span className="text-xs font-medium">{t(marker.labelKey)}</span>
      </div>
      <span className="sr-only">{resumeAnnouncement(marker)}</span>
    </div>
  )
}
