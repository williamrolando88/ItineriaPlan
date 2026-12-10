import { Link } from '@adonisjs/inertia/react'
import brandIconUrl from '@itineriaplan/brand/icon.svg'
import { getCopy } from '~/i18n'

export default function Logo({ size = 28 }: { size?: number }) {
  const t = getCopy().common

  return (
    <Link
      route="home"
      aria-label={t.brandName}
      className="inline-flex items-center gap-2.5 text-[13.5px] font-bold tracking-[0.14em] text-foreground transition-opacity hover:opacity-85"
    >
      <img
        src={brandIconUrl}
        alt=""
        width={size}
        height={size}
        aria-hidden="true"
        className="shrink-0 rounded-[7px] border border-border object-cover"
      />
      <span>{t.wordmark}</span>
    </Link>
  )
}
