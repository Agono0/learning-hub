# Telemetry environment variables

Everything here is optional. An app with none of these set is a working app that sends nothing:
each half is inert on its own, and `TELEMETRY_OFF` turns off everything that reads it.

There are two kinds of variable here, and they behave differently at deploy:

- **Runtime.** Read from `process.env` when the server needs them. `heroku config:set` and a restart
  is enough.
- **Build-time.** `NEXT_PUBLIC_*` is inlined into the browser bundle by Next when the app is built.
  Set it before the deploy that builds, and changing it needs another deploy, not a restart.

The two services themselves are self-hosted (GlitchTip, Umami), so "where it runs" is a URL the app
talks to, not a vendor. Section 11 of `PLAN.md` has the hosting options and what each costs.

## Order to set them in

1. Deploy GlitchTip and Umami first. Until they exist there is nothing to point at.
2. In GlitchTip: create the org, two projects (`learning-hub-web`, `learning-hub-server`), copy
   each project's DSN.
3. In Umami: create the website, copy its website id (a UUID).
4. `heroku config:set` everything below, including the two `NEXT_PUBLIC_*` values, **then** deploy.
   The deploy is what bakes the browser values in.
5. Check: one error in each GlitchTip project, one pageview in Umami's realtime view, one custom
   event.

## Variables

### GlitchTip (errors)

| Variable | Kind | Used by | What it is for | If it is missing |
| --- | --- | --- | --- | --- |
| `GLITCHTIP_DSN` | runtime | Next server, headless REST server, worker | the DSN of the project that server-side errors go to: `https://<key>@<host>/<project id>` | server errors are a console line and nothing else, and the crash route drops browser reports quietly |
| `GLITCHTIP_ENVIRONMENT` | runtime | same | `production`, `staging`, or anything you want to filter by | `production` |
| `GLITCHTIP_RELEASE` | runtime | same | the version an issue is filed against. Set the literal value (`heroku config:set GLITCHTIP_RELEASE=v42`); Heroku does not expand `$HEROKU_RELEASE_VERSION` in a config var, and the app would send that string as written | the app version from `package.json` |
| `GLITCHTIP_TRACES_SAMPLE_RATE` | runtime | Next server | fraction of API requests that become a transaction, `0`–`1`. Start at `0.01` | `0` (no transactions; errors still send) |
| `TELEMETRY_OFF` | runtime | Next server, headless REST server | `1` stops the server-side reporter and closes the crash route, whatever else is set | unset |

There is **no** `NEXT_PUBLIC_GLITCHTIP_DSN`, and there should not be one: a DSN in the browser
bundle is a write key handed to every visitor. Browser crash reports go to this app's own
`POST /api/v1/telemetry/crash`, and that route forwards them server-side with `GLITCHTIP_DSN`. Same
origin, no CORS, no public variable, nothing else needs to be reachable.

`TELEMETRY_OFF` is read by the Next server and the headless REST server. It is **not** read by the
Cloudflare Worker, which has its own configuration: to stop the worker forwarding, remove its
`GLITCHTIP_DSN`.

A DSN is not a secret the way a token is: it can only write events to one project. Treat it as
public and never paste a GlitchTip **auth token** here — that one can read.

### Umami (analytics)

| Variable | Kind | Used by | What it is for | If it is missing |
| --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_UMAMI_HOST` | build-time | browser | origin of the Umami instance, `https://stats.example.com` (no trailing slash needed) | no analytics at all |
| `NEXT_PUBLIC_UMAMI_WEBSITE_ID` | build-time | browser | the website's id, a UUID | no analytics at all |

Both are needed together: a host without an id, or an id without a host, is an inert service, not a
request to nowhere.

Umami is browser-only in this build. Nothing sends a server-side event, so there is no server-side
host or website id to set; a `UMAMI_HOST` or `UMAMI_WEBSITE_ID` in the environment is parsed by
`packages/core/src/telemetry/config.ts` and then never used.

`privacy.analytics.mode` is a per-device setting, not an environment variable: `off` means no
request leaves the device at all, and the browser's Do Not Track or Global Privacy Control signal
has the same effect.

Two keys carry that consent and both are required. `privacy.telemetry` is the switch on settings >
privacy, which is the one a person can see and press; `privacy.analytics.mode` is the device key the
analytics module reads. Until #5882 only the device key was consulted, so the switch said off while
the counts went out, and the key had no control on any screen. The switch now vetoes on its own, the
privacy row writes both keys together, and the default a person sees is the default that governs.

### The worker

The Cloudflare Worker reads its own `GLITCHTIP_DSN`, `GLITCHTIP_ENVIRONMENT` and `GLITCHTIP_RELEASE`
from its bindings (`wrangler secret put` or `[vars]`), not from Heroku. It is only in the path when
something routes to it; with the crash route above, a Heroku-only deployment never needs it.

## What is never sent, whatever is configured

- no request or response bodies, no headers, no cookies, no authorization
- no email, name, handle or any other identifier beyond the public id or the per-device id
- no card, note, chat or message text
- no query strings (they are stripped from every path, in both tools)
- no user id at all unless the public id is already exposed to the client

## What the app logs

Nothing at boot. `describeTelemetry` in `packages/core/src/telemetry/config.ts` builds one line
saying what is on and which variable was rejected, and it never contains a value, but no app code
calls it yet: it is exercised by tests only. Today a misconfigured variable is silent.
