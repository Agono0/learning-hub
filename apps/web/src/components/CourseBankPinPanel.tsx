'use client'

/**
 * Which bank version a course's exam reads (spec 20.21, LMS-210 rule 4). A course that pins a bank
 * draws its exam questions from the frozen version it pinned; the bank can move on and the course
 * stays where it is until someone accepts the new version here. Unpinning puts the course back on
 * the questions in its own document.
 */
import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface PinView {
  bankId: number
  title: string
  pinnedVersion: number
  currentVersion: number
  behind: boolean
  itemCount: number
}

export interface MyBankRow {
  id: number
  title: string
  version: number
  itemCount: number
}

/** The refusal code a route answered with, whichever envelope it arrived in. */
export function bankErrorCode(err: unknown): string | undefined {
  const e = err as { code?: string; detail?: { code?: string } } | null
  return e?.code ?? e?.detail?.code
}

/** One plain line for a refusal. */
export function bankErrorKey(code: string | undefined): string {
  if (code === 'marks_awarded') return 'l9.bank.err.marks_awarded'
  if (code === 'referenced') return 'l9.bank.err.referenced'
  if (code === 'staff_only' || code === 'not_allowed' || code === 'authority_unavailable') {
    return 'l9.bank.err.staff'
  }
  return 'l9.bank.err.generic'
}

export function CourseBankPinPanel({
  courseId,
  locale,
}: {
  courseId: number | null
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [pin, setPin] = useState<PinView | null>(null)
  const [banks, setBanks] = useState<MyBankRow[]>([])
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [pick, setPick] = useState<string>('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!courseId) return
    try {
      const [p, b] = await Promise.all([
        apiGet<{ pin: PinView | null }>(`/api/curriculum/courses/${courseId}/bank`),
        apiGet<{ banks: MyBankRow[] }>('/api/curriculum/banks').catch(() => ({ banks: [] })),
      ])
      setPin(p.pin ?? null)
      setBanks(b.banks ?? [])
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [courseId])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  if (!courseId) return null

  async function pinTo(bankId: number, version?: number) {
    setBusy(true)
    setNote(null)
    try {
      const res = await apiSend<{ pin: PinView | null }>(
        `/api/curriculum/courses/${courseId}/bank`,
        'POST',
        version === undefined ? { bankId } : { bankId, version },
      )
      setPin(res.pin ?? null)
    } catch (err) {
      setNote(t.t(bankErrorKey(bankErrorCode(err))))
    } finally {
      setBusy(false)
    }
  }

  async function unpin() {
    setBusy(true)
    setNote(null)
    try {
      const res = await apiSend<{ pin: PinView | null }>(
        `/api/curriculum/courses/${courseId}/bank`,
        'DELETE',
      )
      setPin(res.pin ?? null)
    } catch (err) {
      setNote(t.t(bankErrorKey(bankErrorCode(err))))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel title={t.t('l9.bank.pin.title')} dir={t.dir} data-testid="course-bank-pin">
      {load === 'loading' && <p className="text-sm text-faint">{t.t('l9.bank.loading')}</p>}
      {load === 'error' && (
        <p className="text-sm text-status-danger-text">{t.t('l9.bank.error')}</p>
      )}
      {load === 'ok' && !pin && <p className="text-sm text-tertiary">{t.t('l9.bank.pin.none')}</p>}
      {pin && (
        <div className="space-y-2">
          <p className="text-sm text-tertiary">
            {t.t('l9.bank.pin.at', {
              title: pin.title,
              version: pin.pinnedVersion,
              items: pin.itemCount,
            })}
          </p>
          {pin.behind && (
            <p className="text-sm text-status-warning-text">
              {t.t('l9.bank.pin.behind', { version: pin.currentVersion })}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {pin.behind && (
              <Button
                className="[@media(pointer:coarse)]:min-h-11"
                disabled={busy}
                onClick={() => void pinTo(pin.bankId, pin.currentVersion)}
              >
                {busy ? t.t('l9.bank.pin.accepting') : t.t('l9.bank.pin.accept')}
              </Button>
            )}
            <Button
              variant="ghost"
              className="[@media(pointer:coarse)]:min-h-11"
              disabled={busy}
              onClick={() => void unpin()}
            >
              {t.t('l9.bank.pin.unpin')}
            </Button>
          </div>
        </div>
      )}
      {load === 'ok' && banks.length > 0 && (
        <div className="mt-3 space-y-2">
          <label className="block text-xs text-faint" htmlFor="bank-pick">
            {t.t('l9.bank.pin.pick')}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <select
              id="bank-pick"
              className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current [@media(pointer:coarse)]:min-h-11"
              value={pick}
              onChange={(e) => setPick(e.target.value)}
            >
              <option value="">—</option>
              {banks.map((b) => (
                <option key={b.id} value={String(b.id)}>
                  {b.title} · v{b.version}
                </option>
              ))}
            </select>
            <Button
              disabled={busy || pick === ''}
              className="[@media(pointer:coarse)]:min-h-11"
              onClick={() => void pinTo(Number(pick))}
            >
              {busy ? t.t('l9.bank.pin.pinning') : t.t('l9.bank.pin.pin')}
            </Button>
            <Link
              href="/courses/banks"
              className="text-sm text-tertiary hover:underline [@media(pointer:coarse)]:min-h-11"
            >
              {t.t('l9.bank.pin.manage')}
            </Link>
          </div>
        </div>
      )}
      {note && <p className="mt-2 text-sm text-status-danger-text">{note}</p>}
    </Panel>
  )
}
