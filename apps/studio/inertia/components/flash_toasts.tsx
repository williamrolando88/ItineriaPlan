import { useEffect } from 'react'
import { toast, Toaster } from 'sonner'
import { router, usePage } from '@inertiajs/react'
import { CircleAlert, CircleCheck } from 'lucide-react'

export default function FlashToasts() {
  const { flash } = usePage()

  useEffect(() => {
    return router.on('start', () => toast.dismiss('flash'))
  }, [])

  useEffect(() => {
    if (flash.error) toast.error(flash.error, { id: 'flash' })
    if (flash.success) toast.success(flash.success, { id: 'flash' })
  }, [flash])

  return (
    <Toaster
      position="top-center"
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex w-full items-start gap-3 rounded-lg border border-border bg-card px-4 py-3.5 text-card-foreground shadow-lg',
          content: 'flex min-w-0 flex-1 flex-col gap-1',
          title: 'text-sm font-semibold leading-snug text-foreground',
          description: 'text-[13px] leading-relaxed text-muted-foreground',
          icon: 'mt-0.5 inline-flex size-4.5 shrink-0 items-center justify-center',
        },
      }}
      icons={{
        success: <CircleCheck className="size-4.5 text-brand" strokeWidth={1.8} />,
        error: <CircleAlert className="size-4.5 text-destructive" strokeWidth={1.8} />,
      }}
    />
  )
}
