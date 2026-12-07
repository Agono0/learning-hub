'use client'

/**
 * What this card used to say (spec 10.106 CVH-001, CVH-002): a versions list on the card editor,
 * newest first, with the author, the time and the source of each change, and a restore per version.
 *
 * The list names its cap so the history never implies it keeps everything, and the restore's note
 * says what a restore leaves alone: the words change, the memory does not, because stability,
 * difficulty and the due date survive every content edit.
 *
 * The read is `useReadResult`, not a `catch` that writes `[]`: a rejection used to leave the same
 * empty list a card with no history has, so a failed read said "this card has not been edited"
 * about a card nobody had asked successfully (#2854). The failure is drawn as a failure, with the
 * retry, and the empty sentence is kept for a read that answered.
 */
import React, { useState } from 'react'
import { History, RotateCcw } from 'lucide-react'
import { MotionSurface } from '@/motion/MotionSurface'
import { Button } from '@/ui'
import { ReadOutcome } from '@/components/ReadOutcome'
import { apiGet, apiSend } from '@/lib/transport'
import { useReadResult } from '@/lib/read-state'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './cards-lane-catalogs'

interface VersionRow {
  id: number
  author: string | null
  content: unknown
  format: string
  source: string
  createdAt: string
}

const preview = (content: unknown): string => {
  const record = content as Record<string, unknown> | null
  if (!record) return ''
  const inner = (record.basic ?? record.cloze ?? record.mcq ?? record.typein ?? record) as Record<
    string,
    unknown
  >
  const text = inner.front ?? inner.text ?? inner.prompt ?? inner.back ?? ''
  return String(text).slice(0, 120)
}

export function CardVersions({ cardId, onRestored }: { cardId: number; onRestored: () => void }) {
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const { state, reload } = useReadResult(
    () => apiGet<{ cap: number; versions: VersionRow[] }>(`/api/cards/${cardId}/versions`),
    String(cardId),
    { enabled: open },
  )

  const restore = async (versionId: number) => {
    setBusy(versionId)
    setError(null)
    try {
      await apiSend(`/api/cards/${cardId}/restore-version`, 'POST', { versionId })
      reload()
      onRestored()
    } catch {
      setError(t.t('l11b.versions.err'))
    } finally {
      setBusy(null)
    }
  }

  return (
    <MotionSurface id="cards.versions" className="space-y-2">
      <Button
        variant="ghost"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        icon={<History className="h-4 w-4" aria-hidden />}
      >
        {t.t('l11b.versions.toggle')}
      </Button>
      {open ? (
        <div className="space-y-2">
          <ReadOutcome
            state={state}
            what={t.t('l11b.versions.toggle')}
            onRetry={reload}
            isEmpty={(data) => data.versions.length === 0}
            empty={<p className="text-xs text-tertiary">{t.t('l11b.versions.none')}</p>}
          >
            {(data) => (
              <>
                <p className="text-xs text-tertiary">
                  {t.t('l11b.versions.cap', { cap: data.cap ?? 0 })}
                </p>
                <ul className="space-y-1.5">
                  {data.versions.map((version) => (
                    <li
                      key={version.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-(--glass-border) px-2 py-1.5 text-xs"
                    >
                      <span className="min-w-0 flex-1" dir="auto">
                        <span className="text-tertiary line-through">
                          {preview(version.content)}
                        </span>
                        <span className="ms-2 text-faint">
                          {t.t('l11b.versions.meta', {
                            source: t.t(`l11b.versions.source.${version.source}`),
                            format: version.format,
                            when: version.createdAt.slice(0, 16).replace('T', ' '),
                          })}
                        </span>
                      </span>
                      <Button
                        variant="ghost"
                        loading={busy === version.id}
                        onClick={() => void restore(version.id)}
                        icon={<RotateCcw className="h-3.5 w-3.5" aria-hidden />}
                      >
                        {t.t('l11b.versions.restore')}
                      </Button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </ReadOutcome>
          <p className="text-xs text-tertiary">{t.t('l11b.versions.restoreNote')}</p>
          {error ? (
            <p dir="auto" role="alert" className="text-xs text-secondary">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </MotionSurface>
  )
}
