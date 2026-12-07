'use client'

/**
 * Citing a passage, the reference list, and exporting a document with its notes
 * (spec 18/24 CIT-001, CIT-003, CIT-007).
 *
 * A citation is built from the document's own metadata and nothing else: a field the reader never
 * filled is left out rather than guessed, and the two styled formats say "like APA" and "like MLA"
 * because they are shaped like them without claiming to be exact. The passage cap is the reader's,
 * and a passage over it is refused rather than quietly cut.
 *
 * The reference list merges by document, keeps Arabic and Latin sources in separate groups, and
 * flags a source whose metadata is incomplete instead of padding it. The export plan names a new
 * file, never the source, refuses a path that would overwrite the document it annotates, and says
 * when a large document builds in the background.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { Button, EmptyState, Panel, SelectField, TextField, Toggle } from '@/ui'
import { readDeviceStorage } from '@/lib/device-storage'
import { useReadResult } from '@/lib/read-state'
import { apiGet } from '@/lib/transport'
import {
  CITATION_FORMATS,
  PASSAGE_MAX_CHARS,
  copyPayload,
  formatCitation,
  formatLabel,
  passageWithinLimit,
  type CiteFormat,
  type CiteMetadata,
} from '@learning-hub/core/reading/cite'
import {
  referenceRows,
  referencesMarkdown,
  type CitedSource,
} from '@learning-hub/core/reading/references'
import {
  BACKGROUND_EXPORT_BYTES,
  exportFilename,
  notesMarkdown,
  planExport,
  type ExportAnnotation,
  type ExportKind,
} from '@learning-hub/core/reading/annotated-export'
import type { DocMetaRecord } from '@learning-hub/core/reading/meta'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import { useStudioSources } from '@/components/reading/studio/use-studio-sources'
import '../reading-lane-catalogs'

interface HighlightRow {
  id: number
  text: string
  note: string | null
}

const META_KEY = 'reading.studio.meta'

function readMeta(): Record<string, DocMetaRecord> {
  const raw = readDeviceStorage(META_KEY)
  if (raw === null) return {}
  try {
    const parsed = JSON.parse(raw) as Record<string, DocMetaRecord>
    return parsed !== null && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function download(name: string, body: string, type: string): void {
  if (typeof window === 'undefined') return
  const blob = new Blob([body], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  URL.revokeObjectURL(url)
}

export function CitationsPanel({ className }: { className?: string }) {
  const { t } = useReadingTranslator()
  const { sources } = useStudioSources()
  const [meta, setMeta] = useState<Record<string, DocMetaRecord>>({})
  const [sourceId, setSourceId] = useState('')
  const [passage, setPassage] = useState('')
  const [format, setFormat] = useState<CiteFormat>('plain')
  const [pageLabel, setPageLabel] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [kind, setKind] = useState<ExportKind>('notes-epub')
  const [sizeMb, setSizeMb] = useState('5')
  const [includeHidden, setIncludeHidden] = useState(false)

  useEffect(() => {
    setMeta(readMeta())
  }, [])

  const read = useReadResult(
    async () => {
      const result = await apiGet<{ highlights: HighlightRow[] }>('/api/reading/highlights', {
        sourceId: Number(sourceId),
      })
      return (result.highlights ?? []).map((row) => ({
        id: row.id,
        text: row.text,
        note: row.note,
      }))
    },
    sourceId,
    { enabled: sourceId !== '' },
  )
  const highlights = read.state.status === 'ready' ? read.state.data : []

  useEffect(() => {
    if (read.state.status !== 'ready') return
    setPassage(read.state.data[0]?.text ?? '')
  }, [read.state])

  const selected = sources.find((source) => source.id === sourceId) ?? null

  const citeMeta = (source: typeof selected): CiteMetadata => {
    if (source === null) return { title: null, author: null, year: null }
    const record = meta[source.id]
    return {
      title: record?.title.value ?? source.title,
      author: record?.author.value ?? null,
      year: record?.year.value ?? null,
    }
  }

  const limit = PASSAGE_MAX_CHARS
  const within = passageWithinLimit(passage, limit)
  const citation = formatCitation(citeMeta(selected), {
    format,
    pageLabel: pageLabel.trim() === '' ? null : pageLabel.trim(),
    limit,
  })

  const citations: CitedSource[] = useMemo(
    () =>
      sources
        .filter((source) => {
          const record = meta[source.id]
          return (
            record !== undefined && (record.author.value !== null || record.year.value !== null)
          )
        })
        .map((source) => ({
          documentId: source.id,
          meta: {
            title: meta[source.id]?.title.value ?? source.title,
            author: meta[source.id]?.author.value ?? null,
            year: meta[source.id]?.year.value ?? null,
          },
          pageLabel: null,
        })),
    [sources, meta],
  )
  const rows = referenceRows(citations, format)

  const exportPlan = useMemo(() => {
    if (selected === null) return null
    const annotations: ExportAnnotation[] = highlights.map((row) => ({
      page: 1,
      text: row.note === null || row.note.trim() === '' ? row.text : `${row.text} — ${row.note}`,
      hiddenLayer: false,
    }))
    try {
      return planExport(
        {
          id: selected.id,
          title: selected.title,
          sourcePath: `/reading/${selected.id}`,
          sizeBytes: Math.max(0, Number(sizeMb)) * 1024 * 1024,
        },
        annotations,
        { kind, includeHiddenLayers: includeHidden },
      )
    } catch {
      return null
    }
  }, [selected, highlights, kind, includeHidden, sizeMb])

  const copy = async () => {
    if (!within.ok) {
      setNotice(t('l6d.cite.tooLong', { chars: String(within.length), limit: String(limit) }))
      return
    }
    const payload = copyPayload(within.text, citation)
    try {
      await navigator.clipboard.writeText(payload)
      setNotice(t('l6d.cite.copied'))
    } catch {
      setNotice(t('l6d.cite.copyFailed'))
    }
  }

  return (
    <Panel className={className} title={t('l6d.cite.title')} data-testid="citations-panel">
      <p className="text-xs text-tertiary">{t('l6d.cite.note')}</p>

      <div className="flex flex-wrap items-end gap-2">
        <SelectField
          label={t('l6d.cite.document')}
          value={sourceId}
          onChange={(event) => setSourceId(event.target.value)}
          className="w-64"
        >
          <option value="">{t('l6d.cite.pick')}</option>
          {sources.map((source) => (
            <option key={source.id} value={source.id}>
              {source.title}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={t('l6d.cite.format')}
          value={format}
          onChange={(event) => setFormat(event.target.value as CiteFormat)}
          className="w-40"
        >
          {CITATION_FORMATS.map((value) => (
            <option key={value} value={value}>
              {t(formatLabel(value))}
            </option>
          ))}
        </SelectField>
        <TextField
          label={t('l6d.cite.page')}
          value={pageLabel}
          onChange={(event) => setPageLabel(event.target.value)}
          className="w-28"
        />
      </div>

      {sourceId === '' ? (
        <EmptyState title={t('l6d.cite.pickTitle')} description={t('l6d.cite.pickNote')} />
      ) : read.state.status === 'failed' ? (
        <LocalizedLoadFailure
          error={read.state.error}
          what={t('l6d.cite.passage')}
          onRetry={read.reload}
        />
      ) : (
        <div className="space-y-2">
          {highlights.length > 0 ? (
            <SelectField
              label={t('l6d.cite.passage')}
              value={passage}
              onChange={(event) => setPassage(event.target.value)}
              className="w-full"
            >
              {highlights.map((row) => (
                <option key={row.id} value={row.text}>
                  {row.text.slice(0, 90)}
                </option>
              ))}
            </SelectField>
          ) : (
            <TextField
              label={t('l6d.cite.passage')}
              value={passage}
              onChange={(event) => setPassage(event.target.value)}
              className="w-full"
            />
          )}
          <p className="text-xs text-tertiary" dir="auto">
            {citation}
          </p>
          <p className="text-xs text-tertiary">
            {t('l6d.cite.limit', { chars: String(limit), used: String(passage.length) })}
          </p>
          <Button onClick={() => void copy()} disabled={passage.trim() === ''}>
            {t('l6d.cite.copy')}
          </Button>
        </div>
      )}

      <section aria-label={t('l6d.cite.references')} className="space-y-2" data-testid="references">
        <h3 className="text-sm font-medium">{t('l6d.cite.references')}</h3>
        {rows.length === 0 ? (
          <p className="text-xs text-tertiary">{t('l6d.cite.noReferences')}</p>
        ) : (
          <ul className="space-y-1 text-xs" dir="auto">
            {rows.map((row) => (
              <li key={row.documentId}>
                {row.text}
                {row.missing ? (
                  <span className="text-tertiary"> {t('l6d.cite.missingMetadata')}</span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        <Button
          variant="ghost"
          onClick={() =>
            download(
              'references.md',
              referencesMarkdown(citations, format),
              'text/markdown;charset=utf-8',
            )
          }
        >
          {t('l6d.cite.exportReferences')}
        </Button>
      </section>

      {read.state.status === 'failed' ? null : (
        <section aria-label={t('l6d.cite.export')} className="space-y-2" data-testid="export-plan">
          <h3 className="text-sm font-medium">{t('l6d.cite.export')}</h3>
          <div className="flex flex-wrap items-end gap-2">
            <SelectField
              label={t('l6d.cite.exportKind')}
              value={kind}
              onChange={(event) => setKind(event.target.value as ExportKind)}
              className="w-56"
            >
              <option value="notes-epub">{t('l6d.cite.exportNotes')}</option>
              <option value="flattened-pdf">{t('l6d.cite.exportFlattened')}</option>
            </SelectField>
            <TextField
              label={t('l6d.cite.sizeMb')}
              type="number"
              min={0}
              value={sizeMb}
              onChange={(event) => setSizeMb(event.target.value)}
              className="w-28"
            />
            <Toggle
              label={t('l6d.cite.hiddenLayers')}
              checked={includeHidden}
              onChange={setIncludeHidden}
            />
          </div>
          {exportPlan === null ? (
            <p className="text-xs text-tertiary">{t('l6d.cite.exportNeedsDocument')}</p>
          ) : (
            <div className="space-y-1 text-xs">
              <p dir="ltr" className="font-medium">
                {exportPlan.filename}
              </p>
              <p className="text-tertiary">
                {exportPlan.background
                  ? t('l6b.notes.background', {
                      n: exportPlan.annotations.length,
                      max: String(BACKGROUND_EXPORT_BYTES / (1024 * 1024)),
                    })
                  : t('l6d.cite.exportForeground', { n: exportPlan.annotations.length })}
              </p>
              {exportPlan.hiddenDropped ? (
                <p className="text-tertiary">{t('l6d.cite.hiddenDropped')}</p>
              ) : null}
              <Button
                variant="ghost"
                onClick={() =>
                  download(
                    exportFilename(
                      {
                        id: selected?.id ?? '',
                        title: selected?.title ?? 'reading',
                        sourcePath: '',
                        sizeBytes: 0,
                      },
                      'notes-epub',
                    ).replace(/\.epub$/, '.md'),
                    notesMarkdown(
                      {
                        id: selected?.id ?? '',
                        title: selected?.title ?? 'reading',
                        sourcePath: '',
                        sizeBytes: 0,
                      },
                      exportPlan.annotations,
                    ),
                    'text/markdown;charset=utf-8',
                  )
                }
              >
                {t('l6d.cite.downloadNotes')}
              </Button>
            </div>
          )}
        </section>
      )}

      {notice !== null ? (
        <p className="text-xs text-tertiary" role="status">
          {notice}
        </p>
      ) : null}
    </Panel>
  )
}
