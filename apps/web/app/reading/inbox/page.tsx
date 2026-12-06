'use client'

/**
 * /reading/inbox — the reading inbox (spec 18/06 RWF-009, RWF-011).
 *
 * The queue, its reasons and the bookmarks import on one screen, with the reading surface's own nav so
 * the inbox is one of the surface's screens rather than a route only a typed URL could open.
 */
import React from 'react'
import { ReadingSubNav } from '@/components/reading/ReadingSubNav'
import { ReadingInboxPanel } from '@/components/reading/ReadingInboxPanel'

export default function ReadingInboxPage() {
  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col gap-4 p-4 md:p-6">
      <ReadingSubNav current="/reading/inbox" />
      <ReadingInboxPanel />
    </div>
  )
}
