'use client'
/**
 * Learner view of installed templates (VTB-450 + VTB-320): reads the installs on this device,
 * lets the learner pick one, and runs the page through TemplateActionHost so tap actions and the
 * once-per-address link confirmation work outside the builder.
 */
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { loadInstalls, type StoredInstall } from '@learning-hub/core/template-package'
import { Badge, Button, Callout, EmptyState, Panel } from '@/ui'
import { readDeviceStorage } from '@/lib/device-storage'
import { TemplateActionHost } from '@/components/template-runtime/TemplateActionHost'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../templates-lane-catalogs'

const INSTALLS_KEY = 'learning-hub.template-installs.v1'

export default function LearnPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [installs, setInstalls] = useState<StoredInstall[] | null>(null)
  const [unreadable, setUnreadable] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)

  useEffect(() => {
    const r = loadInstalls(readDeviceStorage(INSTALLS_KEY))
    setInstalls(r.installs)
    setUnreadable(r.unreadable)
    const wanted = new URLSearchParams(window.location.search).get('id')
    if (wanted && r.installs.some((i) => i.id === wanted)) setOpenId(wanted)
  }, [])

  const open = installs?.find((i) => i.id === openId) ?? null

  if (installs === null) {
    return (
      <div className="mx-auto max-w-3xl p-4" role="status" aria-label={t('template.learn.loading')}>
        <div className="h-24 animate-pulse rounded-2xl bg-neutral-50 dark:bg-(--hub-panel-2)" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold text-strong">{t('template.learn.title')}</h1>
        <Link
          href="/templates"
          className="rounded-xl px-3 py-1.5 text-sm text-secondary hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)"
        >
          {t('template.learn.back')}
        </Link>
      </div>
      {unreadable && <Callout tone="danger">{t('template.install.unreadable')}</Callout>}
      {installs.length === 0 ? (
        <EmptyState
          title={t('template.learn.empty.title')}
          action={
            <Link
              href="/templates"
              className="rounded-xl bg-(--ac-deep)/30 px-3 py-1.5 text-sm text-strong"
            >
              {t('template.learn.back')}
            </Link>
          }
        >
          {t('template.learn.empty.body')}
        </EmptyState>
      ) : open ? (
        <Panel
          title={open.install.doc.title}
          actions={
            <div className="flex items-center gap-2">
              <Badge tone="neutral">
                {t('template.install.version', { version: open.install.version })}
              </Badge>
              <Button variant="ghost" onClick={() => setOpenId(null)}>
                {t('template.learn.all')}
              </Button>
            </div>
          }
        >
          <TemplateActionHost doc={open.install.doc} width={720} t={t} />
        </Panel>
      ) : (
        <Panel title={t('template.learn.installed')}>
          <ul className="space-y-2">
            {installs.map((s) => (
              <li key={s.id} className="panel-inset flex items-center gap-3 p-3">
                <button
                  type="button"
                  className="min-w-0 flex-1 text-start"
                  onClick={() => setOpenId(s.id)}
                >
                  <span dir="auto" className="block truncate font-medium">
                    {s.install.doc.title}
                  </span>
                  <span className="block text-xs text-tertiary">
                    {t('template.install.version', { version: s.install.version })}
                  </span>
                </button>
                <Button variant="secondary" onClick={() => setOpenId(s.id)}>
                  {t('template.learn.open')}
                </Button>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  )
}
