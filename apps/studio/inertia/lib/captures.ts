import { getCopy } from '~/i18n'

const { captureTypes, providers, statuses, refundableLabels, priceKindLabels } = getCopy().captures

export const CAPTURE_TYPE_LABELS: Record<string, string> = captureTypes

export const PROVIDER_LABELS: Record<string, string> = providers

export const STATUS_LABELS: Record<string, string> = statuses

export const REFUNDABLE_LABELS: Record<string, string> = refundableLabels

export const PRICE_KIND_LABELS: Record<string, string> = priceKindLabels

export function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`
}

export function formatMoney(amount: number, currency: string): string {
  return `${amount.toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${currency}`
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso))
}
