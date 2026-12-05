/**
 * Next.js instrumentation hook. On the Node server runtime only, register the connect-time
 * pinned fetch for bounded URL fetches (calendar import, article ingest) and the pinned POST
 * transport for deliveries (webhook and site-event sends). The dynamic import keeps `node:`
 * modules out of the edge, browser and Tauri static-export bundles.
 *
 * Lives in `src/` because the app uses a src directory (Next ignores a root-level file then).
 * bounded-fetch ALSO fails closed on any Node runtime with no pinned fetch registered, so a
 * missing or failed registration cannot silently fall back to the global fetch. The delivery
 * sender fails closed the same way through `pinned-sender`.
 *
 * It also refuses to boot on a mail webhook token that is present but unusable (empty, padded, or
 * shorter than the floor in `mailWebhookTokenProblem`). Left to the first delivery, that mistake is
 * a 401 to the mail system and invitations that sit at "sending" with nothing naming the variable;
 * at boot it is one sentence an operator can act on. Unset stays legal: the route answers 503 and
 * says mail events are not configured.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const [{ setPinnedFetch }, { setPinnedSender }, pin, mail] = await Promise.all([
    import('./server/bounded-fetch'),
    import('./server/pinned-sender'),
    import('./server/pinned-fetch-node'),
    import('@learning-hub/core/admin/invite-mail'),
    // Registers the Arabic catalog for every handler before the first request (see the module).
    import('./server/register-catalogs'),
  ])
  const tokenProblem = mail.mailWebhookTokenProblem(process.env[mail.MAIL_WEBHOOK_TOKEN_ENV])
  if (tokenProblem) throw new Error(`[mail-webhook] ${tokenProblem}`)
  setPinnedFetch(pin.createPinnedNodeFetch())
  // A delivery POSTs a body, which the fetch wrapper refuses on purpose; the POST transport is the
  // same resolver and the same refusal with a body.
  setPinnedSender(pin.createPinnedNodePost())
}
