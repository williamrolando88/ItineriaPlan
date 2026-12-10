import { useState } from 'react'
import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import ConfirmDeleteDialog from '~/components/confirm_delete_dialog'
import { Link } from '@adonisjs/inertia/react'
import { router } from '@inertiajs/react'
import { type InertiaProps } from '~/types'
import { ArrowLeft, Download, ExternalLink, Trash2 } from 'lucide-react'
import { formatDateTime, formatKb, PROVIDER_LABELS, STATUS_LABELS } from '~/lib/captures'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card'
import { getCopy } from '~/i18n'

export type CaptureDetail = {
  id: string
  sourceUrl: string
  provider: string
  pageTitle: string | null
  htmlBytes: number
  status: string
  capturedAt: string
  processedAt: string | null
  createdAt: string
  rawHtmlPreview: string
  isPreviewTruncated: boolean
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
          <Button asChild variant="secondary" size="sm" className="flex-1 sm:flex-initial">
            <a href={`/captures/${capture.id}/raw`}>
              <Download className="size-3.5" aria-hidden="true" />
              {t.downloadHtml}
            </a>
          </Button>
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
            <div className="grid gap-4 sm:grid-cols-2">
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
                  {t.cleanSizeLabel}
                </span>
                <span className="font-mono text-sm text-foreground tabular-nums">
                  {formatKb(capture.htmlBytes)}
                </span>
              </div>
              <div className="flex flex-col gap-1 sm:col-span-2">
                <span className="text-[13px] font-medium text-muted-foreground">
                  {t.sourceUrlLabel}
                </span>
                <a
                  href={capture.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 break-all text-sm text-brand underline decoration-border underline-offset-4 hover:text-brand-hover md:min-h-0"
                >
                  {capture.sourceUrl}
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.capturedHtmlTitle}</CardTitle>
          </CardHeader>
          <CardContent>
            <details>
              <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium text-foreground md:min-h-0 md:py-0">
                {t.viewCleanHtml(formatKb(capture.htmlBytes))}
              </summary>
              {capture.isPreviewTruncated && (
                <p className="mt-2 text-xs text-muted-foreground">
                  {t.truncatedPreviewNotice}{' '}
                  <a
                    href={`/captures/${capture.id}/raw`}
                    className="text-brand underline underline-offset-4"
                  >
                    {t.downloadHtml}
                  </a>{' '}
                  {t.truncatedPreviewSuffix}
                </p>
              )}
              <pre className="mt-3 max-h-130 overflow-x-auto rounded-md border border-border bg-background p-3 font-mono text-xs text-foreground">
                {capture.rawHtmlPreview}
              </pre>
            </details>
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
