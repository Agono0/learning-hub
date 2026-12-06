/**
 * @file pager.ts
 * @description Offset stepping for the card browser: Previous and Next move by the page size the
 * server actually served (it can clamp the one asked for), never by a module constant.
 */
export function previousOffset(offset: number, served: number): number {
  return Math.max(0, offset - served)
}

export function nextOffset(offset: number, served: number): number {
  return offset + served
}
