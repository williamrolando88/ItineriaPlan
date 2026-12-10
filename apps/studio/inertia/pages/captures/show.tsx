import { useState } from 'react'
import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import ConfirmDeleteDialog from '~/components/confirm_delete_dialog'
import { Link } from '@adonisjs/inertia/react'
import { router } from '@inertiajs/react'
import { type InertiaProps } from '~/types'
import { ArrowLeft, Download, ExternalLink, Trash2 } from 'lucide-react'
import {
  CAPTURE_TYPE_LABELS,
  formatDateTime,
  formatKb,
  PROVIDER_LABELS,
  STATUS_LABELS,
} from '~/lib/captures'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card'
import { getCopy } from '~/i18n'

export type CapturePageDetail = {
  id: string
  position: number
  sourceUrl: string
  pageTitle: string | null
  htmlBytes: number
  capturedAt: string
  rawHtmlPreview: string
  isPreviewTruncated: boolean
}

export type CaptureDetail = {
  id: string
  captureType: string
  sourceUrl: string
  provider: string
  pageTitle: string | null
  htmlBytes: number
  status: string
  capturedAt: string
  processedAt: string | null
  createdAt: string
  pages: CapturePageDetail[]
}

export default function CapturesShow({ capture }: InertiaProps<{ capture: CaptureDetail }>) {
  const { common, captures: t, confirmDelete } = getCopy()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleConfirmDelete = () => {
    router.delete(`/captures/${capture.id}`, {
      onStart: () => setIsDeleting(true),
      onSuccess: () => setConfirmOpen(false),
      onFinish: () => setIsDeleting(false),
    })
  }

  return (
    <Page
      title={capture.pageTitle || t.detailFallbackTitle}
      description={capture.sourceUrl}
      actions={
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <Button asChild variant="secondary" size="sm">
            <Link route="captures.index">
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              {common.back}
            </Link>
          </Button>
          {capture.pages.length === 1 && (
            <Button asChild variant="secondary" size="sm" className="flex-1 sm:flex-initial">
              <a href={`/captures/${capture.id}/raw`}>
                <Download className="size-3.5" aria-hidden="true" />
                {t.downloadHtml}
              </a>
            </Button>
          )}
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            {common.delete}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <Card>
          <CardHeader>
            <CardTitle>{t.metadataTitle}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-muted-foreground">{t.typeLabel}</span>
                <div>
                  <Badge>{CAPTURE_TYPE_LABELS[capture.captureType] ?? capture.captureType}</Badge>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-muted-foreground">
                  {t.providerLabel}
                </span>
                <div>
                  <Badge>{PROVIDER_LABELS[capture.provider] ?? capture.provider}</Badge>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-muted-foreground">
                  {t.statusLabel}
                </span>
                <div>
                  <Badge variant={capture.status === 'captured' ? 'brand' : 'default'}>
                    {STATUS_LABELS[capture.status] ?? capture.status}
                  </Badge>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[13px] font-medium text-muted-foreground">
                  {t.capturedAtLabel}
                </span>
                <span className="text-sm text-foreground tabular-nums">
                  {formatDateTime(capture.capturedAt)}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[13px] font-medium text-muted-foreground">
                  {t.pagesCountLabel}
                </span>
                <span className="text-sm text-foreground tabular-nums">
                  {t.pagesBadge(capture.pages.length)}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[13px] font-medium text-muted-foreground">
                  {t.cleanSizeLabel}
                </span>
                <span className="font-mono text-sm text-foreground tabular-nums">
                  {formatKb(capture.htmlBytes)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.capturedHtmlTitle}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col divide-y divide-border">
            {capture.pages.map((page) => {
              const rawUrl =
                page.position === 1
                  ? `/captures/${capture.id}/raw`
                  : `/captures/${capture.id}/raw?page=${page.position}`

              return (
                <div key={page.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge>{t.pageHeading(page.position)}</Badge>
                        <strong className="truncate text-sm font-semibold text-foreground">
                          {page.pageTitle || page.sourceUrl}
                        </strong>
                      </div>
                      <a
                        href={page.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-1.5 break-all text-xs text-brand underline decoration-border underline-offset-4 hover:text-brand-hover md:min-h-0"
                      >
                        {page.sourceUrl}
                        <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                      </a>
                    </div>
                    <Button asChild variant="secondary" size="sm">
                      <a href={rawUrl}>
                        <Download className="size-3.5" aria-hidden="true" />
                        {t.downloadHtml}
                      </a>
                    </Button>
                  </div>

                  <details>
                    <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium text-foreground md:min-h-0 md:py-0">
                      {t.viewCleanHtml(formatKb(page.htmlBytes))}
                    </summary>
                    {page.isPreviewTruncated && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        {t.truncatedPreviewNotice}{' '}
                        <a href={rawUrl} className="text-brand underline underline-offset-4">
                          {t.downloadHtml}
                        </a>{' '}
                        {t.truncatedPreviewSuffix}
                      </p>
                    )}
                    <pre className="mt-3 max-h-130 overflow-x-auto rounded-md border border-border bg-background p-3 font-mono text-xs text-foreground">
                      {page.rawHtmlPreview}
                    </pre>
                  </details>
                </div>
              )
            })}
          </CardContent>
        </Card>
      </div>

      <ConfirmDeleteDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={confirmDelete.captureTitle}
        description={confirmDelete.captureDescription(capture.pageTitle || capture.sourceUrl)}
        confirmLabel={isDeleting ? common.deleting : confirmDelete.captureConfirm}
        processing={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </Page>
  )
}

CapturesShow.layout = [AppLayout]
