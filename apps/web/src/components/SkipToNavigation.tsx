'use client'

// Default React import: the DOM test project compiles JSX with the classic runtime.
import React from 'react'
import { focusNavigation } from '@/lib/route-focus'

/**
 * Second skip link: from the page back to the navigation without going through the browser start
 * (spec 16.53 TRF-003 rule 5). The visible navigation differs by width, so this focuses the first
 * visible navigation landmark outside main instead of pointing at a fixed id.
 */
export function SkipToNavigation({ label }: { label: string }) {
  return (
    <a
      href="#"
      onClick={(event) => {
        event.preventDefault()
        focusNavigation(document)
      }}
      className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:start-4 focus-visible:top-4 focus-visible:z-50 focus-visible:rounded-lg focus-visible:bg-indigo-600 focus-visible:px-3 focus-visible:py-2.5 focus-visible:text-sm focus-visible:font-medium focus-visible:text-strong dark:focus-visible:text-white focus-visible:shadow-lg focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)"
    >
      {label}
    </a>
  )
}
