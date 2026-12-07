'use client'

/**
 * The excerpt library on /quotes (unit T7): paste a source, select a passage in it, and the
 * passage becomes an excerpt with a citation, a comment and tags. Excerpts are searched, checked
 * against the source for edits, gathered into collections, reordered and exported as Markdown or
 * text. The rules live in core; this panel keeps one library on this device.
 */

import { useRef, useState } from 'react'
import {
  addExcerpt,
  citationOf,
  collect,
  commentOn,
  counts,
  exportAs,
  find,
  lengthOf,
  link,
  makeCollection,
  moveWithin,
  readLibrary,
  removeCollection,
  rename,
  stale,
  tagExcerpt,
  upsertSource,
  type ExcerptLibrary,
} from '@learning-hub/core/excerpts/library'

import { useLocalJson } from '@/lib/local-json'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, Callout, EmptyState, Panel } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l6x-excerpts'
import '@/ui/lane-catalogs/subsets/src-components--t7-ambient-resurface'
import { readerTodayKey } from '@/lib/reader-day'

const STALE_KEY = {
  intact: 'l6x.excerpts.moved',
  moved: 'l6x.excerpts.moved',
  changed: 'l6x.excerpts.stale',
  orphan: 'l6x.excerpts.orphan',
} as const

const day = () => readerTodayKey()
const uid = (p: string) =>
  `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export function ExcerptsPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [lib, setLib] = useLocalJson<ExcerptLibrary>('excerpts.library', readLibrary)
  const [meta, setMeta] = useState({ title: '', author: '', year: '', text: '' })
  const [sourceId, setSourceId] = useState<string | null>(null)
  const [page, setPage] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('')
  const [collName, setCollName] = useState('')
  const [format, setFormat] = useState<'markdown' | 'text'>('markdown')
  const [withComments, setWithComments] = useState(true)
  const [hideFair, setHideFair] = useState(false)
  const area = useRef<HTMLTextAreaElement>(null)

  const source = lib.sources.find((s) => s.id === sourceId) ?? null
  const shown = find(lib, { text: query || undefined, tag: tag || undefined })
  const sizes = counts(lib)

  const saveSource = () => {
    if (!meta.text.trim()) return
    const id = sourceId ?? uid('src')
    setLib(
      upsertSource(lib, {
        id,
        meta: { title: meta.title, author: meta.author, year: meta.year },
        text: meta.text,
      }),
    )
    setSourceId(id)
  }

  const cut = () => {
    const el = area.current
    if (!source || !el) return
    const result = addExcerpt(lib, {
      id: uid('x'),
      sourceId: source.id,
      start: el.selectionStart,
      end: el.selectionEnd,
      pageLabel: page || null,
      now: Date.now(),
      dayKey: day(),
    })
    if (!result.ok) {
      setError(
        result.reason === 'badRange' && el.selectionStart === el.selectionEnd
          ? t('t7.excerpts.empty')
          : result.reason === 'tooLong'
            ? t('l6x.excerpts.tooLong', {
                chars: result.detail?.chars ?? 0,
                max: result.detail?.max ?? 0,
              })
            : t(`t7.excerpts.${result.reason}`),
      )
      return
    }
    setError(null)
    setLib(result.library)
  }

  const download = (collectionId: string) => {
    const out = exportAs(lib, collectionId, { format, includeComments: withComments })
    if (!out) return
    const blob = new Blob([out.text], { type: 'text/plain' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = out.name
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <Panel className="mt-8 space-y-4" aria-label={t('t7.excerpts.title')}>
      <h2 className="text-base font-semibold">{t('t7.excerpts.title')}</h2>

      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <input
            className="input w-56"
            value={meta.title}
            placeholder={t('t7.excerpts.sourceTitle')}
            aria-label={t('t7.excerpts.sourceTitle')}
            onChange={(e) => setMeta({ ...meta, title: e.target.value })}
          />
          <input
            className="input w-44"
            value={meta.author}
            placeholder={t('t7.excerpts.author')}
            aria-label={t('t7.excerpts.author')}
            onChange={(e) => setMeta({ ...meta, author: e.target.value })}
          />
          <input
            className="input w-24"
            value={meta.year}
            placeholder={t('t7.excerpts.year')}
            aria-label={t('t7.excerpts.year')}
            onChange={(e) => setMeta({ ...meta, year: e.target.value })}
          />
        </div>
        <textarea
          ref={area}
          className="input min-h-32"
          value={meta.text}
          placeholder={t('t7.excerpts.sourceText')}
          aria-label={t('t7.excerpts.sourceText')}
          onChange={(e) => setMeta({ ...meta, text: e.target.value })}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={saveSource} disabled={!meta.text.trim()}>
            {t('t7.excerpts.saveSource')}
          </Button>
          <input
            className="input w-28"
            value={page}
            placeholder={t('t7.excerpts.page')}
            aria-label={t('t7.excerpts.page')}
            onChange={(e) => setPage(e.target.value)}
          />
          <Button onClick={cut} disabled={!source}>
            {t('t7.excerpts.cut')}
          </Button>
        </div>
        {error ? <Callout role="alert">{error}</Callout> : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          className="input w-56"
          value={query}
          placeholder={t('t7.excerpts.search')}
          aria-label={t('t7.excerpts.search')}
          onChange={(e) => setQuery(e.target.value)}
        />
        <input
          className="input w-36"
          value={tag}
          placeholder={t('t7.excerpts.tag')}
          aria-label={t('t7.excerpts.tag')}
          onChange={(e) => setTag(e.target.value)}
        />
        <label className="flex items-center gap-1 text-xs py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="checkbox"
            checked={hideFair}
            onChange={(e) => setHideFair(e.target.checked)}
          />
          {t('t7.excerpts.hideFair')}
        </label>
      </div>

      {shown.length === 0 ? (
        <EmptyState title={t('t7.excerpts.none')}>{t('t7.excerpts.noneBody')}</EmptyState>
      ) : (
        <ul className="space-y-3">
          {shown.map((e) => {
            const cite = citationOf(lib, e)
            const len = lengthOf(e, hideFair)
            const check = stale(lib, e.excerpt.id)
            return (
              <li
                key={e.excerpt.id}
                className="space-y-1 rounded-lg border border-line p-3 text-sm"
              >
                <blockquote className="border-s-2 ps-3">{e.excerpt.text}</blockquote>
                <p className="text-xs text-tertiary">{cite.plain}</p>
                {cite.missing.length > 0 ? (
                  <p className="text-xs">
                    {t('l6x.excerpts.missingMeta', { fields: cite.missing.join(', ') })}
                  </p>
                ) : null}
                {len.show ? <p className="text-xs">{t(len.key, len.params)}</p> : null}
                {check && check.state !== 'intact' ? (
                  <p className="text-xs" role="status">
                    {t(STALE_KEY[check.state])}
                  </p>
                ) : null}
                <input
                  className="input"
                  value={e.comment}
                  placeholder={t('t7.excerpts.comment')}
                  aria-label={t('t7.excerpts.comment')}
                  onChange={(ev) => setLib(commentOn(lib, e.excerpt.id, ev.target.value))}
                />
                <input
                  className="input"
                  value={e.tags.join(', ')}
                  placeholder={t('t7.excerpts.tags')}
                  aria-label={t('t7.excerpts.tags')}
                  onChange={(ev) =>
                    setLib(
                      tagExcerpt(
                        lib,
                        e.excerpt.id,
                        ev.target.value
                          .split(',')
                          .map((x) => x.trim())
                          .filter(Boolean),
                      ),
                    )
                  }
                />
                <div className="flex flex-wrap items-center gap-2">
                  <a className="text-xs underline" href={link(e)}>
                    {t('t7.excerpts.open')}
                  </a>
                  {lib.collections.map((c) => (
                    <Button
                      key={c.id}
                      variant="ghost"
                      onClick={() => setLib(collect(lib, c.id, e.excerpt.id))}
                    >
                      {t('t7.excerpts.addTo', { name: c.name })}
                    </Button>
                  ))}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <div className="space-y-2">
        <h3 className="font-medium">{t('t7.excerpts.collections')}</h3>
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(ev) => {
            ev.preventDefault()
            setLib(makeCollection(lib, uid('c'), collName))
            setCollName('')
          }}
        >
          <input
            className="input w-56 max-w-full"
            value={collName}
            placeholder={t('t7.excerpts.collectionName')}
            aria-label={t('t7.excerpts.collectionName')}
            onChange={(e) => setCollName(e.target.value)}
          />
          <Button type="submit">{t('t7.excerpts.createCollection')}</Button>
        </form>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <select
            className="input w-32"
            value={format}
            aria-label={t('t7.excerpts.format')}
            onChange={(e) => setFormat(e.target.value as 'markdown' | 'text')}
          >
            <option value="markdown">Markdown</option>
            <option value="text">{t('t7.excerpts.plainText')}</option>
          </select>
          <label className="flex items-center gap-1 py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={withComments}
              onChange={(e) => setWithComments(e.target.checked)}
            />
            {t('t7.excerpts.withComments')}
          </label>
        </div>
        {lib.collections.map((c) => (
          <div key={c.id} className="rounded-lg border border-line p-2 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <input
                className="input w-48"
                defaultValue={c.name}
                aria-label={t('t7.excerpts.collectionName')}
                onBlur={(ev) => setLib(rename(lib, c.id, ev.target.value))}
              />
              <span className="text-xs">
                {t('l6x.excerpts.counts', { count: sizes[c.id] ?? 0 })}
              </span>
              <Button variant="ghost" onClick={() => download(c.id)}>
                {t('t7.excerpts.export')}
              </Button>
              <Button variant="ghost" onClick={() => setLib(removeCollection(lib, c.id))}>
                {t('t7.excerpts.deleteCollection')}
              </Button>
            </div>
            <ol className="mt-1 list-decimal ps-5 text-xs">
              {c.order.map((id, index) => {
                const item = lib.excerpts.find((x) => x.excerpt.id === id)
                return item ? (
                  <li key={id} className="flex items-center gap-2">
                    <span className="truncate">{item.excerpt.text.slice(0, 60)}</span>
                    <Button
                      variant="ghost"
                      disabled={index === 0}
                      onClick={() => setLib(moveWithin(lib, c.id, id, index - 1))}
                    >
                      {t('t7.excerpts.up')}
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={index === c.order.length - 1}
                      onClick={() => setLib(moveWithin(lib, c.id, id, index + 1))}
                    >
                      {t('t7.excerpts.down')}
                    </Button>
                  </li>
                ) : null
              })}
            </ol>
          </div>
        ))}
      </div>
    </Panel>
  )
}
