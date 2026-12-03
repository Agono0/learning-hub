'use client'
import React from 'react'
import Link from 'next/link'
import { HighlightList } from '@/components/reading/HighlightList'
import { HighlightPalette } from '@/components/reading/HighlightPalette'
import { ResurfacePanel } from '@/components/reading/ResurfacePanel'
import { NotesExportPanel } from '@/components/reading/NotesExportPanel'
import { useHighlightPalette } from '@/lib/highlight-palette'

/** The visible names of the four slots. The page's own copy is English; the palette names come from here. */
const SLOT_NAMES = {
  yellow: 'Yellow',
  green: 'Green',
  blue: 'Blue',
  pink: 'Pink',
} as const

/** /reading/highlights: every highlight in one place, with filters, bulk actions, export and search. */
export default function HighlightsPage() {
  const { colors, setMeaning } = useHighlightPalette()
  return (
    <div className="mx-auto max-w-4xl px-4 pt-8 pb-28 sm:px-6">
      <p className="mb-2 text-sm">
        <Link href="/reading" className="underline">
          Reading
        </Link>
      </p>
      <h1 className="mb-4 text-3xl font-semibold">Highlights</h1>
      <HighlightPalette
        colors={colors}
        names={SLOT_NAMES}
        onMeaning={setMeaning}
        className="mb-4"
      />
      <ResurfacePanel className="mb-4" />
      {/* 18/22 ARV-008: the same highlights as a Markdown file, grouped by page. */}
      <NotesExportPanel className="mb-4" />
      <HighlightList />
    </div>
  )
}
