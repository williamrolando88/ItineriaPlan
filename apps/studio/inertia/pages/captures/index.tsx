import { useEffect, useRef, useState } from 'react'
import Page from '~/components/page'
import AppLayout from '~/layouts/app'
import ActionMenu from '~/components/action_menu'
import ConfirmDeleteDialog from '~/components/confirm_delete_dialog'
import { Link } from '@adonisjs/inertia/react'
import { router } from '@inertiajs/react'
import { type InertiaProps } from '~/types'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  Inbox,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { CAPTURE_TYPE_LABELS, formatDateTime, PROVIDER_LABELS, STATUS_LABELS } from '~/lib/captures'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card'
import { DropdownMenuItem } from '~/components/ui/dropdown_menu'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Select } from '~/components/ui/select'
import { getCopy } from '~/i18n'

export type CaptureListItem = {
  id: string
  captureType: string
  sourceUrl: string
  provider: string
  pageTitle: string | null
  rawPagesCount: number
  status: string
  capturedAt: string
  processedAt: string | null
  createdAt: string
}

export type CapturesPaginationMeta = {
  total: number
  perPage: number
  currentPage: number
  lastPage: number
}

export type CapturesFilters = {
  q: string
  provider: string
  status: string
}

function buildQueryParams(filters: CapturesFilters, page: number) {
  const params: Record<string, string | number> = {}
  const trimmedQ = filters.q.trim()
  if (trimmedQ) params.q = trimmedQ
  if (filters.provider !== 'ALL') params.provider = filters.provider
  if (filters.status !== 'ALL') params.status = filters.status
  if (page > 1) params.page = page
  return params
}

export default function CapturesIndex({
  captures,
  filters,
}: InertiaProps<{
  captures: { data: CaptureListItem[]; meta: CapturesPaginationMeta }
  filters: CapturesFilters
}>) {
  const { common, captures: t, confirmDelete } = getCopy()
  const [query, setQuery] = useState(filters.q)
  const [prevFilterQ, setPrevFilterQ] = useState(filters.q)
  const [deletingCapture, setDeletingCapture] = useState<CaptureListItem | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  if (filters.q !== prevFilterQ) {
    setPrevFilterQ(filters.q)
    setQuery(filters.q)
  }

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    }
  }, [filters.q])

  const visitWithFilters = (next: Partial<CapturesFilters>, page = 1) => {
    const merged: CapturesFilters = {
      q: next.q ?? query.trim(),
      provider: next.provider ?? filters.provider,
      status: next.status ?? filters.status,
    }
    router.get('/captures', buildQueryParams(merged, page), {
      preserveState: true,
      replace: true,
    })
  }

  const handleQueryChange = (value: string) => {
    setQuery(value)
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    searchTimerRef.current = setTimeout(() => {
      visitWithFilters({ q: value.trim() }, 1)
    }, 300)
  }

  const hasFilters = filters.q !== '' || filters.provider !== 'ALL' || filters.status !== 'ALL'
  const resetFilters = () => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    setQuery('')
    visitWithFilters({ q: '', provider: 'ALL', status: 'ALL' }, 1)
  }

  const handleConfirmDelete = () => {
    if (!deletingCapture) return
    router.delete(`/captures/${deletingCapture.id}`, {
      preserveScroll: true,
      onStart: () => setIsDeleting(true),
      onSuccess: () => setDeletingCapture(null),
      onFinish: () => setIsDeleting(false),
    })
  }

  const { data, meta } = captures

  return (
    <Page title={t.title} description={t.description}>
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{t.listHeading(meta.total)}</CardTitle>
            {hasFilters && (
              <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
                <X className="size-3.5" aria-hidden="true" />
                {t.clearFilters}
              </Button>
            )}
          </div>

          {(meta.total > 0 || hasFilters) && (
            <div className="grid gap-2.5 sm:grid-cols-[1fr_13rem_10.5rem]">
              <div className="relative">
                <Label htmlFor="captures-search" className="sr-only">
                  {t.searchLabel}
                </Label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="captures-search"
                  type="search"
                  value={query}
                  onChange={(e) => handleQueryChange(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="pl-9"
                />
              </div>

              <div>
                <Label htmlFor="captures-provider" className="sr-only">
                  {t.providerFilterLabel}
                </Label>
                <Select
                  id="captures-provider"
                  value={filters.provider}
                  onChange={(e) => visitWithFilters({ provider: e.target.value }, 1)}
                >
                  <option value="ALL">{t.allProviders}</option>
                  {Object.entries(PROVIDER_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label htmlFor="captures-status" className="sr-only">
                  {t.statusFilterLabel}
                </Label>
                <Select
                  id="captures-status"
                  value={filters.status}
                  onChange={(e) => visitWithFilters({ status: e.target.value }, 1)}
                >
                  <option value="ALL">{t.allStatuses}</option>
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          )}
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {meta.total === 0 && !hasFilters ? (
            <div className="flex flex-col items-center gap-3 rounded-md border border-dashed border-border bg-background/40 px-6 py-10 text-center">
              <div className="grid size-12 place-items-center rounded-lg border border-brand/25 bg-brand/10 text-brand">
                <Inbox className="size-5" aria-hidden="true" />
              </div>
              <div className="max-w-md space-y-1">
                <p className="text-sm font-semibold text-foreground">{t.emptyTitle}</p>
                <p className="text-pretty text-xs leading-relaxed text-muted-foreground">
                  {t.emptyDescription}
                </p>
              </div>
            </div>
          ) : data.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-md border border-border bg-background/40 px-6 py-8 text-center">
              <p className="text-sm text-muted-foreground">{t.emptyFiltered}</p>
              <Button type="button" variant="secondary" size="sm" onClick={resetFilters}>
                {t.clearFilters}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {data.map((capture) => (
                <div
                  key={capture.id}
                  className="flex flex-col gap-2 rounded-md border border-border bg-background/50 transition-colors hover:border-brand/50 hover:bg-card sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                >
                  <Link
                    route="captures.show"
                    routeParams={{ id: capture.id }}
                    className="flex min-w-0 flex-1 flex-col gap-1.5 p-4 pb-2 sm:pb-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge>
                        {CAPTURE_TYPE_LABELS[capture.captureType] ?? capture.captureType}
                      </Badge>
                      <Badge>{PROVIDER_LABELS[capture.provider] ?? capture.provider}</Badge>
                      <Badge variant={capture.status === 'captured' ? 'brand' : 'default'}>
                        {STATUS_LABELS[capture.status] ?? capture.status}
                      </Badge>
                      <strong className="min-w-0 truncate text-sm font-semibold text-foreground">
                        {capture.pageTitle || capture.sourceUrl}
                      </strong>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
                      <span>{formatDateTime(capture.capturedAt)}</span>
                      {capture.rawPagesCount > 0 && (
                        <span>{t.pagesBadge(capture.rawPagesCount)}</span>
                      )}
                      <span className="max-w-full truncate sm:max-w-105">{capture.sourceUrl}</span>
                    </div>
                  </Link>

                  {/* Mobile compact actions (touch >= 44px) */}
                  <div className="flex items-center justify-between gap-2 border-t border-border/60 px-4 py-2.5 sm:hidden">
                    <Button asChild variant="secondary" size="sm" className="flex-1">
                      <Link route="captures.show" routeParams={{ id: capture.id }}>
                        <Eye className="size-3.5" aria-hidden="true" />
                        {common.viewDetail}
                      </Link>
                    </Button>
                    <ActionMenu label={t.optionsAria(capture.pageTitle || capture.sourceUrl)}>
                      {() => (
                        <>
                          {capture.rawPagesCount > 0 && (
                            <DropdownMenuItem asChild>
                              <a href={`/captures/${capture.id}/raw`}>
                                <Download aria-hidden="true" /> {t.downloadHtml}
                              </a>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem asChild>
                            <a href={capture.sourceUrl} target="_blank" rel="noopener noreferrer">
                              <ExternalLink aria-hidden="true" /> {t.openOriginalUrl}
                            </a>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onSelect={() => setDeletingCapture(capture)}
                          >
                            <Trash2 aria-hidden="true" /> {common.delete}
                          </DropdownMenuItem>
                        </>
                      )}
                    </ActionMenu>
                  </div>

                  {/* Desktop inline actions */}
                  <div className="hidden shrink-0 items-center gap-1.5 pr-3 sm:flex">
                    <Button asChild variant="secondary" size="sm">
                      <Link route="captures.show" routeParams={{ id: capture.id }}>
                        <Eye className="size-3.5" aria-hidden="true" />
                        {common.view}
                      </Link>
                    </Button>
                    {capture.rawPagesCount > 0 && (
                      <Button asChild variant="secondary" size="sm">
                        <a href={`/captures/${capture.id}/raw`}>
                          <Download className="size-3.5" aria-hidden="true" />
                          {t.htmlButton}
                        </a>
                      </Button>
                    )}
                    <Button asChild variant="ghost" size="icon" title={t.openOriginalUrl}>
                      <a
                        href={capture.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t.openOriginalUrl}
                      >
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      title={common.delete}
                      aria-label={t.deleteAria}
                      onClick={() => setDeletingCapture(capture)}
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {meta.lastPage > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <span className="text-xs text-muted-foreground tabular-nums">
                {t.pageIndicator(meta.currentPage, meta.lastPage)}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={meta.currentPage <= 1}
                  onClick={() => visitWithFilters({}, meta.currentPage - 1)}
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                  {t.prevPage}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={meta.currentPage >= meta.lastPage}
                  onClick={() => visitWithFilters({}, meta.currentPage + 1)}
                >
                  {t.nextPage}
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDeleteDialog
        open={deletingCapture !== null}
        onOpenChange={(open) => !open && setDeletingCapture(null)}
        title={confirmDelete.captureTitle}
        description={
          deletingCapture
            ? confirmDelete.captureDescription(
                deletingCapture.pageTitle || deletingCapture.sourceUrl
              )
            : ''
        }
        confirmLabel={isDeleting ? common.deleting : confirmDelete.captureConfirm}
        processing={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </Page>
  )
}

CapturesIndex.layout = [AppLayout]
