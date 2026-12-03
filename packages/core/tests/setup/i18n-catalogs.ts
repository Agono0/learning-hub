/**
 * Every catalog registered for the suite, the way the server has them.
 *
 * The browser loads a non-English catalog on demand (see src/i18n/catalogs/registry.ts), so a test
 * that reads `CATALOGS.ar` would otherwise see the empty placeholder. Production code does the same
 * registration through `catalogs/eager`, imported once by the API layer.
 */
import '../../src/i18n/catalogs/eager'
