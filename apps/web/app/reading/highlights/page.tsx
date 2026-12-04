'use client'
import React from 'react'
import Link from 'next/link'
import { HighlightList } from '@/components/reading/HighlightList'
import { HighlightPalette } from '@/components/reading/HighlightPalette'
import { ResurfacePanel } from '@/components/reading/ResurfacePanel'
import { NotesExportPanel } from '@/components/reading/NotesExportPanel'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import { useHighlightPalette } from '@/lib/highlight-palette'
import '../reading-lane-catalogs'

/**
 * The visible names of the four slots. They come from the surface's own lane, so an Arabic reader
 * hears "أصفر" and not "Yellow" (AMB-4: the legend's words used to be English literals inside the
 * component).
 */
const SLOT_KEYS = {
  yellow: 's5ra.palette.name.yellow',
  green: 's5ra.palette.name.green',
  blue: 's5ra.palette.name.blue',
  pink: 's5ra.palette.name.pink',
} as const

/** /reading/highlights: every highlight in one place, with filters, bulk actions, export and search. */
export default function HighlightsPage() {
  const { colors, setMeaning } = useHighlightPalette()
  const { t } = useReadingTranslator()
  const names = {
    yellow: t(SLOT_KEYS.yellow),
    green: t(SLOT_KEYS.green),
    blue: t(SLOT_KEYS.blue),
    pink: t(SLOT_KEYS.pink),
  }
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
        names={names}
        sectionLabel={t('s5ra.palette.section')}
        description={t('s5ra.palette.description')}
        meaningHint={t('s5ra.palette.meaningHint')}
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
