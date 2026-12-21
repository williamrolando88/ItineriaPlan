import { test } from '@japa/runner'
import { validateSceneJson } from '#services/scene_validator'

const VALID_IMMICH_URL = '/api/internal/immich/11111111-1111-4111-8111-111111111111/original'

function makeValidV2Spec(): Record<string, any> {
  return {
    schemaVersion: 2,
    mediaType: 'video',
    aspectRatio: '9:16',
    fps: 30,
    scenes: [
      {
        id: 'scene-1',
        durationSec: 4,
        transition: 'fade',
        background: {
          type: 'media',
          imageUrl: VALID_IMMICH_URL,
          colorToken: 'surface-dark',
          animation: 'ken-burns',
        },
        elements: [
          {
            id: 'scrim',
            type: 'gradient',
            box: { x: 0, y: 40, w: 100, h: 60 },
            props: {
              fromToken: 'surface-dark',
              toToken: 'surface-dark',
              fromOpacity: 0,
              toOpacity: 0.9,
            },
            style: { zIndex: 1 },
          },
          {
            id: 'panel',
            type: 'card',
            box: { x: 6, y: 55, w: 88, h: 36 },
            props: {
              backgroundToken: 'brand-card-dark',
              borderColorToken: 'brand-border-dark',
              shadow: true,
            },
            style: { zIndex: 2, borderRadius: 24, padding: 24, opacity: 0.95 },
            animation: { preset: 'slide-up', enterFrame: 4, durationFrames: 16 },
          },
          {
            id: 'rule',
            type: 'divider',
            box: { x: 10, y: 68, w: 30, h: 2 },
            props: { colorToken: 'brand-accent', thickness: 4 },
            style: { zIndex: 3 },
          },
          {
            id: 'tips',
            type: 'list',
            box: { x: 10, y: 72, w: 80, h: 18 },
            props: {
              items: [
                'Reserva con anticipación',
                'Lleva ropa ligera',
                'Camina el centro histórico',
              ],
              ordered: true,
              colorToken: 'surface-light',
            },
            style: { zIndex: 3 },
            animation: { preset: 'fade-in', enterFrame: 12, durationFrames: 14 },
          },
          {
            id: 'brand',
            type: 'logo',
            box: { x: 8, y: 6, w: 40, h: 5 },
            props: { colorToken: 'surface-light' },
            style: { zIndex: 4 },
            animation: { preset: 'scale-in', enterFrame: 0, durationFrames: 12 },
          },
        ],
      },
    ],
  }
}

test.group('SceneJson v1/v2 validator', () => {
  test('accepts retrocompatible schemaVersion 1 with legacy colors', ({ assert }) => {
    const v1 = {
      schemaVersion: 1,
      templateSlug: 'post-card-4x5',
      mediaType: 'image',
      aspectRatio: '4:5',
      fps: 30,
      scenes: [
        {
          id: 'scene-1',
          durationSec: 1,
          background: { type: 'media', imageUrl: VALID_IMMICH_URL, color: '#121714' },
          elements: [
            {
              id: 'scrim',
              type: 'gradient',
              box: { x: 0, y: 50, w: 100, h: 50 },
              props: { from: 'rgba(18,23,20,0)', to: 'rgba(18,23,20,0.88)' },
            },
            {
              id: 'headline',
              type: 'text',
              box: { x: 8, y: 70, w: 84, h: 15 },
              props: { text: 'Cuenca al atardecer', colorToken: 'surface-light' },
            },
          ],
        },
      ],
    }

    assert.isTrue(validateSceneJson(v1).ok)
  })

  test('accepts valid schemaVersion 2 with all v2 blocks, animations, transitions, and tokens', ({
    assert,
  }) => {
    assert.isTrue(validateSceneJson(makeValidV2Spec()).ok)
  })

  test('rejects SSRF URLs, out-of-palette tokens, raw hex, excessive duration/elements, and bad boxes', ({
    assert,
  }) => {
    const ssrf = makeValidV2Spec()
    ssrf.scenes[0].background.imageUrl = 'http://127.0.0.1:8080/secret.png'

    const badToken = makeValidV2Spec()
    badToken.scenes[0].elements[3].props.colorToken = '#ff00ff'

    const rawHex = makeValidV2Spec()
    rawHex.scenes[0].elements[1].props.backgroundColor = '#ffffff'

    const tooLong = makeValidV2Spec()
    tooLong.scenes = Array.from({ length: 7 }, (_, i) => ({
      ...tooLong.scenes[0],
      id: `s-${i + 1}`,
      durationSec: 10,
    }))

    const tooManyScenes = makeValidV2Spec()
    tooManyScenes.scenes = Array.from({ length: 11 }, (_, i) => ({
      ...tooManyScenes.scenes[0],
      id: `s-${i + 1}`,
      durationSec: 2,
    }))

    const tooManyElements = makeValidV2Spec()
    tooManyElements.scenes[0].elements = Array.from({ length: 26 }, (_, i) => ({
      id: `el-${i}`,
      type: 'divider',
      box: { x: 5, y: 5, w: 10, h: 2 },
      props: { colorToken: 'brand-accent' },
    }))

    const outOfRangeBox = makeValidV2Spec()
    outOfRangeBox.scenes[0].elements[0].box.x = -5

    const badAnim = makeValidV2Spec()
    badAnim.scenes[0].elements[1].animation = { preset: 'spin-crazy' }

    const cases = [
      ['ssrf', ssrf],
      ['badToken', badToken],
      ['rawHex', rawHex],
      ['tooLong', tooLong],
      ['tooManyScenes', tooManyScenes],
      ['tooManyElements', tooManyElements],
      ['outOfRangeBox', outOfRangeBox],
      ['badAnim', badAnim],
    ] as const

    for (const [label, spec] of cases) {
      assert.isFalse(validateSceneJson(spec).ok, `should reject ${label}`)
    }
  })
})
