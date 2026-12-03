export const PROJECT_STATUSES = ['active', 'archived'] as const
export type ProjectStatus = (typeof PROJECT_STATUSES)[number]

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  active: 'Activo',
  archived: 'Archivado',
}

export const DOCUMENT_TYPES = ['id_card', 'passport'] as const
export type DocumentType = (typeof DOCUMENT_TYPES)[number]

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  passport: 'Pasaporte',
  id_card: 'Documento de identidad',
}

export const PLATFORM_TYPES = ['AIRBNB', 'EXPEDIA_TAAP', 'AZABACHE', 'BOOKING', 'OTHER'] as const
export type PlatformType = (typeof PLATFORM_TYPES)[number]

export const REFUNDABLE_POLICIES = ['yes', 'no', 'partial'] as const
export type RefundablePolicy = (typeof REFUNDABLE_POLICIES)[number]
