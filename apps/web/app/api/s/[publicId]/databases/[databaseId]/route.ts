// Route shim — the implementation lives in the runtime-neutral handler.
export { GET } from '@/server/handlers/s/[publicId]/databases/[databaseId]/route'

export const runtime = 'nodejs'
