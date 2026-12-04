'use client'

/**
 * The teaching line and the roster behind it (LMS-205, LMS-056). A learner reads who teaches the
 * course now; a departed teacher is never listed as current, and a course with no teacher left says
 * so plainly and states that new enrolments are paused while their own record stays.
 *
 * Course staff add and remove teachers here, always as the signed-in account: the panel never sends
 * an actor, and the server refuses a caller without the course staff capability. Removing a teacher
 * deletes nothing, and the words say so before the click.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { teachingRoleKey, type TeachingLine, type TeachingRole } from '@learning-hub/core/courses'
import { Badge, Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'

export interface TeachingResponse {
  ok: boolean
  line: TeachingLine
  audit: {
    id: number
    teacherId: string
    action: 'added' | 'removed'
    role: TeachingRole
    at: number
    actorId: string
  }[]
  canManage: boolean
}

/** The sentence a learner reads first, from the line the server reported. */
export function teachingHeadlineKey(line: TeachingLine): string {
  if (!line.recorded) return 'l9.teach.none'
  if (line.unstaffed) return 'l9.teach.unstaffed'
  return 'l9.teach.line'
}

/** The plain reason a course with no teacher takes no new learner. */
export function unstaffedNoteKey(line: TeachingLine): string | null {
  return line.unstaffed ? 'l9.teach.paused' : null
}

/** A teacher's row: their name and their role in words, never as an icon (LMS-205, RTL). */
export function TeachingMemberRow({
  name,
  role,
  t,
  departed,
}: {
  name: string
  role: TeachingRole
  t: Translator
  departed?: boolean
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <span className="min-w-0 truncate">{name}</span>
      <span className="flex items-center gap-2 text-xs text-faint">
        <span>{t.t(teachingRoleKey(role))}</span>
        {departed ? <Badge>{t.t('l9.teach.departed')}</Badge> : null}
      </span>
    </li>
  )
}

/** The learner's view of the teaching line, with no controls. */
export function TeachingLineView({ line, t }: { line: TeachingLine; t: Translator }) {
  const note = unstaffedNoteKey(line)
  return (
    <div className="space-y-2" data-testid="teaching-line">
      <p className="text-sm">{t.t(teachingHeadlineKey(line))}</p>
      {line.current.length > 0 ? (
        <ul className="space-y-1">
          {line.current.map((member) => (
            <TeachingMemberRow key={member.teacherId} name={member.name} role={member.role} t={t} />
          ))}
        </ul>
      ) : null}
      {line.departed.length > 0 ? (
        <div className="space-y-1">
          <p className="text-xs text-faint">{t.t('l9.teach.left')}</p>
          <ul className="space-y-1">
            {line.departed.map((member) => (
              <TeachingMemberRow
                key={member.teacherId}
                name={member.name}
                role={member.role}
                t={t}
                departed
              />
            ))}
          </ul>
        </div>
      ) : null}
      {note ? <p className="text-xs text-faint">{t.t(note)}</p> : null}
    </div>
  )
}

/** One refusal, in words. The server names the rule; the panel words it. */
export function teachingErrorKey(code: unknown): string {
  if (code === 'cannot_remove_owner') return 'l9.teach.err.owner'
  if (code === 'already_teaching') return 'l9.teach.err.already'
  if (code === 'not_teaching') return 'l9.teach.err.notTeaching'
  if (code === 'unknown_course') return 'l9.teach.err.unknown'
  return 'l9.teach.err.generic'
}

export function CourseTeachingLine({
  courseId,
  locale = 'en',
}: {
  courseId: number | null
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [data, setData] = useState<TeachingResponse | null>(null)
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [teacherId, setTeacherId] = useState('')
  const [teacherName, setTeacherName] = useState('')
  const [role, setRole] = useState<TeachingRole>('co_teacher')

  const refresh = useCallback(async () => {
    if (courseId === null) return
    try {
      setData(await apiGet<TeachingResponse>(`/api/curriculum/teaching?courseId=${courseId}`))
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [courseId])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  if (courseId === null) return null

  const post = async (payload: Record<string, unknown>, done: string) => {
    setBusy(true)
    try {
      await apiSend('/api/curriculum/teaching', 'POST', payload)
      setNote(t.t(done))
      setTeacherId('')
      setTeacherName('')
      await refresh()
    } catch (err) {
      setNote(t.t(teachingErrorKey((err as { detail?: { code?: string } })?.detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel
      title={t.t('l9.teach.title')}
      actions={
        data?.line.unstaffed ? <Badge tone="warning">{t.t('l9.teach.badge')}</Badge> : undefined
      }
    >
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.teach.loading')}
        </p>
      ) : load === 'error' || !data ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.teach.error')}
        </p>
      ) : (
        <div className="space-y-3">
          <TeachingLineView line={data.line} t={t} />
          {data.canManage ? (
            <form
              className="flex flex-wrap items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (!teacherId.trim() || !teacherName.trim()) return
                void post(
                  {
                    action: 'add',
                    courseId,
                    teacherId: teacherId.trim(),
                    teacherName: teacherName.trim(),
                    role,
                  },
                  'l9.teach.added',
                )
              }}
            >
              <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                {t.t('l9.teach.account')}
                <input
                  value={teacherId}
                  onChange={(e) => setTeacherId(e.target.value)}
                  className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.04] dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur [@media(pointer:coarse)]:min-h-11"
                />
              </label>
              <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                {t.t('l9.teach.name')}
                <input
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                  className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.04] dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur [@media(pointer:coarse)]:min-h-11"
                />
              </label>
              <label className="space-y-1 text-xs text-faint">
                {t.t('l9.teach.role')}
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as TeachingRole)}
                  className="rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.04] dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur [@media(pointer:coarse)]:min-h-11"
                >
                  <option value="owner">{t.t('l9.teach.role.owner')}</option>
                  <option value="co_teacher">{t.t('l9.teach.role.coTeacher')}</option>
                  <option value="assistant">{t.t('l9.teach.role.assistant')}</option>
                </select>
              </label>
              <Button type="submit" disabled={busy}>
                {t.t('l9.teach.add')}
              </Button>
            </form>
          ) : null}
          {data.canManage && data.line.current.length > 0 ? (
            <div className="space-y-1">
              <p className="text-xs text-faint">{t.t('l9.teach.removeNote')}</p>
              <div className="flex flex-wrap gap-2">
                {data.line.current.map((member) => (
                  <Button
                    key={member.teacherId}
                    type="button"
                    variant="ghost"
                    disabled={busy}
                    onClick={() =>
                      void post(
                        { action: 'remove', courseId, teacherId: member.teacherId },
                        'l9.teach.removed',
                      )
                    }
                  >
                    {t.t('l9.teach.remove')} · {member.name}
                  </Button>
                ))}
              </div>
            </div>
          ) : null}
          {note ? (
            <p role="status" className="text-xs text-faint">
              {note}
            </p>
          ) : null}
        </div>
      )}
    </Panel>
  )
}
