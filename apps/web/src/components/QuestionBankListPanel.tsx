'use client'

/**
 * The banks one author owns (spec 20.21, LMS-210). Each row states its version, how many questions
 * it holds, and how many courses read it and have already graded attempts from it, so the author
 * knows what an edit would reach before opening the bank.
 */
import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { bankErrorCode, bankErrorKey } from './CourseBankPinPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface BankRow {
  id: number
  title: string
  description: string | null
  version: number
  itemCount: number
  pins: number
  liveAttempts: number
  updatedAt: number
}

const input =
  'w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur [@media(pointer:coarse)]:min-h-11'

export function QuestionBankListPanel({ locale }: { locale?: string }) {
  const t = useAppTranslator(locale)
  const [banks, setBanks] = useState<BankRow[]>([])
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const res = await apiGet<{ banks: BankRow[] }>('/api/curriculum/banks')
      setBanks(res.banks ?? [])
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  async function create() {
    if (title.trim() === '') return
    setBusy(true)
    setNote(null)
    try {
      await apiSend<{ bank: { id: number } }>('/api/curriculum/banks', 'POST', {
        title: title.trim(),
      })
      setTitle('')
      setNote(t.t('l9.bank.created'))
      await refresh()
    } catch (err) {
      setNote(t.t(bankErrorKey(bankErrorCode(err))))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3" dir={t.dir} data-testid="question-bank-list">
      <Panel title={t.t('l9.bank.listTitle')}>
        <p className="text-sm text-tertiary">{t.t('l9.bank.intro')}</p>
        {load === 'loading' && <p className="text-sm text-faint">{t.t('l9.bank.loading')}</p>}
        {load === 'error' && (
          <p className="text-sm text-status-danger-text">{t.t('l9.bank.error')}</p>
        )}
        {load === 'ok' && banks.length === 0 && (
          <p className="text-sm text-tertiary">{t.t('l9.bank.empty')}</p>
        )}
        {banks.length > 0 && (
          <ul className="divide-y divide-neutral-200 dark:divide-white/5">
            {banks.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div>
                  <Link
                    prefetch={false}
                    href={`/courses/bank?id=${b.id}`}
                    className="text-sm font-medium hover:underline"
                  >
                    {b.title}
                  </Link>
                  <p className="text-xs text-faint">
                    {t.t('l9.bank.version')} {b.version} · {t.t('l9.bank.items')} {b.itemCount} ·{' '}
                    {t.t('l9.bank.courses')} {b.pins} · {t.t('l9.bank.attempts')} {b.liveAttempts}
                  </p>
                </div>
                <Link
                  prefetch={false}
                  href={`/courses/bank?id=${b.id}`}
                  className="btn-ghost [@media(pointer:coarse)]:min-h-11"
                >
                  {t.t('l9.bank.open')}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 space-y-2">
          <label className="block text-xs text-faint" htmlFor="bank-name">
            {t.t('l9.bank.name')}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="bank-name"
              className={input + ' sm:max-w-sm'}
              placeholder={t.t('l9.bank.namePlaceholder')}
              value={title}
              maxLength={200}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Button
              loading={busy}
              disabled={busy || title.trim() === ''}
              onClick={() => void create()}
            >
              {busy ? t.t('l9.bank.creating') : t.t('l9.bank.create')}
            </Button>
          </div>
        </div>
        {note && <p className="mt-2 text-sm text-tertiary">{note}</p>}
      </Panel>
    </div>
  )
}
