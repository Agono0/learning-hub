'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import { writeFailureNotice } from '@/lib/write-failure'
import type { Translate } from './SuggestionPanel'

const FALLBACK: Record<string, string> = {
  's6aj.external.title': 'External links',
  's6aj.external.empty': 'This page links nowhere outside the workspace.',
  's6aj.external.failed': 'The external links could not be read.',
  's6aj.external.check': 'Check now',
  's6aj.external.checking': 'Checking…',
  's6aj.external.due': 'Due for a check',
  's6aj.external.never': 'Never checked',
  's6aj.external.crossHost': 'Moves to another site',
  'external.state.ok': 'Reachable',
  'external.state.redirect': 'Moved',
  'external.state.not-found': 'Not found',
  'external.state.error': 'Cannot be reached',
  'external.state.timeout': 'Took too long',
  'external.state.blocked': 'Blocked by the site',
}
const t0: Translate = (key) => FALLBACK[key] ?? key

export interface ExternalLinkView {
  url: string
  display: string
  allowed: boolean
  refusal: 'scheme' | 'private' | 'loopback' | 'malformed' | null
  state: string | null
  stateLabelKey: string | null
  badge: boolean
  crossHostRedirect: boolean
  checkedAt: number | null
  due: boolean
}

/** The page's external links as they render: badge only on the states a reader needs. */
export function ExternalLinksView({
  links,
  checking,
  onCheck,
  t = t0,
}: {
  links: ExternalLinkView[]
  checking: boolean
  onCheck?: () => void
  t?: Translate
}) {
  return (
    <section
      data-testid="external-links-panel"
      aria-label={t('s6aj.external.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('s6aj.external.title')}
      </h2>
      {links.length === 0 ? (
        <p className="mt-2 text-xs opacity-70">{t('s6aj.external.empty')}</p>
      ) : (
        <>
          <ul className="mt-2 space-y-1 text-xs">
            {links.map((link) => (
              <li key={link.url}>
                <span dir="ltr" className="break-all">
                  {link.display}
                </span>
                {!link.allowed && (
                  <span className="ms-2 opacity-70">
                    {t(`s6aj.external.refused.${link.refusal ?? 'malformed'}`)}
                  </span>
                )}
                {link.state !== null && (
                  <span
                    data-testid={`external-badge-${link.state.replace(/ /g, '-')}`}
                    className={
                      link.badge
                        ? 'ms-2 rounded bg-amber-100 px-1.5 py-0.5 text-status-warning-text dark:bg-amber-900/40 dark:text-amber-100'
                        : 'ms-2 opacity-60'
                    }
                  >
                    {t(link.stateLabelKey ?? '')}
                  </span>
                )}
                {link.crossHostRedirect && (
                  <span className="ms-2 rounded bg-danger-soft px-1.5 py-0.5 text-danger-text">
                    {t('s6aj.external.crossHost')}
                  </span>
                )}
                {link.allowed && link.checkedAt === null && (
                  <span className="ms-2 opacity-60">{t('s6aj.external.never')}</span>
                )}
              </li>
            ))}
          </ul>
          {onCheck && (
            <button
              type="button"
              className="mt-3 rounded-lg border border-neutral-300 px-2.5 py-1 text-xs hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-600 dark:hover:bg-neutral-800"
              disabled={checking}
              onClick={onCheck}
            >
              {checking ? t('s6aj.external.checking') : t('s6aj.external.check')}
            </button>
          )}
        </>
      )}
    </section>
  )
}

/** The panel as the app mounts it: the page's links, then checks on demand. */
export function ExternalLinksPanel({
  workspaceId,
  pageId,
  t = t0,
}: {
  workspaceId: string
  pageId: string
  t?: Translate
}) {
  const [links, setLinks] = useState<ExternalLinkView[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [checking, setChecking] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const load = useCallback(() => {
    apiGet<{ links: ExternalLinkView[] }>(`/api/pages/${pageId}/external-links`, { workspaceId })
      .then((res) => setLinks(res.links))
      .catch(() => setFailed(true))
  }, [pageId, workspaceId])
  useEffect(() => {
    setLinks(null)
    setFailed(false)
    load()
  }, [load])
  const check = useCallback(() => {
    setChecking(true)
    setNotice(null)
    apiSend(`/api/pages/${pageId}/external-links?workspaceId=${workspaceId}`, 'POST', {})
      // The add used to fail in silence: the list reloaded unchanged and nothing said the link was
      // not saved (#2854). The words come from the failure taxonomy, not from a new sentence.
      .catch((err: unknown) =>
        setNotice(writeFailureNotice(err, { what: 'failure.what.thatLink' }).title),
      )
      .finally(() => {
        setChecking(false)
        load()
      })
  }, [pageId, workspaceId, load])
  if (failed)
    return (
      <p role="alert" data-testid="external-links-failed" className="mt-4 text-xs text-danger-text">
        {t('s6aj.external.failed')}
      </p>
    )
  if (!links) return null
  return (
    <>
      {notice ? (
        <p
          role="alert"
          data-testid="external-links-notice"
          className="mt-4 text-xs text-danger-text"
        >
          {notice}
        </p>
      ) : null}
      <ExternalLinksView links={links} checking={checking} onCheck={check} t={t} />
    </>
  )
}
