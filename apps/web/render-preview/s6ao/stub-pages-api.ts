/** @/lib/pages-api for the S6-AO harness: the inline comment threads the panel asks for. */
import { threads } from './fixtures'

export interface WorkspaceSummary {
  id: string
  name: string
  deletedAt: number | null
}

export async function pagesRequest<T>(): Promise<T> {
  return { threads } as unknown as T
}

export function searchPages() {
  return Promise.resolve({ pages: [] })
}

export function fetchPageAnchors() {
  return Promise.resolve({})
}
