import Logo from '~/components/logo'
import { type ReactNode } from 'react'
import { usePage } from '@inertiajs/react'
import { Link } from '@adonisjs/inertia/react'
import FlashToasts from '~/components/flash_toasts'
import ThemeToggle from '~/components/theme_toggle'
import { Button } from '~/components/ui/button'
import { getCopy } from '~/i18n'

export default function MarketingLayout({ children }: { children: ReactNode }) {
  const { props } = usePage()
  const t = getCopy().nav

  return (
    <>
      <header className="absolute inset-x-0 top-0 z-10 py-5">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 sm:px-8">
          <Logo size={28} />
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {props.user ? (
              <Button asChild size="sm">
                <Link route="dashboard">{t.dashboard}</Link>
              </Button>
            ) : (
              <Button asChild variant="ghost" size="sm">
                <Link route="session.create">{t.signIn}</Link>
              </Button>
            )}
          </div>
        </div>
      </header>
      {children}
      <FlashToasts />
    </>
  )
}
