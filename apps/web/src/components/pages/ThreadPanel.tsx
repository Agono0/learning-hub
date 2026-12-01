'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { pagesRequest } from '@/lib/pages-api'
import type { DiscussionComment } from './DiscussionFooter'
import type { Translate } from './SuggestionPanel'

export interface CommentReactionCount {
  emoji: string
  count: number
  names: string[]
  more: boolean
  mine: boolean
}

export interface CommentThreadRow {
  id: string
  pageId: string
  blockId: string
  startOffset: number
  endOffset: number
  quote: string
  resolvedAt: number | null
  createdBy: string
  comments: Array<
    DiscussionComment & {
      hiddenAt?: number | null
      hideReason?: string | null
      reactions?: CommentReactionCount[]
    }
  >
}

const FALLBACK: Record<string, string> = {
  'threads.panel.title': 'Comments on the text',
  'threads.panel.empty': 'No comments on the text yet.',
  'threads.panel.loading': 'Loading comments on the text',
  'threads.panel.failed': 'The comments on the text could not be loaded.',
  'threads.panel.resolve': 'Resolve',
  'threads.panel.reopen': 'Reopen',
  'threads.panel.resolved': 'Resolved',
  'threads.panel.deleted': 'This comment was deleted.',
  'threads.panel.reply': 'Reply',
  'threads.panel.reply-failed': 'That reply did not send. Your text is still here.',
  'threads.panel.action-failed': 'That change did not save.',
  'collab.comment.hidden': 'Hidden by a moderator',
  'collab.comment.hide': 'Hide',
  'collab.comment.unhide': 'Unhide',
  'threads.panel.report': 'Report',
  'collab.comment.hide.spam': 'Spam',
  'collab.comment.hide.abuse': 'Abuse',
  'collab.comment.hide.off-topic': 'Off topic',
  'collab.comment.hide.personal-data': 'Personal data',
  'collab.comment.edited': 'Edited',
  'collab.comment.reaction': 'Reaction added',
}

const t0: Translate = (key) => FALLBACK[key] ?? key

/**
 * The threads anchored to the text (spec 04 PGS-311, PGS-313): the quote each one hangs on, its
 * replies, and the resolve or reopen bar. A resolved thread stays listed, dimmed, so the reader can
 * bring it back.
 */
export function ThreadPanelView({
  threads,
  loading,
  error,
  busyId,
  drafts,
  onDraftChange,
  onReply,
  onResolve,
  onReopen,
  onReact,
  onHide,
  onUnhide,
  t = t0,
}: {
  threads: readonly CommentThreadRow[]
  loading: boolean
  error: string | null
  busyId: string | null
  drafts: Record<string, string>
  onDraftChange: (threadId: string, value: string) => void
  onReply: (thread: CommentThreadRow, body: string) => void
  onResolve: (thread: CommentThreadRow) => void
  onReopen: (thread: CommentThreadRow) => void
  onReact?: (commentId: string, emoji: string) => void
  onHide?: (commentId: string, reason: string) => void
  onUnhide?: (commentId: string) => void
  t?: Translate
}) {
  return (
    <section
      data-testid="thread-panel"
      aria-label={t('threads.panel.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('threads.panel.title')}
      </h2>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </p>
      ) : null}
      {loading ? (
        <p aria-live="polite" className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
          {t('threads.panel.loading')}
        </p>
      ) : null}
      {!loading && threads.length === 0 && !error ? (
        <p
          data-testid="thread-empty"
          className="mt-3 text-sm text-neutral-500 dark:text-neutral-400"
        >
          {t('threads.panel.empty')}
        </p>
      ) : null}
      <ul className="mt-3 space-y-3">
        {threads.map((thread) => {
          const resolved = thread.resolvedAt !== null
          const busy = busyId === thread.id
          const draft = drafts[thread.id] ?? ''
          return (
            <li
              key={thread.id}
              data-testid={`thread-${thread.id}`}
              className={`rounded-xl p-3 ${resolved ? 'bg-neutral-900/[0.02] opacity-70 dark:bg-white/[0.03]' : 'bg-neutral-900/[0.03] dark:bg-white/5'}`}
            >
              <blockquote className="border-s-2 border-neutral-300 ps-3 text-sm italic text-start text-neutral-600 dark:border-neutral-600 dark:text-neutral-300">
                {thread.quote}
              </blockquote>
              <ol className="mt-2 space-y-1">
                {thread.comments.map((comment) => (
                  <li
                    key={comment.id}
                    data-testid={`comment-${comment.id}`}
                    className="text-sm text-start text-neutral-700 dark:text-neutral-300"
                  >
                    <span className="font-medium">{comment.authorId}</span>{' '}
                    {comment.deletedAt
                      ? t('threads.panel.deleted')
                      : comment.hiddenAt
                        ? t('collab.comment.hidden')
                        : comment.body}
                    {comment.editedAt && !comment.deletedAt && !comment.hiddenAt ? (
                      <span className="ms-1 text-xs text-neutral-500 dark:text-neutral-400">
                        · {t('collab.comment.edited')}
                      </span>
                    ) : null}
                    {!comment.deletedAt ? (
                      <span className="mt-1 flex flex-wrap items-center gap-1">
                        {(comment.reactions ?? []).map((reaction) => (
                          <button
                            key={reaction.emoji}
                            type="button"
                            title={reaction.names.join(', ')}
                            aria-pressed={reaction.mine}
                            onClick={() => onReact?.(comment.id, reaction.emoji)}
                            className={`min-h-8 rounded-full border px-2 text-xs ${
                              reaction.mine
                                ? 'border-indigo-400 bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200'
                                : 'border-neutral-300/80 text-neutral-700 dark:border-neutral-600/80 dark:text-neutral-300'
                            }`}
                          >
                            <span aria-hidden>{reaction.emoji}</span> {reaction.count}
                            {reaction.more ? '+' : ''}
                          </button>
                        ))}
                        {(['👍', '❤️', '❓'] as const)
                          .filter(
                            (emoji) => !(comment.reactions ?? []).some((r) => r.emoji === emoji),
                          )
                          .map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              aria-label={`${t('collab.comment.reaction')} ${emoji}`}
                              onClick={() => onReact?.(comment.id, emoji)}
                              className="min-h-8 rounded-full border border-transparent px-2 text-xs opacity-60 hover:border-neutral-300/80 hover:opacity-100 dark:hover:border-neutral-600/80"
                            >
                              <span aria-hidden>{emoji}</span>
                            </button>
                          ))}
                        {onHide ? (
                          <select
                            aria-label={t('collab.comment.hide')}
                            defaultValue=""
                            onChange={(event) => {
                              if (event.target.value) onHide(comment.id, event.target.value)
                              event.target.value = ''
                            }}
                            className="min-h-8 rounded-lg border border-neutral-300/80 bg-transparent px-1 text-xs text-neutral-700 dark:border-neutral-600/80 dark:text-neutral-300"
                          >
                            <option value="">{t('collab.comment.hide')}</option>
                            <option value="spam">{t('collab.comment.hide.spam')}</option>
                            <option value="abuse">{t('collab.comment.hide.abuse')}</option>
                            <option value="off-topic">{t('collab.comment.hide.off-topic')}</option>
                            <option value="personal-data">
                              {t('collab.comment.hide.personal-data')}
                            </option>
                          </select>
                        ) : null}
                        {onUnhide && comment.hiddenAt ? (
                          <button
                            type="button"
                            onClick={() => onUnhide(comment.id)}
                            className="min-h-8 rounded-full border border-neutral-300/80 px-2 text-xs dark:border-neutral-600/80"
                          >
                            {t('collab.comment.unhide')}
                          </button>
                        ) : null}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ol>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {resolved ? (
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">
                    {t('threads.panel.resolved')}
                  </span>
                ) : null}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => (resolved ? onReopen(thread) : onResolve(thread))}
                  className="min-h-11 rounded-xl border border-neutral-300/80 px-3 text-sm text-neutral-800 disabled:opacity-40 dark:border-neutral-600/80 dark:text-neutral-200"
                >
                  {resolved ? t('threads.panel.reopen') : t('threads.panel.resolve')}
                </button>
                {!resolved ? (
                  <>
                    <label className="sr-only" htmlFor={`reply-${thread.id}`}>
                      {t('threads.panel.reply')}
                    </label>
                    <input
                      id={`reply-${thread.id}`}
                      value={draft}
                      onChange={(event) => onDraftChange(thread.id, event.target.value)}
                      placeholder={t('threads.panel.reply')}
                      className="min-h-11 flex-1 rounded-xl border border-neutral-200/80 bg-white/80 px-3 text-sm text-start text-neutral-800 placeholder:text-neutral-400 dark:border-neutral-700/70 dark:bg-neutral-900/70 dark:text-neutral-100"
                    />
                    <button
                      type="button"
                      disabled={busy || draft.trim().length === 0}
                      onClick={() => onReply(thread, draft)}
                      className="min-h-11 rounded-xl bg-neutral-900 px-3 text-sm font-medium text-white disabled:opacity-40 dark:bg-white dark:text-neutral-900"
                    >
                      {t('threads.panel.reply')}
                    </button>
                  </>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** The panel wired to the inline thread routes. */
export function ThreadPanel({
  workspaceId,
  pageId,
  t,
}: {
  workspaceId: string
  pageId: string
  t?: Translate
}) {
  const translate = t ?? t0
  const [threads, setThreads] = useState<CommentThreadRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, string>>({})

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const body = await pagesRequest<{ threads: CommentThreadRow[] }>(
        `pages/${encodeURIComponent(pageId)}/comments?scope=inline`,
        workspaceId,
      )
      setThreads(body.threads)
      setError(null)
    } catch {
      setError(translate('threads.panel.failed'))
    } finally {
      setLoading(false)
    }
  }, [pageId, workspaceId, translate])

  useEffect(() => {
    void load()
  }, [load])

  const act = useCallback(
    async (thread: CommentThreadRow, path: string, body?: unknown) => {
      setBusyId(thread.id)
      setError(null)
      try {
        if (path === 'comments') {
          await pagesRequest(
            `pages/${encodeURIComponent(pageId)}/comments`,
            workspaceId,
            'POST',
            body,
          )
          setDrafts((current) => ({ ...current, [thread.id]: '' }))
        } else {
          await pagesRequest(
            `threads/${encodeURIComponent(thread.id)}/${path}`,
            workspaceId,
            'POST',
          )
        }
        await load()
      } catch {
        setError(
          path === 'comments'
            ? translate('threads.panel.reply-failed')
            : translate('threads.panel.action-failed'),
        )
      } finally {
        setBusyId(null)
      }
    },
    [pageId, workspaceId, load, translate],
  )

  return (
    <ThreadPanelView
      threads={threads}
      loading={loading}
      error={error}
      busyId={busyId}
      drafts={drafts}
      onDraftChange={(threadId, value) =>
        setDrafts((current) => ({ ...current, [threadId]: value }))
      }
      onReply={(thread, body) => void act(thread, 'comments', { body, threadId: thread.id })}
      onResolve={(thread) => void act(thread, 'resolve')}
      onReopen={(thread) => void act(thread, 'reopen')}
      onReact={(commentId, emoji) =>
        void pagesRequest(
          `comments/${encodeURIComponent(commentId)}/reactions`,
          workspaceId,
          'POST',
          {
            emoji,
          },
        )
          .then(load)
          .catch(() => setError(translate('threads.panel.action-failed')))
      }
      onHide={(commentId, reason) =>
        void pagesRequest(`comments/${encodeURIComponent(commentId)}/hide`, workspaceId, 'POST', {
          reason,
        })
          .then(load)
          .catch(() => setError(translate('threads.panel.action-failed')))
      }
      onUnhide={(commentId) =>
        void pagesRequest(`comments/${encodeURIComponent(commentId)}/hide`, workspaceId, 'DELETE')
          .then(load)
          .catch(() => setError(translate('threads.panel.action-failed')))
      }
      t={translate}
    />
  )
}
