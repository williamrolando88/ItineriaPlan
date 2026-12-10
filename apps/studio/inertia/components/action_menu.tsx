import { type ReactNode, useState } from 'react'
import { MoreVertical } from 'lucide-react'
import { Button } from '~/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '~/components/ui/dropdown_menu'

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

  return (
    <div className={className}>
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={label}
            className="bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <MoreVertical className="size-4" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">{children(() => setOpen(false))}</DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
