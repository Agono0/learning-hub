/**
 * Lane manifest for the New course surface (`/courses/new`, spec 51): the English catalog lanes its
 * files render. Derived from the files, not guessed: `npm run check:surface-lanes` fails a call site
 * whose key is in a lane this list does not name, and `tests/surface-lane-manifests.test.ts` fails a
 * lane named here that no file under this directory uses.
 */
export const APP_COURSES_NEW_LANES = ['failure-what', 'l51-course-new'] as const
