import { getCopy } from '~/i18n'

const { providers, statuses } = getCopy().captures

export const PROVIDER_LABELS: Record<string, string> = providers

export const STATUS_LABELS: Record<string, string> = statuses

export function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso))
}
