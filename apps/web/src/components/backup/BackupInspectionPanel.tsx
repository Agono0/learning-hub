'use client'

import { useState } from 'react'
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
  const [replaceOpen, setReplaceOpen] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const allowed = canRestoreBackup(state, busy)
  return (
    <div className="min-w-0 space-y-3 text-sm">
      <p className="text-secondary">
        Inspect first to compare table counts. Inspection never changes your data. Counts are not
        predicted merge inserts, updates or deletes, and do not prove row or foreign-key validity.
      </p>
      <button className="btn" disabled={busy || state.status === 'loading'} onClick={onInspect}>
        {state.status === 'loading' ? 'Inspecting…' : 'Inspect backup'}
      </button>
      {state.status === 'error' && <p role="alert">Inspection failed: {state.error}</p>}
      {state.status === 'ready' && (
        <div className="space-y-3" aria-live="polite">
          <p>
            Version {state.inspection.version}. Export timestamp (from file):{' '}
            {state.inspection.exportedAt || 'not provided'}. {state.inspection.incomingRows}{' '}
            incoming rows.
          </p>
          <div className="rounded-lg border border-amber-500 p-3" role="note">
            <p className="font-semibold">
              Full Replace clears local data, including omitted tables.
            </p>
            <p className="break-words">
              Omitted non-device-local tables:{' '}
              {state.inspection.omittedLocalTables.join(', ') || 'none'}. Their local rows will be
              cleared by Full Replace, even if absent from the file.
            </p>
          </div>
          {state.inspection.integrity.status === 'mismatch' && (
            <p role="alert">
              This file failed its integrity check. Damaged or edited tables:{' '}
              {state.inspection.integrity.mismatched.join(', ')}. Restore is disabled. Export a
              fresh backup and try again.
            </p>
          )}
          {state.inspection.integrity.status === 'verified' && (
            <p className="text-secondary">
              Integrity check passed for {state.inspection.integrity.checked} tables.
            </p>
          )}
          {state.inspection.unavailableTables.length > 0 && (
            <p role="alert">
              Tables with rows are unavailable in this installation:{' '}
              {state.inspection.unavailableTables.join(', ')}. Restore is disabled here. Update the
              installation before trying again.
            </p>
          )}
          <p className="text-secondary">
            Device-local tables stay on this device. Incoming rows for them are ignored. Local AI
            endpoint settings and credentials also stay local. No row contents are shown here.
          </p>
          <div className="max-h-56 overflow-auto rounded-lg border border-current/20" tabIndex={0}>
            <table className="w-full text-start text-xs">
              <caption className="p-2 text-start">Table counts, not a restore simulation</caption>
              <thead>
                <tr>
                  <th className="p-2">Table</th>
                  <th className="p-2">Incoming</th>
                  <th className="p-2">Local now</th>
                </tr>
              </thead>
              <tbody>
                {state.inspection.tables.map((table) => (
                  <tr key={table.name} className="border-t border-current/10">
                    <th className="break-all p-2 font-normal" scope="row">
                      {table.name}
                      {table.protected
                        ? ' (device-local, preserved)'
                        : !table.included
                          ? ' (omitted)'
                          : ''}
                    </th>
                    <td className="p-2">{table.incomingRows}</td>
                    <td className="p-2">
                      {table.presentLocally ? table.localRows : 'unavailable'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-secondary">
            Local counts can change after inspection. Restore revalidates the file.
          </p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button className="btn" disabled={!allowed} onClick={() => onRestore('merge')}>
          {busy ? 'Processing…' : 'Smart Merge'}
        </button>
        <button className="btn-ghost" disabled={!allowed} onClick={() => setReplaceOpen(true)}>
          Full Replace…
        </button>
      </div>
      {replaceOpen && allowed && (
        <div className="space-y-2 rounded-lg border border-rose-500 p-3">
          <p>
            Full Replace is destructive. It clears non-device-local tables before loading this file.
          </p>
          <label className="block">
            Type REPLACE to confirm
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
              Replace all data (destructive)
            </button>
            <button
              className="btn-ghost"
              onClick={() => {
                setConfirmation('')
                setReplaceOpen(false)
              }}
            >
              Keep local data
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
