'use client'

/**
 * The inbox's keyboard (spec 17.02, QCP-003 rules 1, 2, 5 and 6).
 *
 * J and K move down and up the list, Enter opens the item under the cursor, Delete discards it with
 * the undo bar, and the help line is built from TRIAGE_KEYS so it cannot drift from the handler.
 *
 * One key is deliberately not honoured. `triage.ts` maps E to archive, reversible for thirty days,
 * and this inbox has no archive state: its captures are new, deferred, accepted or discarded, and
 * the only reversible removal is discard-with-undo. Rather than invent a state the API does not
 * have, E says so on the surface and points at the two actions that do exist.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  TRIAGE_KEYS,
  inboxList,
  triageAction,
  type InboxItem,
} from '@learning-hub/core/capture/triage'

/**
 * The page's capture rows carry no kind of their own (text, link, image), so the kind filter is
 * passed as null and the placeholder below is never read. Ordering is the rule that matters here:
 * newest first, and only items still waiting for a decision.
 */
export interface TriageRow {
  id: string
  createdAt: number
}

export function TriageKeys({
  rows,
  onFocus,
  onDiscard,
  enabled = true,
}: {
  rows: readonly TriageRow[]
  onFocus: (id: string) => void
  onDiscard: (id: string) => void
  enabled?: boolean
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const ordered = useMemo(
    () =>
      inboxList(
        rows.map((row) => ({
          id: row.id,
          kind: 'text' as InboxItem['kind'],
          state: 'new' as const,
          createdAt: row.createdAt,
        })),
        null,
      ),
    [rows],
  )
  const [cursor, setCursor] = useState(0)
  const [note, setNote] = useState<string | null>(null)
  const cursorRef = useRef(cursor)
  cursorRef.current = cursor

  useEffect(() => {
    if (cursor > ordered.length - 1) setCursor(Math.max(0, ordered.length - 1))
  }, [ordered.length, cursor])

  const handle = useCallback(
    (key: string) => {
      const action = triageAction(key)
      const current = ordered[cursorRef.current]
      switch (action.kind) {
        case 'move': {
          const next = Math.min(Math.max(cursorRef.current + action.delta, 0), ordered.length - 1)
          setCursor(next)
          const row = ordered[next]
          if (row) onFocus(row.id)
          return
        }
        case 'open': {
          if (current) onFocus(current.id)
          return
        }
        case 'delete': {
          if (current) onDiscard(current.id)
          return
        }
        case 'archive': {
          setNote(
            'This inbox has no archive: a capture is new, deferred, accepted or discarded. Use Defer on the row, or Delete here and the undo bar brings it back.',
          )
          return
        }
        case 'none':
          return
      }
    },
    [onDiscard, onFocus, ordered],
  )

  useEffect(() => {
    if (!enabled) return
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing =
        target !== null &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      if (typing) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (triageAction(event.key).kind === 'none') return
      event.preventDefault()
      handle(event.key)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [enabled, handle])

  if (ordered.length === 0) return null

  return (
    <div className="rounded-[16px] border border-neutral-200 dark:border-white/10 px-3 py-2">
      <p className="text-xs text-tertiary">
        {t('l6.triage.keys.hint', {
          next: TRIAGE_KEYS.next.toUpperCase(),
          previous: TRIAGE_KEYS.previous.toUpperCase(),
          archive: TRIAGE_KEYS.archive.toUpperCase(),
        })}
        {` ${t('l6.triage.keys.position', { current: Math.min(cursor + 1, ordered.length), total: ordered.length })}`}
      </p>
      {note === null ? null : <p className="mt-1 text-xs text-tertiary">{note}</p>}
    </div>
  )
}
