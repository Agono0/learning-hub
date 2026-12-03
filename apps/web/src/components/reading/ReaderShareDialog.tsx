'use client'

/**
 * Sharing a reading item without leaking annotations (18/09 RDX-004).
 *
 * Sharing a book shares the file and nothing else. Annotations, statistics and transcripts are
 * separate rows with their own audience, because the file is what the reader meant to lend and the
 * marginalia is what they forgot they had written. Statistics are private until chosen, a shared
 * transcript says wherever it appears that a machine made it, and revoking the file revokes the
 * derived shares made in the same dialog: a transcript of a book nobody can open is not a share
 * anyone meant to keep.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Sheet } from '@/ui'
import {
  defaultShare,
  revokeFile,
  shareRows,
  summarySentence,
  transcriptMark,
  type Audience,
  type ShareChoices,
  type ShareKind,
} from '@learning-hub/core/reading/share'
import { useReadingTranslator } from '@/components/reading/reading-locale'

const KIND_LABELS: Record<ShareKind, string> = {
  file: 'The book file',
  annotations: 'Highlights and notes',
  statistics: 'Reading statistics',
  transcripts: 'Transcripts',
}

const AUDIENCES: readonly { value: Audience; label: string }[] = [
  { value: 'none', label: 'Nobody' },
  { value: 'link', label: 'Anyone with the link' },
  { value: 'people', label: 'People I choose' },
]

export interface ReaderShareDialogProps {
  open: boolean
  onClose: () => void
  title: string
  /** Choices are remembered per book, so reopening the dialog shows what is actually shared. */
  storageKey: string
}

export function ReaderShareDialog({ open, onClose, title, storageKey }: ReaderShareDialogProps) {
  const { t } = useReadingTranslator()
  const [choices, setChoices] = useState<ShareChoices>(() => defaultShare())
  const [madeHere, setMadeHere] = useState<ShareKind[]>([])
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const raw = window.localStorage.getItem(storageKey)
      if (raw) setChoices({ ...defaultShare(), ...(JSON.parse(raw) as ShareChoices) })
      else setChoices(defaultShare())
    } catch {
      setChoices(defaultShare())
    }
  }, [storageKey])

  const persist = useCallback(
    (next: ShareChoices) => {
      setChoices(next)
      if (typeof window !== 'undefined')
        window.localStorage.setItem(storageKey, JSON.stringify(next))
    },
    [storageKey],
  )

  const rows = useMemo(() => shareRows(choices), [choices])
  const mark = transcriptMark(choices)

  return (
    <Sheet open={open} onClose={onClose} title={`Share ${title}`} closeLabel="Close">
      <div className="space-y-4 p-4">
        <p className="text-sm text-secondary">{t(summarySentence(choices))}</p>

        <ul className="space-y-2">
          {rows.map((row) => (
            <li
              key={row.kind}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 p-2 dark:border-(--hub-border)"
            >
              <div>
                <p className="text-sm">{KIND_LABELS[row.kind]}</p>
                {row.noteKey ? <p className="text-xs text-tertiary">{t(row.noteKey)}</p> : null}
              </div>
              <select
                className="input"
                aria-label={`Who can see ${KIND_LABELS[row.kind].toLowerCase()}`}
                value={row.audience}
                onChange={(event) => {
                  const audience = event.target.value as Audience
                  const next: ShareChoices = { ...choices, [row.kind]: audience }
                  persist(next)
                  if (audience !== 'none' && row.kind !== 'file') {
                    setMadeHere((prev) => (prev.includes(row.kind) ? prev : [...prev, row.kind]))
                  }
                }}
              >
                {AUDIENCES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </li>
          ))}
        </ul>

        {mark ? (
          <p className="text-xs text-tertiary" role="note">
            {t(mark)}
          </p>
        ) : null}

        <button
          type="button"
          className="rounded-lg border border-neutral-300 px-2 py-1 text-xs dark:border-(--hub-border)"
          onClick={() => {
            const next = revokeFile(choices, madeHere)
            persist(next)
            setMadeHere([])
            setNotice('The file is no longer shared, and so are the shares made here.')
          }}
        >
          Revoke the file share
        </button>
        <p className="text-xs text-tertiary">
          Revoking the file also revokes the shares made in this dialog. A share you made separately
          for one annotation stays until you change it.
        </p>
        {notice ? (
          <p className="text-xs text-tertiary" role="status">
            {notice}
          </p>
        ) : null}
      </div>
    </Sheet>
  )
}
