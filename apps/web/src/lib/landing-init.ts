/**
 * Pre-paint landing redirect (`appearance.landing-page`, spec 13 SET-021 to
 * SET-027).
 *
 * The setting decides which page the app opens on: Today, the planner, or the
 * last page the learner visited. It has to be decided before first paint, or
 * the learner sees Today flash and then get moved, so it lives in an inline
 * script beside the theme and locale ones. It is a client script on purpose:
 * the desktop build runs `output: 'export'`, so a server redirect or middleware
 * would not exist there, and this path has to work in both.
 *
 * The redirect fires only on the exact root path. A deep link, a bookmark or a
 * refresh anywhere else is never bounced, because a landing preference is about
 * where the app starts, not a rule about where the learner may go.
 *
 * `last_visited` refuses a target the app has no business landing on: the root
 * itself, settings, and anything that is not an internal path. When the stored
 * path is missing or refused it falls back to Today, which is the default and
 * the behaviour of everyone who never opened the setting.
 *
 * A stored path can also stop existing (a deleted deck, a removed course). The
 * script cannot know that at boot, so the app's own 404 answers it once and
 * clears the stored path, and the next launch lands on Today. Deliberate, and
 * it cannot loop: the redirect target is forgotten the first time it misses.
 */

export type LandingChoice = 'today' | 'planner' | 'last_visited'

export const LANDING_SETTING_ID = 'appearance.landing-page'

/** Where the last visited page is remembered (the tracker writes it). */
export const LAST_PATH_KEY = 'appearance.last-path'

/** Paths a landing choice must never send someone to. */
const REFUSED_PREFIXES = ['/settings']

/**
 * True when `path` is somewhere the app may land: internal, absolute, not the
 * root, and not settings. Landing in settings after every launch is almost
 * never what "last page I visited" means.
 */
export function isLandingTarget(path: string | null | undefined): path is string {
  if (typeof path !== 'string' || path === '') return false
  if (!path.startsWith('/') || path.startsWith('//')) return false
  if (path === '/') return false
  return !REFUSED_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))
}

/**
 * The path to send the root to, or null to stay on Today. Pure so the script
 * and the tests share one rule.
 */
export function resolveLandingPath(
  choice: string | null | undefined,
  lastPath: string | null | undefined,
): string | null {
  if (choice === 'planner') return '/planner'
  if (choice === 'last_visited') return isLandingTarget(lastPath) ? lastPath : null
  return null
}

/**
 * Inline script (plain ES5), same shape as the theme and locale ones. Fails
 * silent: a broken value leaves the learner on Today.
 */
export const LANDING_INIT_SCRIPT = `(function(){try{if(location.pathname!=='/')return;function g(k){var v=localStorage.getItem(k);return v===null?null:JSON.parse(v)}var c=g('appearance.landing-page');var p=null;if(c==='planner'){p='/planner'}else if(c==='last_visited'){var l=g('appearance.last-path');if(typeof l==='string'&&l!=='/'&&l.charAt(0)==='/'&&l.charAt(1)!=='/'&&l.indexOf('/settings')!==0){p=l}}if(p){location.replace(p)}}catch(e){}})();`
