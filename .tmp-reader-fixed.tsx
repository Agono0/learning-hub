import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReaderBook } from '@/components/reading/ReaderBook'

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}>
    <div className="mx-auto max-w-[1100px] p-4">
      <ReaderBook sourceId={1} />
    </div>
  </QueryClientProvider>,
)
