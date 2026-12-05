// Route shim — the implementation lives in the runtime-neutral handler.
export { PATCH, DELETE } from '@/server/handlers/sites/[id]/databases/[databaseId]/route'

export const runtime = 'nodejs'
