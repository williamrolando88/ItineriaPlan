import { test } from '@japa/runner'
import { parseLodgingCapture } from '#services/parsers/index'

test.group('lodging parsers', () => {
  test('parses Airbnb 2-page capture with /5->/10 rating, taxes, and installments', ({
    assert,
  }) => {
    const parsed = parseLodgingCapture('AIRBNB', [
      {
        position: 1,
        sourceUrl:
          'https://www.airbnb.com.ec/rooms/41656482?adults=4&check_in=2027-01-31&check_out=2027-02-03&children=1',
        pageTitle: 'A 2 pasos, Torre Eiffel - Airbnb',
        rawHtml: `<html><head>
          <meta property="og:title" content="Vivienda rentada · París · ★4.69 · 3 habitaciones · 5 camas · 1 baño">
          <meta property="og:image" content="https://a0.muscache.com/im/pictures/main.jpg">
        </head><body>
          <h1>A 2 pasos, Torre Eiffel</h1>
          <img src="https://a0.muscache.com/im/pictures/airbnb-platform-assets/icon.png">
          <img src="https://a0.muscache.com/im/pictures/photo2.jpg?im_w=720">
        </body></html>`,
      },
      {
        position: 2,
        sourceUrl:
          'https://www.airbnb.com.ec/book/stays/41656482?numberOfAdults=4&numberOfChildren=1&checkin=2027-01-31&checkout=2027-02-03&guestCurrency=USD',
        pageTitle: 'Solicita reservar · Airbnb',
        rawHtml: `<html><body>
          <p>Valoración 4.69 de 5; 611 reseñas</p>
          <p>Cancelación gratuita</p>
          <p>Si cancelas la reservación en 24 horas, recibirás un reembolso total.</p>
          <h2>Información del precio</h2>
          <div>3 noches x $368.47 USD</div><div>$1,105.42 USD</div>
          <div>Impuestos</div><div>$130.26 USD</div>
          <div>Total</div><div>USD</div><div>$1,235.68 USD</div>
          <div>Por pagar hoy</div><div>$552.70 USD</div>
          <div>Cargado el 16 de ene de 2027</div><div>$682.98 USD</div>
        </body></html>`,
      },
    ])

    assert.equal(parsed.name, 'A 2 pasos, Torre Eiffel')
    assert.equal(parsed.nights, 3)
    assert.equal(parsed.roomsCount, 3)
    assert.equal(parsed.adultsCount, 4)
    assert.equal(parsed.childrenCount, 1)
    assert.equal(parsed.rating, 9.38)
    assert.equal(parsed.refundable, 'YES')
    assert.equal(parsed.roomSummary, 'Vivienda rentada · 3 habitaciones · 5 camas · 1 baño')
    assert.deepEqual(parsed.images, [
      'https://a0.muscache.com/im/pictures/main.jpg',
      'https://a0.muscache.com/im/pictures/photo2.jpg?im_w=720',
    ])
    assert.deepEqual(parsed.priceItems, [
      {
        kind: 'ONLINE_BASE',
        amount: 1105.42,
        currency: 'USD',
        label: '3 noches x $368.47 USD',
        dueDate: null,
      },
      {
        kind: 'ONLINE_TAX',
        amount: 130.26,
        currency: 'USD',
        label: 'Impuestos y tasas',
        dueDate: null,
      },
      {
        kind: 'INSTALLMENT',
        amount: 552.7,
        currency: 'USD',
        label: 'Por pagar hoy',
        dueDate: null,
      },
      {
        kind: 'INSTALLMENT',
        amount: 682.98,
        currency: 'USD',
        label: 'Segundo pago',
        dueDate: '2027-01-16',
      },
    ])
  })

  test('parses Expedia TAAP 2-page capture ignoring agency commission', ({ assert }) => {
    const parsed = parseLodgingCapture('EXPEDIA_TAAP', [
      {
        position: 1,
        sourceUrl:
          'https://www.expediataap.com/Orlando-Hotels-Sheraton.h23110.Hotel-Information?chkin=2027-07-21&chkout=2027-07-23&rm1=a2,c6&top_cur=USD',
        pageTitle: 'Sheraton Vistana',
        rawHtml: `<html><body>
          <h1>Sheraton Vistana Resort Villas</h1>
          <img src="https://www.expediataap.com/logo.svg">
          <img src="https://images.trvl-media.com/lodging/1000000/photo1.jpg">
        </body></html>`,
      },
      {
        position: 2,
        sourceUrl: 'https://www.expediataap.com/HotelCheckout?tripid=abc',
        pageTitle: 'TAAP: Payment',
        rawHtml: `<html><body>
          <p>Fully refundable before Sun, Jul 18, 11:59pm</p>
          <h2>Trip Summary</h2>
          <div>9.2</div><div>Wonderful</div><div>(7539 reviews)</div>
          <div>1 Property:</div><div>Villa, 1 Bedroom</div>
          <h2>Price details</h2>
          <div>1 room x 2 nights</div><div>$415.16</div>
          <div>Taxes and fees</div><div>$49.66</div>
          <div>Total</div><div>$464.82</div>
          <div>Rates are quoted in</div><div>US dollars</div>
          <h2>Your earnings for this booking</h2>
          <div>Commission</div><div>$60.42</div>
        </body></html>`,
      },
    ])

    assert.equal(parsed.name, 'Sheraton Vistana Resort Villas')
    assert.equal(parsed.nights, 2)
    assert.equal(parsed.roomsCount, 1)
    assert.equal(parsed.adultsCount, 2)
    assert.equal(parsed.childrenCount, 1)
    assert.equal(parsed.rating, 9.2)
    assert.equal(parsed.refundable, 'YES')
    assert.equal(parsed.roomSummary, 'Villa, 1 Bedroom')
    assert.deepEqual(parsed.images, ['https://images.trvl-media.com/lodging/1000000/photo1.jpg'])
    assert.deepEqual(parsed.priceItems, [
      {
        kind: 'ONLINE_BASE',
        amount: 415.16,
        currency: 'USD',
        label: '2 noches x $207.58 USD',
        dueDate: null,
      },
      {
        kind: 'ONLINE_TAX',
        amount: 49.66,
        currency: 'USD',
        label: 'Impuestos y tasas',
        dueDate: null,
      },
    ])
  })

  test('parses Azabache 2-page capture and multiplies per-night property fee by stay nights', ({
    assert,
  }) => {
    const parsed = parseLodgingCapture('AZABACHE', [
      {
        position: 1,
        sourceUrl: 'https://azabachecr.paquetedinamico.com/accommodation/383869/available/1',
        pageTitle: 'Faro Blanco Resort - Azabache',
        rawHtml: `<html><body>
          <h1>Faro Blanco Resort</h1>
          <div>1 Habitación, 2 Adultos</div>
          <div>Sin gastos de cancelación hasta el 17 ene 2027</div>
          <div>Los siguientes cargos se pagan en el alojamiento:</div>
          <div>Tasa del alojamiento: 37.63 USD por alojamiento, por noche.</div>
          <img src="https://cdn.travelconline.com/agencylogos/logo.png">
          <img src="https://cdn.travelconline.com/images/hotel-1.webp">
        </body></html>`,
      },
      {
        position: 2,
        sourceUrl: 'https://azabachecr.paquetedinamico.com/summary.xhtml?tripId=1',
        pageTitle: 'Resumen de su viaje',
        rawHtml: `<html><body>
          <div>(US$788 Precio total)</div>
          <div>2 Adultos</div>
          <div>Noches</div><div>2</div>
          <div>8,5</div><div>Muy bueno</div>
          <div>Doble Estandar Cama King</div>
          <div>SOLO HABITACIÓN</div>
          <div>Cancelacion gratuita</div>
        </body></html>`,
      },
    ])

    assert.equal(parsed.name, 'Faro Blanco Resort')
    assert.equal(parsed.nights, 2)
    assert.equal(parsed.roomsCount, 1)
    assert.equal(parsed.adultsCount, 2)
    assert.equal(parsed.childrenCount, 0)
    assert.equal(parsed.rating, 8.5)
    assert.equal(parsed.breakfastIncluded, false)
    assert.equal(parsed.refundable, 'YES')
    assert.equal(parsed.roomSummary, 'Doble Estandar Cama King')
    assert.deepEqual(parsed.images, ['https://cdn.travelconline.com/images/hotel-1.webp'])
    assert.deepEqual(parsed.priceItems, [
      {
        kind: 'ONLINE_BASE',
        amount: 788,
        currency: 'USD',
        label: '2 noches x $394.00 USD',
        dueDate: null,
      },
      {
        kind: 'PAY_AT_PROPERTY',
        amount: 75.26,
        currency: 'USD',
        label: 'Tasa del alojamiento · 2 noches x $37.63 USD',
        dueDate: null,
      },
    ])
  })
})
