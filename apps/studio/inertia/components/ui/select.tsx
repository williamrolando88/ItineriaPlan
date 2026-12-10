import * as React from 'react'
import { cn } from '~/lib/utils'

const Select = React.forwardRef<HTMLSelectElement, React.ComponentProps<'select'>>(
  ({ className, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={cn(
          'flex h-11 w-full rounded-md border border-input bg-field px-3 text-base text-foreground transition-colors focus-visible:border-brand focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50 md:h-10 md:text-sm',
          className
        )}
        {...props}
      />
    )
  }
)
Select.displayName = 'Select'

export { Select }
