import { pagesRequest } from './pages-api'
import type { ApplyMode } from '@learning-hub/core/pages/template-apply'

/** Apply a template to an open page (spec 04 PGS-262). The server records the apply and saves the body. */
export function applyTemplateToPage(
  workspaceId: string,
  pageId: string,
  input: { templateId: string; mode: ApplyMode; caret?: number; values?: Record<string, string> },
) {
  return pagesRequest<{ templateVersion: number; unfilled: string[] }>(
    `pages/${encodeURIComponent(pageId)}/apply-template`,
    workspaceId,
    'POST',
    input,
  )
}
