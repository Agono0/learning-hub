'use client'

/**
 * ZNE-005 on the ink screen: the notes one region links to, with a picker to add one and a button to take one
 * away. Both directions of the link are real: this row is the region side, and the route answers
 * `?note=<id>` for the note side. A link to a note that was deleted is gone by the next read.
 */
import React, { useEffect, useState } from 'react'
import { Link2, X } from 'lucide-react'
import type { Region } from '@learning-hub/core/zones/index'
import { Button, SelectField, TextField } from '@/ui'
import type { InkRegionsState } from '@/components/ink/InkRegions'
import type { Translate } from '@/components/ink/InkPenSettings'

type NoteOption = { id: string; title: string }

export function RegionNotes({
  region,
  state,
  t,
}: {
  region: Region
  state: InkRegionsState
  t: Translate
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [options, setOptions] = useState<NoteOption[] | null>(null)
  const [titles, setTitles] = useState<Record<string, string>>({})
  const [pick, setPick] = useState('')
  const { findNotes } = state

  // Titles of linked notes: one lookup when the row has links, and again when the picker searches.
  useEffect(() => {
    if (region.noteIds.length === 0 && !open) return
    let alive = true
    const handle = setTimeout(
      () => {
        void findNotes(open ? query : '').then((found) => {
          if (!alive) return
          setOptions(found)
          setTitles((prev) => ({
            ...prev,
            ...Object.fromEntries(found.map((n) => [n.id, n.title])),
          }))
        })
      },
      open && query ? 250 : 0,
    )
    return () => {
      alive = false
      clearTimeout(handle)
    }
  }, [open, query, region.noteIds.length, findNotes])

  const free = (options ?? []).filter((n) => !region.noteIds.includes(n.id))

  return (
    <div className="basis-full space-y-2" data-testid="ink-region-notes">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-tertiary">
          {region.noteIds.length === 0
            ? t('l6.ink.regions.notesNone')
            : t('l6.ink.regions.notesCount', { count: region.noteIds.length })}
        </span>
        <ul className="flex flex-wrap gap-2" aria-label={t('l6.ink.regions.notesList')}>
          {region.noteIds.map((id) => {
            const title = titles[id] ?? t('l6.ink.regions.noteFallback', { id })
            return (
              <li
                key={id}
                data-testid="ink-region-note"
                className="flex items-center gap-1 rounded-full border border-black/10 px-2 py-0.5 text-xs dark:border-white/10"
              >
                <a href="/notes" className="underline">
                  {title}
                </a>
                <button
                  className="inline-flex items-center justify-center min-w-6 min-h-6 -mx-[6px] -my-[6px] [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 [@media(pointer:coarse)]:-mx-[16px] [@media(pointer:coarse)]:-my-[16px]"
                  type="button"
                  aria-label={t('l6.ink.regions.unlinkNote', { title })}
                  onClick={() => void state.unlinkNote(region.id, id)}
                >
                  <X className="h-3 w-3" aria-hidden />
                </button>
              </li>
            )
          })}
        </ul>
        <Button variant="ghost" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <Link2 className="h-4 w-4" aria-hidden /> {t('l6.ink.regions.linkNote')}
        </Button>
      </div>
      {open && (
        <div className="flex flex-wrap items-end gap-2">
          <TextField
            className="min-w-40 flex-1"
            label={t('l6.ink.regions.noteSearch')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <SelectField
            label={t('l6.ink.regions.notePick')}
            value={pick}
            onChange={(e) => setPick(e.target.value)}
          >
            <option value="">{free.length === 0 ? t('l6.ink.regions.noteNoMatch') : '-'}</option>
            {free.map((n) => (
              <option key={n.id} value={n.id}>
                {n.title}
              </option>
            ))}
          </SelectField>
          <Button
            variant="secondary"
            disabled={!pick}
            onClick={() => {
              void state.linkNote(region.id, pick)
              setPick('')
            }}
          >
            {t('l6.ink.regions.noteAdd')}
          </Button>
        </div>
      )}
    </div>
  )
}
