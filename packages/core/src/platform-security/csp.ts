/**
 * @file csp.ts
 * @description Content security policy and webview navigation rules (spec 25, PLAT-260).
 *
 * Pure, no I/O. The CSP restricts script, style, image, font and connect sources to the app
 * origin and named required endpoints, and its text lives in one reviewed file (rule 1). No
 * inline scripts and no dynamic script loading (rule 2). Violations report to the local
 * diagnostics log, never to a third party (rule 4).
 */

export const CSP_DIRECTIVES = [
  'script-src',
  'style-src',
  'img-src',
  'font-src',
  'connect-src',
] as const
export type CspDirective = (typeof CSP_DIRECTIVES)[number]

export interface CspFinding {
  directive: string
  problem: 'unsafe-inline' | 'unsafe-eval' | 'wildcard' | 'missing-directive'
}

/**
 * Audit a CSP source list for a directive. `script-src` forbids unsafe-inline and unsafe-eval
 * outright (rule 2); no directive allows a wildcard host (rule 1).
 */
export function auditCspDirective(
  directive: CspDirective,
  sources: readonly string[],
): CspFinding[] {
  const findings: CspFinding[] = []
  for (const source of sources) {
    if (source === '*') findings.push({ directive, problem: 'wildcard' })
    if (directive === 'script-src') {
      if (source === "'unsafe-inline'") findings.push({ directive, problem: 'unsafe-inline' })
      if (source === "'unsafe-eval'") findings.push({ directive, problem: 'unsafe-eval' })
    }
  }
  return findings
}

/** Audit a whole policy; every directive must be present (rule 1). */
export function auditCsp(policy: Partial<Record<CspDirective, readonly string[]>>): CspFinding[] {
  const findings: CspFinding[] = []
  for (const directive of CSP_DIRECTIVES) {
    const sources = policy[directive]
    if (!sources || sources.length === 0) {
      findings.push({ directive, problem: 'missing-directive' })
      continue
    }
    findings.push(...auditCspDirective(directive, sources))
  }
  return findings
}

/**
 * Where a navigation request from the webview may go (rule 3): the app origin navigates in
 * place; whitelisted external links open in the system browser; everything else blocks.
 */
export type NavigationDecision = 'navigate-in-app' | 'open-system-browser' | 'block'

export function decideNavigation(
  url: string,
  appOrigin: string,
  externalWhitelist: readonly string[],
): NavigationDecision {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return 'block'
  }
  if (parsed.origin === appOrigin) return 'navigate-in-app'
  if (externalWhitelist.some((host) => parsed.host === host || parsed.host.endsWith(`.${host}`))) {
    return 'open-system-browser'
  }
  return 'block'
}

/** Where a CSP violation report goes: the local diagnostics log, never a third party (rule 4). */
export function cspViolationDestination(): 'local-diagnostics' {
  return 'local-diagnostics'
}
