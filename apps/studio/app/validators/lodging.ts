import vine from '@vinejs/vine'
import {
  DOCUMENT_TYPES,
  PLATFORM_TYPES,
  PROJECT_STATUSES,
  REFUNDABLE_POLICIES,
} from '#types/lodging'

const isoDate = () => vine.string().regex(/^\d{4}-\d{2}-\d{2}$/)

export const createProjectValidator = vine.create({
  name: vine.string().trim().minLength(1).maxLength(160),
  startDate: isoDate(),
  endDate: isoDate(),
  status: vine.enum(PROJECT_STATUSES).optional(),
})

export const updateProjectValidator = vine.create({
  name: vine.string().trim().minLength(1).maxLength(160),
  startDate: isoDate(),
  endDate: isoDate(),
  status: vine.enum(PROJECT_STATUSES).optional(),
})

export const travelerValidator = vine.create({
  firstName: vine.string().trim().minLength(1).maxLength(100),
  middleName: vine.string().trim().maxLength(100).optional(),
  paternalSurname: vine.string().trim().minLength(1).maxLength(100),
  maternalSurname: vine.string().trim().maxLength(100).optional(),
  birthDate: isoDate(),
  documentType: vine.enum(DOCUMENT_TYPES),
  documentNumber: vine.string().trim().minLength(1).maxLength(64),
})

export const createProposalValidator = vine.create({
  roomsCount: vine.number().min(1).max(50),
  notesText: vine.string().optional(),
})

export const updateProposalValidator = vine.create({
  roomsCount: vine.number().min(1).max(50),
  notesText: vine.string().optional(),
})

export const createStageValidator = vine.create({
  city: vine.string().trim().minLength(1).maxLength(120),
  checkIn: isoDate(),
  checkOut: isoDate(),
})

export const createLodgingOptionValidator = vine.create({
  platform: vine.enum(PLATFORM_TYPES),
  name: vine.string().trim().minLength(1).maxLength(200),
  locationReference: vine.string().trim().maxLength(200).optional(),
  rating: vine.number().min(1).max(10).optional(),
  description: vine.string().trim().minLength(1),
  sourceUrl: vine.string().trim().url(),
  imagesText: vine.string().trim().minLength(1),
  refundable: vine.enum(REFUNDABLE_POLICIES),
  breakfastIncluded: vine.boolean().optional(),
  totalAmount: vine.number().min(0),
  totalCurrency: vine.string().trim().fixedLength(3).toUpperCase(),
  taxesIncluded: vine.boolean().optional(),
  localTaxAmount: vine.number().min(0).optional(),
  localTaxCurrency: vine.string().trim().fixedLength(3).toUpperCase().optional(),
})
