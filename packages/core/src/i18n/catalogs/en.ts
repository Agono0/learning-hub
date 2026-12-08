/**
 * English message catalog. Keys for ambient audio, mixer UI, tonal safety
 * disclosure and the settings sections. Arabic: ./ar.ts. Every registry
 * label and generator name resolves here; a missing key is a build failure
 * (see tests/i18n-catalog.test.ts).
 */
import { LEGACY_EN } from './legacy-en'
import { LANE_EN } from './lanes'

export { LEGACY_EN }

/**
 * The whole English catalog: the legacy keys, then every lane key on top. Nothing a route reaches
 * imports this module (the registry starts from ./en-core and loads lanes per surface); the
 * server, the tests and the parity scripts read it when they need every key at once.
 *
 * The lane import above is the whole-catalog edge, and it stays on purpose. Before deleting it to
 * save bytes, read the DECISION note in apps/web/src/server/register-catalogs.ts. The short
 * version: no route reaches this module, the client pays per lane through ./lanes/lane-loaders,
 * and cutting this edge cannot move a route's bytes while it does take away the words the server
 * render needs.
 */
export const en: Record<string, string> = { ...LEGACY_EN, ...LANE_EN }
