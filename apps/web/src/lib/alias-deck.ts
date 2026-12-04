/**
 * WFD-007 rule 2: a mailed item that came in on an alias with a deck destination is filed under that
 * deck's name (the inbound route does it). Attaching it to a card starts on that deck, so the alias
 * carries its destination the whole way. Only when exactly one deck has that name, and only for mail:
 * a folder the person chose by hand is not a deck choice.
 */
import { normalizeFolder } from '@learning-hub/core/capture/folders-tags'

export interface AliasDeckOption {
  id: number
  name: string
}

export function aliasDeckFor(
  item: { folder?: string | null; provenance?: { surface: string } | null },
  decks: readonly AliasDeckOption[],
): AliasDeckOption | null {
  if (item.provenance?.surface !== 'mail' || !item.folder) return null
  const matches = decks.filter((d) => {
    const folder = normalizeFolder(d.name.replace(/\//g, ' '))
    return folder.ok && folder.path === item.folder
  })
  return matches.length === 1 ? (matches[0] ?? null) : null
}
