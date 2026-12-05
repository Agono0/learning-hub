'use client'

/**
 * The course change log (spec 21 LMS-167).
 *
 * One line per authoring change, grouped by version so a reader can see what a publish contained,
 * newest first, with the owner's CSV export beside it. Rows are append-only, so the panel never
 * offers an edit: a correction is a new row. `dir={t.dir}` mirrors it in Arabic, and the actor and
 * timestamp stay left-to-right because they are identifiers.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Panel } from '@/ui'
import { apiGet } from '@/lib/transport'
import { useInDisclosure } from '@/components/MountOnOpen'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

export interface AuthoringLogRowView {
  id: number
  courseId: number
  version: string | null
  actorId: string
  action: string
  targetKind: string | null
  targetId: string | null
  at: string
  line: { key: string; params: Record<string, string> }
}

export interface AuthoringLogGroupView {
  version: string | null
  rows: AuthoringLogRowView[]
}

export function AuthoringLogPanel({
  courseId,
  groups,
  t,
}: {
  courseId: number
  groups: AuthoringLogGroupView[]
  t: Translator
}) {
  const inDisclosure = useInDisclosure()
  return (
    <Panel
      dir={t.dir}
      title={inDisclosure ? undefined : t.t('l9.log.title')}
      data-testid="authoring-log"
    >
      {groups.length === 0 ? (
        <p className="text-sm text-faint" data-testid="authoring-log-empty">
          {t.t('l9.log.empty')}
        </p>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <section key={group.version ?? 'none'} data-testid="authoring-log-group">
              <h3 className="text-xs font-medium text-faint">
                {group.version
                  ? t.t('l9.log.version', { version: group.version })
                  : t.t('l9.log.version.none')}
              </h3>
              <ul className="mt-2 space-y-1">
                {group.rows.map((row) => (
                  <li
                    key={row.id}
                    data-testid="authoring-log-row"
                    className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm"
                  >
                    <span>{t.t(row.line.key, row.line.params)}</span>
                    <span dir="ltr" className="text-xs text-faint">
                      {row.actorId} · {row.at}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      <a
        className="mt-3 inline-block text-sm underline"
        href={`/api/curriculum/courses/${courseId}/log?format=csv`}
        data-testid="authoring-log-export"
      >
        {t.t('l9.log.export')}
      </a>
    </Panel>
  )
}

/** Loads the log for one course. A refusal is a plain line, never an empty log pretending to be real. */
export function AuthoringLogSection({ courseId }: { courseId: number }) {
  const t = useAppTranslator('en')
  const [groups, setGroups] = useState<AuthoringLogGroupView[] | null>(null)
  const [error, setError] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await apiGet<{ groups: AuthoringLogGroupView[] }>(
        `/api/curriculum/courses/${courseId}/log`,
      )
      setGroups(res.groups)
    } catch {
      setError(true)
    }
  }, [courseId])

  useEffect(() => {
    void load()
  }, [load])

  if (error) {
    return (
      <p role="alert" className="text-sm text-faint" dir={t.dir} data-testid="authoring-log-error">
        {t.t('l9.log.error')}
      </p>
    )
  }
  if (!groups) return null
  return <AuthoringLogPanel courseId={courseId} groups={groups} t={t} />
}
