'use client'

/**
 * Share or import a scene (AMB-800, AMB-801) - the sheet itself.
 *
 * Loaded on demand by `SceneShareSheet.tsx` through `next/dynamic`: it is opened
 * by a click and never on first paint (SPD-003 rule 2), and its body carries the
 * UI kit and the codec the route's first load does not need.
 *
 * Export: the current scene as share text (copy) or a file (download). The
 * notes from the core codec say what was left out (video, large image).
 * Import: paste share text or pick a file, then a review list shows anything
 * that needs attention before the scene is saved. Each unlocked item has a
 * switch and starts off. Items locked by the user's own limits (volume cap,
 * reduced motion) cannot be switched on. Nothing plays and no timer starts.
 * The imported scene gets a new id, so it never overwrites an existing one.
 */

import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  buildShareString,
  exportScene,
  parseSceneDocument,
  readShareString,
} from '@learning-hub/core/ambient/scene-codec'
import { applyImport, reviewImport } from '@learning-hub/core/ambient/import-review'
import { type Scene } from '@learning-hub/core/ambient/scene'
import { type SceneDocument } from '@learning-hub/core/ambient/scene-codec'
import { Button, Sheet, Toggle } from '@/ui'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './ambient-lane-catalogs'

export function SceneShareSheetBody({
  scene,
  open,
  onClose,
}: {
  scene: Scene
  open: boolean
  onClose: () => void
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const volumeCap = useStoredSetting<number>('ambient.volume-cap')
  const motionChoice = useStoredSetting<string>('appearance.reduced-motion')
  const qc = useQueryClient()

  const [copied, setCopied] = useState(false)
  const [text, setText] = useState('')
  const [doc, setDoc] = useState<SceneDocument | null>(null)
  const [invalid, setInvalid] = useState(false)
  const [on, setOn] = useState<string[]>([])
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')

  const exported = useMemo(() => exportScene(scene), [scene])
  const share = useMemo(() => buildShareString(scene), [scene])

  // "system" follows the OS: read it at review time so the list matches what the user would see.
  const reducedMotion =
    motionChoice === 'reduce' ||
    (motionChoice === 'system' &&
      typeof window !== 'undefined' &&
      !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const limits = { volumeCap, reducedMotion }
  const items = doc ? reviewImport(doc.scene, limits) : []

  const copy = async () => {
    if (!share.ok) return
    await navigator.clipboard?.writeText(share.text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  const download = () => {
    if (!exported.doc) return
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(exported.doc)], { type: 'application/json' }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = `${scene.name.replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 40) || 'scene'}.lhscene.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const review = (raw: string) => {
    setStatus('idle')
    setOn([])
    let parsed = readShareString(raw)
    if (!parsed.ok) {
      try {
        parsed = parseSceneDocument(JSON.parse(raw))
      } catch {
        /* keep the share-text refusal */
      }
    }
    setInvalid(!parsed.ok)
    setDoc(parsed.ok ? (parsed.doc ?? null) : null)
  }

  const save = async () => {
    if (!doc) return
    setStatus('saving')
    const out = applyImport(doc.scene, limits, on)
    try {
      await apiSend('/api/scenes', 'POST', { ...out.scene, id: crypto.randomUUID() })
      void qc.invalidateQueries({ queryKey: ['scenes'] })
      setStatus('saved')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('ambient.share.title')}>
      <div className="space-y-6">
        <section className="space-y-2" aria-labelledby="share-export">
          <h3 id="share-export" className="label">
            {t('ambient.share.exportHeading')}
          </h3>
          <div className="flex flex-wrap gap-2">
            <Button onClick={copy} disabled={!share.ok}>
              {copied ? t('ambient.share.copied') : t('ambient.share.copy')}
            </Button>
            <Button variant="secondary" onClick={download} disabled={!exported.doc}>
              {t('ambient.share.download')}
            </Button>
          </div>
          {!share.ok ? (
            <p className="text-sm text-tertiary">{t('ambient.share.tooLarge')}</p>
          ) : null}
          <ul className="space-y-1 text-sm text-tertiary">
            {exported.notes.map((n) => (
              <li key={n.kind}>{t(`ambient.share.note.${n.kind}`)}</li>
            ))}
          </ul>
        </section>

        <section className="space-y-2" aria-labelledby="share-import">
          <h3 id="share-import" className="label">
            {t('ambient.share.importHeading')}
          </h3>
          <label className="block text-sm" htmlFor="share-paste">
            {t('ambient.share.paste')}
          </label>
          <textarea
            id="share-paste"
            dir="ltr"
            rows={3}
            className="input w-full"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-line px-3 text-sm">
              {t('ambient.share.chooseFile')}
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (!f) return
                  const raw = await f.text()
                  setText(raw.slice(0, 200))
                  review(raw)
                }}
              />
            </label>
            <Button variant="secondary" onClick={() => review(text)} disabled={!text.trim()}>
              {t('ambient.share.review')}
            </Button>
          </div>
          {invalid ? (
            <p role="alert" className="text-sm text-danger-text">
              {t('ambient.share.invalid')}
            </p>
          ) : null}
        </section>

        {doc ? (
          <section className="space-y-3" aria-labelledby="share-review">
            <h3 id="share-review" className="label">
              {t('ambient.share.reviewHeading')}: {doc.scene.name}
            </h3>
            <p className="text-sm text-tertiary">{t('ambient.share.nothingPlays')}</p>
            {items.length === 0 ? (
              <p className="text-sm text-secondary">{t('ambient.share.nothingToReview')}</p>
            ) : (
              <ul className="space-y-2">
                {items.map((it) => (
                  <li key={it.id}>
                    <Toggle
                      checked={!it.locked && on.includes(it.id)}
                      disabled={it.locked}
                      onChange={(next) =>
                        setOn((cur) => (next ? [...cur, it.id] : cur.filter((x) => x !== it.id)))
                      }
                      label={t(it.reasonKey)}
                      description={it.locked ? t('ambient.share.locked') : undefined}
                    />
                  </li>
                ))}
              </ul>
            )}
            <Button onClick={save} disabled={status === 'saving' || status === 'saved'}>
              {status === 'saved' ? t('ambient.share.saved') : t('ambient.share.save')}
            </Button>
            {status === 'failed' ? (
              <p role="alert" className="text-sm text-danger-text">
                {t('ambient.share.saveFailed')}
              </p>
            ) : null}
          </section>
        ) : null}
      </div>
    </Sheet>
  )
}
