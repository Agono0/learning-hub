'use client'

/**
 * One bank, and the edit that states its reach before it is saved (spec 20.21, LMS-210).
 *
 * The editor splits an item the way the mark rules do: the wording (question, explanation, hint) and
 * the rest, which decides the mark (the options, the answer, the accepted variants). "Check what this
 * reaches" asks the route for the pre-save list without writing anything, so the author sees which
 * courses read the bank, at which version, with how many attempts already graded, and whether the
 * edit changes an answer. Saving an answer change is refused once a course has graded an attempt.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type createTranslator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { bankErrorCode, bankErrorKey, type MyBankRow } from './CourseBankPinPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface ReachLineView {
  courseId: string
  courseTitle: string
  pinnedVersion: number
  state: 'current' | 'behind'
  attempts: number
}

export interface BankItemRow {
  key: string
  exercise: Record<string, unknown>
  position: number
  archived: boolean
  version: number
}

export interface BankDetail extends MyBankRow {
  description: string | null
  items: BankItemRow[]
  versions: { version: number; note: string | null; createdBy: string; createdAt: number }[]
  reach: ReachLineView[]
  liveAttempts: number
  pins: number
}

/** One item split into what only changes how it reads and what decides the mark. */
export interface ItemForm {
  prompt: string
  explanation: string
  hint: string
  rest: string
}

const WORDING = ['prompt', 'explanation', 'hint'] as const

export function itemForm(exercise: Record<string, unknown>): ItemForm {
  const rest: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(exercise)) {
    if ((WORDING as readonly string[]).includes(k)) continue
    rest[k] = v
  }
  return {
    prompt: typeof exercise.prompt === 'string' ? exercise.prompt : '',
    explanation: typeof exercise.explanation === 'string' ? exercise.explanation : '',
    hint: typeof exercise.hint === 'string' ? exercise.hint : '',
    rest: JSON.stringify(rest, null, 2),
  }
}

/** The exercise a form describes, or the parse error when the JSON is not an object. */
export function mergeItemForm(
  form: ItemForm,
): { ok: true; exercise: Record<string, unknown> } | { ok: false; error: 'json' | 'prompt' } {
  if (form.prompt.trim() === '') return { ok: false, error: 'prompt' }
  let rest: unknown
  try {
    rest = JSON.parse(form.rest === '' ? '{}' : form.rest)
  } catch {
    return { ok: false, error: 'json' }
  }
  if (!rest || typeof rest !== 'object' || Array.isArray(rest)) return { ok: false, error: 'json' }
  const exercise: Record<string, unknown> = {
    ...(rest as Record<string, unknown>),
    prompt: form.prompt.trim(),
  }
  if (form.explanation.trim() !== '') exercise.explanation = form.explanation.trim()
  else delete exercise.explanation
  if (form.hint.trim() !== '') exercise.hint = form.hint.trim()
  else delete exercise.hint
  return { ok: true, exercise }
}

/** One line for a course reading the bank: which version, and how many attempts it already graded. */
export function reachLineText(line: ReachLineView, t: ReturnType<typeof createTranslator>): string {
  return t.t('l9.bank.reach.line', {
    course: line.courseTitle,
    version: line.pinnedVersion,
    attempts: line.attempts,
  })
}

const input =
  'w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur [@media(pointer:coarse)]:min-h-11'

const EMPTY: ItemForm = {
  prompt: '',
  explanation: '',
  hint: '',
  rest: JSON.stringify({ type: 'mcq', options: ['', ''], answer: 0 }, null, 2),
}

export function QuestionBankEditor({ bankId, locale }: { bankId: number | null; locale?: string }) {
  const t = useAppTranslator(locale)
  const [bank, setBank] = useState<BankDetail | null>(null)
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [key, setKey] = useState<string | null>(null)
  const [form, setForm] = useState<ItemForm>(EMPTY)
  const [adding, setAdding] = useState(false)
  const [reach, setReach] = useState<ReachLineView[] | null>(null)
  const [marks, setMarks] = useState<boolean | null>(null)
  const [busy, setBusy] = useState<false | 'check' | 'save' | 'remove' | 'add'>(false)
  const [note, setNote] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!bankId) return
    try {
      const res = await apiGet<{ bank: BankDetail }>(`/api/curriculum/banks/${bankId}`)
      setBank(res.bank)
      setReach(res.bank.reach)
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [bankId])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  if (!bankId) return null

  const live = (bank?.items ?? []).filter((i) => !i.archived)

  function pickItem(item: BankItemRow) {
    setKey(item.key)
    setAdding(false)
    setForm(itemForm(item.exercise))
    setNote(null)
    setMarks(null)
  }

  async function check() {
    const merged = mergeItemForm(form)
    if (!merged.ok) {
      setNote(t.t(merged.error === 'json' ? 'l9.bank.err.json' : 'l9.bank.err.prompt'))
      return
    }
    if (!key) return
    setBusy('check')
    setNote(null)
    try {
      const res = await apiSend<{
        reach: ReachLineView[]
        changesMarks: boolean
        refusal: { code: string } | null
      }>(`/api/curriculum/banks/${bankId}`, 'POST', {
        action: 'preview',
        key,
        exercise: merged.exercise,
      })
      setReach(res.reach)
      setMarks(res.changesMarks)
      setNote(
        t.t(
          res.refusal
            ? 'l9.bank.refused.marks'
            : res.changesMarks
              ? 'l9.bank.reach.marks'
              : 'l9.bank.reach.wording',
        ),
      )
    } catch (err) {
      setNote(t.t(bankErrorKey(bankErrorCode(err))))
    } finally {
      setBusy(false)
    }
  }

  async function save() {
    const merged = mergeItemForm(form)
    if (!merged.ok) {
      setNote(t.t(merged.error === 'json' ? 'l9.bank.err.json' : 'l9.bank.err.prompt'))
      return
    }
    setBusy('save')
    setNote(null)
    try {
      if (adding) {
        await apiSend(`/api/curriculum/banks/${bankId}`, 'POST', {
          action: 'add',
          exercise: merged.exercise,
        })
        setForm(EMPTY)
        setAdding(false)
      } else if (key) {
        await apiSend(`/api/curriculum/banks/${bankId}`, 'POST', {
          action: 'edit',
          key,
          exercise: merged.exercise,
        })
      }
      setNote(t.t('l9.bank.saved'))
      setMarks(null)
      await refresh()
    } catch (err) {
      const code = bankErrorCode(err)
      setNote(t.t(code === 'marks_awarded' ? 'l9.bank.refused.marks' : bankErrorKey(code)))
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!key) return
    setBusy('remove')
    setNote(null)
    try {
      await apiSend(`/api/curriculum/banks/${bankId}`, 'POST', { action: 'remove', key })
      setKey(null)
      setForm(EMPTY)
      setNote(t.t('l9.bank.removed'))
      await refresh()
    } catch (err) {
      const code = bankErrorCode(err)
      setNote(t.t(code === 'referenced' ? 'l9.bank.refused.referenced' : bankErrorKey(code)))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3" dir={t.dir} data-testid="question-bank-editor">
      <Panel title={bank ? `${bank.title} · v${bank.version}` : t.t('l9.bank.title')}>
        {load === 'loading' && <p className="text-sm text-faint">{t.t('l9.bank.loading')}</p>}
        {load === 'error' && (
          <p className="text-sm text-status-danger-text">{t.t('l9.bank.error')}</p>
        )}
        {load === 'ok' && bank && (
          <>
            <p className="text-sm text-tertiary">{t.t('l9.bank.intro')}</p>
            <ul className="divide-y divide-neutral-200 dark:divide-white/5">
              {live.length === 0 && (
                <li className="py-2 text-sm text-tertiary">{t.t('l9.bank.noItems')}</li>
              )}
              {live.map((item) => (
                <li
                  key={item.key}
                  className="flex flex-wrap items-center justify-between gap-2 py-2"
                >
                  <div>
                    <p className="text-sm font-medium" dir="auto">
                      {item.key} · {String(item.exercise.prompt ?? '')}
                    </p>
                    <p className="text-xs text-faint">
                      {t.t('l9.bank.version')} {item.version}
                      {item.exercise.type ? ` · ${String(item.exercise.type)}` : ''}
                    </p>
                  </div>
                  <Button variant="ghost" onClick={() => pickItem(item)}>
                    {t.t('l9.bank.edit')}
                  </Button>
                </li>
              ))}
            </ul>
            <Button
              variant="secondary"
              onClick={() => {
                setAdding(true)
                setKey(null)
                setForm(EMPTY)
                setMarks(null)
                setNote(null)
              }}
            >
              {t.t('l9.bank.newItem')}
            </Button>
          </>
        )}
      </Panel>

      {load === 'ok' && bank && (key || adding) && (
        <Panel title={adding ? t.t('l9.bank.newItem') : `${t.t('l9.bank.title')} · ${key}`}>
          <div className="space-y-2">
            <label className="block text-xs text-faint" htmlFor="item-prompt">
              {t.t('l9.bank.prompt')}
            </label>
            <textarea
              id="item-prompt"
              className={input}
              rows={2}
              value={form.prompt}
              onChange={(e) => setForm({ ...form, prompt: e.target.value })}
            />
            <label className="block text-xs text-faint" htmlFor="item-explanation">
              {t.t('l9.bank.explanation')}
            </label>
            <textarea
              id="item-explanation"
              className={input}
              rows={2}
              value={form.explanation}
              onChange={(e) => setForm({ ...form, explanation: e.target.value })}
            />
            <label className="block text-xs text-faint" htmlFor="item-hint">
              {t.t('l9.bank.hint')}
            </label>
            <input
              id="item-hint"
              className={input}
              value={form.hint}
              onChange={(e) => setForm({ ...form, hint: e.target.value })}
            />
            <label className="block text-xs text-faint" htmlFor="item-rest">
              {t.t('l9.bank.answerFields')}
            </label>
            <textarea
              id="item-rest"
              className={input + ' font-mono text-xs'}
              rows={8}
              spellCheck={false}
              value={form.rest}
              onChange={(e) => setForm({ ...form, rest: e.target.value })}
            />
            <p className="text-xs text-faint">{t.t('l9.bank.answerFieldsHint')}</p>
            <div className="flex flex-wrap gap-2">
              {!adding && (
                <Button variant="secondary" loading={busy === 'check'} onClick={() => void check()}>
                  {busy === 'check' ? t.t('l9.bank.checking') : t.t('l9.bank.check')}
                </Button>
              )}
              <Button loading={busy === 'save'} onClick={() => void save()}>
                {busy === 'save'
                  ? adding
                    ? t.t('l9.bank.adding')
                    : t.t('l9.bank.saving')
                  : adding
                    ? t.t('l9.bank.add')
                    : t.t('l9.bank.save')}
              </Button>
              {!adding && (
                <Button variant="danger" loading={busy === 'remove'} onClick={() => void remove()}>
                  {busy === 'remove' ? t.t('l9.bank.removing') : t.t('l9.bank.remove')}
                </Button>
              )}
            </div>
            {note && <p className="text-sm text-tertiary">{note}</p>}
          </div>
        </Panel>
      )}

      {load === 'ok' && bank && (
        <Panel title={t.t('l9.bank.reach.title')}>
          {marks !== null && (
            <p className="text-sm text-tertiary">
              {t.t(marks ? 'l9.bank.reach.marks' : 'l9.bank.reach.wording')}
            </p>
          )}
          {reach && reach.length === 0 && (
            <p className="text-sm text-tertiary">{t.t('l9.bank.reach.none')}</p>
          )}
          {reach && reach.length > 0 && (
            <ul className="space-y-1 text-sm">
              {reach.map((line) => (
                <li key={line.courseId} className="flex flex-wrap items-center gap-2">
                  <span>{reachLineText(line, t)}</span>
                  <span className="text-xs text-faint">
                    {t.t(
                      line.state === 'current' ? 'l9.bank.reach.current' : 'l9.bank.reach.behind',
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}

      {load === 'ok' && bank && bank.versions.length > 0 && (
        <Panel title={t.t('l9.bank.versions')}>
          <ol className="space-y-1 text-sm text-tertiary">
            {bank.versions.map((v) => (
              <li key={v.version}>
                v{v.version}
                {v.note ? ` · ${v.note}` : ''}
              </li>
            ))}
          </ol>
        </Panel>
      )}
    </div>
  )
}
