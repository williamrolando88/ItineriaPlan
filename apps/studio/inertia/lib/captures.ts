export const PROVIDER_LABELS: Record<string, string> = {
  AIRBNB: 'Airbnb',
  BOOKING: 'Booking',
  EXPEDIA_TAAP: 'Expedia TAAP',
  AZABACHE: 'Azabache',
  OTHER: 'Otro',
}

export const STATUS_LABELS: Record<string, string> = {
  captured: 'Capturado',
  processed: 'Procesado',
  failed: 'Error',
}

export function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso))
}
