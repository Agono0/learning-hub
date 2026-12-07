'use client'

/**
 * The group room (spec SOC-1701, SOC-1702, SOC-1704). A mention is typed as @handle and reaches a
 * current member once per message; a reply attaches to its thread's root so threads stay one level
 * deep; the unread badge counts from a stored position, caps at 99 and never shows to an owner.
 * Logical CSS properties mirror the whole panel in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface MessageView {
  id: string
  guildId: number
  author: string
  body: string
  parentId: string | null
  createdAt: number
  editedAt: number | null
  deleted: boolean
}

export interface ThreadView {
  parent: MessageView
  parentState: 'deleted' | 'shown'
  replies: MessageView[]
  count: number
}

export interface GroupMessagesView {
  messages: MessageView[]
  thread: ThreadView | null
  unread: { exact: number; display: string; recomputed: boolean } | null
  mentions: { messageId: string; guildId: number; createdAt: number }[]
}

/** One plain line for an API refusal. The server names the rule, the panel words it. */
export function groupMessageErrorKey(code: unknown): string {
  if (code === 'too_long') return 'l9.messages.err.long'
  if (code === 'unsafe') return 'l9.messages.err.unsafe'
  if (code === 'empty') return 'l9.messages.err.empty'
  if (code === 'not_found') return 'l9.messages.err.missing'
  if (code === 'suspended') return 'l9.messages.err.suspended'
  return 'l9.messages.err.generic'
}

/** The badge caps at 99 while the exact number stays on the group page. */
export function badgeText(count: number): string {
  return count > 99 ? '99+' : String(count)
}

export function MessageRow({
  message,
  t,
  onReply,
}: {
  message: MessageView
  t: Translator
  onReply: (id: string) => void
}) {
  return (
    <li
      className="space-y-1 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur transition-colors duration-200"
      data-testid="group-message"
    >
      <p className="text-xs text-faint">{message.author}</p>
      {message.deleted ? (
        <p className="text-sm text-faint">{t.t('l9.messages.deleted')}</p>
      ) : (
        <p className="text-sm" dir="auto">
          {message.body}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {message.deleted ? null : (
          <Button type="button" variant="secondary" onClick={() => onReply(message.id)}>
            {t.t('l9.messages.reply')}
          </Button>
        )}
        {message.parentId ? (
          <span className="text-xs text-faint">{t.t('l9.messages.inThread')}</span>
        ) : null}
      </div>
    </li>
  )
}

export function GroupMessagesPanel({
  guildId,
  alias,
  members,
  locale,
}: {
  guildId: number | null
  alias: string
  members: string[]
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [body, setBody] = useState('')
  const [parentId, setParentId] = useState<string | null>(null)
  const [view, setView] = useState<GroupMessagesView | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (guildId === null) return
    try {
      const thread = parentId ? `&threadId=${encodeURIComponent(parentId)}` : ''
      const res = await apiGet<GroupMessagesView>(
        `/api/social/group-messages?guildId=${guildId}${thread}`,
      )
      setView(res)
      setState('ok')
    } catch {
      setState('error')
    }
  }, [guildId, alias, parentId])

  useEffect(() => {
    setState('loading')
    void load()
  }, [load])

  const post = async (payload: Record<string, unknown>, done: string) => {
    setBusy(true)
    try {
      await apiSend('/api/social/group-messages', 'POST', { ...payload, guildId })
      setNote(t.t(done))
      await load()
    } catch (err) {
      setNote(t.t(groupMessageErrorKey((err as { detail?: { code?: string } })?.detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  if (guildId === null) return null
  const unread = view?.unread?.exact ?? 0
  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{t.t('l9.messages.title')}</h2>
        {unread > 0 ? (
          <span
            className="rounded-full border border-neutral-200 dark:border-white/10 px-2 py-0.5 text-xs text-faint"
            data-testid="group-unread"
          >
            {badgeText(unread)}
          </span>
        ) : null}
      </div>
      <p className="text-xs text-faint">{t.t('l9.messages.intro')}</p>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.messages.loading')}
        </p>
      ) : state === 'error' || view === null ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.messages.error')}
        </p>
      ) : (
        <>
          {view.messages.length === 0 ? (
            <p className="text-sm text-faint">{t.t('l9.messages.empty')}</p>
          ) : (
            <ul className="space-y-2">
              {view.messages.map((message) => (
                <MessageRow
                  key={message.id}
                  message={message}
                  t={t}
                  onReply={(id) => setParentId(id)}
                />
              ))}
            </ul>
          )}

          {view.thread ? (
            <section className="space-y-2">
              <h3 className="text-sm font-medium">
                {t.t('l9.messages.thread', { n: view.thread.count })}
              </h3>
              {view.thread.parentState === 'deleted' ? (
                <p className="text-xs text-faint">{t.t('l9.messages.parentDeleted')}</p>
              ) : null}
              <ul className="space-y-2">
                {view.thread.replies.map((reply) => (
                  <MessageRow
                    key={reply.id}
                    message={reply}
                    t={t}
                    onReply={(id) => setParentId(id)}
                  />
                ))}
              </ul>
            </section>
          ) : null}

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void post(
                { action: 'post', body, parentId, members },
                parentId ? 'l9.messages.replied' : 'l9.messages.posted',
              )
              setBody('')
            }}
            className="space-y-2"
          >
            {parentId ? (
              <p className="text-xs text-faint">
                {t.t('l9.messages.replyingTo')}{' '}
                <Button type="button" variant="secondary" onClick={() => setParentId(null)}>
                  {t.t('l9.messages.cancelReply')}
                </Button>
              </p>
            ) : null}
            <label className="block space-y-1 text-xs text-faint">
              {t.t('l9.messages.compose')}
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={3}
                dir="auto"
                maxLength={500}
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
              />
            </label>
            <p className="text-xs text-faint">{t.t('l9.messages.mentionHint')}</p>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy || !body.trim()}>
                {t.t('l9.messages.send')}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={busy || unread === 0}
                onClick={() => void post({ action: 'read' }, 'l9.messages.marked')}
              >
                {t.t('l9.messages.markRead')}
              </Button>
            </div>
          </form>
        </>
      )}
    </Panel>
  )
}
