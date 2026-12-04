'use client'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { pagesRequest } from '@/lib/pages-api'
import { countBadge } from '@learning-hub/core/comments/discussion'
import { MentionPicker, filterMentions, mentionQuery, type MentionCandidate } from './MentionPicker'

export interface DiscussionComment {
  id: string
  body: string
  authorId: string
  /** The actor's member name, when the route could resolve one; the id is the fallback. */
  authorName?: string | null
  createdAt: number
  editedAt: number | null
  deletedAt: number | null
  replyToId: string | null
}

/**
 * The badge stops at 99+, so a long thread never widens the header. Core owns the cap
 * (`countBadge`, PGS-312); this only adds the noun.
 */
export function commentCountLabel(count: number): string {
  if (count <= 0) return 'Comments'
  return `${countBadge(count).text} comments`
}

function relativeTime(at: number, now = Date.now()): string {
  const minutes = Math.max(0, Math.round((now - at) / 60_000))
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  return days === 1 ? 'yesterday' : `${days} days ago`
}

/**
 * The discussion footer: the page discussion oldest first, a composer that mentions people with
 * `@`, and the states a real thread needs (loading, empty, failed, sending).
 */
export function DiscussionView({
  comments,
  draft,
  onDraftChange,
  onSend,
  sending,
  error,
  people,
  mention,
  onMentionMove,
  onMentionPick,
  count,
}: {
  comments: readonly DiscussionComment[]
  draft: string
  onDraftChange: (value: string) => void
  onSend: () => void
  sending: boolean
  error: string | null
  people: readonly MentionCandidate[]
  mention: { query: string; activeIndex: number } | null
  onMentionMove: (delta: number) => void
  onMentionPick: (person: MentionCandidate) => void
  count: number
}) {
  return (
    <section
      data-testid="discussion-footer"
      aria-label="Discussion"
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <header className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
          {commentCountLabel(count)}
        </h2>
      </header>

      {error ? (
        <p role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : null}

      {comments.length === 0 ? (
        <p
          data-testid="discussion-empty"
          className="mt-3 text-sm text-neutral-500 dark:text-neutral-400"
        >
          No comments yet. Start the discussion below.
        </p>
      ) : (
        <ol className="mt-3 space-y-3">
          {comments.map((comment) => (
            <li key={comment.id} className="rounded-xl bg-neutral-900/[0.03] p-3 dark:bg-white/5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
                  {comment.authorName ?? comment.authorId}
                </span>
                <time
                  dateTime={new Date(comment.createdAt).toISOString()}
                  className="text-xs text-neutral-500 dark:text-neutral-400"
                >
                  {relativeTime(comment.createdAt)}
                </time>
              </div>
              <p
                className={`mt-1 whitespace-pre-wrap text-sm text-start ${
                  comment.deletedAt
                    ? 'italic text-neutral-500 dark:text-neutral-400'
                    : 'text-neutral-700 dark:text-neutral-300'
                }`}
              >
                {comment.deletedAt ? 'This comment was deleted.' : comment.body}
              </p>
            </li>
          ))}
        </ol>
      )}

      <div className="relative mt-4">
        {mention ? (
          <div className="absolute bottom-full mb-2 w-full">
            <MentionPicker
              people={people}
              query={mention.query}
              activeIndex={mention.activeIndex}
              onPick={onMentionPick}
            />
          </div>
        ) : null}
        <label htmlFor="discussion-draft" className="sr-only">
          Add a comment
        </label>
        <textarea
          id="discussion-draft"
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={(event) => {
            if (mention && event.key === 'ArrowDown') {
              event.preventDefault()
              onMentionMove(1)
            } else if (mention && event.key === 'ArrowUp') {
              event.preventDefault()
              onMentionMove(-1)
            } else if (mention && event.key === 'Escape') {
              event.preventDefault()
              onMentionMove(0)
            } else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
              event.preventDefault()
              onSend()
            }
          }}
          rows={2}
          placeholder="Comment, or @ someone"
          className="w-full resize-none rounded-xl border border-neutral-200/80 bg-white/80 px-3 py-2 text-sm text-start text-neutral-800 placeholder:text-neutral-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/30 dark:border-neutral-700/70 dark:bg-neutral-900/70 dark:text-neutral-100 dark:focus-visible:ring-white/30"
        />
        <div className="mt-2 flex items-center justify-end">
          <button
            type="button"
            onClick={onSend}
            disabled={sending || draft.trim().length === 0}
            className="min-h-11 rounded-xl bg-neutral-900 px-4 text-sm font-medium text-white transition-opacity disabled:opacity-40 dark:bg-white dark:text-neutral-900"
          >
            {sending ? 'Sending' : 'Comment'}
          </button>
        </div>
      </div>
    </section>
  )
}

/**
 * The footer as the page mounts it: it loads the discussion, posts comments, and keeps the mention
 * popover in step with the caret.
 */
export function DiscussionFooter({ workspaceId, pageId }: { workspaceId: string; pageId: string }) {
  const [comments, setComments] = useState<DiscussionComment[]>([])
  const [count, setCount] = useState(0)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [people, setPeople] = useState<MentionCandidate[]>([])
  const [mention, setMention] = useState<{ query: string; activeIndex: number } | null>(null)
  const area = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => {
    let live = true
    pagesRequest<{ count: number; discussion: DiscussionComment[] }>(
      `pages/${encodeURIComponent(pageId)}/comments?scope=footer`,
      workspaceId,
    )
      .then((body) => {
        if (!live) return
        setComments(body.discussion)
        setCount(body.count)
      })
      .catch(() => {
        if (live) setError('The discussion could not be loaded.')
      })
    // Who may be mentioned is who can already open the page, so the picker cannot offer someone
    // the comment would leak the page to.
    pagesRequest<{ people: { id: string; displayName: string; level: string }[] }>(
      `pages/${encodeURIComponent(pageId)}/permissions`,
      workspaceId,
    )
      .then((body) => {
        if (!live) return
        setPeople(
          body.people.map((person) => ({
            id: person.id,
            name: person.displayName,
            hint: person.level,
          })),
        )
      })
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [workspaceId, pageId])

  const send = useCallback(async () => {
    const body = draft.trim()
    if (body.length === 0 || sending) return
    setSending(true)
    setError(null)
    try {
      const saved = await pagesRequest<{ comment: DiscussionComment; thread: unknown }>(
        `pages/${encodeURIComponent(pageId)}/comments`,
        workspaceId,
        'POST',
        { body },
      )
      setComments((current) => [...current, saved.comment])
      setCount((current) => current + 1)
      setDraft('')
      setMention(null)
    } catch {
      setError('That comment did not send. Your text is still here.')
    } finally {
      setSending(false)
    }
  }, [draft, sending, pageId, workspaceId])

  const matches = useMemo(
    () => (mention ? filterMentions(people, mention.query) : []),
    [mention, people],
  )

  const pick = useCallback(
    (person: MentionCandidate) => {
      const text = draft
      const at = text.lastIndexOf('@')
      const head = at >= 0 ? text.slice(0, at) : `${text} `
      setDraft(`${head}@${person.name} `)
      setMention(null)
      area.current?.focus()
    },
    [draft],
  )

  return (
    <DiscussionView
      comments={comments}
      count={count}
      draft={draft}
      onDraftChange={(value) => {
        setDraft(value)
        const query = mentionQuery(value, value.length)
        setMention(query === null ? null : { query, activeIndex: 0 })
      }}
      onSend={() => void send()}
      sending={sending}
      error={error}
      people={people}
      mention={mention}
      onMentionMove={(delta) =>
        setMention((current) => {
          if (!current) return current
          if (delta === 0) return null
          const size = matches.length
          if (size === 0) return current
          return { ...current, activeIndex: (current.activeIndex + delta + size) % size }
        })
      }
      onMentionPick={pick}
    />
  )
}
