/**
 * Review mode for a document (spec 18/36 CMT-001).
 *
 * Review mode narrows a document's tool set to the marks that comment on it - comment, highlight,
 * stamp and ink - so a document can be marked up without being edited. The original is never
 * written: the mode is a view over the same file, and leaving it leaves the file as it was and the
 * marks in place.
 *
 * The mode is per document, not per session and not per account. Two documents open side by side
 * can be in different modes, and a reader who opens a document tomorrow finds the mode they left it
 * in. A document with no recorded mode is read mode, which is the tool set everyone already had.
 */

/** The tools review mode keeps. Everything else is not offered while the document is in review. */
export const REVIEW_TOOLS = ['comment', 'highlight', 'stamp', 'ink'] as const

export type ReviewTool = (typeof REVIEW_TOOLS)[number]

/** Every tool a document surface can offer. The list exists so a refusal can name what was asked. */
export const DOCUMENT_TOOLS = [
  'comment',
  'highlight',
  'stamp',
  'ink',
  'textEdit',
  'format',
  'reorder',
  'deleteBlock',
] as const

export type DocumentTool = (typeof DOCUMENT_TOOLS)[number]

export type ReviewMode = 'read' | 'review'

export const DEFAULT_MODE: ReviewMode = 'read'

/** Why a tool is not available in the current mode, or null when it is. */
export type ToolRefusal = 'text-edit-in-review'

export function isReviewTool(tool: string): tool is ReviewTool {
  return (REVIEW_TOOLS as readonly string[]).includes(tool)
}

export function allowedTools(mode: ReviewMode): readonly DocumentTool[] {
  return mode === 'review' ? REVIEW_TOOLS : DOCUMENT_TOOLS
}

export function isToolAllowed(mode: ReviewMode, tool: DocumentTool): boolean {
  return mode === 'review' ? isReviewTool(tool) : true
}

/**
 * The sentence a surface shows when a tool is asked for and is not there. Null means the tool is
 * allowed, so a caller renders the tool and not a message.
 */
export function toolRefusal(mode: ReviewMode, tool: DocumentTool): ToolRefusal | null {
  return mode === 'review' && !isReviewTool(tool) ? 'text-edit-in-review' : null
}

/** Per-document modes, keyed by document id. A missing entry is read mode. */
export type ModeMap = Readonly<Record<string, ReviewMode>>

export function modeOf(modes: ModeMap, documentId: string): ReviewMode {
  return modes[documentId] ?? DEFAULT_MODE
}

/** Set one document's mode, leaving every other document's alone. */
export function setMode(modes: ModeMap, documentId: string, mode: ReviewMode): ModeMap {
  return { ...modes, [documentId]: mode }
}

/** A document that is not in review mode offers text edit; one that is never does. */
export function textEditOffered(mode: ReviewMode): boolean {
  return mode !== 'review'
}

/**
 * Review mode never writes the original file, whichever tool is used. A mark is stored beside the
 * document, so there is no path from a mark to the file's bytes and nothing to guard at write time.
 */
export function originalEditable(mode: ReviewMode): boolean {
  return mode !== 'review'
}

/** The banner key a surface shows while the mode is on; null in read mode, where there is no banner. */
export function bannerKey(mode: ReviewMode): 'review.banner.on' | null {
  return mode === 'review' ? 'review.banner.on' : null
}
