import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { computeCurrencyRanges, computeNights, computeOccupancy } from '#services/proposal_summary'

test.group('proposal_summary helpers', () => {
  test('computes adult, child, and infant occupancy against project start date', ({ assert }) => {
    const start = DateTime.fromISO('2027-06-01')
    const birthDates = [
      DateTime.fromISO('1990-01-01'), // 37 -> adult
      DateTime.fromISO('2009-06-01'), // exactly 18 -> adult
      DateTime.fromISO('2009-06-02'), // 17 -> child
      DateTime.fromISO('2025-06-01'), // exactly 2 -> child
      DateTime.fromISO('2025-06-02'), // 1 -> infant
    ]

    assert.deepEqual(computeOccupancy(birthDates, start), {
      adults: 2,
      children: 2,
      infants: 1,
      total: 5,
    })
  })

  test('computes nights and min/max budget ranges grouped by currency', ({ assert }) => {
    assert.equal(computeNights(DateTime.fromISO('2027-06-01'), DateTime.fromISO('2027-06-05')), 4)

    const ranges = computeCurrencyRanges([
      { totalAmount: 900, totalCurrency: 'USD' },
      { totalAmount: 1450, totalCurrency: 'USD' },
      { totalAmount: 820, totalCurrency: 'EUR' },
    ])

    assert.deepEqual(ranges, [
      { currency: 'USD', min: 900, max: 1450 },
      { currency: 'EUR', min: 820, max: 820 },
    ])
  })
})
