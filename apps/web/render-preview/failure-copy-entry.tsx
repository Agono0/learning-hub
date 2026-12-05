/**
 * Copy harness for the shared load-failure callout: renders `LoadFailure` for a server failure, which
 * is the surface every failed query shows. Built to photograph the sentence, because a string test
 * proves the words and only a shot proves they fit the callout.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LoadFailure } from '../src/ui/LoadFailure'

createRoot(document.getElementById('root')!).render(
  <div className="mx-auto w-full max-w-3xl px-4 pt-6">
    <LoadFailure
      error={{ status: 500, message: 'request failed: 500' }}
      what="your tags"
      onRetry={() => {}}
    />
  </div>,
)
