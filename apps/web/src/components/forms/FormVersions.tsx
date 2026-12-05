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
import { writeFailureText } from '@/lib/write-failure'
import { loadFailureText } from '@/lib/load-failure'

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
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const [v, f] = await Promise.all([
        apiGet<{ versions: VersionRow[] }>(`/api/forms/${formId}/versions`),
        apiGet<{ fields: FormField[] }>(`/api/forms/${formId}`),
      ])
      setVersions(v.versions)
      setCurrent(f.fields)
      setError('')
    } catch (e) {
      setError(loadFailureText(e, 'this'))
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
    setError('')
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
      setError(writeFailureText(e, 'that change'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="fv-title" className="space-y-3">
      <h2 id="fv-title" className="text-lg font-semibold">
        Version history
      </h2>
      {error ? <Callout tone="danger">{error}</Callout> : null}
      {result ? (
        <Callout tone={result.broken.length ? 'warning' : 'success'}>
          {result.broken.length
            ? `Restored. ${result.broken.length} field(s) point at a property that changed or was removed (${result.broken
                .map(labels)
                .join(', ')}). The form is ${result.state} until you fix them.`
            : 'Restored as a new version. Older responses still read correctly.'}
        </Callout>
      ) : null}
      {versions.length === 0 ? (
        <p>No versions yet. A version is saved each time you publish.</p>
      ) : null}
      <ol className="space-y-2">
        {versions.map((v, i) => {
          const fieldCount = ((v.definition as unknown as VersionDefinition).fields ?? []).length
          return (
            <li key={v.id} className="panel space-y-2">
              <p>
                <strong>{i === 0 ? 'Latest' : `Version ${versions.length - i}`}</strong>{' '}
                <time dateTime={v.createdAt}>
                  {formatMoment(new Date(v.createdAt), currentAppLocale(), 'date-time') ?? ''}
                </time>
                , {fieldCount} {fieldCount === 1 ? 'field' : 'fields'}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  aria-pressed={compare === v.id}
                  onClick={() => setCompare(compare === v.id ? null : v.id)}
                >
                  {compare === v.id ? 'Hide changes' : 'Compare with current'}
                </Button>
                {confirm === v.id ? (
                  <>
                    {/* Restoring is the safe direction: a red confirm here would teach people to
                        fear it. The destructive control in this row is the version it replaces. */}
                    <Button variant="primary" loading={busy} onClick={() => restore(v.id)}>
                      Confirm restore
                    </Button>
                    <Button variant="ghost" onClick={() => setConfirm(null)}>
                      Cancel
                    </Button>
                  </>
                ) : (
                  <Button variant="secondary" onClick={() => setConfirm(v.id)}>
                    Restore this version
                  </Button>
                )}
              </div>
              {confirm === v.id ? (
                <p className="text-sm">
                  This saves the fields of this version as a new version. Versions in between are
                  kept and no response is changed.
                </p>
              ) : null}
              {compare === v.id ? (
                lines.length === 0 ? (
                  <p>This version matches the form as it is now.</p>
                ) : (
                  <ul
                    className="list-inside list-disc"
                    aria-label="Changes since this version"
                    lang="en"
                  >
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
