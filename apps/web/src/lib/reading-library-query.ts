'use client'

/**
 * The one whole-library read that `/reading`'s panels share.
 *
 * Three surfaces on that page used to ask for the same list as the page opened: the shelf's own
 * scoped list, the progress panel's counts and export, and the privacy panel's retention preview.
 * The shelf keeps its own read - it is filtered and paged by the server, so it is a page of the
 * library rather than the library - but the two panels want exactly the same thing: every source,
 * with the fields the shelf's rows do not carry (`lastReadAt`, `addedAt`). They share this query
 * instead of each asking for it, so one page open reads the library once for both of them.
 *
 * The key is `['sources']`, which is the key the page already invalidates after a mutation, so a
 * saved position or a new source reaches both panels without a second fetch of its own.
 */
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'

/** One row of `/api/reading`'s list answer, as the whole-library surfaces read it. */
export interface LibrarySourceRow {
  id: number
  kind: string
  title: string
  url?: string | null
  content?: string
  priority: number
  position: number
  status: string
  addedAt?: string
  lastReadAt?: string | null
}

export function useLibrarySources() {
  return useQuery({
    queryKey: ['sources'],
    queryFn: async () =>
      (await apiGet<{ sources?: LibrarySourceRow[] }>('/api/reading')).sources ?? [],
  })
}
