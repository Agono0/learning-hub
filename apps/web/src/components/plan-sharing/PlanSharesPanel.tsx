'use client'

/**
 * The plan-sharing screen's markup (19.14). Pure props, so the markup is checked in a test.
 *
 * Two things the panel is careful about, both from the spec: a link is shown once, at the moment it
 * is made, and never again (only its hash is stored), and the owner is told plainly that nothing
 * about viewers is recorded: no view count, no last-viewed time, no per-person list (PLN-237).
 */
import React, { useState } from 'react'

export interface ShareFact {
  handle: string
  at: number
}

export interface ShareRowView {
  id: string
  visibility: 'link' | 'invite'
  scope: {
    mode: 'plan' | 'countdown'
    includeExamDate: boolean
    includeTargets: boolean
    allowCopy: boolean
  }
  createdAt: number
  revokedAt: number | null
  facts: { accepted: ShareFact[]; copies: number; empty: boolean }
}

export interface InviteRowView {
  id: string
  shareId: string
  recipientHandle: string
  state: string
}

export interface PlanSharesPanelProps {
  shares: ShareRowView[]
  invites: InviteRowView[]
  tokenOnce: { token: string; shareId: string } | null
  busy: boolean
  lang: 'en' | 'ar'
  onCreate: (input: {
    visibility: 'link' | 'invite'
    mode: 'plan' | 'countdown'
    includeExamDate: boolean
    includeTargets: boolean
    allowCopy: boolean
  }) => void
  onWithdraw: (shareId: string) => void
  onInvite: (shareId: string, handle: string) => void
  onCopyLink: (token: string) => void
  t: { t: (key: string, vars?: Record<string, string>) => string }
}

const date = (ms: number, lang: 'en' | 'ar') =>
  new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
  }).format(new Date(ms))

export function PlanSharesPanel({
  shares,
  invites,
  tokenOnce,
  busy,
  lang,
  onCreate,
  onWithdraw,
  onInvite,
  onCopyLink,
  t,
}: PlanSharesPanelProps) {
  const [visibility, setVisibility] = useState<'link' | 'invite'>('link')
  const [mode, setMode] = useState<'plan' | 'countdown'>('plan')
  const [includeExamDate, setExamDate] = useState(false)
  const [includeTargets, setTargets] = useState(false)
  const [allowCopy, setAllowCopy] = useState(false)
  const [handle, setHandle] = useState('')

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6">
      <header>
        <h1 className="text-2xl font-semibold">{t.t('planShare.title')}</h1>
        <p className="mt-1 text-sm opacity-70">{t.t('planShare.intro')}</p>
      </header>

      <section aria-labelledby="plan-share-create" className="space-y-3 rounded-xl border p-4">
        <h2 id="plan-share-create" className="font-medium">
          {t.t('planShare.create.title')}
        </h2>
        <fieldset className="space-y-2">
          <legend className="text-sm opacity-70">{t.t('planShare.create.who')}</legend>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="visibility"
              checked={visibility === 'link'}
              onChange={() => setVisibility('link')}
            />
            {t.t('planShare.create.link')}
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="visibility"
              checked={visibility === 'invite'}
              onChange={() => setVisibility('invite')}
            />
            {t.t('planShare.create.invite')}
          </label>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-sm opacity-70">{t.t('planShare.create.shows')}</legend>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="mode"
              checked={mode === 'plan'}
              onChange={() => setMode('plan')}
            />
            {t.t('planShare.create.mode.plan')}
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="mode"
              checked={mode === 'countdown'}
              onChange={() => setMode('countdown')}
            />
            {t.t('planShare.create.mode.countdown')}
          </label>
        </fieldset>

        <div className="space-y-2">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={includeExamDate}
              onChange={(e) => setExamDate(e.target.checked)}
            />
            {t.t('planShare.create.includeExam')}
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={includeTargets}
              disabled={mode === 'countdown'}
              onChange={(e) => setTargets(e.target.checked)}
            />
            {t.t('planShare.create.includeTargets')}
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={allowCopy}
              disabled={mode === 'countdown'}
              onChange={(e) => setAllowCopy(e.target.checked)}
            />
            {t.t('planShare.create.allowCopy')}
          </label>
        </div>

        <button
          type="button"
          className="rounded-lg border px-3 py-1.5 font-medium disabled:opacity-50"
          disabled={busy}
          onClick={() =>
            onCreate({
              visibility,
              mode,
              includeExamDate,
              includeTargets: mode === 'plan' && includeTargets,
              allowCopy: mode === 'plan' && allowCopy,
            })
          }
        >
          {t.t('planShare.create.submit')}
        </button>
      </section>

      {tokenOnce ? (
        <section className="min-w-0 space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/5 p-4">
          <h2 className="font-medium">{t.t('planShare.linkOnce.title')}</h2>
          <p className="text-sm opacity-80">{t.t('planShare.linkOnce.body')}</p>
          <code className="block max-w-full overflow-x-auto break-all rounded bg-black/5 p-2 text-xs">
            {`/shared/plan/${tokenOnce.token}`}
          </code>
          <button
            type="button"
            className="rounded-lg border px-3 py-1.5"
            onClick={() => onCopyLink(`/shared/plan/${tokenOnce.token}`)}
          >
            {t.t('planShare.linkOnce.copy')}
          </button>
        </section>
      ) : null}

      <section aria-labelledby="plan-share-list" className="space-y-3">
        <h2 id="plan-share-list" className="font-medium">
          {t.t('planShare.list.title')}
        </h2>
        {shares.length === 0 ? (
          <p className="text-sm opacity-70">{t.t('planShare.list.empty')}</p>
        ) : null}
        <ul className="space-y-3">
          {shares.map((share) => {
            const mine = invites.filter((i) => i.shareId === share.id)
            return (
              <li key={share.id} className="space-y-2 rounded-xl border p-4">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-medium">
                    {t.t(`planShare.mode.${share.scope.mode}`)}
                  </span>
                  <span className="text-xs opacity-70">
                    {t.t(`planShare.visibility.${share.visibility}`)}
                  </span>
                  <span className="text-xs opacity-60">{date(share.createdAt, lang)}</span>
                  <span
                    className={
                      share.revokedAt === null
                        ? 'text-xs text-emerald-600'
                        : 'text-xs opacity-60'
                    }
                  >
                    {share.revokedAt === null
                      ? t.t('planShare.list.active')
                      : t.t('planShare.list.withdrawn')}
                  </span>
                </div>
                <p className="text-xs opacity-60">{t.t('planShare.list.noViewers')}</p>
                {share.facts.accepted.length > 0 ? (
                  <p className="text-xs">
                    {t.t('planShare.list.accepted', {
                      handles: share.facts.accepted.map((a) => a.handle).join(', '),
                    })}
                  </p>
                ) : null}
                {mine.length > 0 ? (
                  <ul className="space-y-1 text-xs">
                    {mine.map((invite) => (
                      <li key={invite.id}>
                        {invite.recipientHandle} · {t.t(`planShare.invite.state.${invite.state}`)}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {share.revokedAt === null && share.visibility === 'invite' ? (
                  <form
                    className="flex flex-wrap items-center gap-2"
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (handle.trim() !== '') {
                        onInvite(share.id, handle.trim())
                        setHandle('')
                      }
                    }}
                  >
                    <label className="text-xs opacity-70" htmlFor={`handle-${share.id}`}>
                      {t.t('planShare.invite.handle')}
                    </label>
                    <input
                      id={`handle-${share.id}`}
                      className="rounded-lg border px-2 py-1 text-sm"
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      placeholder="@name"
                    />
                    <button type="submit" className="rounded-lg border px-3 py-1 text-sm" disabled={busy}>
                      {t.t('planShare.invite.submit')}
                    </button>
                  </form>
                ) : null}
                {share.revokedAt === null ? (
                  <button
                    type="button"
                    className="rounded-lg border px-3 py-1 text-sm"
                    disabled={busy}
                    onClick={() => onWithdraw(share.id)}
                  >
                    {t.t('planShare.list.withdraw')}
                  </button>
                ) : null}
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}
