/**
 * COL-021: the collaboration category of the notification center — mention, reply, resolution,
 * access granted/removed, assignment and review request, each a per-event channel that the
 * delivery policy and the append-only log already understand.
 */
import { describe, expect, it } from 'vitest'
import {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_CHANNEL_IDS,
  defaultNotificationPrefs,
  notificationLogEntrySchema,
} from '../src/notification-center'

const COLLAB_CHANNELS = [
  'collab_mention',
  'collab_reply',
  'collab_resolution',
  'collab_access_granted',
  'collab_access_removed',
  'collab_assignment',
  'collab_review_request',
] as const

describe('collab notification category', () => {
  it('adds a collab category whose seven event channels sit under it', () => {
    expect(NOTIFICATION_CATEGORIES).toContain('collab')
    for (const id of COLLAB_CHANNELS) {
      expect(NOTIFICATION_CHANNEL_IDS).toContain(id)
      expect(NOTIFICATION_CHANNELS[id].category).toBe('collab')
    }
  })

  it('buzzes the OS only for events addressed to you: mention, assignment, review request', () => {
    expect(NOTIFICATION_CHANNELS.collab_mention.defaultViaOs).toBe(true)
    expect(NOTIFICATION_CHANNELS.collab_assignment.defaultViaOs).toBe(true)
    expect(NOTIFICATION_CHANNELS.collab_review_request.defaultViaOs).toBe(true)
    expect(NOTIFICATION_CHANNELS.collab_reply.defaultViaOs).toBe(false)
    expect(NOTIFICATION_CHANNELS.collab_resolution.defaultViaOs).toBe(false)
    expect(NOTIFICATION_CHANNELS.collab_access_granted.defaultViaOs).toBe(false)
    expect(NOTIFICATION_CHANNELS.collab_access_removed.defaultViaOs).toBe(false)
  })

  it('ships every collab channel enabled in the default prefs', () => {
    const prefs = defaultNotificationPrefs()
    for (const id of COLLAB_CHANNELS) {
      expect(prefs.channels[id]).toEqual({
        enabled: NOTIFICATION_CHANNELS[id].defaultEnabled,
        viaOs: NOTIFICATION_CHANNELS[id].defaultViaOs,
      })
    }
  })

  it('accepts collab channels in the append-only log schema', () => {
    const parsed = notificationLogEntrySchema.parse({
      channel: 'collab_mention',
      title: 'Maya mentioned you',
      body: 'Can you look at this?',
      actionUrl: null,
      decision: 'deliver',
      createdAt: new Date().toISOString(),
    })
    expect(parsed.channel).toBe('collab_mention')
  })
})
