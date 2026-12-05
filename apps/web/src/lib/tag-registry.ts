/**
 * Server-side read of the live tag registry for search chips (PGS-041 rule 6).
 * Returns null when the registry table is not there yet (migration 196 not
 * registered on this database): chips are then omitted rather than every tag
 * being called dead.
 */
import * as tagsRepo from '@learning-hub/db/repos/tags'
import type { RegistryTagLite } from '@learning-hub/core/search/tag-chips'

export function liveTagRegistry(): RegistryTagLite[] | null {
  try {
    return tagsRepo.listTags().map((t) => ({ id: t.id, name: t.name, color: t.color }))
  } catch {
    return null
  }
}
