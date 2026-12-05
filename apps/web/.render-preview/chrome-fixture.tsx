/**
 * The page-building chrome, mounted outside the app so it can be photographed with the real
 * stylesheet. Every string comes from the catalog, so an English word in an Arabic shot is an app
 * defect and not the fixture's own copy. Nothing here talks to a server: the callbacks are stubs.
 *
 * Build and shoot it with `.render-preview/README.md`'s steps. The `?lang=ar` query sets the
 * interface language and the direction before the first render.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { PageCover } from '@/components/pages/designer/PageCover'
import { PageHeaderLine } from '@/components/pages/designer/PageHeaderLine'
import { PageWidthControl } from '@/components/pages/designer/PageWidthControl'
import { DesignerPageMenu } from '@/components/pages/designer/DesignerPageMenu'
import { ArchivedPageList } from '@/components/pages/designer/ArchivedPageList'
import { DeletePageUndo } from '@/components/pages/designer/DeletePageUndo'
import { BlockRowMenu } from '@/components/pages/designer/BlockRowMenu'
import { HiddenBlocksBar } from '@/components/pages/designer/HiddenBlocksBar'

const lang = new URLSearchParams(location.search).get('lang') ?? 'en'
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
try {
  window.localStorage.setItem('language.locale', JSON.stringify(lang))
} catch {
  /* Device storage may be disabled. */
}

const { t } = createTranslator(lang)

/** Two paragraphs, one of them hidden, so the bar and the row menu have something real to show. */
const rows = [
  {
    id: 'r1',
    pageId: 'p',
    parentId: null,
    type: 'paragraph',
    text: [{ t: 'Week one plan' }],
    props: {},
    position: 'a0',
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  },
  {
    id: 'r2',
    pageId: 'p',
    parentId: null,
    type: 'paragraph',
    text: [{ t: 'A hidden note' }],
    props: { hidden: true },
    position: 'a1',
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
  },
] as never

const archived = [
  {
    id: 'a1',
    workspaceId: 'w',
    parentId: null,
    kind: 'doc' as const,
    title: 'Week one notes',
    icon: null,
    cover: null,
    properties: {
      _designerArchive: {
        archived: true,
        archivedAt: new Date(2025, 11, 2).getTime(),
        position: 'm',
      },
    },
    position: 'm',
    locked: false,
    width: null,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
    deletedRootId: null,
  },
  {
    id: 'a2',
    workspaceId: 'w',
    parentId: null,
    kind: 'doc' as const,
    title: 'Reading list',
    icon: null,
    cover: null,
    properties: {
      _designerArchive: {
        archived: true,
        archivedAt: new Date(2025, 11, 1).getTime(),
        position: 'n',
      },
    },
    position: 'n',
    locked: true,
    width: null,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
    deletedRootId: null,
  },
]

function Fixture() {
  const [width, setWidth] = React.useState<number | null>(720)
  return (
    <div className="min-h-dvh">
      <div className="grid gap-6 p-4 md:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="order-2 rounded-2xl border border-neutral-200 p-3 md:order-1 dark:border-neutral-700">
          <label className="mb-2 block text-sm font-medium">{t('pagesWs.workspace')}</label>
          <p className="text-sm">Home</p>
          <p className="mt-5 border-t pt-3 text-sm">{t('pagesWs.trashCount', { count: 0 })}</p>
          <div className="mt-5 border-t pt-3">
            <ArchivedPageList
              pages={archived as never}
              onOpen={() => undefined}
              onRestore={async () => undefined}
            />
          </div>
        </aside>
        <section className="order-1 min-w-0 rounded-2xl border border-neutral-200 p-5 md:order-2 dark:border-neutral-700">
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-sm text-secondary">Week one</p>
            <DesignerPageMenu
              pageName="Week one"
              actions={{
                rename: () => undefined,
                share: () => undefined,
                archive: () => undefined,
                export: () => undefined,
                delete: () => undefined,
              }}
            />
          </div>
          <PageCover
            cover={{ url: 'https://example.test/cover.jpg' }}
            locale={lang}
            surface="page"
            onRemove={() => undefined}
          />
          <PageHeaderLine title="Week one" date="2026-12-02" locale={lang} className="mt-4" />
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <PageWidthControl width={width} locale={lang} onChange={setWidth} />
            <button className="min-h-11 rounded-xl border border-neutral-300/80 px-4 text-sm">
              {t('pagesWs.share')}
            </button>
            <button className="min-h-11 rounded-xl border border-neutral-300/80 px-4 text-sm">
              {t('pagesWs.trash')}
            </button>
          </div>
          <div className="panel mt-4 p-4 text-sm">
            <p>{t('pagesWs.archivedEmpty')}</p>
          </div>
          <div className="mt-4 space-y-1">
            <HiddenBlocksBar blocks={rows} locale={lang} onShow={() => undefined} />
            <div className="flex items-start gap-2">
              <BlockRowMenu
                locale={lang}
                canMoveUp={false}
                canMoveDown
                onHide={() => undefined}
                onMoveUp={() => undefined}
                onMoveDown={() => undefined}
              />
              <p className="min-w-0 flex-1 p-1 text-base">Week one plan</p>
            </div>
          </div>
          <DeletePageUndo onUndo={() => undefined} onExpire={() => undefined} />
        </section>
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<Fixture />)
