'use client'

/**
 * DeadlinesCard: the learner's own deadlines and where each stands now (spec 19.9 PLN-180). A deadline is hard
 * (fixed, never proposed for moving) or a soft target. One with no time ends at the end of its day in the
 * learner's zone and the card says so. Standing is counted by POST /api/planner/deadlines in that zone, not in
 * UTC. The list is kept on this device; the planner never creates a deadline of its own.
 */
import React, { useEffect, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Flag } from 'lucide-react'
import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useCalendarPrefs } from '@/lib/use-calendar-prefs'
import { Button, SelectField, TextField } from '@/ui'
import { reportWriteFailure } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'
import './planner-lane-catalogs'

interface Deadline {
  id: string
  label: string
  day: string
  time: string | null
  kind: 'hard' | 'soft'
}

interface Checked extends Deadline {
  standing: 'upcoming' | 'today' | 'missed'
}

interface Response {
  deadlines: Checked[]
  bindingId: string | null
}

const KEY = 'lh.planner.deadlines.v1'

function read(): Deadline[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? (v as Deadline[]).slice(0, 200) : []
  } catch {
    return []
  }
}

export function DeadlinesCard() {
  const locale = useStoredSetting<string>('language.locale')
  // The zone comes from the resolver, which is the one reader of the calendar keys, so this card
  // and every other surface agree on the same zone (and on the locale that decides it).
  const { zone: zoneSetting } = useCalendarPrefs()
  const { t, dir } = useAppTranslator(locale)
  const [list, setList] = useState<Deadline[] | null>(null)
  const [label, setLabel] = useState('')
  const [day, setDay] = useState('')
  const [time, setTime] = useState('')
  const [kind, setKind] = useState<'hard' | 'soft'>('soft')
  const [zone, setZone] = useState<string | null>(null)

  useEffect(() => setList(read()), [])
  useEffect(() => {
    setZone(
      zoneSetting && zoneSetting.length > 0
        ? zoneSetting
        : Intl.DateTimeFormat().resolvedOptions().timeZone,
    )
  }, [zoneSetting])

  const check = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.deadline'),
    mutationFn: (d: Deadline[]) =>
      apiSend<Response>('/api/planner/deadlines', 'POST', { zone, deadlines: d }),
  })
  const { mutate } = check
  useEffect(() => {
    if (list && zone && list.length > 0) mutate(list)
  }, [list, zone, mutate])

  const save = (next: Deadline[]) => {
    setList(next)
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      // The list still works for this visit.
    }
  }

  const add = () => {
    if (!label.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return
    const id = `d-${Date.now().toString(36)}`
    save([
      ...(list ?? []),
      { id, label: label.trim().slice(0, 120), day, time: time || null, kind },
    ])
    setLabel('')
    setDay('')
    setTime('')
  }

  // The button says what it needs before it can add anything. It used to stay enabled and return
  // silently, so a press with no name or no date changed nothing and explained nothing (#2949).
  const ready = Boolean(label.trim()) && /^\d{4}-\d{2}-\d{2}$/.test(day)

  const standing = new Map((check.data?.deadlines ?? []).map((d) => [d.id, d.standing]))
  return (
    <section
      dir={dir}
      aria-label={t('pln.deadlines.title')}
      className="mb-4 rounded-2xl border border-black/10 bg-white/60 p-4 backdrop-blur dark:border-white/10 dark:bg-white/5"
    >
      <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-strong">
        <Flag className="h-4 w-4 text-indigo-500" aria-hidden />
        {t('pln.deadlines.title')}
      </h2>
      {list && list.length === 0 && (
        <p className="mb-3 text-sm text-secondary">{t('pln.deadlines.empty')}</p>
      )}
      {check.isPending && (
        <p role="status" className="mb-2 text-sm text-tertiary">
          {t('pln.deadlines.loading')}
        </p>
      )}
      {check.isError && (
        <div role="alert" className="mb-2 flex items-center gap-3 text-sm text-secondary">
          <span>{t('pln.deadlines.error')}</span>
          <Button variant="secondary" onClick={() => list && mutate(list)}>
            {t('pln.deadlines.retry')}
          </Button>
        </div>
      )}
      {list && list.length > 0 && (
        <ul className="mb-3 space-y-2">
          {[...list]
            .sort((a, b) => a.day.localeCompare(b.day))
            .map((d) => {
              const s = standing.get(d.id)
              return (
                <li key={d.id} className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="font-medium text-strong">
                    <bdi>{d.label}</bdi>
                  </span>
                  <span className="text-secondary">
                    {d.day} {d.time ?? t('pln.deadlines.endOfDay')}
                  </span>
                  <span className="text-xs text-tertiary">
                    {d.kind === 'hard' ? t('pln.deadlines.kindHard') : t('pln.deadlines.kindSoft')}
                  </span>
                  {s && <span className="text-xs text-secondary">{t(`pln.deadlines.${s}`)}</span>}
                  {check.data?.bindingId === d.id && (
                    <span className="text-xs text-indigo-400">{t('pln.deadlines.binding')}</span>
                  )}
                  <Button
                    variant="ghost"
                    aria-label={t('pln.deadlines.remove', { label: d.label })}
                    onClick={() => save(list.filter((x) => x.id !== d.id))}
                  >
                    ×
                  </Button>
                </li>
              )
            })}
        </ul>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <TextField
          label={t('pln.deadlines.label')}
          value={label}
          maxLength={120}
          onChange={(e) => setLabel(e.target.value)}
        />
        <TextField
          label={t('pln.deadlines.day')}
          type="date"
          value={day}
          onChange={(e) => setDay(e.target.value)}
        />
        <TextField
          label={t('pln.deadlines.time')}
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
        />
        <SelectField
          label={t('pln.deadlines.kind')}
          value={kind}
          onChange={(e) => setKind(e.target.value as 'hard' | 'soft')}
        >
          <option value="soft">{t('pln.deadlines.kindSoft')}</option>
          <option value="hard">{t('pln.deadlines.kindHard')}</option>
        </SelectField>
        <Button variant="secondary" onClick={add} disabled={!ready}>
          {t('pln.deadlines.add')}
        </Button>
      </div>
      <p className="mt-2 text-xs text-tertiary">{t('pln.deadlines.local')}</p>
    </section>
  )
}
