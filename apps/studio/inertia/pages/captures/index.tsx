import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import { Form, Link } from '@adonisjs/inertia/react'
import { type InertiaProps } from '~/types'
import { Download, ExternalLink, Eye, Trash2 } from 'lucide-react'
import { formatDateTime, formatKb, PROVIDER_LABELS, STATUS_LABELS } from '~/lib/captures'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card'

export type CaptureListItem = {
  id: string
  sourceUrl: string
  provider: string
  pageTitle: string | null
  htmlBytes: number
  status: string
  capturedAt: string
  createdAt: string
}

export default function CapturesIndex({ captures }: InertiaProps<{ captures: CaptureListItem[] }>) {
  return (
    <Page
      title="Capturas"
      description="Páginas capturadas desde la extensión Chrome listas para inspección."
    >
      <Card>
        <CardHeader>
          <CardTitle>Últimas capturas ({captures.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {captures.length === 0 ? (
            <p className="text-pretty text-[13px] text-muted-foreground">
              Todavía no hay capturas. Usa la extensión Chrome en una página de alojamiento para
              enviar la primera.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {captures.map((capture) => (
                <div
                  key={capture.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-background/50 transition-colors hover:border-brand/50 hover:bg-card"
                >
                  <Link
                    route="captures.show"
                    routeParams={{ id: capture.id }}
                    className="flex min-w-0 flex-1 flex-col gap-1.5 p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge>{PROVIDER_LABELS[capture.provider] ?? capture.provider}</Badge>
                      <Badge variant={capture.status === 'captured' ? 'brand' : 'default'}>
                        {STATUS_LABELS[capture.status] ?? capture.status}
                      </Badge>
                      <strong className="truncate text-sm font-semibold text-foreground">
                        {capture.pageTitle || capture.sourceUrl}
                      </strong>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
                      <span>{formatDateTime(capture.capturedAt)}</span>
                      <span className="font-mono">{formatKb(capture.htmlBytes)}</span>
                      <span className="max-w-115 truncate">{capture.sourceUrl}</span>
                    </div>
                  </Link>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5 px-3 pb-3 sm:pb-0">
                    <Button asChild variant="secondary" size="sm">
                      <Link route="captures.show" routeParams={{ id: capture.id }}>
                        <Eye className="size-3.5" aria-hidden="true" />
                        Ver
                      </Link>
                    </Button>
                    <Button asChild variant="secondary" size="sm">
                      <a href={`/captures/${capture.id}/raw`}>
                        <Download className="size-3.5" aria-hidden="true" />
                        HTML
                      </a>
                    </Button>
                    <Button asChild variant="ghost" size="icon" title="Abrir URL original">
                      <a
                        href={capture.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Abrir URL original"
                      >
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                    </Button>
                    <Form route="captures.destroy" routeParams={{ id: capture.id }}>
                      <Button
                        type="submit"
                        variant="destructive"
                        size="icon"
                        title="Eliminar"
                        aria-label="Eliminar captura"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </Form>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </Page>
  )
}

CapturesIndex.layout = [AppLayout]
