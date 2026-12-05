'use client'

/**
 * ZNE-005, the note side of the two way link: the ink regions that point at the open note, each with a link
 * to the region on the ink screen and a button to take the link away. Reads `GET ...regions?note=<id>`.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { Link2, X } from 'lucide-react'
import type { Region } from '@learning-hub/core/zones/index'
import { apiGet, apiSend } from '@/lib/transport'
import type { Translate } from '@/components/ink/InkPenSettings'

/** The ink screen keeps its regions under this owner (see app/ink/page.tsx). */
const REGIONS_URL = '/api/ink/page/ink-main/regions'

export function NoteRegionsPanel({ noteId, t }: { noteId: number; t: Translate }) {
  const [regions, setRegions] = useState<Region[] | null>(null)
  const [failed, setFailed] = useState(false)
  const id = String(noteId)

  useEffect(() => {
    let alive = true
    setRegions(null)
    setFailed(false)
    apiGet<{ regions: Region[] }>(REGIONS_URL, { note: id })
      .then((body) => alive && setRegions(body.regions))
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [id])

  const unlink = useCallback(
    async (region: Region) => {
      try {
        await apiSend(REGIONS_URL, 'POST', {
          action: 'unlink',
          id: region.id,
          noteId: id,
          page: region.page,
        })
        setRegions((all) => (all ?? []).filter((r) => r.id !== region.id))
        setFailed(false)
      } catch {
        setFailed(true)
      }
    },
    [id],
  )

  return (
    <div className="panel space-y-2" data-testid="note-regions-panel">
      <h3 className="flex items-center gap-1 text-xs font-medium">
        <Link2 className="h-3 w-3" aria-hidden /> {t('l6.note.regions.title')}
      </h3>
      {failed && (
        <p role="alert" className="text-xs text-danger-text">
          {t('l6.note.regions.error')}
        </p>
      )}
      {regions !== null && regions.length === 0 && !failed && (
        <p className="text-xs text-tertiary">{t('l6.note.regions.none')}</p>
      )}
      <ul className="space-y-1">
        {(regions ?? []).map((r) => (
          <li
            key={r.id}
            data-testid="note-region"
            className="flex items-start gap-2 text-xs sm:items-center"
          >
            <a
              href={`/ink?region=${encodeURIComponent(r.id)}`}
              className="min-w-0 flex-1 break-words underline"
              dir="auto"
            >
              {r.label}
            </a>
            <span className="shrink-0 whitespace-nowrap text-tertiary">
              {t('l6.note.regions.page', { page: r.page + 1 })}
            </span>
            <button
              type="button"
              className="ms-auto shrink-0 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 inline-flex items-center justify-center min-w-6 min-h-6 -mx-[6px] -my-[6px] [@media(pointer:coarse)]:-mx-[16px] [@media(pointer:coarse)]:-my-[16px]"
              aria-label={t('l6.note.regions.unlink', { label: r.label })}
              onClick={() => void unlink(r)}
            >
              <X className="h-3 w-3" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
