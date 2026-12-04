'use client'

/**
 * LMS-270 — the two fixes for a reference that points at a skill the course does not define.
 *
 * Nothing is fixed for the author: each reference shows what the fix would change, and the change
 * only happens when they pick it. Applying one is an ordinary edit to the course text, so the
 * review runs again on the fixed draft and the edit can be undone with the text box.
 */
import React, { useState } from 'react'
import { Button, Callout } from '@/ui'
import {
  applyDanglingFix,
  danglingFixPreview,
  danglingSkillRefEntries,
  type DanglingFix,
  type DanglingRef,
} from '@learning-hub/core/curriculum/authoring'

type Draft = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

interface Props {
  course: Draft
  onFixed: (course: Draft) => void
}

export function DanglingFixes({ course, onFixed }: Props) {
  const entries = danglingSkillRefEntries(course)
  const [preview, setPreview] = useState<{ ref: DanglingRef; fix: DanglingFix } | null>(null)
  if (entries.length === 0) return null
  return (
    <Callout
      tone="danger"
      title={`${entries.length} reference${entries.length === 1 ? '' : 's'} point at skills this course does not define`}
    >
      <p className="text-sm">
        Pick a fix for each one. Adding the skill keeps the reference and creates an empty skill;
        removing the reference keeps the course as it is. The check runs again after every change.
      </p>
      <ul className="mt-2 space-y-2" data-testid="dangling-fixes">
        {entries.map((ref, index) => (
          <li
            key={`${ref.text}-${index}`}
            className="rounded-lg bg-neutral-50 dark:bg-(--hub-panel-2) px-2.5 py-2"
          >
            <p className="text-sm" data-testid="dangling-ref">
              {ref.text}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              <Button
                className="[@media(pointer:coarse)]:min-h-11"
                data-testid="fix-add-skill"
                onClick={() => setPreview({ ref, fix: 'add-skill' })}
              >
                Add the missing skill
              </Button>
              <Button
                variant="secondary"
                className="[@media(pointer:coarse)]:min-h-11"
                data-testid="fix-remove-reference"
                onClick={() => setPreview({ ref, fix: 'remove-reference' })}
              >
                Remove the reference
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {preview !== null && (
        <div className="mt-3 rounded-lg border border-border-subtle px-2.5 py-2">
          <p className="text-sm" data-testid="dangling-fix-preview">
            {danglingFixPreview(preview.ref, preview.fix)}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            <Button
              data-testid="dangling-fix-apply"
              onClick={() => {
                onFixed(applyDanglingFix(course, preview.ref, preview.fix))
                setPreview(null)
              }}
            >
              Apply this fix
            </Button>
            <Button
              variant="secondary"
              data-testid="dangling-fix-cancel"
              onClick={() => setPreview(null)}
            >
              Keep as it is
            </Button>
          </div>
        </div>
      )}
    </Callout>
  )
}
