'use client'

/**
 * The optional placement check for one course (ONB-1, spec 20.7 LMS-081).
 *
 * It states what it is before anything else: how many questions, about how long, that it is
 * optional, and that skipping starts at the first lesson and saves nothing. The questions come
 * without their answers; grading and the placement happen on the server. The result says how many
 * were right and which unit the plan starts at, with no grade, and says in words that it is a rough
 * placement, that the plan adjusts, and that no lesson is locked. A learner who skipped sees no
 * result later. Layout uses logical properties only, so it mirrors in Arabic.
 */
import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Button, Callout, Panel, Skeleton } from '@/ui'
import { apiGet, apiSend, HubApiError } from '@/lib/transport'
import { readerDayKey } from '@/lib/reader-day'

type T = (key: string, params?: Record<string, string | number>) => string

export interface PlacementItemView {
  key: string
  type: 'mcq' | 'multi' | 'truefalse'
  prompt: string
  options: string[]
}

interface UnitView {
  id: number
  slug: string
  title: string
}

export interface PlacementSummaryView {
  id: number
  correctCount: number
  itemCount: number
  placedUnit: UnitView | null
  perUnit: { unit: string; asked: number; right: number; shown: boolean }[]
  createdAt: number
}

interface OfferView {
  items: PlacementItemView[]
  minutes: number
  retake: { allowed: boolean; opensAt: number | null }
  latest: PlacementSummaryView | null
  firstLesson: { id: number; title: string } | null
  notes: string[]
}

type Answer = { choice: number } | { choices: number[] } | { value: boolean }

/** The answer a graded item expects, from what the learner picked; null while nothing is picked. */
export function answerFor(
  item: PlacementItemView,
  picked: number | number[] | boolean | undefined,
): Answer | null {
  if (picked === undefined) return null
  if (item.type === 'mcq') return typeof picked === 'number' ? { choice: picked } : null
  if (item.type === 'truefalse') return typeof picked === 'boolean' ? { value: picked } : null
  return Array.isArray(picked) && picked.length > 0 ? { choices: picked } : null
}

function dateWords(ms: number): string {
  return readerDayKey(ms)
}

function ResultView({
  result,
  notes,
  courseId,
  t,
}: {
  result: PlacementSummaryView
  notes: string[]
  courseId: number
  t: T
}) {
  const unit = result.placedUnit?.title ?? ''
  return (
    <Panel
      title={t('placement.result.title', { unit })}
      description={t('placementCheck.result.count', {
        right: result.correctCount,
        total: result.itemCount,
      })}
    >
      <div className="space-y-1.5">
        <h3 className="label">{t('placementCheck.result.byUnit')}</h3>
        <ul className="space-y-1 text-sm">
          {result.perUnit.map((u) => (
            <li key={u.unit}>
              {t('placementCheck.result.unitLine', {
                unit: u.unit,
                right: u.right,
                asked: u.asked,
              })}
            </li>
          ))}
        </ul>
      </div>
      <ul className="space-y-1 text-sm text-tertiary">
        {notes.map((key) => (
          <li key={key}>{t(key)}</li>
        ))}
      </ul>
      <Link href={`/courses/course?id=${courseId}`} className="btn btn-primary inline-flex">
        {t('placement.result.open')}
      </Link>
    </Panel>
  )
}

function ItemInput({
  item,
  index,
  total,
  picked,
  onPick,
  t,
}: {
  item: PlacementItemView
  index: number
  total: number
  picked: number | number[] | boolean | undefined
  onPick: (value: number | number[] | boolean) => void
  t: T
}) {
  const name = `placement-${item.key}`
  return (
    <fieldset className="space-y-2">
      <legend className="label">{t('placement.item', { n: index + 1, total })}</legend>
      <p className="text-base">{item.prompt}</p>
      {item.type === 'multi' && (
        <p className="text-sm text-tertiary">{t('placementCheck.multiHint')}</p>
      )}
      <div className="flex flex-col gap-2" role={item.type === 'multi' ? 'group' : 'radiogroup'}>
        {item.type === 'truefalse'
          ? [true, false].map((value) => (
              <label
                key={String(value)}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-[16px] border border-line px-3 py-0.5 [@media(pointer:coarse)]:min-h-11"
              >
                <input
                  type="radio"
                  name={name}
                  checked={picked === value}
                  onChange={() => onPick(value)}
                />
                <span>{t(value ? 'placementCheck.true' : 'placementCheck.false')}</span>
              </label>
            ))
          : item.options.map((option, i) => {
              const checked = Array.isArray(picked) ? picked.includes(i) : picked === i
              return (
                <label
                  key={i}
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-[16px] border border-line px-3"
                >
                  <input
                    type={item.type === 'multi' ? 'checkbox' : 'radio'}
                    name={name}
                    checked={checked}
                    onChange={() => {
                      if (item.type !== 'multi') return onPick(i)
                      const now = Array.isArray(picked) ? picked : []
                      onPick(
                        now.includes(i)
                          ? now.filter((n) => n !== i)
                          : [...now, i].sort((a, b) => a - b),
                      )
                    }}
                  />
                  <span>{option}</span>
                </label>
              )
            })}
      </div>
    </fieldset>
  )
}

export function PlacementCheck({ courseId, t }: { courseId: number; t: T }) {
  const [offer, setOffer] = useState<OfferView | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [taking, setTaking] = useState(false)
  const [picked, setPicked] = useState<Record<string, number | number[] | boolean>>({})
  const [result, setResult] = useState<PlacementSummaryView | null>(null)
  const [skipped, setSkipped] = useState<{ id: number; title: string } | 'none' | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [errorKind, setErrorKind] = useState<'failed' | 'noBank' | 'notOpen' | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      setOffer(await apiGet<OfferView>('/api/onboarding/placement', { courseId }))
    } catch (err) {
      const code = err instanceof HubApiError ? err.code : undefined
      setErrorKind(code === 'no_check' ? 'noBank' : code === 'not_open' ? 'notOpen' : 'failed')
      setError(
        code === 'no_check'
          ? t('placement.noBank')
          : code === 'not_open'
            ? t('placementCheck.notOpen')
            : t('placementCheck.loadFailed'),
      )
    }
  }, [courseId, t])

  useEffect(() => {
    void load()
  }, [load])

  if (error)
    return (
      <Callout tone="danger" title={error}>
        {errorKind === 'failed' ? (
          <Button type="button" variant="secondary" onClick={() => void load()}>
            {t('s4.el.shared.loadFailure.tryAgain')}
          </Button>
        ) : null}
      </Callout>
    )
  if (!offer) return <Skeleton className="h-40 w-full" />

  if (result) {
    return <ResultView result={result} notes={offer.notes} courseId={courseId} t={t} />
  }

  if (skipped) {
    return (
      <Panel
        title={t('placementCheck.skipped.title')}
        description={t('placementCheck.skipped.body')}
      >
        {skipped !== 'none' && (
          <Link href={`/courses/lesson?id=${skipped.id}`} className="btn btn-primary inline-flex">
            {t('placementCheck.skipped.start', { lesson: skipped.title })}
          </Link>
        )}
        <Link
          href={`/courses/course?id=${courseId}`}
          className="text-sm text-tertiary hover:underline"
        >
          {t('placementCheck.back')}
        </Link>
      </Panel>
    )
  }

  const skip = async () => {
    setBusy(true)
    try {
      const out = await apiSend<{ firstLesson: { id: number; title: string } | null }>(
        '/api/onboarding/placement',
        'POST',
        { courseId, skip: true },
      )
      setSkipped(out.firstLesson ?? 'none')
    } catch {
      setNotice(t('placementCheck.submitFailed'))
    } finally {
      setBusy(false)
    }
  }

  const submit = async () => {
    const answers: Record<string, Answer> = {}
    for (const item of offer.items) {
      const a = answerFor(item, picked[item.key])
      if (a) answers[item.key] = a
    }
    if (Object.keys(answers).length === 0) {
      setNotice(t('placementCheck.answerOne'))
      return
    }
    setBusy(true)
    setNotice(null)
    try {
      const out = await apiSend<{ result: PlacementSummaryView }>(
        '/api/onboarding/placement',
        'POST',
        { courseId, answers },
      )
      setResult(out.result)
    } catch (err) {
      const tooSoon = err instanceof HubApiError && err.code === 'too_soon'
      setNotice(
        tooSoon
          ? t('placementCheck.tooSoon', { date: dateWords(offer.retake.opensAt ?? Date.now()) })
          : t('placementCheck.submitFailed'),
      )
    } finally {
      setBusy(false)
    }
  }

  if (!taking) {
    const latest = offer.latest
    return (
      <Panel title={t('placement.title')} description={t('placement.body')}>
        <p className="text-sm">
          {t('placementCheck.meta', { count: offer.items.length, minutes: offer.minutes })}
        </p>
        {latest && (
          <Callout tone="info">
            {t('placement.already', {
              unit: latest.placedUnit?.title ?? '',
              date: dateWords(latest.createdAt),
            })}{' '}
            {t('placementCheck.result.count', {
              right: latest.correctCount,
              total: latest.itemCount,
            })}
          </Callout>
        )}
        {!offer.retake.allowed && offer.retake.opensAt !== null && (
          <p className="text-sm text-tertiary">
            {t('placement.retake', { date: dateWords(offer.retake.opensAt) })}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {offer.retake.allowed && (
            <Button onClick={() => setTaking(true)}>
              {latest ? t('placementCheck.retake.button') : t('placement.start')}
            </Button>
          )}
          <Button variant="ghost" onClick={() => void skip()} disabled={busy}>
            {t('placement.skip')}
          </Button>
        </div>
        <p className="text-sm text-tertiary">{t('placementCheck.skipNote')}</p>
        {notice && <Callout tone="danger">{notice}</Callout>}
      </Panel>
    )
  }

  return (
    <Panel
      title={t('placement.title')}
      description={t('placementCheck.meta', { count: offer.items.length, minutes: offer.minutes })}
    >
      <div className="space-y-5">
        {offer.items.map((item, i) => (
          <ItemInput
            key={item.key}
            item={item}
            index={i}
            total={offer.items.length}
            picked={picked[item.key]}
            onPick={(value) => setPicked((p) => ({ ...p, [item.key]: value }))}
            t={t}
          />
        ))}
      </div>
      {notice && <Callout tone="danger">{notice}</Callout>}
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => void submit()} disabled={busy}>
          {busy ? t('placementCheck.submitting') : t('placementCheck.submit')}
        </Button>
        <Button variant="ghost" onClick={() => void skip()} disabled={busy}>
          {t('placement.skip')}
        </Button>
      </div>
    </Panel>
  )
}
