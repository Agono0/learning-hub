'use client'

/**
 * What a person sees when their access narrows (spec 11 PRM-102 rules 3 and 5).
 *
 * Two surfaces, because the two moments are different:
 *
 * - a toast the first time the change is noticed, naming the new role ("Your role changed to
 *   viewer"). A toast is transient, so it cannot be the only surface: someone who was looking at
 *   their own text would miss it;
 * - a standing read-only line while the person has a page open at a level they can no longer edit.
 *   This is the surface rule 5 is really about: the editor keeps the draft (this component never
 *   touches it) and stops offering to save, and the line says why.
 *
 * The decision itself is `decideAccessChange` in core, so a focus refresh and an invalidation event
 * are handled identically. This file only turns that decision into words and a surface.
 */
import React, { useEffect, useMemo, useRef } from 'react'
import { createTranslator } from '@learning-hub/core'
import { decideAccessChange, type AccessSnapshot } from '@learning-hub/core/permissions/downgrade'
import { useStoredSetting } from '@/lib/settings-store'
import { Callout, useToast } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'

/** Built-in role names are translated; a custom role id is shown as it is, since it has no name. */
const ROLE_KEYS: Record<string, string> = {
  owner: 'l11.access.role.owner',
  admin: 'l11.access.role.admin',
  editor: 'l11.access.role.editor',
  commenter: 'l11.access.role.commenter',
  viewer: 'l11.access.role.viewer',
}

export function roleLabelKey(role: string): string | null {
  return ROLE_KEYS[role] ?? null
}

export interface DowngradeCopy {
  /** The sentence naming the new role, or the removal. */
  title: string
  /** The standing line that explains the surface is read-only now. */
  body: string
  tone: 'warning' | 'danger'
}

/**
 * The words, separated from the surface so they can be checked without a browser. `t` is the
 * translator, and an unknown role id is shown as it is: a custom role has a name we do not have.
 */
export function downgradeCopy(
  change: { kind: string; role: string | null },
  t: (key: string, vars?: Record<string, string>) => string,
): DowngradeCopy | null {
  if (change.kind !== 'downgrade' && change.kind !== 'removed') return null
  const roleKey = change.role ? roleLabelKey(change.role) : null
  const role = roleKey ? t(roleKey) : (change.role ?? '')
  return {
    title:
      change.kind === 'removed' ? t('l11.access.removed') : t('l11.access.downgrade', { role }),
    body: t('l11.access.read-only'),
    tone: change.kind === 'removed' ? 'danger' : 'warning',
  }
}

export interface AccessDowngradeNoticeProps {
  /** The answer the client acted on last, or null on the first read of the session. */
  before: AccessSnapshot | null
  /** The answer it just got. Null means the workspace is gone for this person. */
  after: AccessSnapshot | null
  /** Whether an editor is open with text that has not been saved. */
  editing: boolean
  /** Called when the save must be refused, so the editor can say so at the point of saving. */
  onSaveBlocked?: (input: { key: string; role: string | null }) => void
}

export function AccessDowngradeNotice({
  before,
  after,
  editing,
  onSaveBlocked,
}: AccessDowngradeNoticeProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const { toast } = useToast()

  const change = useMemo(
    () => decideAccessChange({ before, after, editing }),
    [before, after, editing],
  )

  // One toast per change, not one per render: the answer arrives on every focus and every event,
  // and the same narrowing would otherwise be announced again each time.
  const announced = useRef<string | null>(null)
  const signature = `${change.kind}|${change.level ?? ''}|${change.role ?? ''}`

  useEffect(() => {
    if (!change.noticeKey || announced.current === signature) return
    announced.current = signature
    const roleKey = change.role ? roleLabelKey(change.role) : null
    toast({
      title: t(change.noticeKey, {
        role: roleKey ? t(roleKey) : (change.role ?? ''),
      }),
      tone: change.kind === 'removed' ? 'danger' : 'warning',
      durationMs: 8000,
    })
  }, [change, signature, t, toast])

  useEffect(() => {
    if (!change.blockSave) return
    onSaveBlocked?.({
      key: change.kind === 'removed' ? 'l11.access.removed' : 'l11.access.save-blocked',
      role: change.role,
    })
  }, [change, onSaveBlocked])

  // The standing line stays while the level is too narrow to edit, whatever the toast did.
  const copy = downgradeCopy(change, t)
  if (!copy) return null
  return (
    <Callout tone={copy.tone}>
      <span className="text-body">{copy.title}</span>{' '}
      <span className="text-tertiary">{copy.body}</span>
    </Callout>
  )
}
