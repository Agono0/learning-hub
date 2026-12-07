'use client'

/**
 * The resume shelf on /bookmarks (unit T7): where each document was left, the continue card, a
 * finished flag that resets nothing, a second device's position that asks when it is far
 * apart, the reading history, and the ink page and zoom. The rules live in core; this panel
 * keeps one shelf on this device and renders what they return.
 */

import { useEffect, useRef, useState } from 'react'
import { RESUME_SAVE_IDLE_MS } from '@learning-hub/core/resume/basic'
import { progressStateKey } from '@learning-hub/core/resume/finish'
import { progressPercent } from '@learning-hub/core/resume/recent'
import {
  chooseDevice,
  chosenDevice,
  continueFor,
  dismissCard,
  dropRecent,
  historyText,
  historyView,
  inkOpening,
  openDocument,
  openingFor,
  openingWord,
  pinToggle,
  queueSave,
  readShelf,
  savePositionNow,
  setFinished,
  setHistoryOn,
  setInk,
  setPercent,
  wipeHistory,
  type ResumeShelf,
} from '@learning-hub/core/resume/library'

import { useLocalJson } from '@/lib/local-json'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, EmptyState, Panel } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l6-learning-capture'
import '@/ui/lane-catalogs/subsets/src-components--t7-ambient-resurface'

const TOTAL_WORDS = 1000

function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function ResumePanel() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [shelf, setShelf] = useLocalJson<ResumeShelf>('resume.shelf', readShelf)
  const [title, setTitle] = useState('')
  const [query, setQuery] = useState('')
  const [remote, setRemote] = useState<Record<string, string>>({})
  const [opened, setOpened] = useState<string | null>(null)
  const lastMove = useRef<Record<string, number>>({})
  const day = today()

  const card = continueFor(shelf, day, false)
  const iso = () => new Date().toISOString()

  // A moved position is written once the reader has been still for the idle window.
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => void (pending.current && clearTimeout(pending.current)), [])
  const movePosition = (id: string, percent: number) => {
    lastMove.current[id] = Date.now()
    if (pending.current) clearTimeout(pending.current)
    pending.current = setTimeout(() => {
      if (savePositionNow(Date.now() - (lastMove.current[id] ?? 0), false)) {
        setShelf((s) =>
          queueSave(setPercent(s, id, percent), id, {
            deviceId: 'this-device',
            percent,
            updatedAt: iso(),
          }),
        )
      }
    }, RESUME_SAVE_IDLE_MS)
  }

  const open = (id: string) => setOpened(id)
  const openedDoc = shelf.recent.find((d) => d.id === opened) ?? null
  const otherPercent = opened && remote[opened] !== undefined ? Number(remote[opened]) : NaN
  const opening = openedDoc
    ? openingFor(
        shelf,
        openedDoc.id,
        '',
        null,
        Number.isFinite(otherPercent)
          ? { deviceId: 'other-device', percent: otherPercent, updatedAt: iso() }
          : null,
      )
    : null
  const chosen = openedDoc ? chosenDevice(shelf, openedDoc.id) : null
  const ink = inkOpening(shelf)
  const history = historyView(shelf, query)

  return (
    <Panel className="mt-8 space-y-4" aria-label={t('t7.resume.title')}>
      <h2 className="text-base font-semibold">{t('t7.resume.title')}</h2>

      {card ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line p-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-tertiary">{t('l6.reader.home.continue')}</p>
            <p className="truncate font-medium">{card.title}</p>
            <p className="text-xs">{t(card.labelKey, { p: progressPercent(card.percent) })}</p>
          </div>
          <Button onClick={() => open(card.documentId)}>{t('t7.resume.open')}</Button>
          <Button
            variant="ghost"
            onClick={() => setShelf(dismissCard(shelf, card.documentId, day))}
          >
            {t('t7.resume.dismissToday')}
          </Button>
        </div>
      ) : null}

      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          const name = title.trim()
          if (!name) return
          setShelf(
            openDocument(
              shelf,
              { id: `doc-${Date.now()}`, title: name, percent: 0, openedAt: iso() },
              iso(),
            ),
          )
          setTitle('')
        }}
      >
        <input
          className="input w-64"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t('t7.resume.titlePlaceholder')}
          aria-label={t('t7.resume.titlePlaceholder')}
        />
        <Button type="submit">{t('t7.resume.add')}</Button>
      </form>

      {shelf.recent.length === 0 ? (
        <EmptyState title={t('t7.resume.empty')}>{t('t7.resume.emptyBody')}</EmptyState>
      ) : (
        <ul className="space-y-2">
          {shelf.recent.map((doc) => {
            const finished = shelf.finishedIds.includes(doc.id)
            return (
              <li
                key={doc.id}
                className="flex flex-wrap items-center gap-2 rounded-lg border border-line p-2 text-sm"
              >
                <span className="min-w-40 flex-1 truncate">{doc.title}</span>
                <span className="text-xs">
                  {t('l6.reader.recent.progress', { p: progressPercent(doc.percent) })}
                </span>
                <span className="rounded-full border border-line px-2 text-xs">
                  {t(progressStateKey({ percent: doc.percent, finished }))}
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(doc.percent)}
                  aria-label={t('t7.resume.position')}
                  onChange={(e) => {
                    const p = Number(e.target.value)
                    setShelf((s) => setPercent(s, doc.id, p))
                    movePosition(doc.id, p)
                  }}
                />
                <Button variant="ghost" onClick={() => open(doc.id)}>
                  {t('t7.resume.open')}
                </Button>
                <Button
                  variant="ghost"
                  aria-pressed={doc.pinned === true}
                  onClick={() => setShelf(pinToggle(shelf, doc.id))}
                >
                  {doc.pinned ? t('t7.resume.unpin') : t('t7.resume.pin')}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setShelf(setFinished(shelf, doc.id, !finished, iso()))}
                >
                  {finished ? t('t7.resume.reopen') : t('t7.resume.finish')}
                </Button>
                <Button variant="ghost" onClick={() => setShelf(dropRecent(shelf, doc.id))}>
                  {t('t7.resume.remove')}
                </Button>
              </li>
            )
          })}
        </ul>
      )}

      {openedDoc && opening ? (
        <div className="space-y-2 rounded-xl border border-line p-3 text-sm" role="status">
          <p>
            {t('l6.reader.resume.note', { p: opening.label })}{' '}
            {t('t7.resume.word', {
              word: openingWord(opening.point.percent, TOTAL_WORDS),
              total: TOTAL_WORDS,
            })}
          </p>
          {opening.point.estimated ? <p>{t('l6.reader.resume.estimated')}</p> : null}
          <label className="flex items-center gap-2">
            {t('t7.resume.otherDevice')}
            <input
              className="input w-24"
              inputMode="numeric"
              value={remote[openedDoc.id] ?? ''}
              onChange={(e) => setRemote({ ...remote, [openedDoc.id]: e.target.value })}
            />
          </label>
          {opening.merge?.prompt && !chosen && opening.merge.other ? (
            <Callout>
              <p>{t('l6.reader.conflict.choice')}</p>
              <div className="mt-2 flex gap-2">
                <Button
                  onClick={() => setShelf(chooseDevice(shelf, openedDoc.id, opening.merge!.from))}
                >
                  {t('t7.resume.here', { p: progressPercent(opening.merge.percent) })}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    const o = opening.merge!.other!
                    setShelf(
                      chooseDevice(
                        setPercent(shelf, openedDoc.id, o.percent),
                        openedDoc.id,
                        o.deviceId,
                      ),
                    )
                  }}
                >
                  {t('t7.resume.there', { p: progressPercent(opening.merge.other.percent) })}
                </Button>
              </div>
            </Callout>
          ) : null}
          <Button
            variant="ghost"
            onClick={() => {
              setShelf(setPercent(shelf, openedDoc.id, 0))
              setOpened(null)
            }}
          >
            {t('l6.reader.resume.startOver')}
          </Button>
        </div>
      ) : null}

      <div className="space-y-2 text-sm">
        <h3 className="font-medium">{t('t7.resume.history')}</h3>
        <label className="flex items-center gap-2 py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="checkbox"
            checked={shelf.historyOn}
            onChange={(e) => setShelf(setHistoryOn(shelf, e.target.checked))}
          />
          {t('t7.resume.historyOn')}
        </label>
        {!shelf.historyOn ? <p className="text-xs">{t('l6.reader.history.offNote')}</p> : null}
        <div className="flex flex-wrap items-center gap-2">
          <input
            className="input w-56"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('t7.resume.historySearch')}
            aria-label={t('t7.resume.historySearch')}
          />
          <Button
            variant="ghost"
            onClick={() => {
              const blob = new Blob([historyText(shelf)], { type: 'text/plain' })
              const a = document.createElement('a')
              a.href = URL.createObjectURL(blob)
              a.download = 'reading-history.txt'
              a.click()
              URL.revokeObjectURL(a.href)
            }}
          >
            {t('t7.resume.historyExport')}
          </Button>
          <Button variant="ghost" onClick={() => setShelf(wipeHistory(shelf))}>
            {t('t7.resume.historyClear')}
          </Button>
        </div>
        <ul className="space-y-1 text-xs">
          {history.slice(0, 20).map((h) => (
            <li key={`${h.id}-${h.openedAt}`}>
              {h.openedAt.slice(0, 10)} · {h.title}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <h3 className="font-medium">{t('t7.resume.ink')}</h3>
        <label className="flex items-center gap-1">
          {t('t7.resume.inkPage')}
          <input
            className="input w-16"
            inputMode="numeric"
            value={ink.page}
            onChange={(e) => setShelf(setInk(shelf, { ...ink, page: Number(e.target.value) }))}
          />
        </label>
        <label className="flex items-center gap-1">
          {t('t7.resume.inkZoom')}
          <input
            className="input w-16"
            inputMode="decimal"
            value={ink.zoom}
            onChange={(e) => setShelf(setInk(shelf, { ...ink, zoom: Number(e.target.value) }))}
          />
        </label>
      </div>
    </Panel>
  )
}
