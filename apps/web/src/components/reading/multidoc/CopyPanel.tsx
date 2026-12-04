'use client'

/**
 * Copy a quote from one document into another (spec 18/62, WDW-004).
 *
 * A quote carries where it came from: the document, the page and the words. Undo removes the quote
 * this panel inserted and leaves the rest of the target alone, because an undo that wipes the
 * reader's own text is worse than no undo.
 *
 * The target here is a draft note the reader is writing; the app has no pane that accepts a paste
 * into a document body, and inventing one would be a surface the spec does not describe.
 */
import React, { useMemo, useState } from 'react'
import { Button, Panel, SelectField, TextArea, TextField } from '@/ui'
import { copyQuote, quoteCitation, undoCopy, type CopyTarget } from '@learning-hub/core/multidoc'
import type { StudioSource } from '@/components/reading/studio/use-studio-sources'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import '../reading-lane-catalogs'

export function CopyPanel({ sources, className }: { sources: StudioSource[]; className?: string }) {
  const { t } = useReadingTranslator()
  const [sourceId, setSourceId] = useState('')
  const [page, setPage] = useState('1')
  const [quote, setQuote] = useState('')
  const [target, setTarget] = useState<CopyTarget>({ text: '', quotes: [] })

  const source = sources.find((item) => item.id === sourceId)
  const citations = useMemo(() => target.quotes.map((item) => quoteCitation(item)), [target.quotes])

  return (
    <Panel className={className} title={t('l6m.copy.title')} data-testid="copy-panel">
      <p className="text-xs text-tertiary">{t('l6m.copy.intro')}</p>
      <div className="flex flex-wrap items-end gap-2">
        <SelectField
          label={t('l6m.copy.from')}
          value={sourceId}
          onChange={(event) => setSourceId(event.target.value)}
          className="min-w-40 flex-1"
        >
          <option value="">{t('l6m.compare.pick')}</option>
          {sources.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </SelectField>
        <TextField
          label={t('l6m.copy.page')}
          type="number"
          value={page}
          onChange={(event) => setPage(event.target.value)}
          className="w-28"
        />
      </div>
      <TextArea
        label={t('l6m.copy.quote')}
        value={quote}
        rows={2}
        onChange={(event) => setQuote(event.target.value)}
        hint={t('l6m.copy.quoteHint')}
      />
      <Button
        size="sm"
        disabled={source === undefined || quote.trim() === ''}
        onClick={() => {
          if (source === undefined) return
          setTarget((current) =>
            copyQuote(current, quote.trim(), {
              documentId: source.id,
              page: Number(page) || 1,
              anchorStart: 0,
              anchorEnd: quote.trim().length,
            }),
          )
          setQuote('')
        }}
      >
        {t('l6m.copy.insert')}
      </Button>

      <TextArea
        label={t('l6m.copy.target')}
        value={target.text}
        rows={4}
        onChange={(event) => setTarget({ ...target, text: event.target.value })}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="ghost"
          disabled={target.quotes.length === 0}
          onClick={() => setTarget(undoCopy(target))}
        >
          {t('l6m.copy.undo')}
        </Button>
        <span className="text-xs text-tertiary">
          {t('l6m.copy.copied', { count: target.quotes.length })}
        </span>
      </div>
      {citations.length > 0 ? (
        <ul className="space-y-1 text-xs text-tertiary">
          {citations.map((line, index) => (
            <li key={index} dir="auto">
              {line}
            </li>
          ))}
        </ul>
      ) : null}
    </Panel>
  )
}
