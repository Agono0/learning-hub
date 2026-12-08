'use client'

/**
 * Course authoring: the changelog, the release note and the feedback inbox in one place
 * (spec 20.22 LMS-216..220, 20.26 LMS-241..245).
 *
 * The rules live in `@learning-hub/core/courses` and the route is `/api/course-authoring`. This
 * screen only reads what the route returns and posts the actions it offers, so nothing here decides
 * what a change is worth or when an edit window closes. The three panels are the author's whole
 * surface: what changed in this edition, the note that goes above it, and what learners said about
 * each unit with one reply each.
 *
 * A reader can be an author with nothing written yet, an author whose read failed, or an author with
 * a course that has no changes at all; each of those says so instead of showing an empty panel.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowRight, Check, FileText, Inbox, MessageSquare, Plus, RotateCcw } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { FeedbackInsightPanel, type InsightResponse } from '@/components/FeedbackInsightPanel'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, Callout, EmptyState, PageHeader, Panel, Skeleton, TextField } from '@/ui'
import { Tabs } from '@/ui/Tabs'
const WORKSPACE_KEY = 'pages-active-workspace'
// The gate asks for two values and explains neither, so the pair the author last read is kept and
// restored on arrival: a returning author lands on their edition instead of on an empty form.
const COURSE_KEY = 'course-authoring-course'
const EDITION_KEY = 'course-authoring-edition'

type Locale = 'en' | 'ar'
type Tab = 'changelog' | 'inbox' | 'release'

const COPY = {
  en: {
    title: 'Course authoring',
    subtitle: 'What changed in this edition, the note that goes above it, and what learners said.',
    tabs: { changelog: 'Changelog', inbox: 'Feedback', release: 'Release note' },
    course: 'Course id',
    edition: 'Edition',
    load: 'Read',
    courseHint: 'The course id and the edition you are writing for, for example 2026-autumn.',
    gateHint: 'Both are required before anything can be read. Enter the course id and the edition.',
    loaded: 'Reading',
    confirmRelease: 'Learners see this note as soon as it is saved. Save it?',
    confirm: 'Save it',
    cancel: 'Not yet',
    counts: 'Counts',
    changes: 'Changes',
    document: 'As the learner reads it',
    empty: 'Nothing has changed in this edition yet.',
    emptyHint: 'Add one change and it appears here and in the document below it.',
    error: 'The changelog could not be read.',
    retry: 'Try again',
    kind: 'What happened',
    entity: 'What it happened to',
    key: 'Its id',
    label: 'Its name',
    add: 'Add the change',
    added: 'Change added.',
    release: 'Release note',
    releaseHint:
      'Up to 500 characters. Editable for ten minutes after you save it; earlier text is kept.',
    save: 'Save the note',
    edit: 'Save the edit',
    saved: 'Note saved.',
    edited: 'Note edited, the earlier text is kept.',
    noNote: 'No note on this edition yet.',
    history: 'Earlier text',
    inbox: 'Feedback from learners',
    inboxEmpty: 'No learner has written about this course yet.',
    unread: 'Unread',
    read: 'Mark read',
    reply: 'Reply',
    replyHint: 'One reply per learner per note.',
    replied: 'Replied.',
    withdrawn: 'Withdrawn',
    issues: 'Issues',
    issuesEmpty: 'No notes have been merged into an issue.',
    close: 'Close the issue',
    reason: 'Why it is closed',
    closed: 'Issue closed, every note is kept.',
    counts2: 'notes',
  },
  ar: {
    title: 'تأليف المقرر',
    subtitle: 'ما تغيّر في هذه الطبعة، والملاحظة التي تُقرأ فوقه، وما قاله المتعلمون.',
    tabs: { changelog: 'سجل التغييرات', inbox: 'الملاحظات', release: 'ملاحظة الإصدار' },
    course: 'معرّف المقرر',
    edition: 'الطبعة',
    load: 'اقرأ',
    courseHint: 'معرّف المقرر والطبعة التي تكتب لها، مثل 2026-autumn.',
    gateHint: 'الاثنان مطلوبان قبل قراءة أي شيء. أدخل معرّف المقرر والطبعة.',
    loaded: 'قيد القراءة',
    confirmRelease: 'يرى المتعلمون هذه الملاحظة فور حفظها. أحفظها؟',
    confirm: 'احفظها',
    cancel: 'ليس الآن',
    counts: 'الأعداد',
    changes: 'التغييرات',
    document: 'كما يقرأها المتعلم',
    empty: 'لم يتغيّر شيء في هذه الطبعة بعد.',
    emptyHint: 'أضف تغييرًا واحدًا فيظهر هنا وفي المستند أدناه.',
    error: 'تعذّرت قراءة سجل التغييرات.',
    retry: 'حاول مرة أخرى',
    kind: 'ما الذي حدث',
    entity: 'علامَ حدث',
    key: 'معرّفه',
    label: 'اسمه',
    add: 'أضف التغيير',
    added: 'أُضيف التغيير.',
    release: 'ملاحظة الإصدار',
    releaseHint: 'حتى ٥٠٠ حرف. قابلة للتعديل عشر دقائق بعد الحفظ، ويُحفظ النص السابق.',
    save: 'احفظ الملاحظة',
    edit: 'احفظ التعديل',
    saved: 'حُفظت الملاحظة.',
    edited: 'عُدّلت الملاحظة، والنص السابق محفوظ.',
    noNote: 'لا ملاحظة على هذه الطبعة بعد.',
    history: 'النص السابق',
    inbox: 'ملاحظات المتعلمين',
    inboxEmpty: 'لم يكتب أحد عن هذا المقرر بعد.',
    unread: 'غير مقروءة',
    read: 'اجعلها مقروءة',
    reply: 'رُدّ',
    replyHint: 'ردّ واحد لكل متعلم على كل ملاحظة.',
    replied: 'تم الرد.',
    withdrawn: 'مسحوبة',
    issues: 'المسائل',
    issuesEmpty: 'لم تُدمج أي ملاحظات في مسألة.',
    close: 'أغلق المسألة',
    reason: 'سبب الإغلاق',
    closed: 'أُغلقت المسألة، وكل ملاحظة محفوظة.',
    counts2: 'ملاحظات',
  },
} as const

const KINDS = ['added', 'removed', 'changed', 'moved', 'reordered'] as const
const ENTITIES = [
  'course',
  'skill',
  'module',
  'lesson',
  'exercise',
  'project',
  'stage',
  'exam',
] as const

interface ChangeRow {
  kind: string
  entity: string
  key: string
  label: string
}

interface NoteRow {
  id: string
  unitId: string
  kind: string
  body: string
  state: string
}

interface AuthorResponse {
  courseId: string
  edition: string
  changes: ChangeRow[]
  lines: string[]
  counts: string
  document: string
  releaseNote: { body: string; history: { body: string }[] } | null
  inbox: { unitId: string; notes: NoteRow[] }[]
  issues: {
    unitId: string
    kind: string
    edition: string
    noteIds: string[]
    state: string
    reason?: string
  }[]
  replies: { noteId: string; reply: { body: string } }[]
  noteCounts: Record<string, number>
  insight?: InsightResponse
}

export function ChangelogFeedbackStudio() {
  const locale = useStoredSetting<string>('language.locale') === 'ar' ? 'ar' : 'en'
  const copy = COPY[locale as Locale]

  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [courseId, setCourseId] = useState('')
  const [edition, setEdition] = useState('')
  const [tab, setTab] = useState<Tab>('changelog')
  const [data, setData] = useState<AuthorResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // A release note reaches learners, so the write waits for a second, explicit click that shows the
  // exact text going out: the button that saves is never the button that publishes.
  const [pendingRelease, setPendingRelease] = useState<{
    action: 'releaseNote.save' | 'releaseNote.edit'
    body: string
  } | null>(null)

  const [draft, setDraft] = useState({ kind: 'added', entity: 'lesson', key: '', label: '' })
  const [noteBody, setNoteBody] = useState('')
  const [replies, setReplies] = useState<Record<string, string>>({})
  const [closeReason, setCloseReason] = useState<Record<string, string>>({})

  useEffect(() => {
    setWorkspaceId(readDeviceStorage(WORKSPACE_KEY))
    setCourseId(readDeviceStorage(COURSE_KEY) ?? '')
    setEdition(readDeviceStorage(EDITION_KEY) ?? '')
  }, [])

  const load = useCallback(async () => {
    if (!workspaceId || !courseId || !edition) return
    setLoading(true)
    setError(null)
    try {
      setData(
        await apiGet<AuthorResponse>('/api/course-authoring', {
          workspaceId,
          courseId,
          edition,
          view: 'author',
        }),
      )
    } catch {
      setError(copy.error)
    } finally {
      setLoading(false)
    }
  }, [workspaceId, courseId, edition, copy.error])

  useEffect(() => {
    void load()
  }, [load])

  const post = useCallback(
    async (body: Record<string, unknown>, done: string) => {
      if (!workspaceId) return
      setBusy(true)
      setNotice(null)
      try {
        await apiSend(`/api/course-authoring?workspaceId=${workspaceId}`, 'POST', body)
        setNotice(done)
        await load()
      } catch {
        setNotice(null)
        setError(copy.error)
      } finally {
        setBusy(false)
      }
    },
    [workspaceId, load, copy.error],
  )

  const totals = useMemo(() => {
    // What the tab counts is work waiting for the author, so a note they already read is not in it.
    const notes = (data?.inbox ?? []).reduce(
      (sum, group) => sum + group.notes.filter((note) => note.state !== 'read').length,
      0,
    )
    return { notes }
  }, [data])

  const tabs = [
    { key: 'changelog' as const, label: copy.tabs.changelog, icon: <FileText size={14} /> },
    {
      key: 'inbox' as const,
      label: totals.notes > 0 ? `${copy.tabs.inbox} (${totals.notes})` : copy.tabs.inbox,
      icon: <Inbox size={14} />,
    },
    { key: 'release' as const, label: copy.tabs.release, icon: <MessageSquare size={14} /> },
  ]

  return (
    <div className="space-y-4">
      <PageHeader title={copy.title} subtitle={copy.subtitle} />

      <Panel className="space-y-3">
        <p className="text-xs text-tertiary">{copy.courseHint}</p>
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-48 flex-1">
            <TextField
              label={copy.course}
              value={courseId}
              onChange={(event) => {
                setCourseId(event.target.value.trim())
                writeDeviceStorage(COURSE_KEY, event.target.value.trim())
              }}
            />
          </div>
          <div className="min-w-40 flex-1">
            <TextField
              label={copy.edition}
              value={edition}
              onChange={(event) => {
                setEdition(event.target.value.trim())
                writeDeviceStorage(EDITION_KEY, event.target.value.trim())
              }}
            />
          </div>
          <Button
            variant="secondary"
            onClick={() => void load()}
            disabled={busy || !courseId || !edition}
          >
            {copy.load}
          </Button>
        </div>
        {(!courseId || !edition) && <p className="text-xs text-tertiary">{copy.gateHint}</p>}
        {data && (
          <p className="text-xs text-tertiary">
            {copy.loaded}: {data.courseId} · {data.edition}
          </p>
        )}
      </Panel>

      {notice && <Callout tone="success">{notice}</Callout>}
      {error && (
        <Callout tone="danger">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <Button variant="secondary" onClick={() => void load()} disabled={loading}>
              <RotateCcw size={14} /> {copy.retry}
            </Button>
          </div>
        </Callout>
      )}

      {loading && !data ? (
        <div className="space-y-3">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : (
        <>
          <Tabs
            items={tabs}
            value={tab}
            onChange={setTab}
            label={copy.title}
            idPrefix="course-authoring"
          />

          {tab === 'changelog' && (
            <div className="space-y-3">
              {data && (
                <Panel className="space-y-2">
                  <p className="text-xs font-semibold tracking-wide text-tertiary uppercase">
                    {copy.counts}
                  </p>
                  <p className="text-sm">{data.counts}</p>
                  <p className="text-xs font-semibold tracking-wide text-tertiary uppercase">
                    {copy.changes}
                  </p>
                  {data.lines.length === 0 ? (
                    <EmptyState title={copy.empty}>{copy.emptyHint}</EmptyState>
                  ) : (
                    <ul className="space-y-1 text-sm">
                      {data.lines.map((line, index) => (
                        <li key={`${index}-${line}`} className="flex items-start gap-2">
                          <Check
                            size={14}
                            className="mt-1 shrink-0 text-(--ac-strong) dark:text-(--ac-text)"
                          />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
              )}

              {data && data.lines.length > 0 && (
                <Panel className="space-y-2">
                  <p className="text-xs font-semibold tracking-wide text-tertiary uppercase">
                    {copy.document}
                  </p>
                  <pre className="overflow-x-auto rounded-xl bg-neutral-50 p-3 text-xs whitespace-pre-wrap dark:bg-(--hub-panel)/60">
                    {data.document}
                  </pre>
                </Panel>
              )}

              <Panel className="space-y-3">
                <div className="grid gap-2 sm:grid-cols-4">
                  <label className="space-y-1 text-sm">
                    <span className="block text-xs text-tertiary">{copy.kind}</span>
                    <select
                      className="w-full rounded-xl border border-neutral-200 bg-white/70 px-2 py-1.5 dark:border-(--hub-border) dark:bg-(--hub-panel)/60"
                      value={draft.kind}
                      onChange={(event) => setDraft({ ...draft, kind: event.target.value })}
                    >
                      {KINDS.map((kind) => (
                        <option key={kind} value={kind}>
                          {kind}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-sm">
                    <span className="block text-xs text-tertiary">{copy.entity}</span>
                    <select
                      className="w-full rounded-xl border border-neutral-200 bg-white/70 px-2 py-1.5 dark:border-(--hub-border) dark:bg-(--hub-panel)/60"
                      value={draft.entity}
                      onChange={(event) => setDraft({ ...draft, entity: event.target.value })}
                    >
                      {ENTITIES.map((entity) => (
                        <option key={entity} value={entity}>
                          {entity}
                        </option>
                      ))}
                    </select>
                  </label>
                  <TextField
                    label={copy.key}
                    value={draft.key}
                    onChange={(event) => setDraft({ ...draft, key: event.target.value })}
                  />
                  <TextField
                    label={copy.label}
                    value={draft.label}
                    onChange={(event) => setDraft({ ...draft, label: event.target.value })}
                  />
                </div>
                <Button
                  disabled={
                    busy || !courseId || !edition || !draft.key.trim() || !draft.label.trim()
                  }
                  onClick={() =>
                    void post(
                      {
                        action: 'changelog.add',
                        courseId,
                        edition,
                        change: {
                          kind: draft.kind,
                          entity: draft.entity,
                          key: draft.key.trim(),
                          label: draft.label.trim(),
                        },
                      },
                      copy.added,
                    ).then(() => setDraft({ ...draft, key: '', label: '' }))
                  }
                >
                  <Plus size={14} /> {copy.add}
                </Button>
              </Panel>
            </div>
          )}

          {tab === 'release' && (
            <Panel className="space-y-3">
              <p className="text-xs text-tertiary">{copy.releaseHint}</p>
              {data?.releaseNote ? (
                <>
                  <p className="text-sm whitespace-pre-wrap">{data.releaseNote.body}</p>
                  <TextField
                    label={copy.release}
                    value={noteBody}
                    onChange={(event) => setNoteBody(event.target.value)}
                  />
                  <Button
                    disabled={busy || noteBody.trim() === ''}
                    onClick={() =>
                      setPendingRelease({ action: 'releaseNote.edit', body: noteBody.trim() })
                    }
                  >
                    {copy.edit}
                  </Button>
                  {data.releaseNote.history.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-xs font-semibold tracking-wide text-tertiary uppercase">
                        {copy.history}
                      </p>
                      <ul className="space-y-1 text-sm text-tertiary">
                        {data.releaseNote.history.map((entry, index) => (
                          <li key={`${index}-${entry.body}`} className="line-through">
                            {entry.body}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <p className="text-sm text-tertiary">{copy.noNote}</p>
                  <TextField
                    label={copy.release}
                    value={noteBody}
                    onChange={(event) => setNoteBody(event.target.value)}
                  />
                  <Button
                    disabled={busy || noteBody.trim() === ''}
                    onClick={() =>
                      setPendingRelease({ action: 'releaseNote.save', body: noteBody.trim() })
                    }
                  >
                    {copy.save}
                  </Button>
                </>
              )}
              {pendingRelease && (
                <Callout tone="warning" title={copy.confirmRelease}>
                  <p className="mt-1 whitespace-pre-wrap">{pendingRelease.body}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() => setPendingRelease(null)}
                    >
                      {copy.cancel}
                    </Button>
                    <Button
                      disabled={busy}
                      onClick={() =>
                        void post(
                          {
                            action: pendingRelease.action,
                            courseId,
                            edition,
                            body: pendingRelease.body,
                            ...(pendingRelease.action === 'releaseNote.save' ? { locale } : {}),
                          },
                          pendingRelease.action === 'releaseNote.save' ? copy.saved : copy.edited,
                        ).then(() => {
                          setPendingRelease(null)
                          setNoteBody('')
                        })
                      }
                    >
                      {copy.confirm}
                    </Button>
                  </div>
                </Callout>
              )}
            </Panel>
          )}

          {tab === 'inbox' && (
            <div className="space-y-3">
              {data?.insight && (
                <FeedbackInsightPanel insight={data.insight} authorId="author" locale={locale} />
              )}
              {data && data.inbox.length === 0 && (
                <EmptyState icon={<Inbox size={20} />} title={copy.inboxEmpty} />
              )}
              {data?.inbox.map((group) => (
                <Panel key={group.unitId} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold">{group.unitId}</p>
                    <Badge>
                      {group.notes.length} {copy.counts2}
                    </Badge>
                  </div>
                  <ul className="space-y-2">
                    {group.notes.map((note) => (
                      <li
                        key={note.id}
                        className="rounded-xl border border-neutral-200 p-3 text-sm dark:border-(--hub-border)"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge>{note.kind}</Badge>
                          {note.state !== 'read' && <Badge>{copy.unread}</Badge>}
                          {note.state === 'withdrawn' && <Badge>{copy.withdrawn}</Badge>}
                        </div>
                        <p className="mt-1 whitespace-pre-wrap">{note.body}</p>
                        <div className="mt-2 flex flex-wrap items-end gap-2">
                          {note.state === 'pending' || note.state === 'sent' ? (
                            <Button
                              variant="secondary"
                              disabled={busy}
                              onClick={() =>
                                void post(
                                  { action: 'feedback.read', courseId, id: note.id },
                                  copy.read,
                                )
                              }
                            >
                              {copy.read}
                            </Button>
                          ) : null}
                          {data.replies.some((entry) => entry.noteId === note.id) ? (
                            <p className="text-xs text-tertiary">
                              {copy.replied}:{' '}
                              {data.replies.find((entry) => entry.noteId === note.id)?.reply.body}
                            </p>
                          ) : (
                            <>
                              <TextField
                                label={copy.reply}
                                value={replies[note.id] ?? ''}
                                onChange={(event) =>
                                  setReplies({ ...replies, [note.id]: event.target.value })
                                }
                              />
                              <Button
                                disabled={busy || (replies[note.id] ?? '').trim() === ''}
                                onClick={() =>
                                  void post(
                                    {
                                      action: 'feedback.reply',
                                      courseId,
                                      noteId: note.id,
                                      body: (replies[note.id] ?? '').trim(),
                                    },
                                    copy.replied,
                                  ).then(() => setReplies({ ...replies, [note.id]: '' }))
                                }
                              >
                                <ArrowRight size={14} className="rtl:rotate-180" /> {copy.reply}
                              </Button>
                              <p className="w-full text-xs text-tertiary">{copy.replyHint}</p>
                            </>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </Panel>
              ))}

              <Panel className="space-y-2">
                <p className="text-xs font-semibold tracking-wide text-tertiary uppercase">
                  {copy.issues}
                </p>
                {!data || data.issues.length === 0 ? (
                  <p className="text-sm text-tertiary">{copy.issuesEmpty}</p>
                ) : (
                  <ul className="space-y-2">
                    {data.issues.map((issue) => {
                      const key = `${issue.unitId}:${issue.kind}:${issue.edition}`
                      return (
                        <li
                          key={key}
                          className="rounded-xl border border-neutral-200 p-3 text-sm dark:border-(--hub-border)"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge>{issue.kind}</Badge>
                            <span className="font-medium">{issue.unitId}</span>
                            <span className="text-xs text-tertiary">{issue.state}</span>
                          </div>
                          {issue.reason && (
                            <p className="mt-1 text-xs text-tertiary">{issue.reason}</p>
                          )}
                          {issue.state === 'open' && (
                            <div className="mt-2 flex flex-wrap items-end gap-2">
                              <TextField
                                label={copy.reason}
                                value={closeReason[key] ?? ''}
                                onChange={(event) =>
                                  setCloseReason({ ...closeReason, [key]: event.target.value })
                                }
                              />
                              <Button
                                variant="secondary"
                                disabled={busy || (closeReason[key] ?? '').trim() === ''}
                                onClick={() =>
                                  void post(
                                    {
                                      action: 'issue.close',
                                      courseId,
                                      unitId: issue.unitId,
                                      kind: issue.kind,
                                      edition: issue.edition,
                                      reason: (closeReason[key] ?? '').trim(),
                                      noteIds: issue.noteIds,
                                    },
                                    copy.closed,
                                  )
                                }
                              >
                                {copy.close}
                              </Button>
                            </div>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                )}
                {data && totals.notes > 0 && (
                  <p className="text-xs text-tertiary">
                    {totals.notes} {copy.counts2}
                  </p>
                )}
              </Panel>
            </div>
          )}
        </>
      )}
    </div>
  )
}
