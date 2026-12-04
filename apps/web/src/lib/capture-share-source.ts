/**
 * The app a share came from, read from the share address (CAP-35). The share sheet knew this
 * (`readShareFromAddress` read `app`) and threw it away; this reader is the one place that trims it,
 * so the sheet can pass `sourceApp` in its capture request and the server writes it with the row.
 */
import { sourceApp } from '@learning-hub/core/capture/provenance'

/** The trimmed app name from `?app=`, or null when the platform did not name one. */
export function readShareSourceApp(search: string | URLSearchParams): string | null {
  const q = typeof search === 'string' ? new URLSearchParams(search) : search
  const named = sourceApp(q.get('app'))
  return named.known ? named.sourceApp : null
}

/** The `sourceApp` field of a capture request body: present only when the app is named. */
export function shareSourceField(name: string | null): { sourceApp?: string } {
  const named = sourceApp(name)
  return named.known ? { sourceApp: named.sourceApp.slice(0, 120) } : {}
}
