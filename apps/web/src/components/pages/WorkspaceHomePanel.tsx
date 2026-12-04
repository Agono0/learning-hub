'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { apiGet } from '@/lib/transport'
import type { HomeSection, HomeSectionKind } from '@learning-hub/core/pages/home'
import type { Translate } from './SuggestionPanel'
import './pages-lane-catalogs'

const FALLBACK: Record<string, string> = {
  'home.title': 'Workspace home',
  'home.section.continue': 'Continue',
  'home.section.today': 'Today',
  'home.section.favorites': 'Favorites',
  'home.section.recent': 'Recent',
  'home.section.catch-up': 'Catch up',
  'home.section.reviews-due': 'Reviews due',
  'home.section.reminders': 'Reminders',
  'home.start': 'This workspace is empty. Start with a page.',
  'home.failed': 'The home could not be read.',
}

const t0: Translate = (key) => FALLBACK[key] ?? key

export interface WorkspaceHomePayload {
  workspaceId: string
  todayKey: string
  sections: HomeSection[]
  empty: boolean
}

/** The home as it renders: sections in the core order, empty ones already dropped. */
export function WorkspaceHomeView({
  home,
  onOpen,
  t = t0,
}: {
  home: WorkspaceHomePayload
  onOpen?: (pageId: string) => void
  t?: Translate
}) {
  return (
    <section
      data-testid="workspace-home-panel"
      aria-label={t('home.title')}
      className="mt-6 rounded-2xl border border-neutral-200/70 bg-white/60 p-4 backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/50"
    >
      <h2 className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t('home.title')}
      </h2>
      {home.empty && <p className="mt-2 text-xs opacity-70">{t('home.start')}</p>}
      {home.sections.map((section) => (
        <div key={section.kind} className="mt-3">
          <h3 className="text-xs uppercase tracking-wide opacity-60">
            {t(`home.section.${section.kind as HomeSectionKind}`)}
          </h3>
          {section.pages.length === 0 ? (
            <p className="mt-1 text-xs opacity-60">{section.note}</p>
          ) : (
            <ul className="mt-1 space-y-1 text-xs">
              {section.pages.map((page) => (
                <li key={page.id}>
                  <button
                    type="button"
                    className="min-h-9 text-start underline"
                    onClick={() => onOpen?.(page.id)}
                  >
                    {page.title || t('home.title')}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </section>
  )
}

/** The panel as the app mounts it: one read of the home route. */
export function WorkspaceHomePanel({
  workspaceId = '',
  onOpen,
  t,
}: {
  workspaceId?: string
  onOpen?: (pageId: string) => void
  t?: Translate
}) {
  const translate = t ?? t0
  const [home, setHome] = useState<WorkspaceHomePayload | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    if (!workspaceId) return
    try {
      setHome(await apiGet<WorkspaceHomePayload>('/api/home', { workspaceId }))
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  if (failed)
    return (
      <p role="alert" className="mt-4 text-xs text-rose-600 dark:text-rose-400">
        {translate('home.failed')}
      </p>
    )
  if (home === null) return null
  return <WorkspaceHomeView home={home} onOpen={onOpen} t={translate} />
}
