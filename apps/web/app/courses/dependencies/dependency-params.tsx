'use client'

/**
 * Reads `?deck=` and `?track=` on the client, because the static export builds this route once and
 * a server component cannot read searchParams under `output: export`: Next marks every page
 * dynamic = "error" there, so a page that awaits searchParams fails the build rather than
 * rendering. The ids are the only thing the page needs from the URL, so they are read here and
 * passed down; everything else about the route stays static.
 */
import React, { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { CourseDependencyPanels } from '@/components/CourseDependencyPanels'

function positiveId(raw: string | null): number | undefined {
  const id = Number(raw)
  return Number.isInteger(id) && id > 0 ? id : undefined
}

function PanelsFromUrl() {
  const params = useSearchParams()
  return (
    <CourseDependencyPanels
      deckId={positiveId(params.get('deck'))}
      trackId={positiveId(params.get('track'))}
    />
  )
}

export function DependencyPanels() {
  return (
    <Suspense fallback={null}>
      <PanelsFromUrl />
    </Suspense>
  )
}
