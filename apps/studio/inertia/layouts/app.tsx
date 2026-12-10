import Logo from '~/components/logo'
import { type ReactNode } from 'react'
import { FolderKanban, House, Inbox, LogOut } from 'lucide-react'
import { Form } from '@adonisjs/inertia/react'
import FlashToasts from '~/components/flash_toasts'
import ThemeToggle from '~/components/theme_toggle'
import NavLink from '~/components/nav_link'
import { Button } from '~/components/ui/button'

const subnavLinkClass =
  'relative inline-flex h-full shrink-0 items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-transparent aria-[current=page]:after:bg-brand'

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground print:bg-white print:text-black">
      <header className="h-15 border-b border-border bg-card print:hidden">
        <div className="mx-auto flex h-full w-full max-w-6xl items-center justify-between px-4 sm:px-8">
          <Logo size={28} />
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Form route="session.destroy">
              <Button type="submit" variant="secondary" size="sm">
                <LogOut className="size-3.5" aria-hidden="true" />
                Log out
              </Button>
            </Form>
          </div>
        </div>
      </header>

      <nav className="h-12 border-b border-border bg-card/80 backdrop-blur-xs print:hidden">
        <div className="mx-auto flex h-full w-full max-w-6xl items-center gap-6 overflow-x-auto overflow-y-hidden px-4 sm:px-8">
          <NavLink route="dashboard" className={subnavLinkClass}>
            <House className="size-3.5" aria-hidden="true" />
            Dashboard
          </NavLink>
          <NavLink route="projects.index" className={subnavLinkClass}>
            <FolderKanban className="size-3.5" aria-hidden="true" />
            Proyectos
          </NavLink>
          <NavLink route="captures.index" className={subnavLinkClass}>
            <Inbox className="size-3.5" aria-hidden="true" />
            Capturas
          </NavLink>
        </div>
      </nav>

      <main className="flex flex-1 bg-background print:bg-white">{children}</main>
      <FlashToasts />
    </div>
  )
}
