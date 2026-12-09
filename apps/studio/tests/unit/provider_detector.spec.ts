import { test } from '@japa/runner'
import { detectProvider } from '#services/provider_detector'

test.group('provider_detector', () => {
  test('detects supported lodging platforms from hostnames', ({ assert }) => {
    assert.equal(detectProvider('https://www.airbnb.com/rooms/12345'), 'AIRBNB')
    assert.equal(detectProvider('https://es-l.airbnb.mx/rooms/999'), 'AIRBNB')
    assert.equal(detectProvider('https://www.booking.com/hotel/es/example.html'), 'BOOKING')
    assert.equal(detectProvider('https://www.expedia.com/Hotel-Search'), 'EXPEDIA_TAAP')
    assert.equal(detectProvider('https://www.expediataap.com/Hotels'), 'EXPEDIA_TAAP')
    assert.equal(detectProvider('https://portal.azabachetour.com/hotel/123'), 'AZABACHE')
  })

  test('falls back to OTHER for unknown or invalid URLs', ({ assert }) => {
    assert.equal(detectProvider('https://hotels.example.com/room/1'), 'OTHER')
    assert.equal(detectProvider('https://airbnb-clone.example.com/room/1'), 'OTHER')
    assert.equal(detectProvider('not-a-valid-url'), 'OTHER')
  })
})
