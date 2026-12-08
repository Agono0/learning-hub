'use client'

/**
 * How this course teaches (the teaching-systems layer).
 *
 * Two halves on purpose. The top half is the course's own choice: the teaching system it teaches
 * with, what that system changes in a session, the evidence behind it and its caveat. The bottom
 * half is the learner's own adaptation, which only they can set and only they can see — it sits
 * above the course's choice where the two disagree, because a course may not put an ADHD learner
 * through a 55-minute block.
 *
 * The panel shows the resolved config with the layer that set each field, so "20 cards" is never an
 * unexplained number: it says whether the course, the profile or the learner chose it.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  profileCopyKey,
  rejectedCopyKey,
  resolvedValueKey,
  systemCopyKey,
} from '@learning-hub/core/teaching-systems/copy-keys'
import { teachingCopy } from './teaching-copy'
import '@/ui/lane-catalogs/subsets/src-components--tch-teaching'

const API = '/api/courses/teaching'

interface TeachingField {
  value: unknown
  layer: string
  detail: string
}

interface TeachingSystemView {
  id: string
  label: string
  blurb: string
  evidence: string
  caveat: string | null
  changes: string
}

interface TeachingView {
  ok: boolean
  course: { systemId: string | null; patch: Record<string, unknown> }
  resolved: Record<string, TeachingField>
  why: string[]
  adaptation: {
    teaching: Record<string, unknown>
    presentation: Record<string, unknown>
    label: string | null
  } | null
  systems: TeachingSystemView[]
  profiles: {
    id: string
    label: string
    blurb: string
    teaching: Record<string, unknown>
    // `mechanisms` and `notYet` are deliberately absent: the cited reasoning lives in
    // packages/core/src/teaching-systems/profiles.ts and is not sent to this panel (#5937). If the
    // panel is ever given something to teach with, it travels again as learner-facing lines in both
    // locales, not as the cited paragraphs.
  }[]
  rejected: { id: string; label: string; reason: string }[]
  /** The server's own staff answer for this caller: the same check its write path enforces. */
  canManage?: boolean
}

const FIELDS: { key: string; label: string }[] = [
  { key: 'order', label: 'tch.mine.order' },
  { key: 'sessionLimit', label: 'tch.mine.sessionLimit' },
  { key: 'newItemsPerSession', label: 'tch.mine.newItems' },
  { key: 'recognitionAllowed', label: 'tch.mine.recognition' },
]

export function CourseTeachingSystemPanel({
  courseId,
  locale,
  canEditCourse = false,
}: {
  courseId: number | null
  locale: string
  /** Only course staff may change the course's system; the learner half is always theirs. */
  canEditCourse?: boolean
}) {
  const t = useAppTranslator(locale)
  // Registry words are English data; the catalog holds the Arabic and English under keys.
  const copy = (key: string, fallback: string) => teachingCopy((k, p) => t.t(k, p), key, fallback)
  const valueText = (value: unknown) => {
    const key = resolvedValueKey(value)
    return key ? copy(key, String(value)) : String(value)
  }
  const [view, setView] = useState<TeachingView | null>(null)
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [systemId, setSystemId] = useState<string>('')
  const [sessionLimit, setSessionLimit] = useState<string>('')
  const [newItems, setNewItems] = useState<string>('')
  const [order, setOrder] = useState<string>('')
  const [recognition, setRecognition] = useState<boolean>(true)
  // Staff state is read from the server that enforces it, so the selector is reachable without the
  // page having to know the viewer's role. A page that does know still wins through the prop.
  const canEdit = canEditCourse || view?.canManage === true

  const load = useCallback(async () => {
    if (courseId == null) return
    setFailed(false)
    try {
      const data = await apiGet<TeachingView>(API, { courseId })
      setView(data)
      setSystemId(data.course.systemId ?? '')
      const mine = data.adaptation?.teaching ?? {}
      setSessionLimit(mine.sessionLimit == null ? '' : String(mine.sessionLimit))
      setNewItems(mine.newItemsPerSession == null ? '' : String(mine.newItemsPerSession))
      setOrder(typeof mine.order === 'string' ? mine.order : '')
      setRecognition(mine.recognitionAllowed !== false)
    } catch {
      setFailed(true)
    }
  }, [courseId])

  useEffect(() => {
    void load()
  }, [load])

  const saveCourse = async (nextSystemId: string) => {
    if (courseId == null) return
    setSaving(true)
    setSaved(false)
    try {
      const data = await apiSend<TeachingView>(API, 'POST', {
        action: 'course',
        courseId,
        systemId: nextSystemId === '' ? null : nextSystemId,
        patch: {},
      })
      setView(data)
      setSystemId(data.course.systemId ?? '')
      setSaved(true)
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  const saveAdaptation = async () => {
    if (courseId == null) return
    setSaving(true)
    setSaved(false)
    const teaching: Record<string, unknown> = {}
    if (sessionLimit.trim() !== '') teaching.sessionLimit = Number(sessionLimit)
    if (newItems.trim() !== '') teaching.newItemsPerSession = Number(newItems)
    else teaching.newItemsPerSession = null
    if (order !== '') teaching.order = order
    teaching.recognitionAllowed = recognition
    try {
      const data = await apiSend<TeachingView>(API, 'POST', {
        action: 'adaptation',
        courseId,
        teaching,
        label: view?.adaptation?.label ?? null,
      })
      setView(data)
      setSaved(true)
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  const applyProfile = async (profileId: string) => {
    if (courseId == null) return
    setSaving(true)
    setSaved(false)
    try {
      const data = await apiSend<TeachingView>(API, 'POST', {
        action: 'adaptation',
        courseId,
        profile: profileId,
      })
      setView(data)
      const mine = data.adaptation?.teaching ?? {}
      setSessionLimit(mine.sessionLimit == null ? '' : String(mine.sessionLimit))
      setNewItems(mine.newItemsPerSession == null ? '' : String(mine.newItemsPerSession))
      setSaved(true)
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  const clearAdaptation = async () => {
    if (courseId == null) return
    setSaving(true)
    setSaved(false)
    try {
      const data = await apiSend<TeachingView>(API, 'POST', {
        action: 'clear-adaptation',
        courseId,
      })
      setView(data)
      setSessionLimit('')
      setNewItems('')
      setOrder('')
      setRecognition(true)
      setSaved(true)
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  if (courseId == null) return null
  if (failed) {
    return (
      <Panel className="space-y-3 rounded-3xl" dir={t.dir}>
        <p role="alert" className="text-sm text-danger-text">
          {t.t('tch.error')}
        </p>
        <Button onClick={() => void load()}>{t.t('tch.error')}</Button>
      </Panel>
    )
  }
  if (!view) {
    return (
      <Panel className="rounded-3xl" dir={t.dir}>
        <p className="text-sm text-neutral-600">{t.t('tch.loading')}</p>
      </Panel>
    )
  }

  const chosen = view.systems.find((system) => system.id === systemId) ?? null

  return (
    <Panel className="space-y-6 rounded-3xl" dir={t.dir}>
      <header className="space-y-1">
        <h3 className="text-base font-semibold">{t.t('tch.title')}</h3>
        <p className="text-sm text-neutral-600">{t.t('tch.subtitle')}</p>
      </header>

      <section className="space-y-3">
        <label className="block text-sm font-medium" htmlFor="tch-system">
          {t.t('tch.system')}
        </label>
        <select
          id="tch-system"
          className="w-full rounded-2xl border border-neutral-300 bg-white px-3 py-2 text-sm"
          value={systemId}
          disabled={!canEdit || saving}
          onChange={(event) => void saveCourse(event.target.value)}
        >
          <option value="">{t.t('tch.default')}</option>
          {view.systems.map((system) => (
            <option key={system.id} value={system.id}>
              {copy(systemCopyKey(system.id, 'label'), system.label)}
            </option>
          ))}
        </select>
        {chosen ? (
          <div className="space-y-2 rounded-2xl bg-neutral-50 p-3 text-sm">
            <p>{copy(systemCopyKey(chosen.id, 'blurb'), chosen.blurb)}</p>
            <p>
              <span className="font-medium">{t.t('tch.changes')}: </span>
              {copy(systemCopyKey(chosen.id, 'changes'), chosen.changes)}
            </p>
            <p className="text-neutral-600">
              <span className="font-medium">{t.t('tch.evidence')}: </span>
              {copy(systemCopyKey(chosen.id, 'evidence'), chosen.evidence)}
            </p>
            {chosen.caveat ? (
              <p className="text-amber-800">
                <span className="font-medium">{t.t('tch.caveat')}: </span>
                {copy(systemCopyKey(chosen.id, 'caveat'), chosen.caveat)}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="space-y-2">
        <h4 className="text-sm font-medium">{t.t('tch.resolved')}</h4>
        <ul className="space-y-1 text-sm">
          {FIELDS.map((field) => {
            const entry = view.resolved[field.key]
            if (!entry) return null
            const layerKey = `tch.${entry.layer}.layer`
            return (
              <li key={field.key} className="flex flex-wrap items-baseline gap-2">
                <span className="font-medium">{t.t(field.label)}:</span>
                <span>{valueText(entry.value)}</span>
                <Badge tone="neutral">{t.t(layerKey)}</Badge>
              </li>
            )
          })}
        </ul>
        {/* The reasons the server already computed: one line per field a layer set. Without them the
            badge said only "Set by" and the answer to "why is this 20 cards" was sent and dropped. */}
        {view.why.length > 0 ? (
          <div className="space-y-1">
            <h5 className="text-xs font-medium text-neutral-600">{t.t('tch.why')}</h5>
            <ul className="space-y-1 text-xs text-neutral-600">
              {view.why.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <section className="space-y-3">
        <header className="space-y-1">
          <h4 className="text-sm font-medium">{t.t('tch.mine.title')}</h4>
          <p className="text-xs text-neutral-600">{t.t('tch.mine.hint')}</p>
        </header>
        {(view.profiles ?? []).length > 0 ? (
          <div className="space-y-2">
            {(view.profiles ?? []).map((profile) => (
              <div key={profile.id} className="rounded-2xl bg-neutral-50 p-3 text-sm">
                <p className="font-medium">
                  {copy(profileCopyKey(profile.id, 'label'), profile.label)}
                </p>
                <p className="text-neutral-600">
                  {copy(profileCopyKey(profile.id, 'blurb'), profile.blurb)}
                </p>
                {profile.mechanisms.length > 0 ? (
                  <div className="mt-2 space-y-1">
                    <h5 className="text-xs font-medium text-neutral-600">
                      {t.t('tch.profile.mechanisms')}
                    </h5>
                    <ul className="list-disc space-y-1 ps-4 text-xs text-neutral-600">
                      {profile.mechanisms.map((line, index) => (
                        <li key={line}>
                          {copy(profileCopyKey(profile.id, 'mechanism', index), line)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {profile.notYet.length > 0 ? (
                  <div className="mt-2 space-y-1">
                    <h5 className="text-xs font-medium text-amber-800">
                      {t.t('tch.profile.notYet')}
                    </h5>
                    <ul className="list-disc space-y-1 ps-4 text-xs text-amber-900">
                      {profile.notYet.map((line, index) => (
                        <li key={line}>
                          {copy(profileCopyKey(profile.id, 'notYet', index), line)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <Button
                  className="mt-2"
                  disabled={saving}
                  onClick={() => void applyProfile(profile.id)}
                >
                  {t.t('tch.mine.applyProfile')}
                </Button>
              </div>
            ))}
          </div>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span className="block">{t.t('tch.mine.sessionLimit')}</span>
            <input
              type="number"
              min={5}
              max={100}
              className="w-full rounded-2xl border border-neutral-300 px-3 py-2"
              value={sessionLimit}
              onChange={(event) => setSessionLimit(event.target.value)}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="block">{t.t('tch.mine.newItems')}</span>
            <input
              type="number"
              min={0}
              max={100}
              className="w-full rounded-2xl border border-neutral-300 px-3 py-2"
              value={newItems}
              onChange={(event) => setNewItems(event.target.value)}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span className="block">{t.t('tch.mine.order')}</span>
            <select
              className="w-full rounded-2xl border border-neutral-300 bg-white px-3 py-2"
              value={order}
              onChange={(event) => setOrder(event.target.value)}
            >
              <option value="">{t.t('tch.mine.order.default')}</option>
              <option value="interleaved">
                {copy('tch.value.interleaved', 'Mixed (interleaved)')}
              </option>
              <option value="blocked">{copy('tch.value.blocked', 'Blocked')}</option>
            </select>
          </label>
          <label className="flex items-center gap-2 self-end text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input
              type="checkbox"
              checked={recognition}
              onChange={(event) => setRecognition(event.target.checked)}
            />
            <span>{t.t('tch.mine.recognition')}</span>
          </label>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => void saveAdaptation()} disabled={saving}>
            {t.t('tch.save')}
          </Button>
          <Button onClick={() => void clearAdaptation()} disabled={saving}>
            {t.t('tch.clear')}
          </Button>
          {saved ? <span className="text-xs text-emerald-700">{t.t('tch.saved')}</span> : null}
        </div>
        <p className="text-xs text-neutral-500">{t.t('tch.onlySelf')}</p>
      </section>

      <section className="space-y-2">
        <h4 className="text-sm font-medium">{t.t('tch.rejected.title')}</h4>
        <ul className="space-y-1 text-xs text-neutral-600">
          {view.rejected.map((entry) => (
            <li key={entry.id}>
              <span className="font-medium">
                {copy(rejectedCopyKey(entry.id, 'label'), entry.label)}:{' '}
              </span>
              {copy(rejectedCopyKey(entry.id, 'reason'), entry.reason)}
            </li>
          ))}
        </ul>
      </section>
    </Panel>
  )
}
