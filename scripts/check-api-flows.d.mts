/** Types for scripts/check-api-flows.mjs (audit backlog B4). */
export interface ApiCall {
  path: string
  file: string
  line: number
}
export function collectRoutes(apiDir: string): string[][]
export function toSegments(raw: string): string[]
export function routeResolves(routes: string[][], segments: string[]): boolean
export function collectCalls(webDir: string): ApiCall[]
export interface UnreadableCall {
  kind: 'concatenated' | 'dynamic'
  file: string
  line: number
}
export function collectUnreadable(webDir: string): UnreadableCall[]
export function findDangling(root: string): {
  routes: number
  calls: number
  dangling: ApiCall[]
  unreadable: UnreadableCall[]
}
