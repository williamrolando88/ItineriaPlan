import Logo from '~/components/logo'
import { type ReactNode } from 'react'
import { House, Inbox, LogOut, Sparkles } from 'lucide-react'
import { Form } from '@adonisjs/inertia/react'
import FlashToasts from '~/components/flash_toasts'
import ThemeToggle from '~/components/theme_toggle'
import NavLink from '~/components/nav_link'
import { Button } from '~/components/ui/button'
import { getCopy } from '~/i18n'

const sidebarNavLinkClass =
  'flex h-10 items-center gap-2.5 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground aria-[current=page]:bg-brand/12 aria-[current=page]:text-brand focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/25'

const bottomNavLinkClass =
  'flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-md px-3 py-1 text-[11px] font-medium text-muted-foreground transition-colors active:bg-secondary/70 aria-[current=page]:text-brand focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/25'

export default function AppLayout({ children }: { children: ReactNode }) {
  const t = getCopy().nav

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground md:flex-row print:block print:bg-white print:text-black">
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-card md:sticky md:top-0 md:flex md:h-screen print:hidden">
        <div className="flex h-15 items-center border-b border-border px-5">
          <Logo size={28} />
        </div>

        <nav className="flex flex-1 flex-col gap-1 p-3" aria-label={t.mainAria}>
          <NavLink route="dashboard" className={sidebarNavLinkClass}>
            <House className="size-4" aria-hidden="true" />
            {t.dashboard}
          </NavLink>
          <NavLink route="captures.index" className={sidebarNavLinkClass}>
            <Inbox className="size-4" aria-hidden="true" />
            {t.captures}
          </NavLink>
          <NavLink route="social.index" className={sidebarNavLinkClass}>
            <Sparkles className="size-4" aria-hidden="true" />
            {t.social}
          </NavLink>
        </nav>

        <div className="flex items-center gap-2 border-t border-border p-3">
          <ThemeToggle />
          <Form route="session.destroy" className="flex-1">
            <Button type="submit" variant="secondary" size="sm" className="w-full">
              <LogOut className="size-3.5" aria-hidden="true" />
              {t.logout}
            </Button>
          </Form>
        </div>
      </aside>

      {/* Mobile sticky compact header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-card/95 px-4 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] backdrop-blur-md md:hidden print:hidden">
        <Logo size={26} />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Form route="session.destroy">
            <Button
              type="submit"
              variant="outline"
              size="icon"
              aria-label={t.logout}
              title={t.logout}
              className="bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <LogOut className="size-4" aria-hidden="true" />
            </Button>
          </Form>
        </div>
      </header>

      {/* Main workspace */}
      <main className="flex min-w-0 flex-1 bg-background pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-0 print:bg-white print:pb-0">
        {children}
      </main>

      {/* Mobile fixed bottom navigation */}
      <nav
        aria-label={t.mobileAria}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden print:hidden"
      >
        <div className="grid h-14 grid-cols-3 gap-1 px-3">
          <NavLink route="dashboard" className={bottomNavLinkClass}>
            <House className="size-4.5" aria-hidden="true" />
            <span>{t.dashboard}</span>
          </NavLink>
          <NavLink route="captures.index" className={bottomNavLinkClass}>
            <Inbox className="size-4.5" aria-hidden="true" />
            <span>{t.captures}</span>
          </NavLink>
          <NavLink route="social.index" className={bottomNavLinkClass}>
            <Sparkles className="size-4.5" aria-hidden="true" />
            <span>{t.social}</span>
          </NavLink>
        </div>
      </nav>

      <FlashToasts />
    </div>
  )
}
