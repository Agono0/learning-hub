import React from 'react'

interface Props {
  version: number
  /** Called when the reader leaves the preview and goes back to the live page. */
  onExit: () => void
}

/**
 * HIS-021 rule 2: a preview of an old version is read-only, it says so in words, and it offers one
 * clear way out. Presentational only, so it renders the same on the server and in a test.
 */
export function PreviewBanner({ version, onExit }: Props) {
  return (
    <div
      role="status"
      dir="auto"
      className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-status-warning-text dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100"
    >
      <span>
        Viewing version {version}. This preview is read-only; the page itself has not changed.
      </span>
      <button
        type="button"
        onClick={onExit}
        className="min-h-11 rounded-lg border border-amber-400 bg-transparent px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-amber-600"
      >
        Back to the page now
      </button>
    </div>
  )
}
