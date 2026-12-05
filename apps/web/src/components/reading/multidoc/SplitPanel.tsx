'use client'

/**
 * Side by side reading (spec 18/62, WDW-001, WDW-002, WDW-008).
 *
 * Two panes of the reader's own shelf documents, each scrolling on its own, with a divider that
 * stays between 25 and 75 percent, a link that is off until the reader turns it on, and a focus that
 * is said in words ("Active pane") rather than by colour alone.
 *
 * The panes show the document text the library already stores, because that is what the app has:
 * this is not a second PDF viewer, it is the place a reader puts two documents next to each other.
 * Scroll is a fraction of each pane's own length, which is what makes the link survive two documents
 * of different sizes.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button, Panel, SelectField } from '@/ui'
import { followerTarget, type LinkMode } from '@learning-hub/core/multidoc'
import type { StudioSource } from '@/components/reading/studio/use-studio-sources'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import { dividerStep, type MultidocApi } from './use-multidoc'
import { useDocumentText } from './use-document-text'
import '../reading-lane-catalogs'

const NARROW = '(max-width: 599px)'

/** Heading positions as fractions of the text, so heading-linked scroll has something to match. */
function headingsOf(text: string): number[] {
  const lines = text.split('\n')
  const total = text.length || 1
  const out: number[] = []
  let at = 0
  for (const line of lines) {
    if (/^#{1,6}\s/.test(line)) out.push(at / total)
    at += line.length + 1
  }
  return out
}

export function SplitPanel({
  doc,
  sources,
  className,
}: {
  doc: MultidocApi
  sources: StudioSource[]
  className?: string
}) {
  const { t } = useReadingTranslator()
  const [narrow, setNarrow] = useState(false)
  const [dragging, setDragging] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const leftRef = useRef<HTMLDivElement | null>(null)
  const rightRef = useRef<HTMLDivElement | null>(null)
  const byId = useMemo(() => new Map(sources.map((source) => [source.id, source])), [sources])
  // The body comes from the document endpoint, not from the shelf row: two documents means two loads.
  const leftText = useDocumentText(doc.split.left?.documentId ?? null)
  const rightText = useDocumentText(doc.split.right?.documentId ?? null)
  const textOf = (side: 'left' | 'right') => (side === 'left' ? leftText.text : rightText.text)
  const stateOf = (side: 'left' | 'right') => (side === 'left' ? leftText : rightText)

  useEffect(() => {
    const query = window.matchMedia(NARROW)
    const apply = () => setNarrow(query.matches)
    apply()
    query.addEventListener('change', apply)
    return () => query.removeEventListener('change', apply)
  }, [])

  const paneOf = (side: 'left' | 'right') => (side === 'left' ? doc.split.left : doc.split.right)

  /** A pane scrolled: remember the fraction, and carry the other pane with it when linked. */
  const onScroll = useCallback(
    (side: 'left' | 'right') => {
      const element = side === 'left' ? leftRef.current : rightRef.current
      if (element === null) return
      const room = element.scrollHeight - element.clientHeight
      const ratio = room <= 0 ? 0 : element.scrollTop / room
      doc.scroll(side, ratio)
      if (doc.link.mode === 'off') return
      const other = side === 'left' ? rightRef.current : leftRef.current
      const otherPane = paneOf(side === 'left' ? 'right' : 'left')
      if (other === null || otherPane === null) return
      const leaderText = textOf(side)
      const followerText = textOf(side === 'left' ? 'right' : 'left')
      const target = followerTarget(doc.link.mode, ratio, doc.link, {
        leader: headingsOf(leaderText),
        follower: headingsOf(followerText),
      })
      if (target === null) return
      const otherRoom = other.scrollHeight - other.clientHeight
      other.scrollTop = target.position * Math.max(0, otherRoom)
    },
    [doc, textOf],
  )

  const startDrag = () => setDragging(true)
  useEffect(() => {
    if (!dragging) return
    const move = (event: PointerEvent) => {
      const box = containerRef.current?.getBoundingClientRect()
      if (!box || box.width === 0) return
      doc.setPercent(((event.clientX - box.left) / box.width) * 100)
    }
    const stop = () => setDragging(false)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', stop)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', stop)
    }
  }, [dragging, doc])

  const renderPane = (side: 'left' | 'right') => {
    const pane = paneOf(side)
    const source = pane === null ? undefined : byId.get(pane.documentId)
    const active = doc.split.focused === side
    return (
      <section
        role="region"
        aria-label={source?.title ?? t('l6m.split.paneEmpty')}
        tabIndex={0}
        onFocus={() => doc.focus(side)}
        data-testid={`pane-${side}`}
        className={`flex h-full min-h-0 min-w-0 flex-col rounded-xl border p-2 ${
          active
            ? 'border-(--ac-strong) outline outline-2 outline-(--ac-mid)'
            : 'border-neutral-200 dark:border-(--hub-border)'
        }`}
      >
        <div className="mb-2 flex items-center gap-2">
          <SelectField
            label={t('l6m.split.document')}
            value={pane?.documentId ?? ''}
            onChange={(event) => {
              doc.focus(side)
              doc.open(event.target.value)
            }}
            className="min-w-0 flex-1"
          >
            <option value="">{t('l6m.split.pick')}</option>
            {sources.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </SelectField>
          {active ? (
            <span className="rounded-full border border-(--ac-mid) px-2 py-0.5 text-xs text-secondary">
              {t('l6m.split.activePane')}
            </span>
          ) : null}
          <Button
            size="sm"
            variant="ghost"
            aria-label={t('l6m.split.closePane')}
            disabled={pane === null}
            onClick={() => doc.close(side)}
          >
            {t('l6m.split.close')}
          </Button>
        </div>
        <div
          ref={side === 'left' ? leftRef : rightRef}
          onScroll={() => onScroll(side)}
          className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap rounded-lg bg-(--hub-surface) p-3 text-sm"
          dir="auto"
        >
          {source === undefined ? (
            <span className="text-tertiary">{t('l6m.split.paneEmpty')}</span>
          ) : stateOf(side).error ? (
            <span className="flex flex-col items-start gap-2 text-status-warning-text" role="alert">
              {t('l6m.split.textFailed')}
              <Button size="sm" variant="ghost" onClick={stateOf(side).retry}>
                {t('l6m.split.retry')}
              </Button>
            </span>
          ) : textOf(side) === '' ? (
            <span className="text-tertiary">
              {stateOf(side).loading ? t('l6m.split.loading') : t('l6m.split.noText')}
            </span>
          ) : (
            textOf(side)
          )}
        </div>
      </section>
    )
  }

  const bothOpen = doc.split.left !== null && doc.split.right !== null
  const linkLabel: Record<LinkMode, string> = {
    off: t('l6m.split.linkOff'),
    page: t('l6m.split.linkPage'),
    heading: t('l6m.split.linkHeading'),
  }

  return (
    <Panel className={className} title={t('l6m.split.title')} data-testid="split-panel">
      <p className="text-xs text-tertiary">{t('l6m.split.intro')}</p>
      {doc.dropped.length > 0 ? (
        <p className="text-xs text-status-warning-text" role="status">
          {t('l6m.split.dropped')}
        </p>
      ) : null}

      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={doc.swap} disabled={!bothOpen}>
          {t('l6m.split.swap')}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={doc.cycleLink}
          aria-pressed={doc.link.mode !== 'off'}
        >
          {linkLabel[doc.link.mode]}
        </Button>
        {doc.link.mode !== 'off' ? (
          <>
            <Button
              size="sm"
              variant="ghost"
              aria-label={t('l6m.split.offsetDown')}
              onClick={() => doc.nudgeOffset(-0.05)}
            >
              −
            </Button>
            <span className="text-xs text-tertiary">
              {t('l6m.split.offset', { value: Math.round(doc.link.offset * 100) })}
            </span>
            <Button
              size="sm"
              variant="ghost"
              aria-label={t('l6m.split.offsetUp')}
              onClick={() => doc.nudgeOffset(0.05)}
            >
              +
            </Button>
          </>
        ) : null}
        {bothOpen ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              doc.keepPair({ left: doc.split.left!.documentId, right: doc.split.right!.documentId })
            }
          >
            {t('l6m.split.keepPair')}
          </Button>
        ) : null}
        {narrow ? (
          <Button size="sm" variant="ghost" onClick={doc.swap} disabled={!bothOpen}>
            {t('l6m.split.switchDoc')}
          </Button>
        ) : null}
      </div>

      {narrow ? (
        <div className="grid gap-2">{renderPane(doc.split.focused)}</div>
      ) : (
        <div ref={containerRef} className="flex min-h-0 gap-0" style={{ height: '60vh' }}>
          <div className="h-full min-w-0" style={{ width: `${bothOpen ? doc.percent : 100}%` }}>
            {renderPane('left')}
          </div>
          {bothOpen ? (
            <>
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label={t('l6m.split.divider')}
                aria-valuenow={Math.round(doc.percent)}
                aria-valuemin={25}
                aria-valuemax={75}
                tabIndex={0}
                onPointerDown={startDrag}
                onKeyDown={(event) => {
                  const next = dividerStep(event.key, doc.percent)
                  if (next === null) return
                  event.preventDefault()
                  doc.setPercent(next)
                }}
                className="mx-1 w-2 shrink-0 cursor-col-resize rounded-full bg-neutral-200 focus:outline dark:bg-(--hub-border) focus:outline-2 focus:outline-primary"
                data-testid="split-divider"
              />
              <div className="h-full min-w-0 flex-1">{renderPane('right')}</div>
            </>
          ) : null}
        </div>
      )}

      {doc.pairs.length > 0 ? (
        <div className="mt-3">
          <p className="label mb-1">{t('l6m.split.pairs')}</p>
          <ul className="space-y-1 text-sm">
            {doc.pairs.map((pair) => (
              <li key={`${pair.left}:${pair.right}`} className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate">
                  {(byId.get(pair.left)?.title ?? pair.left) +
                    ' · ' +
                    (byId.get(pair.right)?.title ?? pair.right)}
                </span>
                <Button size="sm" variant="ghost" onClick={() => doc.reopenPair(pair)}>
                  {t('l6m.split.reopen')}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Panel>
  )
}
