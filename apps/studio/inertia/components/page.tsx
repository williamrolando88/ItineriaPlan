import { type ReactNode } from 'react'
import { Head } from '@inertiajs/react'

/**
 * The frame for an app page: sets the document title and renders the page
 * heading, an optional description and optional actions (buttons, links)
 * aligned to the right. Pass `hideTitle` to only set the document title.
 */
export default function Page({
  title,
  hideTitle = false,
  description,
  actions,
  children,
}: {
  title: string
  hideTitle?: boolean
  description?: ReactNode
  actions?: ReactNode
  children?: ReactNode
}) {
  const hasHeader = !hideTitle || description || actions

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col px-4 py-6 sm:px-8 sm:py-9 print:max-w-none print:p-0">
      <Head title={title} />
      {hasHeader && (
        <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div className="min-w-0">
            {!hideTitle && (
              <h1 className="text-xl font-semibold tracking-tight leading-tight text-foreground sm:text-2xl">
                {title}
              </h1>
            )}
            {description && (
              <p className="mt-1 break-all text-pretty text-sm text-muted-foreground sm:break-normal">
                {description}
              </p>
            )}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
        </header>
      )}
      {children}
    </div>
  )
}
