import Page from '~/components/page'
import { Link } from '@adonisjs/inertia/react'
import { ArrowRight, Inbox } from 'lucide-react'
import AppLayout from '~/layouts/app'
import { Button } from '~/components/ui/button'
import { Card, CardContent } from '~/components/ui/card'
import { getCopy } from '~/i18n'

export default function Dashboard() {
  const t = getCopy().dashboard

  return (
    <Page title={t.title} hideTitle>
      <div className="m-auto w-full max-w-md py-6 sm:py-8">
        <Card className="text-center">
          <CardContent className="flex flex-col items-center gap-3.5 px-6 py-8 sm:px-8 sm:py-10">
            <div className="grid size-13 place-items-center rounded-lg border border-brand/25 bg-brand/10 text-brand">
              <Inbox className="size-5.5" aria-hidden="true" />
            </div>
            <h1 className="font-serif text-[26px] leading-tight tracking-tight text-foreground">
              {t.heading}
            </h1>
            <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
              {t.description}
            </p>
            <Button asChild className="mt-1 w-full sm:w-auto">
              <Link route="captures.index">
                {t.cta}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </Page>
  )
}

Dashboard.layout = [AppLayout]
