'use client'

/**
 * Saved custom selections (spec 10.111 FDK-001, FDK-002): the list of saved queries with their
 * generated description, and the save action for the selection on screen.
 *
 * A selection is a query, not a container. Opening one recomputes its membership through the same
 * preview the builder uses, so a card's deck, scheduling state and history stay where they are, and a
 * selection that now matches nothing says so instead of opening an empty session.
 */
import React, { useState } from 'react'
import { BookmarkPlus, Play, Trash2 } from 'lucide-react'
import { MotionSurface } from '@/motion/MotionSurface'
import { Button, Panel, TextField } from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useReadResult } from '@/lib/read-state'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useConfirm } from '@/components/ui/use-confirm'
import './study-session-lane-catalogs'

interface DescriptionPart {
  key: string
  values: Record<string, string | number>
}

interface SelectionRow {
  id: number
  name: string
  query: Record<string, string>
  description: DescriptionPart[]
}

export function SavedSelections({ applied }: { applied: Record<string, string> | null }) {
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const { ask, confirmDialog } = useConfirm()
  const [name, setName] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState<number | 'save' | null>(null)

  const read = useReadResult(async () => {
    const res = await apiGet<{ selections: SelectionRow[] }>('/api/selections')
    return res.selections ?? []
  }, 'saved-selections')
  const rows = read.state.status === 'ready' ? read.state.data : []

  const describe = (row: SelectionRow) =>
    row.description.map((part) => t.t(part.key, part.values)).join(' · ')

  const save = async () => {
    if (!applied || name.trim() === '') return
    setBusy('save')
    setNote(null)
    try {
      await apiSend('/api/selections', 'POST', { name, query: applied })
      setName('')
      read.reload()
      setNote(t.t('l11b.selection.saved'))
    } catch {
      setNote(t.t('l11b.selection.saveErr'))
    } finally {
      setBusy(null)
    }
  }

  const openSelection = async (row: SelectionRow) => {
    setBusy(row.id)
    setNote(null)
    try {
      const res = await apiSend<{ matched: number; startHref: string | null }>(
        `/api/selections/${row.id}/run`,
        'POST',
      )
      if (res.matched === 0 || !res.startHref) {
        setNote(t.t('l11b.selection.empty', { name: row.name }))
        return
      }
      window.location.assign(res.startHref)
    } catch {
      setNote(t.t('l11b.selection.runErr'))
    } finally {
      setBusy(null)
    }
  }

  const remove = async (row: SelectionRow) => {
    // Deleting a saved selection is final (unlike a source, it leaves no tombstone), so the control
    // names the selection and asks first (#5067).
    const ok = await ask({
      title: t.t('l11b.selection.deleteTitle', { name: row.name }),
      confirmLabel: t.t('l11b.selection.delete'),
      cancelLabel: t.t('l11b.selection.cancel'),
      destructive: true,
    })
    if (!ok) return
    setBusy(row.id)
    try {
      await apiSend(`/api/selections/${row.id}`, 'DELETE')
      read.reload()
    } finally {
      setBusy(null)
    }
  }

  return (
    <MotionSurface id="selections.saved" className="space-y-2">
      {confirmDialog}
      <Panel title={t.t('l11b.selection.title')}>
        <div className="space-y-3">
          <p className="text-xs text-secondary">{t.t('l11b.selection.explain')}</p>
          {applied ? (
            <div className="flex flex-wrap items-end gap-2">
              <TextField
                label={t.t('l11b.selection.name')}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.t('l11b.selection.namePlaceholder')}
              />
              <Button
                variant="secondary"
                loading={busy === 'save'}
                disabled={name.trim() === ''}
                onClick={() => void save()}
                icon={<BookmarkPlus className="h-4 w-4" aria-hidden />}
              >
                {t.t('l11b.selection.save')}
              </Button>
            </div>
          ) : (
            <p className="text-xs text-tertiary">{t.t('l11b.selection.previewFirst')}</p>
          )}
          {read.state.status === 'failed' ? (
            <LocalizedLoadFailure
              error={read.state.error}
              what={t.t('l11b.selection.title')}
              onRetry={read.reload}
            />
          ) : rows.length === 0 ? (
            <p className="text-xs text-tertiary">{t.t('l11b.selection.none')}</p>
          ) : (
            <ul className="space-y-1.5">
              {rows.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-(--glass-border) px-2 py-1.5"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{row.name}</span>
                    <span className="block text-xs text-tertiary">{describe(row)}</span>
                  </span>
                  <span className="flex gap-1">
                    <Button
                      variant="ghost"
                      loading={busy === row.id}
                      onClick={() => void openSelection(row)}
                      icon={<Play className="h-3.5 w-3.5" aria-hidden />}
                    >
                      {t.t('l11b.selection.run')}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => void remove(row)}
                      icon={<Trash2 className="h-3.5 w-3.5" aria-hidden />}
                    >
                      {t.t('l11b.selection.delete')}
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {note ? (
            <p role="status" className="text-xs text-secondary">
              {note}
            </p>
          ) : null}
        </div>
      </Panel>
    </MotionSurface>
  )
}
