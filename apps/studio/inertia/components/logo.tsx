import { Link } from '@adonisjs/inertia/react'
import brandIconUrl from '@itineriaplan/brand/icon.svg'

export default function Logo({ size = 28 }: { size?: number }) {
  return (
    <Link
      route="home"
      aria-label="ItineriaPlan Studio"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
        color: 'var(--ink)',
        fontWeight: 700,
        fontSize: 13.5,
        letterSpacing: '0.14em',
      }}
    >
      <img
        src={brandIconUrl}
        alt=""
        width={size}
        height={size}
        aria-hidden="true"
        style={{
          borderRadius: 7,
          border: '1px solid var(--line-2)',
          objectFit: 'cover',
          flexShrink: 0,
        }}
      />
      <span>ITINERIA</span>
    </Link>
  )
}
