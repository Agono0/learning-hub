'use client'
import React, { useEffect, useState } from 'react'
import { insertTemplateText } from '@learning-hub/core/note-system/index'
import { applyFailureKey, isBlankBody } from '@learning-hub/core/pages/template-apply'
import { applyTemplateToPage } from '@/lib/template-apply-api'
import { HubApiError } from '@/lib/transport'
import { noteTemplates, type StoredTemplateChoice } from '@/lib/notes-system-api'
import { localDateString } from './DailyNotes'
import { useNotesText } from './useNotesText'

interface Props {
  workspaceId: string
  /** The open page. With `onApplied` it turns on the replace action for a blank page. */
  pageId?: string
  /** The server saved a replace; the parent reloads the page. */
  onApplied?: (pageId: string) => void | Promise<void>
  disabled: boolean
  classes: string
  title: string
  markdown: string
  /** Caret offset in the body (reported by the editor), so the template lands at the cursor. */
  caret: number
  /** Counts up each time the insert-template command runs; the picker opens on every change. */
  openSignal?: number
  /** The new body and where the cursor goes; the parent marks the page as changed. */
  onInsert: (markdown: string, cursor: number, properties: Record<string, unknown>) => void
  onError: (message: string) => void
}

/**
 * Template picker and the "insert template" command. The list is the workspace's template pages,
 * filtered by a title search. Choosing one asks the server to fill the variables for today's local
 * date and clock, then inserts the text at the cursor (or over the selection) on its own lines. The
 * cursor lands on the template's `{{cursor}}` marker. Nothing is saved until the page is saved.
 */
export function TemplatePicker({
  workspaceId,
  pageId,
  onApplied,
  disabled,
  classes,
  title,
  markdown,
  caret,
  openSignal = 0,
  onInsert,
  onError,
}: Props) {
  const { t, locale } = useNotesText()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [choices, setChoices] = useState<StoredTemplateChoice[]>([])
  const [variables, setVariables] = useState<string[]>([])
  const [message, setMessage] = useState('')
  // Bumped after a save so the list loads again (the query text alone does not change).
  const [reload, setReload] = useState(0)
  const [editing, setEditing] = useState<{ id?: string; title: string; markdown: string } | null>(
    null,
  )

  useEffect(() => {
    if (openSignal > 0) setOpen(true)
  }, [openSignal])

  useEffect(() => {
    if (!open || !workspaceId) return
    let live = true
    noteTemplates
      .list(workspaceId, query)
      .then((r) => {
        if (!live) return
        setChoices(r.templates)
        setVariables(r.variables)
      })
      .catch((e) => live && onError(e instanceof Error ? e.message : String(e)))
    return () => {
      live = false
    }
  }, [open, workspaceId, query, reload, onError])

  async function insert(choice: StoredTemplateChoice) {
    try {
      const now = new Date()
      const p = (n: number) => String(n).padStart(2, '0')
      const r = await noteTemplates.render(workspaceId, choice.id, {
        date: localDateString(now),
        localTime: `${p(now.getHours())}:${p(now.getMinutes())}`,
        locale: locale || navigator.language,
        title,
      })
      const result = insertTemplateText(markdown, r, caret)
      onInsert(result.markdown, result.cursor, r.properties)
      setMessage(
        t('notes.templates.inserted') +
          (r.unknown.length ? ` ${t('notes.templates.unknown')} ${r.unknown.join(', ')}` : ''),
      )
    } catch (e) {
      onError(e instanceof Error ? e.message : String(e))
    }
  }

  const [retry, setRetry] = useState<StoredTemplateChoice | null>(null)
  const canReplace = Boolean(pageId && onApplied) && isBlankBody(markdown)

  /** Replace a blank page with a template. The server refuses a locked or non-blank page and rolls back on failure. */
  async function replace(choice: StoredTemplateChoice) {
    if (!pageId || !onApplied) return
    setRetry(null)
    try {
      await applyTemplateToPage(workspaceId, pageId, { templateId: choice.id, mode: 'replace' })
      await onApplied(pageId)
      setMessage(t('pagesWs.apply.applied'))
    } catch (e) {
      if (e instanceof HubApiError) {
        const detail = (e.detail ?? {}) as { title?: string }
        setMessage(t(applyFailureKey(e.status, e.code), { title: detail.title ?? '' }))
        if (applyFailureKey(e.status, e.code) === 'pagesWs.apply.failed') setRetry(choice)
      } else {
        setMessage(t('pagesWs.apply.failed'))
        setRetry(choice)
      }
    }
  }

  return (
    <section aria-label={t('notes.templates.title')} className="mt-3" data-testid="template-picker">
      <button
        className={classes}
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
      >
        {t('notes.templates.insert')}
      </button>
      {open && (
        <div className="mt-2 rounded-lg border p-2">
          <input
            type="search"
            dir="auto"
            aria-label={t('notes.templates.search')}
            placeholder={t('notes.templates.search')}
            className={`${classes} w-full`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {choices.length === 0 && (
            <p className="text-sm opacity-70">{t('notes.templates.none')}</p>
          )}
          <ul className="m-0 list-none p-0">
            {choices.map((c) => (
              <li key={c.id} className="flex items-center gap-2">
                <button
                  dir="auto"
                  className="min-h-11 flex-1 text-start text-sm"
                  disabled={disabled}
                  onClick={() => void insert(c)}
                >
                  {c.icon ? `${c.icon} ` : ''}
                  {c.title || c.id}
                  {c.variables.length > 0 && (
                    <span className="block opacity-70">{c.variables.join(', ')}</span>
                  )}
                </button>
                {canReplace && (
                  <button
                    className="min-h-11 text-sm underline"
                    disabled={disabled}
                    onClick={() => void replace(c)}
                  >
                    {t('pagesWs.apply.replace')}
                  </button>
                )}
              </li>
            ))}
          </ul>
          <details className="mt-2">
            <summary className="min-h-11 cursor-pointer py-2 text-sm">
              {t('notes.templates.variables')}
            </summary>
            <p dir="ltr" className="text-sm opacity-70">
              {variables.map((v) => `{{${v}}}`).join('  ')}
            </p>
          </details>
          {editing ? (
            <form
              className="mt-2"
              onSubmit={(e) => {
                e.preventDefault()
                noteTemplates
                  .save(workspaceId, editing)
                  .then(() => {
                    setEditing(null)
                    setMessage(t('notes.templates.saved'))
                    setReload((n) => n + 1)
                  })
                  .catch((err) => onError(err instanceof Error ? err.message : String(err)))
              }}
            >
              <input
                dir="auto"
                aria-label={t('notes.templates.name')}
                placeholder={t('notes.templates.name')}
                className={`${classes} w-full`}
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              />
              <textarea
                dir="auto"
                aria-label={t('notes.templates.body')}
                className={`${classes} mt-2 min-h-32 w-full font-mono`}
                value={editing.markdown}
                onChange={(e) => setEditing({ ...editing, markdown: e.target.value })}
              />
              <button className={`${classes} mt-2`} type="submit">
                {t('notes.templates.save')}
              </button>
            </form>
          ) : (
            <button
              className="min-h-11 text-sm underline"
              onClick={() => setEditing({ title: '', markdown: '' })}
            >
              {t('notes.templates.new')}
            </button>
          )}
        </div>
      )}
      {message && (
        <p role="status" className="text-sm">
          {message}
          {retry && (
            <button className="ms-2 min-h-11 underline" onClick={() => void replace(retry)}>
              {t('pagesWs.apply.retry')}
            </button>
          )}
        </p>
      )}
    </section>
  )
}
