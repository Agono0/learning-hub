'use client'

/**
 * Compare two versions of a text (spec 18/62, WDW-003).
 *
 * The comparison is local and word by word: nothing leaves the device (rule 4). Two documents from
 * the reader's shelf are compared, the changes are drawn in place, and the reader walks them one by
 * one with next and previous. The list of changes exports as plain lines, which is what a reader
 * pastes into a note.
 *
 * A document too large for the word table falls back to a whole-text comparison rather than
 * pretending it compared word by word, and the panel says so.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { Button, Panel, SelectField } from '@/ui'
import { changesToText, diffChanges, diffWords, navigateChange } from '@learning-hub/core/multidoc'
import type { StudioSource } from '@/components/reading/studio/use-studio-sources'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import { useDocumentText } from './use-document-text'
import '../reading-lane-catalogs'

export function ComparePanel({
  sources,
  className,
}: {
  sources: StudioSource[]
  className?: string
}) {
  const { t } = useReadingTranslator()
  // Two documents are already picked when the shelf has them: the panel's job is the comparison, and
  // an unselected pair would only show its own empty state.
  const [beforeId, setBeforeId] = useState(() => sources[0]?.id ?? '')
  const [afterId, setAfterId] = useState(() => sources[1]?.id ?? '')
  const [current, setCurrent] = useState(-1)
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)

  // The shelf arrives after the first render, so the pair is filled in when it lands.
  useEffect(() => {
    if (beforeId === '' && sources.length > 0) setBeforeId(sources[0]!.id)
    if (afterId === '' && sources.length > 1) setAfterId(sources[1]!.id)
  }, [sources, beforeId, afterId])

  const before = sources.find((source) => source.id === beforeId)
  const after = sources.find((source) => source.id === afterId)
  const beforeText = useDocumentText(before?.id ?? null)
  const afterText = useDocumentText(after?.id ?? null)
  const segments = useMemo(
    () =>
      before && after && !beforeText.loading && !afterText.loading
        ? diffWords(beforeText.text, afterText.text)
        : [],
    [before, after, beforeText.loading, beforeText.text, afterText.loading, afterText.text],
  )
  const changes = useMemo(() => diffChanges(segments), [segments])

  return (
    <Panel className={className} title={t('l6m.compare.title')} data-testid="compare-panel">
      <p className="text-xs text-tertiary">{t('l6m.compare.intro')}</p>
      {beforeText.error || afterText.error ? (
        <div className="flex items-center gap-2 text-xs text-status-warning-text" role="alert">
          <span>{t('l6m.split.textFailed')}</span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              if (beforeText.error) beforeText.retry()
              if (afterText.error) afterText.retry()
            }}
          >
            {t('l6m.split.retry')}
          </Button>
        </div>
      ) : null}
      <div className="flex flex-wrap items-end gap-2">
        <SelectField
          label={t('l6m.compare.before')}
          value={beforeId}
          onChange={(event) => {
            setBeforeId(event.target.value)
            setCurrent(-1)
          }}
          className="min-w-40 flex-1"
        >
          <option value="">{t('l6m.compare.pick')}</option>
          {sources.map((source) => (
            <option key={source.id} value={source.id}>
              {source.title}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={t('l6m.compare.after')}
          value={afterId}
          onChange={(event) => {
            setAfterId(event.target.value)
            setCurrent(-1)
          }}
          className="min-w-40 flex-1"
        >
          <option value="">{t('l6m.compare.pick')}</option>
          {sources.map((source) => (
            <option key={source.id} value={source.id}>
              {source.title}
            </option>
          ))}
        </SelectField>
      </div>

      {before === undefined || after === undefined ? (
        <p className="text-sm text-tertiary">{t('l6m.compare.empty')}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setCurrent((index) => navigateChange(changes.length, index, -1))}
              disabled={changes.length === 0}
            >
              {t('l6m.compare.previous')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setCurrent((index) => navigateChange(changes.length, index, 1))}
              disabled={changes.length === 0}
            >
              {t('l6m.compare.next')}
            </Button>
            <span className="text-xs text-tertiary">
              {changes.length === 0
                ? t('l6m.compare.same')
                : t('l6m.compare.count', {
                    count: changes.length,
                    at: current < 0 ? 0 : current + 1,
                  })}
            </span>
            <Button
              size="sm"
              variant="ghost"
              disabled={changes.length === 0}
              onClick={() => {
                // The line under the button says what the clipboard write did, not what was hoped.
                const write =
                  typeof navigator !== 'undefined' && navigator.clipboard
                    ? navigator.clipboard.writeText(changesToText(changes))
                    : Promise.reject(new Error('no clipboard'))
                write.then(
                  () => {
                    setCopyFailed(false)
                    setCopied(true)
                  },
                  () => {
                    setCopied(false)
                    setCopyFailed(true)
                  },
                )
              }}
            >
              {t('l6m.compare.export')}
            </Button>
          </div>
          {copied ? (
            <p className="text-xs text-tertiary" role="status">
              {t('l6m.compare.copied')}
            </p>
          ) : null}
          {copyFailed ? (
            <p className="text-xs text-danger-text" role="alert">
              {t('l6m.compare.copyFailed')}
            </p>
          ) : null}

          <p className="max-h-56 overflow-auto whitespace-pre-wrap rounded-lg border border-neutral-200 p-2 text-sm leading-relaxed dark:border-(--hub-border)">
            {segments.map((segment, index) => (
              <span
                key={index}
                className={
                  segment.op === 'added'
                    ? 'bg-emerald-500/20 text-status-success-text'
                    : segment.op === 'removed'
                      ? 'bg-danger-soft text-danger-text line-through'
                      : ''
                }
              >
                {segment.text}
              </span>
            ))}
          </p>

          {changes.length > 0 ? (
            <ol className="space-y-1 text-sm">
              {changes.slice(0, 12).map((change) => (
                <li
                  key={change.index}
                  className={`rounded-lg border px-2 py-1 ${
                    change.index === current
                      ? 'border-(--ac-strong)'
                      : 'border-neutral-200 dark:border-(--hub-border)'
                  }`}
                >
                  <span className="text-xs text-tertiary">{change.index + 1}.</span>{' '}
                  {change.removed ? <span className="line-through">{change.removed}</span> : null}
                  {change.removed && change.added ? ' → ' : null}
                  {change.added ? <span>{change.added}</span> : null}
                </li>
              ))}
            </ol>
          ) : null}
        </>
      )}
    </Panel>
  )
}
