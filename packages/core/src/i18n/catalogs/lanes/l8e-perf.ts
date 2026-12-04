/**
 * Message keys owned by the performance lane (spec 16.40, SPD-003 and SPD-008).
 * Add this lane's keys here, in both locales, and nowhere else.
 *
 * The reason strings a reader sees under a budget or a finding are catalog keys, not the English
 * prose stored in `budgets.json` and `scripts/perf-eager-baseline.json`. Those files stay the data
 * source: they are read by the release record and by the gate, which have no locale. The panel asks
 * for the key first and falls back to the stored sentence, so an Arabic screen never shows English
 * because a translation was forgotten, and a new package shows its reason instead of an empty cell.
 */
export const en: Record<string, string> = {
  'l8e.perf.title': 'Performance',
  'l8e.perf.intro':
    'What this page downloaded, what its budget is, and what the app loads before anyone asks for it. A budget is stated per kind of screen, not per route: a new screen inherits the budget of the kind of thing it is.',
  'l8e.perf.budget.heading': 'Budget by kind of screen',
  'l8e.perf.budget.column.screen': 'Screen',
  'l8e.perf.budget.column.budget': 'Budget',
  'l8e.perf.budget.column.routes': 'Routes',
  'l8e.perf.budget.column.why': 'Why this number',
  'l8e.perf.thisPage.heading': 'This page',
  'l8e.perf.thisPage.measured':
    'This page downloaded {kb} of JavaScript against a {budget} budget for a {surface} screen.',
  'l8e.perf.thisPage.requests':
    '{count, plural, one {# script file} other {# script files}}, measured in this browser just now.',
  'l8e.perf.thisPage.unmeasured':
    'This page is not measured. Its budget is {budget} for a {surface} screen, and a number only comes from a browser that reports what it downloaded.',
  'l8e.perf.thisPage.noTiming':
    'The browser reported no transfer size for the scripts on this page, so there is nothing honest to show. That happens when the response came from the cache or from another origin without timing headers.',
  'l8e.perf.thisPage.devBuild':
    'This is a development build: the files are not minified or compressed, so the number is not comparable to the budget.',
  'l8e.perf.thisPage.budgetOnly': 'Budget {budget} for a {surface} screen.',
  'l8e.perf.debt.heading': 'Loaded before it is needed',
  'l8e.perf.debt.empty': 'No heavy package reaches a route before someone asks for it.',
  'l8e.perf.debt.note':
    'A package imported directly cannot be dropped by the bundler. One reached only through a barrel can be, so those are listed separately and are not counted as shipped bytes.',
  'l8e.perf.debt.direct': 'direct',
  'l8e.perf.debt.indirect': 'through a barrel',
  'l8e.perf.debt.routes': '{count, plural, one {# route} other {# routes}}',
  'l8e.perf.debt.via': 'via {file}',
  'l8e.perf.debt.viaLabel': 'via',
  'l8e.perf.heavy.heading': 'Heavy packages and where they may load',
  'l8e.perf.heavy.column.package': 'Package',
  'l8e.perf.heavy.column.weight': 'Published size',
  'l8e.perf.heavy.column.rule': 'Rule',
  'l8e.perf.heavy.onDemand': 'On demand only',
  'l8e.perf.heavy.always': 'Always allowed',
  'l8e.perf.heavy.allowedOn': 'Allowed on {routes}',
  'l8e.perf.heavy.weightNote':
    'Published size is the whole npm tarball, for ranking only. The budget is compared against bytes measured in the browser, never against this column.',
  'l8e.perf.scan.taken': 'Scanned {date} at {commit}, {pages} pages.',
  'l8e.perf.scan.unknownCommit': 'Scanned {date}, {pages} pages.',
  'l8e.perf.scan.missing': 'No saved scan yet. Run npm run check:perf to write one.',
  'l8e.perf.record.note':
    'One record per release, with the device and the method, lives in docs/perf.',
  'l8e.perf.surface.study': 'Study',
  'l8e.perf.surface.reader': 'Reading',
  'l8e.perf.surface.studio': 'Studio',
  'l8e.perf.surface.scene': '3D scene',
  'l8e.perf.surface.settings': 'Settings',
  'l8e.perf.surface.admin': 'Admin',
  'l8e.perf.surface.auth': 'Sign-in and shared links',
  'l8e.perf.surface.other': 'Unclassified',
  'l8e.perf.status.under': 'Under budget',
  'l8e.perf.status.over': 'Over budget',
  'l8e.perf.status.unmeasured': 'Not measured',
  'l8e.perf.status.invalid': 'Not a usable number',
  'l8e.perf.verdict.under': '{kb} of {budget}, {diff} left.',
  'l8e.perf.verdict.over': '{kb} of {budget}, {diff} over.',
  'l8e.perf.budget.why.study':
    'The daily loop. A learner opens it several times a day on a phone, often on mobile data.',
  'l8e.perf.budget.why.reader':
    'Reading is the lightest surface in the product: text, a highlight layer and nothing else.',
  'l8e.perf.budget.why.studio':
    'A studio is a working surface with a canvas, a graph or a 3D scene.',
  'l8e.perf.budget.why.scene':
    'A 3D scene route paints a WebGL canvas as its content: the engine is the page.',
  'l8e.perf.budget.why.settings':
    'Settings is visited rarely and read slowly. A large first load here buys nothing.',
  'l8e.perf.budget.why.admin':
    'Owner and workspace surfaces are used on a desktop by an administrator.',
  'l8e.perf.budget.why.auth':
    'A sign-in or public share page is the first thing a person sees, so it has the least room to be heavy.',
  'l8e.perf.budget.why.other': 'The default for a route no rule names.',
  'l8e.perf.debt.why.three': 'A WebGL engine. Only a 3D route needs it.',
  'l8e.perf.debt.why.dnd-kit-core':
    'Drag and drop. Only a surface that actually drags something needs it.',
  'l8e.perf.debt.why.react-markdown':
    'A markdown renderer with a remark and rehype pipeline, reached through the `@/ui` barrel.',
  'l8e.perf.debt.why.katex': 'Math typesetting, reached through the editor renderer registry.',
  'l8e.perf.debt.why.rehype-katex':
    'Part of the markdown pipeline in src/ui/Markdown.tsx, reached through `@/ui`.',
  'l8e.perf.debt.why.remark-math':
    'The math plugin in the same markdown pipeline, reached through `@/ui`.',
}
