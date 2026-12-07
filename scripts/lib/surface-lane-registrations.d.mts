export type SurfaceRegistrationRoot = {
  lanes: Set<string>
  registrations: Set<string>
  fallbacks: string[]
  visited: string[]
}
export type SurfaceRegistrationResult = {
  lanes: Set<string>
  fallbacks: string[]
  byRoot: Map<string, SurfaceRegistrationRoot>
}
export function resolveSurfaceRegistrations(options: {
  surfaces: Map<string, string[]>
  readFile: (path: string) => string
  isFile: (path: string) => boolean
  aliases?: string[]
}): Map<string, SurfaceRegistrationResult>
