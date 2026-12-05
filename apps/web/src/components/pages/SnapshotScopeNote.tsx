import React from 'react'
import {
  SNAPSHOT_SCOPE,
  excludedFromSnapshot,
  inSnapshotScope,
  type Scope,
} from '@learning-hub/core/history-rules/snapshot-triggers'

/**
 * What a saved version covers (HIS-020): the version history says which parts of a page a version
 * keeps and which it leaves out, so nobody restores a version expecting their comments back.
 * The two lists come from the snapshot rules themselves, so this line cannot drift from what the
 * snapshot code is told to store. Copy is written in both interface languages here because the
 * shared page catalogs belong to another lane.
 */
const LABELS: Record<'en' | 'ar', Record<Scope, string>> = {
  en: {
    body: 'the page body',
    properties: 'its properties',
    comments: 'comments',
    drafts: 'drafts',
    'pending-suggestions': 'suggestions waiting for review',
    presence: 'who is on the page',
  },
  ar: {
    body: 'نص الصفحة',
    properties: 'خصائصها',
    comments: 'التعليقات',
    drafts: 'المسودات',
    'pending-suggestions': 'الاقتراحات التي تنتظر المراجعة',
    presence: 'من هو موجود في الصفحة',
  },
}

const JOIN: Record<'en' | 'ar', string> = { en: ', ', ar: '، ' }

export function snapshotScopeLine(locale: string): string {
  const lang = locale.toLowerCase().startsWith('ar') ? 'ar' : 'en'
  const kept = SNAPSHOT_SCOPE.filter((s) => inSnapshotScope(s))
  const left = excludedFromSnapshot()
  const words = LABELS[lang]
  const keptText = kept.map((s) => words[s]).join(JOIN[lang])
  const leftText = left.map((s) => words[s]).join(JOIN[lang])
  return lang === 'ar'
    ? `تحفظ كل نسخة ${keptText}. ولا تحفظ ${leftText}.`
    : `Each version keeps ${keptText}. It does not keep ${leftText}.`
}

export function SnapshotScopeNote({ locale }: { locale: string }) {
  return (
    <p
      data-testid="history-scope-note"
      className="mt-1 text-xs text-neutral-500 dark:text-neutral-400"
    >
      {snapshotScopeLine(locale)}
    </p>
  )
}
