'use client'
import React from 'react'
import Link from 'next/link'
import { HighlightList } from '@/components/reading/HighlightList'
import { HighlightPalette } from '@/components/reading/HighlightPalette'
import { ResurfacePanel } from '@/components/reading/ResurfacePanel'
import { NotesExportPanel } from '@/components/reading/NotesExportPanel'
import { ReadingSubNav } from '@/components/reading/ReadingSubNav'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import { useHighlightPalette } from '@/lib/highlight-palette'
import '../reading-lane-catalogs'

/**
 * /reading/highlights: every highlight in one place, with filters, bulk actions, export and search.
 *
 * The page's own frame (breadcrumb, title, palette names) reads the catalog like the panels under it:
 * before S5-RV5y the frame was English literals, so an Arabic reader got an Arabic list under an
 * English heading and English colour names.
 */
export default function HighlightsPage() {
  const { colors, setMeaning } = useHighlightPalette()
  const { t } = useReadingTranslator()
  const names = {
    yellow: t('s5rv5y.palette.slotYellow'),
    green: t('s5rv5y.palette.slotGreen'),
    blue: t('s5rv5y.palette.slotBlue'),
    pink: t('s5rv5y.palette.slotPink'),
  } as const
  return (
    <div className="mx-auto max-w-4xl px-4 pt-8 pb-28 sm:px-6">
      <ReadingSubNav current="/reading/highlights" />
      <p className="mb-2 text-sm">
        <Link href="/reading" className="underline">
          {t('s5rv5y.hl.breadcrumb')}
        </Link>
      </p>
      <h1 className="mb-1 text-3xl font-semibold">{t('s5rv5y.hl.title')}</h1>
      <p className="mb-4 text-sm text-tertiary">{t('s5rv5y.hl.subtitle')}</p>
      <HighlightPalette
        colors={colors}
        names={names}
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
