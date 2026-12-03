import { type ReactNode, useEffect, useRef, useState } from 'react'
import { MoreVertical } from 'lucide-react'

export default function ActionMenu({
  label,
  className = '',
  children,
}: {
  label: string
  className?: string
  children: (close: () => void) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={wrapRef} className={`menu-wrap ${className}`.trim()}>
      <button
        type="button"
        className="iconbtn"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((curr) => !curr)}
      >
        <MoreVertical size={16} />
      </button>

      {open && (
        <div className="menu-dropdown" role="menu">
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  )
}
