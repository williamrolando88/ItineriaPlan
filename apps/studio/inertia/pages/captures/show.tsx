import { useState } from 'react'
import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import ConfirmDeleteDialog from '~/components/confirm_delete_dialog'
import { Link } from '@adonisjs/inertia/react'
import { router } from '@inertiajs/react'
import { type InertiaProps } from '~/types'
import { AlertCircle, ArrowLeft, Download, ExternalLink, Play, Star, Trash2 } from 'lucide-react'
import {
  CAPTURE_TYPE_LABELS,
  formatDateTime,
  formatKb,
  formatMoney,
  PRICE_KIND_LABELS,
  PROVIDER_LABELS,
  REFUNDABLE_LABELS,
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

export type ExtractedPriceItem = {
  id: string
  displayOrder: number
  kind: 'ONLINE_BASE' | 'ONLINE_TAX' | 'PAY_AT_PROPERTY' | 'INSTALLMENT'
  amount: number
  currency: string
  label: string
  dueDate: string | null
}

export type ExtractedLodgingDetail = {
  id: string
  provider: string
  name: string | null
  sourceUrl: string
  nights: number | null
  roomsCount: number | null
  adultsCount: number | null
  childrenCount: number | null
  rating: number | null
  taxesIncluded: boolean | null
  refundable: string
  cancellationSummary: string | null
  breakfastIncluded: boolean | null
  roomSummary: string | null
  images: string[]
  priceItems: ExtractedPriceItem[]
}

export type CaptureDetail = {
  id: string
  captureType: string
  sourceUrl: string
  provider: string
  pageTitle: string | null
  status: string
  errorMessage: string | null
  capturedAt: string
  processedAt: string | null
  createdAt: string
  pages: CapturePageDetail[]
  extractedLodging: ExtractedLodgingDetail | null
}

function sumByCurrency(items: ExtractedPriceItem[]): Array<{ currency: string; total: number }> {
  const map = new Map<string, number>()
  for (const item of items) {
    map.set(item.currency, Math.round(((map.get(item.currency) ?? 0) + item.amount) * 100) / 100)
  }
  return [...map.entries()].map(([currency, total]) => ({ currency, total }))
}

export default function CapturesShow({ capture }: InertiaProps<{ capture: CaptureDetail }>) {
  const { common, captures: t, confirmDelete } = getCopy()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  const handleConfirmDelete = () => {
    router.delete(`/captures/${capture.id}`, {
      onStart: () => setIsDeleting(true),
      onSuccess: () => setConfirmOpen(false),
      onFinish: () => setIsDeleting(false),
    })
  }

  const handleProcess = () => {
    router.post(
      `/captures/${capture.id}/process`,
      {},
      {
        onStart: () => setIsProcessing(true),
        onFinish: () => setIsProcessing(false),
      }
    )
  }

  const lodging = capture.extractedLodging
  const displayTitle = lodging?.name || capture.pageTitle || t.detailFallbackTitle
  const costItems = lodging ? lodging.priceItems.filter((item) => item.kind !== 'INSTALLMENT') : []
  const onlineItems = costItems.filter(
    (item) => item.kind === 'ONLINE_BASE' || item.kind === 'ONLINE_TAX'
  )
  const installmentItems = lodging
    ? lodging.priceItems.filter((item) => item.kind === 'INSTALLMENT')
    : []
  const onlineTotals = sumByCurrency(onlineItems)
  const realTotals = sumByCurrency(costItems)

  const staySummary = lodging
    ? [
        lodging.nights !== null
          ? `${lodging.nights} ${lodging.nights === 1 ? 'noche' : 'noches'}`
          : null,
        lodging.roomsCount !== null
          ? `${lodging.roomsCount} ${lodging.roomsCount === 1 ? 'habitación' : 'habitaciones'}`
          : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : ''

  const guestsSummary = lodging
    ? [
        lodging.adultsCount !== null
          ? `${lodging.adultsCount} ${lodging.adultsCount === 1 ? 'adulto' : 'adultos'}`
          : null,
        lodging.childrenCount !== null && lodging.childrenCount > 0
          ? `${lodging.childrenCount} ${lodging.childrenCount === 1 ? 'niño' : 'niños'}`
          : null,
      ]
        .filter(Boolean)
        .join(', ')
    : ''

  return (
    <Page title={displayTitle} hideTitle>
      <div className="flex flex-col gap-5">
        {/* Top navigation and actions bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
            <Link route="captures.index">
              <ArrowLeft className="size-4" aria-hidden="true" />
              {common.back}
            </Link>
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="secondary" size="sm">
              <a href={capture.sourceUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-3.5" aria-hidden="true" />
                {t.openOriginalUrl}
              </a>
            </Button>
            {capture.status !== 'processed' && capture.pages.length > 0 && (
              <Button type="button" size="sm" disabled={isProcessing} onClick={handleProcess}>
                <Play className="size-3.5" aria-hidden="true" />
                {isProcessing
                  ? t.processing
                  : capture.status === 'failed'
                    ? t.retryProcess
                    : t.processNow}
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
        </div>

        {capture.errorMessage && (
          <div className="flex items-start gap-2.5 rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{capture.errorMessage}</span>
          </div>
        )}

        {/* Primary lodging section — extracted data leads */}
        <Card>
          <CardHeader className="gap-3 border-b border-border/70 pb-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge>{PROVIDER_LABELS[capture.provider] ?? capture.provider}</Badge>
                <Badge>{CAPTURE_TYPE_LABELS[capture.captureType] ?? capture.captureType}</Badge>
                <Badge variant={capture.status === 'processed' ? 'brand' : 'default'}>
                  {STATUS_LABELS[capture.status] ?? capture.status}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
                <span>
                  {t.capturedAtLabel}: {formatDateTime(capture.capturedAt)}
                </span>
                {capture.processedAt && (
                  <span>
                    {t.processedAtLabel}: {formatDateTime(capture.processedAt)}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <h1 className="text-xl font-semibold tracking-tight leading-snug text-foreground sm:text-2xl">
                {displayTitle}
              </h1>
              {lodging?.roomSummary && (
                <p className="text-sm text-muted-foreground">{lodging.roomSummary}</p>
              )}
            </div>
          </CardHeader>

          {lodging && (
            <CardContent className="pt-6">
              <div className="grid gap-8 lg:grid-cols-[1fr_21rem] lg:items-start">
                {/* Left column: gallery + factual breakdown */}
                <div className="flex flex-col gap-6">
                  {lodging.images.length > 0 && (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {lodging.images.slice(0, 4).map((url, idx) => (
                        <a
                          key={url}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group overflow-hidden rounded-md border border-border bg-background"
                        >
                          <img
                            src={url}
                            alt={`${displayTitle} ${idx + 1}`}
                            className="aspect-[4/3] w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                            loading="lazy"
                          />
                        </a>
                      ))}
                    </div>
                  )}

                  <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                    {lodging.rating !== null && (
                      <div className="flex flex-col gap-1">
                        <dt className="text-xs font-medium text-muted-foreground">
                          {t.ratingLabel}
                        </dt>
                        <dd className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-foreground tabular-nums">
                          <Star
                            className="size-3.5 fill-amber-600 text-amber-600"
                            aria-hidden="true"
                          />
                          {lodging.rating.toFixed(2)} / 10
                        </dd>
                      </div>
                    )}

                    {staySummary && (
                      <div className="flex flex-col gap-1">
                        <dt className="text-xs font-medium text-muted-foreground">{t.stayLabel}</dt>
                        <dd className="text-sm font-medium text-foreground tabular-nums">
                          {staySummary}
                        </dd>
                      </div>
                    )}

                    {guestsSummary && (
                      <div className="flex flex-col gap-1">
                        <dt className="text-xs font-medium text-muted-foreground">
                          {t.guestsLabel}
                        </dt>
                        <dd className="text-sm font-medium text-foreground tabular-nums">
                          {guestsSummary}
                        </dd>
                      </div>
                    )}

                    <div className="flex flex-col gap-1">
                      <dt className="text-xs font-medium text-muted-foreground">
                        {t.breakfastLabel}
                      </dt>
                      <dd className="text-sm font-medium text-foreground">
                        {lodging.breakfastIncluded === true
                          ? t.breakfastYes
                          : lodging.breakfastIncluded === false
                            ? t.breakfastNo
                            : t.breakfastUnknown}
                      </dd>
                    </div>

                    <div className="flex flex-col gap-1 sm:col-span-2">
                      <dt className="text-xs font-medium text-muted-foreground">
                        {t.cancellationLabel}
                      </dt>
                      <dd className="text-sm leading-relaxed text-foreground">
                        <strong className="font-semibold">
                          {REFUNDABLE_LABELS[lodging.refundable] ?? lodging.refundable}
                        </strong>
                        {lodging.cancellationSummary ? ` — ${lodging.cancellationSummary}` : ''}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Right column: stacked pricing ledger grouped by currency */}
                {costItems.length > 0 && (
                  <aside className="flex flex-col gap-4">
                    <div className="overflow-hidden rounded-md border border-border bg-background/60">
                      <div className="border-b border-border px-4 py-2.5">
                        <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                          {t.pricingTitle}
                        </h2>
                      </div>

                      <div className="divide-y divide-border/80">
                        {costItems.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-start justify-between gap-3 px-4 py-2.5 text-sm"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <p className="text-xs font-medium text-muted-foreground">
                                {PRICE_KIND_LABELS[item.kind] ?? item.kind}
                              </p>
                              <p className="text-foreground">{item.label}</p>
                            </div>
                            <span className="shrink-0 font-mono text-sm font-medium text-foreground tabular-nums">
                              {formatMoney(item.amount, item.currency)}
                            </span>
                          </div>
                        ))}

                        {onlineTotals.length > 0 && costItems.length > onlineItems.length && (
                          <div className="flex flex-wrap items-center justify-between gap-2 bg-card px-4 py-2.5 text-sm font-medium">
                            <span className="text-muted-foreground">{t.onlineSubtotalLabel}</span>
                            <span className="font-mono text-foreground tabular-nums">
                              {onlineTotals
                                .map((entry) => formatMoney(entry.total, entry.currency))
                                .join(' + ')}
                            </span>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 bg-brand/10 px-4 py-3 text-sm font-semibold">
                          <span className="text-foreground">{t.realTotalLabel}</span>
                          <span className="font-mono text-brand tabular-nums">
                            {realTotals
                              .map((entry) => formatMoney(entry.total, entry.currency))
                              .join(' + ')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {installmentItems.length > 0 && (
                      <div className="overflow-hidden rounded-md border border-border bg-background/60">
                        <div className="border-b border-border px-4 py-2">
                          <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                            {t.installmentsTitle}
                          </h3>
                        </div>
                        <div className="divide-y divide-border/80">
                          {installmentItems.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-3 px-4 py-2 text-xs"
                            >
                              <span className="text-foreground">
                                {item.label}
                                {item.dueDate ? ` (${t.dueDatePrefix}: ${item.dueDate})` : ''}
                              </span>
                              <span className="shrink-0 font-mono font-medium text-foreground tabular-nums">
                                {formatMoney(item.amount, item.currency)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </aside>
                )}
              </div>
            </CardContent>
          )}
        </Card>

        {capture.pages.length > 0 && (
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
        )}
      </div>

      <ConfirmDeleteDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={confirmDelete.captureTitle}
        description={confirmDelete.captureDescription(displayTitle)}
        confirmLabel={isDeleting ? common.deleting : confirmDelete.captureConfirm}
        processing={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </Page>
  )
}

CapturesShow.layout = [AppLayout]
