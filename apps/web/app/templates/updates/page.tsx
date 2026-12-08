'use client'

/**
 * /templates/updates: the update flow for installed templates (spec 49, VTB-511, VTB-520, VTB-521,
 * VTB-530, VTB-540). Reads the installed copies and the drafts' releases from this device, shows
 * what is waiting, applies with a snapshot first, and lists the creator controls beside it.
 */
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  loadInstalls,
  serializeInstalls,
  type StoredInstall,
} from '@learning-hub/core/template-package'
import {
  loadDrafts,
  type StoredDraft,
  type StoredRelease,
} from '@learning-hub/core/template-editor'
import { useStoredSetting } from '@/lib/settings-store'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { useAppTranslator } from '@/lib/use-app-translator'
import { TemplateUpdatesSection } from '@/components/template-updates/TemplateUpdatesSection'
import { ReleaseControls } from '@/components/template-updates/ReleaseControls'
import { readTemplateChannelId } from '@/lib/template-publish'
import '@/components/template-updates/template-updates-lane-catalogs'

const INSTALLS_KEY = 'learning-hub.template-installs.v1'
const DRAFTS_KEY = 'learning-hub.template-drafts.v1'

export default function TemplateUpdatesPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [installs, setInstalls] = useState<StoredInstall[] | null>(null)
  const [drafts, setDrafts] = useState<StoredDraft[]>([])
  const [creatorFor, setCreatorFor] = useState<string | null>(null)

  useEffect(() => {
    const i = loadInstalls(readDeviceStorage(INSTALLS_KEY))
    setInstalls(i.installs)
    const d = loadDrafts(readDeviceStorage(DRAFTS_KEY))
    setDrafts(d.drafts)
    setCreatorFor(d.drafts[0]?.id ?? null)
  }, [])

  const releases: Record<string, StoredRelease[]> = {}
  for (const d of drafts) releases[d.id] = d.releases ?? []

  if (installs === null) {
    return (
      <div
        className="mx-auto max-w-3xl p-4"
        role="status"
        aria-label={t('template.updates.loading')}
      >
        <div className="h-24 animate-pulse rounded-2xl bg-neutral-50 dark:bg-(--hub-panel-2)" />
      </div>
    )
  }

  const draft = drafts.find((d) => d.id === creatorFor) ?? null

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-semibold">{t('template.updates.title')}</h1>
        <Link
          href="/templates"
          className="rounded-xl px-2 py-1 text-xs text-secondary hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)"
        >
          {t('template.updates.back')}
        </Link>
      </div>
      <TemplateUpdatesSection
        installs={installs}
        releases={releases}
        onChange={(next) => {
          writeDeviceStorage(INSTALLS_KEY, serializeInstalls(next))
          setInstalls(next)
        }}
        t={t}
      />
      {draft ? (
        <>
          <ReleaseControls
            templateId={draft.id}
            channelId={readTemplateChannelId(draft.id)}
            versions={(draft.releases ?? []).map((r) => r.version)}
            t={t}
          />
        </>
      ) : null}
    </div>
  )
}
