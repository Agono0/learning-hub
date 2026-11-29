'use client'
import React from 'react'
import Link from 'next/link'
import { HighlightList } from '@/components/reading/HighlightList'

/** /reading/highlights: every highlight in one place, with filters, bulk actions, export and search. */
export default function HighlightsPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 pt-8 pb-28 sm:px-6">
      <p className="mb-2 text-sm">
        <Link href="/reading" className="underline">
          Reading
        </Link>
      </p>
      <h1 className="mb-4 text-3xl font-semibold">Highlights</h1>
      <HighlightList />
    </main>
  )
}
