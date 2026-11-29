'use client'

import React from 'react'

/**
 * Notes: list + markdown editor with toolbar, supertag picker (autofills
 * fields), backlinks panel, and the bullets list with "→ card" buttons that
 * cards service contract: POST /api/cards/bullet {noteId,bulletId,content,deckId,format}.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bold, FileText, Heading, Link2, List, Pickaxe, Save } from 'lucide-react'
// subpath import (NOT the barrel) — keeps the client bundle free of the AI/db graph
import { SUPERTAG_TEMPLATES, cornellLayout } from '@learning-hub/core/notes'
import type { SupertagKey } from '@learning-hub/core/notes'
import { apiGet, apiSend } from '@/lib/transport'
import { Callout, EmptyState, IconButton, PageHeader, RelatedPanel, Skeleton } from '@/ui'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { CardMinerSheet } from '@/components/CardMinerSheet'
import { queryKeys } from '@/lib/query-keys'
import { ClayIn, Reveal, Stagger, StaggerItem } from '@/lib/motion'
import { useNoteEditorSession } from '@/lib/use-note-editor-session'
import { UnsavedNoteDialog } from '@/components/notes/UnsavedNoteDialog'
import type { NoteDestination } from '@/lib/note-editor-session'

interface Note {
  id: number
  title: string
  content: string
  supertag: string | null
  fields: Record<string, string> | null
  status: string
  deckId: number | null
}
interface Bullet {
  id: number
  noteId: number
  content: string
  position: number
  cardId: number | null
}
interface Backlink {
  fromNoteId: number
  fromTitle: string
  type: string
  context: string | null
}

export default function NotesPage() {
  const qc = useQueryClient()
  const {
    data: list,
    isPending: listPending,
    isError: listFailed,
    refetch: refetchList,
  } = useQuery<{ notes: Note[] }>({
    queryKey: queryKeys.notes,
    queryFn: () => apiGet<{ notes: Note[] }>('/api/notes'),
  })
  const [activeId, setActiveId] = useState<number | null>(null)
  // /notes?noteId=N opens that note (quick switcher and page links land here).
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get('noteId')
    const id = raw && /^\d{1,12}$/.test(raw) ? Number(raw) : null
    if (id) setActiveId(id)
  }, [])
  const active = list?.notes.find((n) => n.id === activeId) ?? null

  const {
    data: detail,
    isPending: detailPending,
    isError: detailFailed,
    refetch: refetchDetail,
  } = useQuery<{
    note: Note
    bullets: Bullet[]
    backlinks: Backlink[]
  }>({
    queryKey: ['note', activeId],
    queryFn: () =>
      apiGet<{ note: Note; bullets: Bullet[]; backlinks: Backlink[] }>(`/api/notes/${activeId}`),
    enabled: Boolean(activeId),
  })

  // No storage-backed drafts: the session lives only while this page is mounted.
  const [mineText, setMineText] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const titleInput = useRef<HTMLInputElement>(null)
  const selectNote = (id: number | null) => {
    editor.select(id)
    setActiveId(id)
    setDeleteId(null)
  }
  const createNote = useMutation({
    mutationFn: () => apiSend<{ note: Note }>('/api/notes', 'POST', { title: 'Untitled note' }),
    onSuccess: (result) => {
      void qc.invalidateQueries({ queryKey: queryKeys.notes })
      selectNote(result.note.id)
    },
  })
  const navigate = (destination: NoteDestination) => {
    if (destination.kind === 'new') {
      selectNote(null)
      createNote.mutate()
    } else selectNote(destination.id)
  }
  const editor = useNoteEditorSession({
    navigate,
    save: async (snapshot) => {
      await apiSend(`/api/notes/${snapshot.noteId}`, 'PATCH', snapshot.values)
      void qc.invalidateQueries({ queryKey: queryKeys.notes })
      void qc.invalidateQueries({ queryKey: ['note', snapshot.noteId] })
    },
  })
  const { title, content, fields } = editor.state.values
  const supertag = (editor.state.values.supertag ?? '') as SupertagKey | ''
  const setTitle = (value: string) => editor.edit({ title: value })
  const setContent = (value: string | ((current: string) => string)) =>
    editor.edit({
      content: typeof value === 'function' ? value(editor.state.values.content) : value,
    })
  const setSupertag = (value: SupertagKey) => editor.edit({ supertag: value })
  const setFields = (value: (current: Record<string, string>) => Record<string, string>) =>
    editor.edit({ fields: value(editor.state.values.fields) })
  useEffect(() => {
    if (!detail || detail.note.id !== activeId) return
    editor.dispatch({
      type: 'detail',
      id: detail.note.id,
      values: {
        title: detail.note.title,
        content: detail.note.content,
        supertag: detail.note.supertag,
        fields: detail.note.fields ?? {},
      },
    })
    // Session identity is stable in dispatch; only new detail data should load.
  }, [detail, activeId])
  useEffect(() => {
    if (editor.state.baseline) titleInput.current?.focus()
  }, [activeId, !!editor.state.baseline])

  const deleteNote = useMutation({
    mutationFn: (id: number) => apiSend(`/api/notes/${id}`, 'DELETE'),
    onSuccess: (_result, id) => {
      editor.clearIfSelected(id)
      setActiveId((current) => (current === id ? null : current))
      void qc.invalidateQueries({ queryKey: queryKeys.notes })
    },
  })

  const bulletToCard = useMutation({
    mutationFn: (bullet: Bullet) =>
      apiSend('/api/cards/bullet', 'POST', {
        noteId: bullet.noteId,
        bulletId: bullet.id,
        content: bullet.content,
        deckId: active?.deckId ?? 1,
        format: 'basic',
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['note', activeId] })
    },
  })

  const applySupertag = (key: SupertagKey) => {
    setSupertag(key)
    setFields((f) => ({ ...SUPERTAG_TEMPLATES[key].fields, ...f }))
    // Cornell: seed the page layout on an empty note (cues/notes/summary)
    if (key === 'CORNELL') {
      setContent((c) => (c.trim() ? c : cornellLayout()))
    }
  }

  const wrapSelection = (before: string, after = before) => {
    // minimal toolbar: appends markers at cursor
    setContent((c) => `${c}${before}text${after}`)
  }

  const bullets = useMemo(() => detail?.bullets ?? [], [detail])
  const backlinks = useMemo(() => detail?.backlinks ?? [], [detail])

  return (
    <div className="space-y-4">
      {/* Entrance: header beat, then the workspace grid reveals as one section;
          the notes list staggers its rows (40ms steps, capped by the
          foundation). SSR-safe — the motion components render the final state
          server-side and animate client-side only when motionOK() allows. */}
      <ClayIn>
        <PageHeader
          title="Notes"
          subtitle="Markdown notes with supertags, Cornell layouts, and backlinks."
        />
      </ClayIn>
      <Reveal>
        <div className="grid gap-4 lg:grid-cols-[240px_1fr_220px]">
          <aside className="space-y-2">
            <button
              className="btn w-full"
              disabled={createNote.isPending}
              onClick={() => editor.requestNavigation({ kind: 'new' })}
            >
              New note
            </button>
            {listFailed ? (
              <Callout tone="danger" title="Couldn't load notes">
                <button className="underline underline-offset-2" onClick={() => void refetchList()}>
                  Retry
                </button>
              </Callout>
            ) : listPending ? (
              <div className="space-y-1" aria-hidden="true">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-4/5" />
                <Skeleton className="h-9 w-3/5" />
              </div>
            ) : (list?.notes ?? []).length === 0 ? (
              <EmptyState icon={<FileText className="h-7 w-7" />} title="No notes yet">
                Create your first note with the button above.
              </EmptyState>
            ) : (
              <Stagger className="space-y-1">
                {(list?.notes ?? []).map((n, i) => (
                  <StaggerItem key={n.id} index={i}>
                    <button
                      className={`w-full rounded-lg px-2 py-1.5 text-left text-sm [@media(pointer:coarse)]:min-h-11 ${activeId === n.id ? 'bg-indigo-600/10 font-medium text-indigo-600 dark:text-indigo-300' : 'hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)'}`}
                      disabled={createNote.isPending}
                      onClick={() => editor.requestNavigation({ kind: 'note', id: n.id })}
                    >
                      {n.title}
                    </button>
                  </StaggerItem>
                ))}
              </Stagger>
            )}
          </aside>

          <section className="space-y-3">
            {activeId == null ? (
              <EmptyState icon={<FileText className="h-8 w-8" />} title="No note selected">
                Pick a note from the list, or create a new one.
              </EmptyState>
            ) : detailFailed ? (
              <Callout tone="danger" title="Could not load this note">
                <p>The saved note could not be loaded. Unsaved edits, if any, stay in this page.</p>
                <button className="btn-ghost" onClick={() => void refetchDetail()}>
                  Retry note
                </button>
                <button
                  className="btn-ghost"
                  onClick={() => editor.requestNavigation({ kind: 'new' })}
                >
                  Create another note
                </button>
              </Callout>
            ) : detailPending || !editor.state.baseline || editor.state.noteId !== activeId ? (
              <div className="panel space-y-3" aria-hidden="true">
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="min-h-[40vh] w-full" />
              </div>
            ) : (
              <>
                <div className="panel space-y-3">
                  <p role="status" aria-live="polite">
                    {editor.state.saving
                      ? 'Saving…'
                      : editor.dirty
                        ? 'Unsaved changes'
                        : editor.state.saved
                          ? 'Saved'
                          : 'No unsaved changes'}
                  </p>
                  {editor.state.error && (
                    <p role="alert">
                      Save failed: {editor.state.error}. Your edits are still here. Use Save to
                      retry.
                    </p>
                  )}
                  {editor.state.remote && (
                    <div className="rounded-lg border border-amber-500 p-3">
                      <p>
                        Newer saved content was loaded in the background. Your unsaved edits were
                        kept. Saving will overwrite the saved note without a server revision check.
                      </p>
                      <button
                        className="btn-ghost"
                        onClick={() => editor.dispatch({ type: 'reload' })}
                      >
                        Discard edits and load saved content
                      </button>
                    </div>
                  )}
                  <input
                    ref={titleInput}
                    aria-label="Note title"
                    className="input text-lg font-semibold"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                  <div className="flex flex-wrap items-center gap-1">
                    <IconButton label="Bold" onClick={() => wrapSelection('**')}>
                      <Bold className="h-4 w-4" />
                    </IconButton>
                    <IconButton label="Heading" onClick={() => setContent((c) => `${c}\n## `)}>
                      <Heading className="h-4 w-4" />
                    </IconButton>
                    <IconButton label="Wikilink" onClick={() => setContent((c) => `${c}[[title]]`)}>
                      <Link2 className="h-4 w-4" />
                    </IconButton>
                    <IconButton label="Bullet" onClick={() => setContent((c) => `${c}\n- `)}>
                      <List className="h-4 w-4" />
                    </IconButton>
                    <IconButton
                      label="Mine cards from this note"
                      onClick={() => setMineText(content)}
                    >
                      <Pickaxe className="h-4 w-4" />
                    </IconButton>
                    <IconButton label="Paste text and mine cards" onClick={() => setMineText('')}>
                      <Pickaxe className="h-4 w-4 opacity-50" />
                    </IconButton>
                    <select
                      className="input ml-auto w-40 text-xs"
                      aria-label="Note supertag"
                      value={supertag}
                      onChange={(e) =>
                        e.target.value && applySupertag(e.target.value as SupertagKey)
                      }
                    >
                      <option value="">Supertag…</option>
                      {Object.values(SUPERTAG_TEMPLATES).map((t) => (
                        <option key={t.key} value={t.key}>
                          {t.emoji} {t.name}
                        </option>
                      ))}
                    </select>
                    <button
                      className="btn"
                      onClick={() => void editor.saveNow()}
                      disabled={!!editor.state.saving}
                    >
                      <Save className="h-4 w-4" /> Save
                    </button>
                    <button
                      className="btn-ghost text-xs text-danger-text"
                      disabled={!!editor.state.saving}
                      onClick={() => setDeleteId(activeId)}
                    >
                      Delete
                    </button>
                  </div>
                  <textarea
                    aria-label="Note content"
                    className="input min-h-[40vh] font-mono text-sm"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                  />
                </div>

                {supertag && SUPERTAG_TEMPLATES[supertag as SupertagKey] && (
                  <div className="panel space-y-2">
                    <div className="label">
                      Supertag fields — {SUPERTAG_TEMPLATES[supertag as SupertagKey].name}
                    </div>
                    {Object.entries(SUPERTAG_TEMPLATES[supertag as SupertagKey].fields).map(
                      ([field, placeholder]) => (
                        <div key={field} className="flex items-center gap-2">
                          <span className="w-28 shrink-0 text-xs text-tertiary">{field}</span>
                          <input
                            className="input text-sm"
                            aria-label={`Note field ${field}`}
                            placeholder={placeholder}
                            value={fields[field] ?? ''}
                            onChange={(e) => setFields((f) => ({ ...f, [field]: e.target.value }))}
                          />
                        </div>
                      ),
                    )}
                  </div>
                )}

                <div className="panel space-y-2">
                  <div className="label">Bullets — any bullet can BE a card</div>
                  {bullets.length === 0 && (
                    <p className="text-sm text-tertiary">
                      No bullets yet — write "- something" and save.
                    </p>
                  )}
                  {bullets.map((b) => (
                    <div key={b.id} className="flex items-center gap-2 text-sm">
                      <span className="flex-1">{b.content}</span>
                      {b.cardId ? (
                        <span className="text-xs text-status-success-text">card #{b.cardId}</span>
                      ) : (
                        <button
                          className="btn-ghost text-xs"
                          onClick={() => bulletToCard.mutate(b)}
                          disabled={bulletToCard.isPending}
                        >
                          → card
                        </button>
                      )}
                    </div>
                  ))}
                  {bulletToCard.isError && (
                    <p className="text-xs text-status-warning-text">
                      Card service not reachable (/api/cards/bullet may not be deployed yet).
                    </p>
                  )}
                </div>
              </>
            )}
          </section>

          <aside className="space-y-3">
            <div className="panel">
              <div className="label mb-2">Backlinks</div>
              {backlinks.length === 0 && (
                <p className="text-xs text-tertiary">Nothing links here yet.</p>
              )}
              {backlinks.map((b) => (
                <button
                  key={b.fromNoteId}
                  className="block w-full rounded px-1 py-0.5 text-left text-xs text-indigo-400 hover:underline [@media(pointer:coarse)]:min-h-11"
                  disabled={createNote.isPending}
                  onClick={() => editor.requestNavigation({ kind: 'note', id: b.fromNoteId })}
                >
                  {b.fromTitle} <span className="text-tertiary">({b.type})</span>
                </button>
              ))}
            </div>
            {/* Audit: the wrapper used to mount an empty bordered .panel even
                with no note selected — render the whole container only when a
                note is active so no empty panel ever appears. */}
            {activeId != null && (
              <div className="panel">
                <RelatedPanel kind="note" refId={activeId} />
              </div>
            )}
          </aside>

          <CardMinerSheet
            open={mineText !== null}
            initialText={mineText ?? ''}
            onClose={() => setMineText(null)}
          />
        </div>
      </Reveal>
      {createNote.isError && <p role="alert">Could not create note. Try New note again.</p>}
      <UnsavedNoteDialog
        open={editor.state.pending !== null}
        saving={!!editor.state.saving}
        error={editor.state.error}
        onKeep={() => editor.dispatch({ type: 'cancel' })}
        onSave={() => void editor.saveNow(true)}
        onDiscard={editor.discardAndContinue}
      />
      {/* S6: destructive confirm — the DELETE request only fires from here. */}
      <AlertDialog
        open={deleteId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete note?</AlertDialogTitle>
            <AlertDialogDescription>
              Permanently removes “{active?.title ?? 'this note'}” and its bullets. Backlinks
              pointing here will disappear.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (deleteId !== null) deleteNote.mutate(deleteId)
              }}
            >
              Delete note
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
