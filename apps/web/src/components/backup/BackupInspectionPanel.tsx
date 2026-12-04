'use client'

import { useState } from 'react'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  canRestoreBackup,
  confirmsReplace,
  type InspectionState,
} from '@/lib/backup-inspection-state'

interface Props {
  state: InspectionState
  busy: boolean
  onInspect: () => void
  onRestore: (mode: 'merge' | 'replace') => void
}

export function BackupInspectionPanel({ state, busy, onInspect, onRestore }: Props) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const none = t('s4.el.inspect.none')
  const [replaceOpen, setReplaceOpen] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const allowed = canRestoreBackup(state, busy)
  return (
    <div className="min-w-0 space-y-3 text-sm">
      <p className="text-secondary">{t('s4.el.inspect.intro')}</p>
      <button className="btn" disabled={busy || state.status === 'loading'} onClick={onInspect}>
        {state.status === 'loading' ? t('s4.el.inspect.inspecting') : t('s4.el.inspect.button')}
      </button>
      {state.status === 'error' && (
        <p role="alert">{t('s4.el.inspect.failed', { error: state.error })}</p>
      )}
      {state.status === 'ready' && (
        <div className="space-y-3" aria-live="polite">
          <p>
            {t('s4.el.inspect.summary', {
              version: state.inspection.version,
              exportedAt: state.inspection.exportedAt || t('s4.el.inspect.notProvided'),
              count: state.inspection.incomingRows,
            })}
          </p>
          <div className="rounded-lg border border-amber-500 p-3" role="note">
            <p className="font-semibold">{t('s4.el.inspect.replaceWarn')}</p>
            <p className="break-words">
              {t('s4.el.inspect.omitted', {
                tables: state.inspection.omittedLocalTables.join(', ') || none,
              })}
            </p>
          </div>
          {state.inspection.integrity.status === 'mismatch' && (
            <p role="alert">
              {t('s4.el.inspect.mismatch', {
                tables: state.inspection.integrity.mismatched.join(', '),
              })}
            </p>
          )}
          {state.inspection.integrity.status === 'verified' && (
            <p className="text-secondary">
              {t('s4.el.inspect.verified', { count: state.inspection.integrity.checked })}
            </p>
          )}
          {state.inspection.unavailableTables.length > 0 && (
            <p role="alert">
              {t('s4.el.inspect.unavailable', {
                tables: state.inspection.unavailableTables.join(', '),
              })}
            </p>
          )}
          <p className="text-secondary">{t('s4.el.inspect.localOnly')}</p>
          <div className="max-h-56 overflow-auto rounded-lg border border-current/20" tabIndex={0}>
            <table className="w-full text-start text-xs">
              <caption className="p-2 text-start">{t('s4.el.inspect.caption')}</caption>
              <thead>
                <tr>
                  <th className="p-2">{t('s4.el.inspect.col.table')}</th>
                  <th className="p-2">{t('s4.el.inspect.col.incoming')}</th>
                  <th className="p-2">{t('s4.el.inspect.col.local')}</th>
                </tr>
              </thead>
              <tbody>
                {state.inspection.tables.map((table) => (
                  <tr key={table.name} className="border-t border-current/10">
                    <th className="break-all p-2 font-normal" scope="row">
                      <bdi>{table.name}</bdi>
                      {table.protected
                        ? ` ${t('s4.el.inspect.tag.protected')}`
                        : !table.included
                          ? ` ${t('s4.el.inspect.tag.omitted')}`
                          : ''}
                    </th>
                    <td className="p-2">{table.incomingRows}</td>
                    <td className="p-2">
                      {table.presentLocally ? table.localRows : t('s4.el.inspect.cell.unavailable')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-secondary">{t('s4.el.inspect.note')}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button className="btn" disabled={!allowed} onClick={() => onRestore('merge')}>
          {busy ? t('s4.el.inspect.processing') : t('s4.el.inspect.merge')}
        </button>
        <button className="btn-ghost" disabled={!allowed} onClick={() => setReplaceOpen(true)}>
          {t('s4.el.inspect.replace')}
        </button>
      </div>
      {replaceOpen && allowed && (
        <div className="space-y-2 rounded-lg border border-rose-500 p-3">
          <p>{t('s4.el.inspect.destructive')}</p>
          <label className="block">
            {t('s4.el.inspect.typeConfirm')}
            <input
              className="input mt-1 w-full"
              value={confirmation}
              autoComplete="off"
              onChange={(event) => setConfirmation(event.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-rose-500 px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:pointer-events-none disabled:opacity-50"
              disabled={!confirmsReplace(confirmation)}
              onClick={() => {
                setConfirmation('')
                setReplaceOpen(false)
                onRestore('replace')
              }}
            >
              {t('s4.el.inspect.replaceAll')}
            </button>
            <button
              className="btn-ghost"
              onClick={() => {
                setConfirmation('')
                setReplaceOpen(false)
              }}
            >
              {t('s4.el.inspect.keepLocal')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
