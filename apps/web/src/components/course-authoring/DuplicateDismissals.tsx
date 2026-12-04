'use client'

/**
 * LMS-273 and LMS-274 — the duplicate list's honest help, and the dismiss action for repetition that
 * is meant (spaced review). A dismissal is stored with the text it was made about, so editing either
 * side brings the pair back.
 */
import React from 'react'
import { Button, Callout } from '@/ui'
import { DUPLICATE_HELP } from '@learning-hub/core/curriculum/authoring'
import type { Finding } from '@learning-hub/core/curriculum/authoring'

interface Props {
  /** Duplicate findings that are open (not dismissed, or reopened by an edit). */
  findings: Finding[]
  /** How many the author dismissed and that still hold. */
  dismissedCount: number
  onDismiss: (finding: Finding) => void
  onRestoreAll: () => void
}

export function DuplicateDismissals({ findings, dismissedCount, onDismiss, onRestoreAll }: Props) {
  if (findings.length === 0 && dismissedCount === 0) return null
  return (
    <div className="space-y-2">
      <details open className="rounded-xl border border-border-subtle px-2.5 py-2">
        <summary className="cursor-pointer text-sm font-semibold text-strong">
          {DUPLICATE_HELP.title}
        </summary>
        <ul className="mt-1.5 list-disc space-y-1 ps-5 text-sm opacity-90">
          {DUPLICATE_HELP.lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p className="mt-1.5 text-sm opacity-90">{DUPLICATE_HELP.footer}</p>
      </details>

      {findings.length > 0 && (
        <ul className="space-y-2" data-testid="duplicate-findings">
          {findings.map((f) => (
            <li
              key={`${f.ruleId}-${f.path}`}
              className="rounded-lg bg-neutral-50 dark:bg-(--hub-panel-2) px-2.5 py-2"
            >
              <p className="text-sm">{f.message}</p>
              <p className="mt-0.5 text-xs opacity-80">{f.evidence}</p>
              <Button
                variant="secondary"
                className="mt-1.5 [@media(pointer:coarse)]:min-h-11"
                data-testid="dismiss-duplicate"
                onClick={() => onDismiss(f)}
              >
                This repetition is intended
              </Button>
            </li>
          ))}
        </ul>
      )}

      {dismissedCount > 0 && (
        <Callout tone="neutral">
          <p className="text-sm" data-testid="dismissed-count">
            {dismissedCount} repeated pair{dismissedCount === 1 ? ' is' : 's are'} dismissed. A
            dismissal holds until the text on either side changes.
          </p>
          <Button
            variant="ghost"
            className="mt-1 [@media(pointer:coarse)]:min-h-11"
            onClick={onRestoreAll}
          >
            Show them again
          </Button>
        </Callout>
      )}
    </div>
  )
}
