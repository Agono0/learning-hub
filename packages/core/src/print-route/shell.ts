/**
 * Which routes draw without the app shell (PRK-001 rule 1, DEF-2).
 *
 * The shell is the frame around a screen: the sidebar, the tablet rail, the phone bar and the
 * "More" sheet, plus the skip link and the background runners that belong to a screen. A printed
 * document is not a screen. Before this rule, `/print` rendered inside the shell and hid the chrome
 * with `print:hidden`, which was true of paper and false of the page: the navigation landmark was in
 * the DOM, the sidebar and the phone bar were on screen beside the sheet, and the print route's own
 * spec could only assert the absence of navigation while emulating print media.
 *
 * The rule lives in core, next to the route it describes, so the shell, the route and the specs that
 * prove either answer read one list instead of each spelling the path out. A second copy of the path
 * is a second answer waiting to disagree.
 */

/**
 * The routes that print paper and therefore draw alone: no sidebar, no rail, no phone bar, no
 * skip link, no background runners. Two routes today: `/print` (PRINT-1, PRK-001) and the printable
 * syllabus (#2560), whose own comment has said "the course outline on its own page, with nothing
 * else around it" since it was written, while the shell went on drawing around it and the promise
 * was kept by `print:hidden` alone. The list exists so a document route is a line here rather than
 * a second branch in the shell.
 */
export const SHELL_FREE_ROUTES: readonly string[] = ['/print', '/courses/course/syllabus']

/**
 * The path a route is known by, without the query, the fragment or a trailing slash. A print link
 * carries its sheet in the query (`/print?deckId=7`), and `/print/` is the same document, so both
 * have to read as the same route or the shell would come back on exactly the links people share.
 */
export function routePath(pathname: string | null | undefined): string {
  if (typeof pathname !== 'string') return ''
  const cut = pathname.search(/[?#]/)
  const path = cut >= 0 ? pathname.slice(0, cut) : pathname
  if (path === '') return ''
  const trimmed = path.replace(/\/+$/, '')
  return trimmed === '' ? '/' : trimmed
}

/**
 * Whether a route draws without the app shell.
 *
 * A route matches itself and everything under it, so a sub-page of a shell-free document stays
 * shell-free instead of appearing inside the frame one level down.
 */
export function isShellFreeRoute(pathname: string | null | undefined): boolean {
  const path = routePath(pathname)
  if (path === '') return false
  return SHELL_FREE_ROUTES.some((route) => path === route || path.startsWith(`${route}/`))
}
