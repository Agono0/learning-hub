'use client'

/**
 * Export everything you have (spec LMS-203, LMS-204). The format and what the file leaves out are
 * stated on screen before anything runs. The export is a copy: your account keeps every record.
 * Nothing on this panel takes a person's id, the file is always your own.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface ExportInfo {
  format: string
  copyNote: string
  excludes: { what: string; why: string }[]
}
export interface ExportDone {
  fileName: string
  markdown: string
  counts: { courses: number; submissions: number; certificates: number; expiredCourses: number }
}

export function ExportInfoBody({ info, t }: { info: ExportInfo; t: Translator }) {
  return (
    <div className="space-y-2 text-sm">
      <p data-testid="export-format">
        {t.t('l9.exp.format')} {info.format}
      </p>
      <p data-testid="export-copy">{info.copyNote}</p>
      <h3 className="text-sm font-semibold">{t.t('l9.exp.leaves')}</h3>
      <ul className="list-disc space-y-1 ps-5 text-xs text-faint" data-testid="export-excludes">
        {info.excludes.map((e) => (
          <li key={e.what}>
            {e.what}: {e.why}
          </li>
        ))}
      </ul>
      <p className="text-xs text-faint" data-testid="export-same-limits">
        {t.t('l9.exp.sameLimits')}
      </p>
    </div>
  )
}

export function LearnerExportPanel({ locale }: { locale?: string }) {
  const t = useAppTranslator(locale)
  const [info, setInfo] = useState<ExportInfo | null>(null)
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<ExportDone | null>(null)
  const [failed, setFailed] = useState(false)

  const refresh = useCallback(async () => {
    try {
      setInfo(await apiGet<ExportInfo>('/api/curriculum/learner-export'))
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [])
  useEffect(() => {
    void refresh()
  }, [refresh])

  const run = async () => {
    setBusy(true)
    setFailed(false)
    try {
      setDone(await apiSend<ExportDone>('/api/curriculum/learner-export', 'POST', {}))
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  const download = () => {
    if (!done) return
    const url = URL.createObjectURL(new Blob([done.markdown], { type: 'text/markdown' }))
    const a = document.createElement('a')
    a.href = url
    a.download = done.fileName
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Panel className="space-y-3 rounded-3xl" dir={t.dir} data-testid="learner-export">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.exp.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.exp.intro')}</p>
      </div>
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.exp.loading')}
        </p>
      ) : load === 'error' || !info ? (
        <div className="flex flex-wrap items-center gap-2">
          <p role="alert" className="text-sm text-faint">
            {t.t('l9.exp.error')}
          </p>
          <Button variant="ghost" className="text-xs" onClick={() => void refresh()}>
            {t.t('l9.exp.retry')}
          </Button>
        </div>
      ) : (
        <>
          <ExportInfoBody info={info} t={t} />
          <div className="flex flex-wrap gap-2">
            {/* Once the file is ready the download is the main action; running again stays a quiet ghost. */}
            <Button
              type="button"
              variant={done ? 'ghost' : 'primary'}
              disabled={busy}
              onClick={() => void run()}
            >
              {busy ? t.t('l9.exp.working') : t.t('l9.exp.run')}
            </Button>
            {done ? (
              <Button type="button" onClick={download}>
                {t.t('l9.exp.download')}
              </Button>
            ) : null}
          </div>
          {failed ? (
            <p role="alert" className="text-sm text-faint">
              {t.t('l9.exp.failed')}
            </p>
          ) : null}
          {done ? (
            <p role="status" className="text-sm" data-testid="export-ready">
              {t.t('l9.exp.ready', {
                courses: done.counts.courses,
                submissions: done.counts.submissions,
                certificates: done.counts.certificates,
              })}
            </p>
          ) : null}
        </>
      )}
    </Panel>
  )
}
