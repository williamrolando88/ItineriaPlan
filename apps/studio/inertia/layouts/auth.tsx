import Logo from '~/components/logo'
import { type ReactNode } from 'react'
import FlashToasts from '~/components/flash_toasts'
import ThemeToggle from '~/components/theme_toggle'

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="grid min-h-screen lg:grid-cols-[1.04fr_1fr]">
        <div className="flex flex-col bg-card px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-10 sm:py-8">
          <div className="flex items-center justify-between">
            <Logo size={28} />
            <div className="lg:hidden">
              <ThemeToggle />
            </div>
          </div>
          <div className="m-auto w-full max-w-86 py-8">{children}</div>
          <div className="h-5" aria-hidden="true" />
        </div>

        <aside className="hidden flex-col justify-between border-l border-border bg-background p-12 lg:flex">
          <div className="flex items-center justify-end">
            <ThemeToggle />
          </div>

          <div className="space-y-4">
            <span className="block h-0.5 w-10 bg-brand" aria-hidden="true" />
            <p className="max-w-[22ch] text-balance font-serif text-[26px] leading-snug tracking-tight text-foreground">
              Curaduría de viajes, proveedores y capturas de alojamiento en un solo lugar.
            </p>
          </div>

          <div>
            <div className="text-[15px] font-semibold tracking-tight text-foreground">
              ItineriaPlan Studio
            </div>
            <p className="mt-1.5 max-w-[38ch] text-pretty text-[13.5px] leading-relaxed text-muted-foreground">
              Captura alojamientos desde Chrome, inspecciona HTML limpio y organiza información
              clave para tus itinerarios.
            </p>
          </div>
        </aside>
      </div>
      <FlashToasts />
    </>
  )
}
