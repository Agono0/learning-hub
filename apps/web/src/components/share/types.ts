/** Shared view types for the shared-materials UI. */

export type ChannelVisibilityView = 'link' | 'invite'
export type ChannelTypeView = 'deck' | 'course'

export interface ChannelItemView {
  id: string
  content: Record<string, unknown>
  revision: number
}

export interface ChannelVersionView {
  version: number
  publishedAt: string
  changelog: string
  checksum: string
  items: ChannelItemView[]
}

export interface ChannelManifestView {
  channelId: string
  type: ChannelTypeView
  title: string
  description?: string
  authorHandle: string
  visibility: ChannelVisibilityView
  createdAt?: string
  /** Set once the publisher closed the channel; the link is dead from then on. */
  closedAt?: string | null
  currentVersion: number
  versions: ChannelVersionView[]
}

export interface SubscriptionRowView {
  channelId: string
  localVersion: number
  subscribedAt: string
  lastSyncAt: string | null
  title: string
  authorHandle: string
  contentType: string
  visibility: string
  /** Set when a sync found the channel closed; the copy is untouched. */
  closedAt?: string | null
  seenVersion: number
  hostBaseUrl: string | null
  hasPending: boolean
  /** Set when the learner left this deck (spec 10.70): the row stays, with when and what they chose. */
  endedAt?: string | null
  endOutcome?: 'keep' | 'remove' | null
  /** The ended state in the learner's words, rendered by the handler. */
  endedLine?: string | null
}

/** What the leave confirm must state before the learner acts (USB-001 rule 1). */
export interface LeaveConfirmView {
  facts: {
    channelId: string
    deckName: string
    cardCount: number
    reviewCount: number
    endedAt: string | null
    endOutcome: 'keep' | 'remove' | null
    undoOpen: boolean
  }
  confirm: {
    title: string
    intro: string
    historyNote: string
    keepLabel: string
    keepNote: string
    removeLabel: string
    removeNote: string
    confirmLabel: string
    cancelLabel: string
  }
}

export interface MergeResultView {
  addedCount: number
  updatedCount: number
  removedCount: number
  conflictCount: number
  conflicts: string[]
  newVersion: number
}

export interface SyncRecordView {
  channelId: string
  at: string
  fromVersion: number
  toVersion: number
  outcome: 'updated' | 'already-current' | 'failed'
  merge?: MergeResultView
  appliedVersions?: number[]
  errorCode?: string
  errorMessage?: string
}

export interface VersionDiffView {
  addedIds: string[]
  removedIds: string[]
  changedIds: string[]
  unchangedIds: string[]
}

export interface SyncPlanStepView {
  version: number
  publishedAt: string
  changelog: string
  /** The publisher's one-line note for this version, when they wrote one (UPN-001). */
  note?: string
  diff: VersionDiffView
}

export interface SyncPlanView {
  pending: boolean
  pendingCount: number
  steps: SyncPlanStepView[]
  preview: MergeResultView
  conflictIds: string[]
}

export interface DeckOptionView {
  id: number
  name: string
  emoji: string | null
  total: number
  due: number
  newCards: number
}

export interface InviteRowView {
  channelId: string
  tokenHash: string
  label: string
  createdAt: string
  revokedAt: string | null
}

export interface HostedChannelView {
  channelId: string
  title: string
  /** Channel content type: deck, course or template (VTB-410). */
  type: string
  currentVersion: number
  updatedAt: string
  /** Set once the publisher closed it (spec 10.109). */
  closedAt?: string | null
}

/** One item title for previews, tolerant of deck and course payloads. */
export function itemTitle(content: Record<string, unknown>): string {
  const value = content['front'] ?? content['title'] ?? content['name'] ?? content['question']
  return typeof value === 'string' && value.length > 0 ? value.slice(0, 80) : '(untitled item)'
}
