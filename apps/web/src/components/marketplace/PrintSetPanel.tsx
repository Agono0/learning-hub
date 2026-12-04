'use client'

/**
 * The print set exports use (MKT-600 rules 2 to 7, ThemeDoc.print).
 *
 * It shows the six roles the applied design stores, with the version they were computed
 * at, so a person can see the colours a certificate or a report will be judged against
 * before they print. When the applied design carries no set of its own, the panel says
 * the neutral set is used instead of showing one as if the theme had chosen it.
 */
import React from 'react'
import { PRINT_ROLES, type PrintRole } from '@learning-hub/core/design-tokens/print'
import { Panel } from '@/ui'
import './marketplace-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

/** The shape GET /api/designs returns under `print`. */
export interface PrintSetFacts {
  designId: string | null
  designName: string | null
  print: Record<string, string>
  inherited: boolean
  note: string | null
  printVersion: number
}

/** A flat key per role: the role names contain dots, which the catalog reads as nesting. */
const ROLE_KEY: Record<PrintRole, string> = {
  'print.text': 'text',
  'print.muted': 'muted',
  'print.rule': 'rule',
  'print.accent': 'accent',
  'print.surface': 'surface',
  'print.code-bg': 'code',
}

export function PrintSetPanel({ t, facts }: { t: T; facts: PrintSetFacts | null }) {
  if (!facts) return null
  return (
    <Panel title={t('design.printSet.title')}>
      <p className="text-sm text-secondary">
        {facts.inherited
          ? (facts.note ?? t('design.printSet.inherited'))
          : t('design.printSet.from', {
              name: facts.designName ?? '',
              v: facts.printVersion,
            })}
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {PRINT_ROLES.map((role) => (
          <li key={role} className="flex items-center gap-2 text-xs">
            <span
              aria-hidden
              className="h-6 w-6 shrink-0 rounded border border-black/10 dark:border-white/20"
              style={{ background: facts.print[role] }}
            />
            <span className="font-mono">{facts.print[role]}</span>
            <span className="text-secondary">{t(`design.printSet.role.${ROLE_KEY[role]}`)}</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
