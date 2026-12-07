import { pageMetadata } from '@/lib/page-metadata'
import React from 'react'
import { DependencyPanels } from './dependency-params'
import { DependencyHeader } from './DependencyHeader'

export const metadata = pageMetadata()

/**
 * Course dependencies (spec LMS-211, LMS-212). Open it with `?deck=12` to see who an edit to a
 * deck reaches, or `?track=3` to see a track's order against its courses' prerequisites.
 *
 * The page itself is static so `output: export` can prerender it; the two ids are read from the
 * URL by `DependencyPanels`, which is the client half. Reading `searchParams` here would make the
 * route dynamic, and the export build refuses that outright.
 */
export default function CourseDependenciesPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-6">
      <DependencyHeader />
      <DependencyPanels />
    </div>
  )
}
