'use client'

/**
 * PLN-111 — the overcommitted day dialog (spec 19.2). It shows why the day cannot hold the task,
 * what the next-day search found (including the 31-day limit), and the four choices with the line
 * each one produces. Dismissing it is the same as Cancel: nothing changes.
 */
import React from 'react'
import { type OvercommitAction } from '@learning-hub/core/planner/overcommit'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import type { OvercommitView } from '@/lib/overcommit-view'

interface Props {
  view: OvercommitView | null
  onChoose: (action: OvercommitAction) => void
}

export function OvercommitDialog({ view, onChoose }: Props) {
  return (
    <AlertDialog
      open={view?.open ?? false}
      onOpenChange={(value) => {
        if (!value) onChoose('cancel')
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{view?.title ?? 'This task does not fit this day'}</AlertDialogTitle>
          <AlertDialogDescription>{view?.reason ?? ''}</AlertDialogDescription>
        </AlertDialogHeader>
        {view !== null && (
          <>
            <p className="text-sm text-secondary" data-testid="overcommit-next-day">
              {view.nextDayLine}
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              {view.actions.map((action) => (
                <li key={action.action}>
                  <button
                    className="btn w-full text-start"
                    data-testid={action.testId}
                    disabled={!action.enabled}
                    onClick={() => onChoose(action.action)}
                  >
                    {action.label}
                  </button>
                  <span className="mt-0.5 block text-xs text-tertiary">{action.message}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}
