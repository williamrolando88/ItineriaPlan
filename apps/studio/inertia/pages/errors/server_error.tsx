import { Link } from '@adonisjs/inertia/react'
import { Head } from '@inertiajs/react'
import { ArrowLeft } from 'lucide-react'
import MarketingLayout from '~/layouts/marketing'
import { Button } from '~/components/ui/button'
import { Card, CardContent } from '~/components/ui/card'
import { getCopy } from '~/i18n'

export default function ServerError() {
  const t = getCopy().errors

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 py-24">
      <Head title={t.serverErrorTitle} />
      <Card className="w-full max-w-xl">
        <CardContent className="px-8 py-9 sm:px-11 sm:py-10">
          <div className="flex items-center justify-between border-b border-border pb-5">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.09em] text-destructive">
              <span className="size-2 rounded-full bg-destructive" aria-hidden="true" />
              {t.serverErrorCode}
            </span>
          </div>
          <div className="mt-6 flex flex-col font-serif text-[32px] leading-[1.14] text-foreground">
            <span>{t.serverErrorLead}</span>
            <em className="text-ink-secondary">{t.serverErrorSub}</em>
          </div>
          <p className="mt-4 text-pretty text-sm leading-relaxed text-ink-secondary">
            {t.serverErrorBody}
          </p>
          <div className="mt-6">
            <Button asChild variant="secondary" size="sm">
              <Link route="home">
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                {t.backHome}
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

ServerError.layout = [MarketingLayout]
