'use client'
import React, { useState } from 'react'
import { pagesRequest } from '@/lib/pages-api'

/** Local calendar date as YYYY-MM-DD (never UTC, so late evenings open the right day). */
export function localDateString(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function localTimeString(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())}`
}

interface Props {
  workspaceId: string
  disabled: boolean
  classes: string
  /** Called before opening; return false to stay (unsaved changes). */
  mayLeave: () => Promise<boolean>
  /** A page was opened, created or restored; the parent refreshes its tree and navigates. */
  onOpened: (id: string, how: 'opened' | 'created' | 'restored') => Promise<void>
  onError: (message: string) => void
}

/**
 * Daily notes for /p: a Today button, a date picker and the daily template
 * editor. Opening a day never duplicates it: the server returns the live note,
 * restores the most recently trashed one, or creates it from the template.
 */
export function DailyNotes({ workspaceId, disabled, classes, mayLeave, onOpened, onError }: Props) {
  const [date, setDate] = useState(() => localDateString(new Date()))
  const [editing, setEditing] = useState(false)
  const [template, setTemplate] = useState('')
  const [variables, setVariables] = useState<string[]>([])
  const [working, setWorking] = useState(false)
  async function open(day: string) {
    if (!workspaceId || !(await mayLeave())) return
    setWorking(true)
    try {
      const now = new Date()
      const r = await pagesRequest<{
        page: { id: string }
        created: boolean
        restored: boolean
      }>('pages/daily', workspaceId, 'POST', {
        date: day,
        locale: navigator.language,
        localTime: localTimeString(now),
      })
      await onOpened(r.page.id, r.created ? 'created' : r.restored ? 'restored' : 'opened')
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Could not open the daily note')
    } finally {
      setWorking(false)
    }
  }
  async function toggleTemplate() {
    if (editing) return setEditing(false)
    setWorking(true)
    try {
      const r = await pagesRequest<{
        template: { markdown: string } | null
        variables: string[]
      }>('pages/daily/template', workspaceId)
      setTemplate(r.template?.markdown ?? '')
      setVariables(r.variables)
      setEditing(true)
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Could not load the daily template')
    } finally {
      setWorking(false)
    }
  }
  async function saveTemplate() {
    setWorking(true)
    try {
      await pagesRequest('pages/daily/template', workspaceId, 'PUT', { markdown: template })
      setEditing(false)
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Could not save the daily template')
    } finally {
      setWorking(false)
    }
  }
  const off = disabled || working || !workspaceId
  return (
    <section aria-label="Daily notes" className="my-3 border-t pt-3">
      <h2 className="text-sm font-medium">Daily notes</h2>
      <div className="my-2 flex flex-wrap gap-2">
        <button
          className={classes}
          disabled={off}
          onClick={() => void open(localDateString(new Date()))}
        >
          Today
        </button>
        <input
          type="date"
          aria-label="Daily note date"
          className={classes}
          value={date}
          disabled={off}
          onChange={(e) => setDate(e.target.value)}
        />
        <button className={classes} disabled={off || !date} onClick={() => void open(date)}>
          Open day
        </button>
      </div>
      <button
        className="min-h-11 text-sm underline"
        disabled={off}
        onClick={() => void toggleTemplate()}
      >
        {editing ? 'Hide daily template' : 'Edit daily template'}
      </button>
      {editing && (
        <div className="mt-2">
          <label htmlFor="daily-template" className="block text-sm">
            Template for new daily notes
          </label>
          <textarea
            id="daily-template"
            dir="auto"
            rows={8}
            className={`${classes} my-2 w-full font-mono`}
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
          />
          <p className="text-xs opacity-70">
            Variables: {variables.map((v) => `{{${v}}}`).join(' ')}. An unknown name shows as
            [name]. Existing notes are not changed.
          </p>
          <button className={classes} disabled={off} onClick={() => void saveTemplate()}>
            Save template
          </button>
        </div>
      )}
    </section>
  )
}
