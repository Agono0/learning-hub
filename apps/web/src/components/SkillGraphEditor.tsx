'use client'

/**
 * The skill graph editor (spec 05.26 KNW-351): pick a subject, add skills, join them with
 * "needed before" links. The rules (title limits, no self edge, no duplicate, no loop, the
 * redundant flag, what deleting a skill does to its links) are the core module's; this screen
 * shows what the route answers and sends what the person chose.
 *
 * Deleting a skill that has links asks first: join its prerequisites to what it leads to, or drop
 * its links. A redundant link is flagged with its reason and left for the person to remove.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import { useConfirm } from '@/components/ui/use-confirm'
import { useStoredSetting } from '@/lib/settings-store'
import {
  linkArrow,
  skillGraphLocale,
  skillGraphRefusal,
  skillGraphText,
  type SkillGraphCopyKey,
  type SkillGraphLocale,
} from '@/lib/skill-graph-copy'

interface Subject {
  id: string
  name: string
}
interface GraphNode {
  id: string
  title: string
  description?: string
}
interface GraphEdge {
  from: string
  to: string
  redundant: boolean
}
interface GraphView {
  subject: Subject
  nodes: GraphNode[]
  edges: GraphEdge[]
}

const field = 'w-full rounded-lg border border-(--glass-border) bg-transparent px-3 py-1.5 text-sm'
const button =
  'rounded-lg border border-(--glass-border) px-3 py-1.5 text-sm font-medium disabled:opacity-50'

export function SkillGraphEditor() {
  const locale: SkillGraphLocale = skillGraphLocale(useStoredSetting<string>('language.locale'))
  const c = useCallback(
    (key: SkillGraphCopyKey, vars?: Record<string, string | number>) =>
      skillGraphText(locale, key, vars),
    [locale],
  )
  const [subjects, setSubjects] = useState<Subject[] | null>(null)
  // The subject list read came back without a list: the panel names that instead of sitting on its
  // loading line while the refusal above says the same thing.
  const [subjectsFailed, setSubjectsFailed] = useState(false)
  const [graph, setGraph] = useState<GraphView | null>(null)
  const [subjectId, setSubjectId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // The app's one confirmation surface, instead of window.confirm (design law 2.4).
  const { ask, confirmDialog } = useConfirm()

  const fail = useCallback(
    (error: unknown) => setMessage(skillGraphRefusal(locale, (error as { code?: string }).code)),
    [locale],
  )

  const loadSubjects = useCallback(async () => {
    try {
      const answer = await apiGet<{ subjects: Subject[] }>('/api/skill-graph')
      // A 200 is not a payload: a body without the subject list (a proxy, a partial deploy, a
      // handler answering `{}`) is a failed read and says so through the same refusal line a
      // rejected request gets, instead of throwing on `subjects.length` one render later.
      if (!Array.isArray(answer?.subjects)) {
        setSubjects(null)
        setSubjectsFailed(true)
        fail(undefined)
        return
      }
      setSubjectsFailed(false)
      setSubjects(answer.subjects)
    } catch (error) {
      fail(error)
    }
  }, [fail])

  useEffect(() => {
    void loadSubjects()
  }, [loadSubjects])

  useEffect(() => {
    if (!subjectId) {
      setGraph(null)
      return
    }
    apiGet<GraphView>('/api/skill-graph', { subjectId })
      .then((answer) => {
        // The same guard for the graph read: `nodes` and `edges` are what the canvas renders.
        if (!answer || !Array.isArray(answer.nodes) || !Array.isArray(answer.edges)) {
          setGraph(null)
          fail(undefined)
          return
        }
        setGraph(answer)
      })
      .catch(fail)
  }, [subjectId, fail])

  /** One POST. The route answers a changed graph for graph actions, which replaces what is shown. */
  const send = async (body: Record<string, unknown>, onDone?: (answer: unknown) => void) => {
    setBusy(true)
    setMessage(null)
    try {
      const answer = await apiSend<unknown>('/api/skill-graph', 'POST', body)
      onDone?.(answer)
      return true
    } catch (error) {
      fail(error)
      return false
    } finally {
      setBusy(false)
    }
  }
  const sendGraph = (body: Record<string, unknown>) =>
    send({ ...body, subjectId }, (answer) => setGraph(answer as GraphView))

  return (
    <div dir={locale === 'ar' ? 'rtl' : 'ltr'} className="mx-auto max-w-4xl space-y-6 p-6">
      <header>
        <h1 className="text-2xl font-semibold">{c('title')}</h1>
        <p className="mt-1 text-sm opacity-70">{c('intro')}</p>
        <p role="note" className="mt-2 rounded-lg border border-(--glass-border) p-3 text-sm">
          {c('notDriving')}
        </p>
      </header>
      {message ? (
        <p role="alert" className="rounded-lg border border-amber-500/40 p-3 text-sm">
          {message}
        </p>
      ) : null}
      <SubjectsPanel
        c={c}
        subjects={subjects}
        subjectsFailed={subjectsFailed}
        selected={subjectId}
        busy={busy}
        onPick={setSubjectId}
        onCreate={async (name) => {
          const ok = await send({ action: 'subject.create', name }, (answer) =>
            setSubjectId((answer as { subject: Subject }).subject.id),
          )
          if (ok) await loadSubjects()
          return ok
        }}
        onDelete={async (id) => {
          const ok = await ask({
            title: c('confirmDeleteSubject'),
            confirmLabel: c('deleteSubject'),
            cancelLabel: c('cancel'),
            destructive: true,
          })
          if (!ok) return
          if (await send({ action: 'subject.delete', subjectId: id })) {
            setSubjectId(null)
            await loadSubjects()
          }
        }}
      />
      {graph ? (
        <GraphPanel c={c} locale={locale} graph={graph} busy={busy} onSend={sendGraph} />
      ) : (
        <p className="text-sm opacity-70">{c('pickSubject')}</p>
      )}
      {confirmDialog}
    </div>
  )
}

type Copy = (key: SkillGraphCopyKey, vars?: Record<string, string | number>) => string

function SubjectsPanel(props: {
  c: Copy
  subjects: Subject[] | null
  /** The read came back without a subject list, so the panel says so instead of loading forever. */
  subjectsFailed: boolean
  selected: string | null
  busy: boolean
  onPick: (id: string) => void
  onCreate: (name: string) => Promise<boolean>
  onDelete: (id: string) => void
}) {
  const { c, subjects, subjectsFailed, selected, busy } = props
  const [name, setName] = useState('')
  return (
    <section className="space-y-3" aria-labelledby="sg-subjects">
      <h2 id="sg-subjects" className="text-lg font-semibold">
        {c('subjects')}
      </h2>
      {subjectsFailed ? (
        <p className="text-sm opacity-70">{c('failed')}</p>
      ) : subjects === null ? (
        <p className="text-sm opacity-70">{c('loading')}</p>
      ) : subjects.length === 0 ? (
        <p className="text-sm opacity-70">{c('noSubjects')}</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {subjects.map((s) => (
            <li key={s.id} className="flex items-center gap-1">
              <button
                type="button"
                className={`${button} ${s.id === selected ? 'bg-neutral-200 dark:bg-(--hub-panel-2)' : ''}`}
                aria-pressed={s.id === selected}
                onClick={() => props.onPick(s.id)}
              >
                <bdi>{s.name}</bdi>
              </button>
              {s.id === selected ? (
                <button type="button" className={button} onClick={() => props.onDelete(s.id)}>
                  {c('deleteSubject')}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault()
          if (await props.onCreate(name)) setName('')
        }}
      >
        <input
          className={field}
          aria-label={c('subjectName')}
          placeholder={c('subjectName')}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit" className={button} disabled={busy || name.trim() === ''}>
          {c('addSubject')}
        </button>
      </form>
    </section>
  )
}

function GraphPanel(props: {
  c: Copy
  locale: SkillGraphLocale
  graph: GraphView
  busy: boolean
  onSend: (body: Record<string, unknown>) => Promise<boolean>
}) {
  const { c, locale, graph, busy, onSend } = props
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [asking, setAsking] = useState<string | null>(null)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const name = (id: string) => graph.nodes.find((n) => n.id === id)?.title ?? id
  const linked = (id: string) => graph.edges.some((e) => e.from === id || e.to === id)
  const askedNode = graph.nodes.find((n) => n.id === asking)

  return (
    <div className="space-y-6">
      <p className="text-sm opacity-70">
        {c('counts', { nodes: graph.nodes.length, edges: graph.edges.length })}
      </p>
      <section className="space-y-3" aria-labelledby="sg-skills">
        <h2 id="sg-skills" className="text-lg font-semibold">
          {c('skills')}
        </h2>
        {graph.nodes.length === 0 ? <p className="text-sm opacity-70">{c('noSkills')}</p> : null}
        <ul className="space-y-2">
          {graph.nodes.map((n) => (
            <li key={n.id} className="rounded-xl border border-(--glass-border) p-3">
              {editing === n.id ? (
                <form
                  className="space-y-2"
                  onSubmit={async (e) => {
                    e.preventDefault()
                    if (
                      await onSend({
                        action: 'node.edit',
                        nodeId: n.id,
                        title: editTitle,
                        description: editDescription,
                      })
                    )
                      setEditing(null)
                  }}
                >
                  <input
                    className={field}
                    aria-label={c('skillTitle')}
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                  />
                  <textarea
                    className={field}
                    aria-label={c('skillDescription')}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <button type="submit" className={button} disabled={busy}>
                      {c('saveSkill')}
                    </button>
                    <button type="button" className={button} onClick={() => setEditing(null)}>
                      {c('cancel')}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <strong>
                      <bdi>{n.title}</bdi>
                    </strong>
                    <span className="flex gap-2">
                      <button
                        type="button"
                        className={button}
                        onClick={() => {
                          setEditing(n.id)
                          setEditTitle(n.title)
                          setEditDescription(n.description ?? '')
                        }}
                      >
                        {c('editSkill')}
                      </button>
                      <button
                        type="button"
                        className={button}
                        disabled={busy}
                        onClick={async () => {
                          if (linked(n.id)) setAsking(n.id)
                          else await onSend({ action: 'node.delete', nodeId: n.id })
                        }}
                      >
                        {c('deleteSkill')}
                      </button>
                    </span>
                  </div>
                  {n.description ? (
                    <p className="text-sm opacity-80">
                      <bdi>{n.description}</bdi>
                    </p>
                  ) : null}
                  <p className="text-xs opacity-60">
                    {c('needsFirst', { n: graph.edges.filter((e) => e.to === n.id).length })}
                    {' · '}
                    {c('leadsTo', { n: graph.edges.filter((e) => e.from === n.id).length })}
                  </p>
                </div>
              )}
            </li>
          ))}
        </ul>
        {askedNode ? (
          <div
            role="dialog"
            aria-label={c('deleteSkill')}
            className="space-y-2 rounded-xl border p-3"
          >
            <p className="text-sm">{c('deleteAsk', { title: askedNode.title })}</p>
            <div className="flex flex-wrap gap-2">
              {(['reconnect', 'remove'] as const).map((choice) => (
                <button
                  key={choice}
                  type="button"
                  className={button}
                  disabled={busy}
                  onClick={async () => {
                    if (await onSend({ action: 'node.delete', nodeId: asking, choice }))
                      setAsking(null)
                  }}
                >
                  {c(choice)}
                </button>
              ))}
              <button type="button" className={button} onClick={() => setAsking(null)}>
                {c('cancel')}
              </button>
            </div>
          </div>
        ) : null}
        <form
          className="space-y-2"
          onSubmit={async (e) => {
            e.preventDefault()
            if (await onSend({ action: 'node.add', title, description })) {
              setTitle('')
              setDescription('')
            }
          }}
        >
          <input
            className={field}
            aria-label={c('skillTitle')}
            placeholder={c('skillTitle')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            className={field}
            aria-label={c('skillDescription')}
            placeholder={c('skillDescription')}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <button type="submit" className={button} disabled={busy || title.trim() === ''}>
            {c('addSkill')}
          </button>
        </form>
      </section>

      <section className="space-y-3" aria-labelledby="sg-links">
        <h2 id="sg-links" className="text-lg font-semibold">
          {c('links')}
        </h2>
        {graph.edges.length === 0 ? <p className="text-sm opacity-70">{c('noLinks')}</p> : null}
        <ul className="space-y-2">
          {graph.edges.map((e) => (
            <li
              key={`${e.from}:${e.to}`}
              className="flex items-center justify-between gap-2 rounded-xl border border-(--glass-border) p-3 text-sm"
            >
              <span>
                <bdi>{name(e.from)}</bdi>
                {` ${linkArrow(locale)} `}
                <bdi>{name(e.to)}</bdi>
                {e.redundant ? (
                  <span className="mt-1 block text-xs text-status-warning-text">
                    {c('redundant')}. {c('redundantNote')}
                  </span>
                ) : null}
              </span>
              <button
                type="button"
                className={button}
                disabled={busy}
                onClick={() => onSend({ action: 'edge.remove', from: e.from, to: e.to })}
              >
                {c('removeLink')}
              </button>
            </li>
          ))}
        </ul>
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            if (await onSend({ action: 'edge.add', from, to })) {
              setFrom('')
              setTo('')
            }
          }}
        >
          <label className="text-sm">
            {c('linkFrom')}
            <select className={field} value={from} onChange={(e) => setFrom(e.target.value)}>
              <option value="" />
              {graph.nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            {c('linkTo')}
            <select className={field} value={to} onChange={(e) => setTo(e.target.value)}>
              <option value="" />
              {graph.nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className={button} disabled={busy || from === '' || to === ''}>
            {c('addLink')}
          </button>
        </form>
      </section>
    </div>
  )
}
