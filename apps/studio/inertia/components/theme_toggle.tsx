import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { usePage } from '@inertiajs/react'
import { getCopy } from '~/i18n'
import { Button } from '~/components/ui/button'

const COOKIE = 'app_theme'
const ONE_YEAR = 60 * 60 * 24 * 365

export default function ThemeToggle() {
  const page = usePage()
  const [theme, setTheme] = useState<'light' | 'dark'>(page.props.preferences?.theme ?? 'light')
  const t = getCopy().common

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    document.documentElement.setAttribute('data-theme', next)
    document.cookie = `${COOKIE}=${next}; path=/; max-age=${ONE_YEAR}; samesite=lax`
  }

  const isDark = theme === 'dark'
  const label = isDark ? t.switchToLightTheme : t.switchToDarkTheme

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="relative bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
    >
      <Sun
        className={`size-4 transition-all duration-300 ${
          isDark ? 'scale-100 opacity-100 blur-none' : 'scale-50 opacity-0 blur-[2px]'
        }`}
        aria-hidden="true"
      />
      <Moon
        className={`absolute size-4 transition-all duration-300 ${
          isDark ? 'scale-50 opacity-0 blur-[2px]' : 'scale-100 opacity-100 blur-none'
        }`}
        aria-hidden="true"
      />
    </Button>
  )
}
