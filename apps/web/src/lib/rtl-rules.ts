/**
 * Physical-direction utility classes break the mirrored (Arabic) layout. Logical
 * ones (ms-, me-, ps-, pe-, start-, end-, text-start, text-end, rounded-s-,
 * rounded-e-, border-s, border-e) mirror by themselves. Spec 22/06 REL-706.
 */
export const PHYSICAL_DIRECTION =
  /(?<![\w-])(?:-?(?:ml|mr|pl|pr)-(?:\d|\[|px|auto)|text-(?:left|right)(?![\w-])|-?(?:left|right)-(?:\d|\[|px|full|1\/2)|rounded-(?:l|r|tl|tr|bl|br)(?:-|(?![\w-]))|border-(?:l|r)(?:-\d|(?![\w-])))/g

export function countPhysicalDirection(source: string): number {
  return (source.match(PHYSICAL_DIRECTION) ?? []).length
}
