import { Anvil } from 'lucide-react'
import type { ReactNode } from 'react'

export type Page = 'atelier' | 'inventaire'

const PAGES: [Page, string][] = [
  ['atelier', 'Atelier de Forge'],
  ['inventaire', 'Inventaire'],
]

/** `children` is the page's single main action. */
export function Header({ page, children }: { page: Page; children: ReactNode }) {
  return (
    <header className="sticky top-0 z-10 border-b md:h-(--header-height) border-line bg-white">
      <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-2.5 md:grid-cols-[1fr_auto_1fr]">
        <span className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <Anvil size={24} aria-hidden /> NAILSMITH
        </span>
        <nav
          aria-label="Pages"
          className="order-last col-span-2 flex justify-center rounded-lg bg-canvas p-1 md:order-none md:col-span-1"
        >
          {PAGES.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={page === id ? 'page' : undefined}
              className="flex-1 rounded-md px-3 py-1.5 text-center font-medium whitespace-nowrap text-muted hover:text-cobalt aria-[current=page]:bg-cobalt aria-[current=page]:text-white"
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="flex justify-end">{children}</div>
      </div>
    </header>
  )
}
