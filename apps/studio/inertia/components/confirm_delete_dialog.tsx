import { Trash2 } from 'lucide-react'
import { getCopy } from '~/i18n'
import { Button } from '~/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '~/components/ui/dialog'

export default function ConfirmDeleteDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  processing = false,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  processing?: boolean
  onConfirm: () => void
}) {
  const t = getCopy().confirmDelete

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !processing && onOpenChange(nextOpen)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={processing}
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel ?? t.defaultCancel}
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={processing}
            onClick={onConfirm}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            {confirmLabel ?? t.defaultConfirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
