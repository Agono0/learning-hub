'use client'

/**
 * Version history of one form (FFM-008): newest first, compare a version
 * with the form as it is now, restore with an explicit confirm. A restore
 * writes a NEW version (the ones in between stay) and reports fields whose
 * property is gone, which move the form to broken until fixed.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { diffVersions, type FormField, type VersionDefinition } from '@learning-hub/core/forms'
import { apiGet, apiSend } from '@/lib/transport'
import { describeDiff } from '@/lib/form-owner'
import { Button, Callout } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { useAppTranslator } from '@/lib/use-app-translator'
import './forms-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

interface VersionRow {
  id: string
  createdAt: string
  publishedBy: string
  definition: Record<string, unknown>
}

export function FormVersions({
  formId,
  ownerId,
  changed,
}: {
  formId: string
  ownerId: string
  /** Called after a restore so the parent reloads the form state. */
  changed: () => void
}) {
  const [versions, setVersions] = useState<VersionRow[]>([])
  const [current, setCurrent] = useState<FormField[]>([])
  const [compare, setCompare] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<string | null>(null)
  const [result, setResult] = useState<{ broken: string[]; state: string } | null>(null)
  // A read that failed and a save that failed are two different sentences: the first names what
  // did not load and offers the retry, the second says the change did not save.
  const [loadError, setLoadError] = useState<unknown>(null)
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const { t, dir } = useAppTranslator()

  const load = useCallback(async () => {
    try {
      const [v, f] = await Promise.all([
        apiGet<{ versions: VersionRow[] }>(`/api/forms/${formId}/versions`),
        apiGet<{ fields: FormField[] }>(`/api/forms/${formId}`),
      ])
      setVersions(v.versions)
      setCurrent(f.fields)
      setLoadError(null)
    } catch (e) {
      setLoadError(e)
    }
  }, [formId])
  useEffect(() => {
    void load()
  }, [load])

  const labels = useMemo(() => {
    const map = new Map<string, string>()
    for (const v of versions)
      for (const f of ((v.definition as unknown as VersionDefinition).fields ?? []) as FormField[])
        if (!map.has(f.id)) map.set(f.id, f.label)
    for (const f of current) map.set(f.id, f.label)
    return (id: string) => map.get(id) ?? id
  }, [versions, current])

  const selected = versions.find((v) => v.id === compare)
  const lines = selected
    ? describeDiff(
        diffVersions(selected.definition as unknown as VersionDefinition, { fields: current }),
        labels,
      )
    : []

  async function restore(versionId: string) {
    setBusy(true)
    setActionError('')
    try {
      const r = await apiSend<{ brokenFieldIds: string[]; state: string }>(
        `/api/forms/${formId}/versions/${versionId}/restore`,
        'POST',
        { actorId: ownerId },
      )
      setResult({ broken: r.brokenFieldIds, state: r.state })
      setConfirm(null)
      setCompare(null)
      await load()
      changed()
    } catch (e) {
      setActionError(writeFailureText(e, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="fv-title" dir={dir} className="space-y-3">
      <h2 id="fv-title" className="text-lg font-semibold">
        {t('l7.forms.versions.title')}
      </h2>
      {loadError ? (
        <LoadFailure error={loadError} what="failure.what.this" onRetry={() => void load()} />
      ) : null}
      {actionError ? <Callout tone="danger">{actionError}</Callout> : null}
      {result ? (
        <Callout tone={result.broken.length ? 'warning' : 'success'}>
          {result.broken.length
            ? t('l7.forms.versions.restored.broken', {
                count: result.broken.length,
                fields: result.broken.map(labels).join(', '),
                state: result.state,
              })
            : t('l7.forms.versions.restored')}
        </Callout>
      ) : null}
      {versions.length === 0 ? <p>{t('l7.forms.versions.empty')}</p> : null}
      <ol className="space-y-2">
        {versions.map((v, i) => {
          const fieldCount = ((v.definition as unknown as VersionDefinition).fields ?? []).length
          return (
            <li key={v.id} className="panel space-y-2">
              <p>
                <strong>
                  {i === 0
                    ? t('l7.forms.versions.latest')
                    : t('l7.forms.versions.number', { n: String(versions.length - i) })}
                </strong>{' '}
                <time dateTime={v.createdAt}>
                  {formatMoment(new Date(v.createdAt), currentAppLocale(), 'date-time') ?? ''}
                </time>
                ,{' '}
                {t(
                  fieldCount === 1
                    ? 'l7.forms.versions.fields.one'
                    : 'l7.forms.versions.fields.other',
                  { count: fieldCount },
                )}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  aria-pressed={compare === v.id}
                  onClick={() => setCompare(compare === v.id ? null : v.id)}
                >
                  {compare === v.id ? t('l7.forms.versions.hide') : t('l7.forms.versions.compare')}
                </Button>
                {confirm === v.id ? (
                  <>
                    {/* Restoring is the safe direction: a red confirm here would teach people to
                        fear it. The destructive control in this row is the version it replaces. */}
                    <Button variant="primary" loading={busy} onClick={() => restore(v.id)}>
                      {t('l7.forms.versions.confirm')}
                    </Button>
                    <Button variant="ghost" onClick={() => setConfirm(null)}>
                      {t('l7.forms.versions.cancel')}
                    </Button>
                  </>
                ) : (
                  <Button variant="secondary" onClick={() => setConfirm(v.id)}>
                    {t('l7.forms.versions.restore')}
                  </Button>
                )}
              </div>
              {confirm === v.id ? (
                <p className="text-sm">{t('l7.forms.versions.restore.note')}</p>
              ) : null}
              {compare === v.id ? (
                lines.length === 0 ? (
                  <p>{t('l7.forms.versions.same')}</p>
                ) : (
                  <ul className="list-inside list-disc" aria-label={t('l7.forms.versions.changes')}>
                    {lines.map((l) => (
                      <li key={l} dir="auto">
                        {l}
                      </li>
                    ))}
                  </ul>
                )
              ) : null}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
