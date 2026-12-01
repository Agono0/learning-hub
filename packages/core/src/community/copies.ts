/**
 * Copying a listed item (spec SOC-703). A copy is the copier's own, editable, and never writes back
 * to the original. The credit names the author and the item: the copier can hide it from their own
 * view but a share always carries it, and the setting says so. The author's count rises once per
 * copier, not once per copy, and a withdrawn original leaves the copy readable with a notice.
 */
import type { ItemState } from './items'

export interface Credit {
  author: string
  itemId: string
  /** The item's kind, so the line reads on its own outside the library. */
  kind: string
}

/** The credit line as a person reads it: author, kind and the item it came from. */
export function creditLine(credit: Credit): string {
  return `${credit.author} · ${credit.kind} · ${credit.itemId}`
}

/**
 * A share always carries the credit. Hiding it is a view setting for the copier alone, so a share
 * built from a hidden credit still names the author.
 */
export function creditForShare(credit: Credit, _creditVisible: boolean): string {
  return creditLine(credit)
}

/** The copier's own deck screen: the credit unless they hid it. */
export function creditForOwnView(credit: Credit, creditVisible: boolean): string | null {
  return creditVisible ? creditLine(credit) : null
}

/** What the setting says, so nobody is surprised when a share still names the author. */
export function hideSettingNote(creditVisible: boolean): 'shown' | 'hidden_in_own_view_only' {
  return creditVisible ? 'shown' : 'hidden_in_own_view_only'
}

/** The author's count rises once per copier: copying the same item twice does not inflate it. */
export function countRisesOnce(alreadyCopied: boolean): boolean {
  return !alreadyCopied
}

/** A withdrawn original leaves the copy readable and says the original was withdrawn. */
export function withdrawnNotice(originalState: ItemState): string | null {
  return originalState === 'unshared' ? 'original_withdrawn' : null
}

/** A copy counts toward the copier's own library, never the author's, and the cap names itself. */
export function copyWithinLimit(copied: number, limit: number): boolean {
  return copied < limit
}

/** Editing a copy never writes back: there is no merge and no path from a copy to its original. */
export function copyWritesBack(): false {
  return false
}
