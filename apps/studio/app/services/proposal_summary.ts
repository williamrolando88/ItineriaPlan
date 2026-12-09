import type { DateTime } from 'luxon'
import type Project from '#models/project'
import type Proposal from '#models/proposal'
import type LodgingOption from '#models/lodging_option'

export interface OccupancySummary {
  adults: number
  children: number
  infants: number
  total: number
}

export interface CurrencyRange {
  currency: string
  min: number
  max: number
}

export function computeOccupancy(
  birthDates: DateTime[],
  referenceDate: DateTime
): OccupancySummary {
  let adults = 0
  let children = 0
  let infants = 0

  for (const birthDate of birthDates) {
    const ageYears = Math.floor(referenceDate.diff(birthDate, 'years').years)
    if (ageYears >= 18) {
      adults += 1
    } else if (ageYears >= 2) {
      children += 1
    } else {
      infants += 1
    }
  }

  return { adults, children, infants, total: birthDates.length }
}

export function computeNights(checkIn: DateTime, checkOut: DateTime): number {
  return Math.max(1, Math.round(checkOut.diff(checkIn, 'days').days))
}

export function computeCurrencyRanges(
  options: Array<Pick<LodgingOption, 'totalAmount' | 'totalCurrency'>>
): CurrencyRange[] {
  const byCurrency = new Map<string, { min: number; max: number }>()

  for (const option of options) {
    const existing = byCurrency.get(option.totalCurrency)
    if (!existing) {
      byCurrency.set(option.totalCurrency, {
        min: option.totalAmount,
        max: option.totalAmount,
      })
    } else {
      existing.min = Math.min(existing.min, option.totalAmount)
      existing.max = Math.max(existing.max, option.totalAmount)
    }
  }

  return Array.from(byCurrency.entries()).map(([currency, range]) => ({
    currency,
    min: range.min,
    max: range.max,
  }))
}

export function serializeProposal(proposal: Proposal) {
  const stages = (proposal.stages ?? []).map((stage) => {
    const nights = computeNights(stage.checkIn, stage.checkOut)
    const options = (stage.lodgingOptions ?? []).map((opt) => ({
      id: opt.id,
      platform: opt.platform,
      name: opt.name,
      locationReference: opt.locationReference,
      rating: opt.rating,
      description: opt.description,
      sourceUrl: opt.sourceUrl,
      images: opt.images ?? [],
      refundable: opt.refundable,
      breakfastIncluded: opt.breakfastIncluded,
      totalAmount: opt.totalAmount,
      totalCurrency: opt.totalCurrency,
      nightlyAmount: Number((opt.totalAmount / nights).toFixed(2)),
      taxesIncluded: opt.taxesIncluded,
      localTaxAmount: opt.localTaxAmount,
      localTaxCurrency: opt.localTaxCurrency,
    }))

    return {
      id: stage.id,
      city: stage.city,
      checkIn: stage.checkIn.toISODate()!,
      checkOut: stage.checkOut.toISODate()!,
      nights,
      budgetRanges: computeCurrencyRanges(options),
      lodgingOptions: options,
    }
  })

  // Sum per-stage min/max only for currencies present in every stage that has options
  const stagesWithOptions = stages.filter((s) => s.lodgingOptions.length > 0)
  const consolidatedTotals: CurrencyRange[] = []
  if (stagesWithOptions.length > 0) {
    const firstCurrencies = stagesWithOptions[0].budgetRanges.map((r) => r.currency)
    for (const currency of firstCurrencies) {
      const perStage = stagesWithOptions.map((s) =>
        s.budgetRanges.find((r) => r.currency === currency)
      )
      if (perStage.every((r): r is CurrencyRange => Boolean(r))) {
        consolidatedTotals.push({
          currency,
          min: Number(perStage.reduce((acc, r) => acc + r.min, 0).toFixed(2)),
          max: Number(perStage.reduce((acc, r) => acc + r.max, 0).toFixed(2)),
        })
      }
    }
  }

  return {
    id: proposal.id,
    roomsCount: proposal.roomsCount,
    notes: proposal.notes ?? [],
    createdAt: proposal.createdAt.toISO()!,
    stages,
    consolidatedTotals,
  }
}

export function serializeProjectHeader(project: Project) {
  const travelers = project.travelers ?? []
  return {
    id: project.id,
    name: project.name,
    status: project.status,
    startDate: project.startDate.toISODate()!,
    endDate: project.endDate.toISODate()!,
    activeProposalId: project.activeProposalId,
    occupancy: computeOccupancy(
      travelers.map((t) => t.birthDate),
      project.startDate
    ),
  }
}
