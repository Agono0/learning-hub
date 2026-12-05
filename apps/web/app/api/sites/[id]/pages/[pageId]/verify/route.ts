// Route shim — the implementation lives in the runtime-neutral handler.
export { PATCH, POST } from '@/server/handlers/sites/[id]/pages/[pageId]/verify/route'

export const runtime = 'nodejs'
