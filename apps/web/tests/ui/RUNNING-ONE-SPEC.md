# Running one UI spec by hand

The suite is Playwright against `next dev` on a cloned database, and `npm run test:ui` boots the
server inside the runner. That shape cannot finish inside a two-minute command ceiling, and the
reason is the config, not the tests: `webServer.timeout` is 180 s, so the runner may spend the whole
ceiling waiting for `node tests/ui/setup/with-test-server.mjs` before the first test starts.

Split the two halves. Boot once, then run specs against the warm server.

## 1. Browser

Playwright's own Chromium is not installed on this box (`~/.cache/ms-playwright` is empty), so a run
fails at `browserType.launch: Executable doesn't exist at .../chrome-headless-shell`. The system
Chrome at `/usr/bin/google-chrome` works. Either `npx playwright install chromium`, or use Chrome
with a throwaway config next to the real one:

```ts
// apps/web/playwright.local-chrome.config.ts
import base from './playwright.config'
export default { ...base, use: { ...(base as { use?: Record<string, unknown> }).use, channel: 'chrome' } }
```

## 2. Server, once, in the background

```bash
cd apps/web
(nohup setsid node tests/ui/setup/with-test-server.mjs > /tmp/ui-server.log 2>&1 < /dev/null &)
```

## 3. Wait for the fixtures, not for the port

The port answering is not the same as the suite being ready. Two files have to exist, and the spec's
`storageState` and `better-sqlite3` clone both read them:

```bash
for i in $(seq 1 90); do
  [ -f data/test-dbs/ui-owner-3100.json ] && ls data/test-dbs/ui-smoke-*.db >/dev/null 2>&1 && break
  sleep 1
done
```

A cold boot took 69 s on this box; a warm one writes both files in about 6 s.

## 4. One spec, with the whole ceiling to itself

```bash
cd apps/web
npx playwright test tests/ui/<file>.spec.ts --config=playwright.local-chrome.config.ts --reporter=line
```

`reuseExistingServer` is on outside CI, so the runner sees the warm server and starts tests
immediately. A file of eight tests ran end to end in 85 s this way.

## What still blocks a green run

The storage state at `data/test-dbs/ui-owner-3100.json` has been missing mid-run even when it exists
before it: every test then fails with `Error reading storage state ... ENOENT` before it opens a
page. `data/test-dbs` is recreated on every server boot, and something removes it while a run is in
flight - so a warm server is necessary but not yet sufficient. Until that is found, a spec can be
*run* here but not *trusted* here.
