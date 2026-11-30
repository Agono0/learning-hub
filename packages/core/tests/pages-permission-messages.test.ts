import { describe, expect, it } from 'vitest'
import {
  PERMISSION_MESSAGES,
  announcementFor,
  lockMessage,
  messageFor,
  messageIdForServerCode,
  planLimitMessage,
  type PermissionMessageId,
} from '../src/pages/permission-messages'

describe('permission messages', () => {
  const ids = Object.keys(PERMISSION_MESSAGES) as PermissionMessageId[]

  it('has every message in English and Arabic with all three parts', () => {
    for (const id of ids) {
      const message = PERMISSION_MESSAGES[id]
      for (const language of ['en', 'ar'] as const) {
        const text = message[language]
        expect(text.action.length, `${id} ${language} action`).toBeGreaterThan(0)
        expect(text.reason.length, `${id} ${language} reason`).toBeGreaterThan(0)
        expect(text.nextStep.length, `${id} ${language} next step`).toBeGreaterThan(0)
      }
      const placeholders = (value: string): string[] =>
        [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? '').sort()
      expect(placeholders(message.en.nextStep), `${id} placeholders`).toEqual(
        placeholders(message.ar.nextStep),
      )
    }
  })

  it('names the owner only when the viewer may see them', () => {
    const named = lockMessage({ lock: 'full', viewerCanSeeOwner: true, ownerName: 'Omar' })
    expect(named.nextStep).toBe('Ask Omar to unlock it.')
    const hidden = lockMessage({ lock: 'full', viewerCanSeeOwner: false, ownerName: 'Omar' })
    expect(hidden.nextStep).toBe('Ask a manager to unlock it.')
    expect(hidden.nextStep).not.toContain('Omar')
  })

  it('announces a lock at once and a refusal politely', () => {
    expect(lockMessage({ lock: 'partial', viewerCanSeeOwner: false }).announce).toBe('assertive')
    expect(messageFor({ id: 'page.denied.view' }).announce).toBe('polite')
    const announced = announcementFor(lockMessage({ lock: 'partial', viewerCanSeeOwner: false }))
    expect(announced.politeness).toBe('assertive')
    expect(announced.text).toContain('unlock')
  })

  it('names the plan limit and points at the plan page', () => {
    const message = planLimitMessage({ limit: 5 })
    expect(message.reason).toBe('Your plan allows up to 5.')
    expect(message.planHref).toBe('/settings/plan')
  })

  it('writes Arabic as full sentences', () => {
    const message = messageFor({ id: 'page.denied.edit', language: 'ar' })
    expect(message.reason).toBe('صلاحيتك لا تشمل التحرير.')
  })

  it('maps a server refusal to the same catalog id as the client check', () => {
    expect(messageIdForServerCode('no_edit')).toBe('page.denied.edit')
    expect(messageIdForServerCode('page_locked_full')).toBe('page.locked.full')
    expect(messageIdForServerCode('something_else')).toBeNull()
  })
})
