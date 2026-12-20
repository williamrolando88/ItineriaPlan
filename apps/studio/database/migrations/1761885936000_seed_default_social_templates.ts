import { BaseSchema } from '@adonisjs/lucid/schema'

const SEED_TEMPLATES = [
  {
    slug: 'post-card-4x5',
    name: 'Post Editorial 4:5',
    media_type: 'image',
    aspect_ratio: '4:5',
    layout_json: {
      schemaVersion: 1,
      templateSlug: 'post-card-4x5',
      mediaType: 'image',
      aspectRatio: '4:5',
      fps: 30,
      scenes: [
        {
          id: 'scene-1',
          durationSec: 1,
          background: { type: 'media', objectPosition: '50% 50%', color: '#121714' },
          elements: [
            {
              id: 'scrim',
              type: 'gradient',
              box: { x: 0, y: 48, w: 100, h: 52, anchor: 'top-left' },
              props: {
                from: 'rgba(18, 23, 20, 0)',
                to: 'rgba(18, 23, 20, 0.88)',
                direction: 'to bottom',
              },
            },
            {
              id: 'brand-badge',
              type: 'badge',
              box: { x: 7, y: 6, w: 34, h: 5, anchor: 'top-left' },
              props: { text: 'ItineriaPlan', variant: 'primary' },
            },
            {
              id: 'headline',
              type: 'text',
              box: { x: 7, y: 67, w: 86, h: 16, anchor: 'top-left' },
              props: {
                text: 'Tu próximo destino te espera',
                size: 'xl',
                align: 'left',
                colorToken: 'surface-light',
              },
            },
            {
              id: 'subheadline',
              type: 'text',
              box: { x: 7, y: 84, w: 86, h: 9, anchor: 'top-left' },
              props: {
                text: 'Planifica rutas reales sin improvisar',
                size: 'md',
                align: 'left',
                colorToken: 'surface-muted',
              },
            },
          ],
        },
      ],
    },
  },
  {
    slug: 'reel-3-scenes-9x16',
    name: 'Reel 3 Escenas 9:16',
    media_type: 'video',
    aspect_ratio: '9:16',
    layout_json: {
      schemaVersion: 1,
      templateSlug: 'reel-3-scenes-9x16',
      mediaType: 'video',
      aspectRatio: '9:16',
      fps: 30,
      scenes: [
        {
          id: 'scene-1',
          durationSec: 3.5,
          background: { type: 'media', objectPosition: '50% 50%', color: '#121714' },
          elements: [
            {
              id: 'scrim',
              type: 'gradient',
              box: { x: 0, y: 50, w: 100, h: 50, anchor: 'top-left' },
              props: {
                from: 'rgba(18, 23, 20, 0)',
                to: 'rgba(18, 23, 20, 0.88)',
                direction: 'to bottom',
              },
            },
            {
              id: 'brand-badge',
              type: 'badge',
              box: { x: 8, y: 7, w: 36, h: 4, anchor: 'top-left' },
              props: { text: 'ItineriaPlan', variant: 'primary' },
            },
            {
              id: 'headline',
              type: 'text',
              box: { x: 8, y: 68, w: 84, h: 16, anchor: 'top-left' },
              props: {
                text: '3 paradas que valen el viaje',
                size: 'xl',
                align: 'left',
                colorToken: 'surface-light',
              },
            },
          ],
        },
        {
          id: 'scene-2',
          durationSec: 3.5,
          background: { type: 'media', objectPosition: '50% 50%', color: '#121714' },
          elements: [
            {
              id: 'scrim',
              type: 'gradient',
              box: { x: 0, y: 52, w: 100, h: 48, anchor: 'top-left' },
              props: {
                from: 'rgba(18, 23, 20, 0)',
                to: 'rgba(18, 23, 20, 0.85)',
                direction: 'to bottom',
              },
            },
            {
              id: 'headline',
              type: 'text',
              box: { x: 8, y: 70, w: 84, h: 15, anchor: 'top-left' },
              props: {
                text: 'Detalles que cambian tu ruta',
                size: 'lg',
                align: 'left',
                colorToken: 'surface-light',
              },
            },
          ],
        },
        {
          id: 'scene-3',
          durationSec: 3.5,
          background: { type: 'media', objectPosition: '50% 50%', color: '#121714' },
          elements: [
            {
              id: 'scrim',
              type: 'gradient',
              box: { x: 0, y: 50, w: 100, h: 50, anchor: 'top-left' },
              props: {
                from: 'rgba(18, 23, 20, 0)',
                to: 'rgba(18, 23, 20, 0.9)',
                direction: 'to bottom',
              },
            },
            {
              id: 'headline',
              type: 'text',
              box: { x: 8, y: 66, w: 84, h: 14, anchor: 'top-left' },
              props: {
                text: 'Guarda esta idea para tu próximo viaje',
                size: 'lg',
                align: 'left',
                colorToken: 'surface-light',
              },
            },
            {
              id: 'cta',
              type: 'badge',
              box: { x: 8, y: 82, w: 48, h: 5, anchor: 'top-left' },
              props: { text: 'itineriaplan.com', variant: 'light' },
            },
          ],
        },
      ],
    },
  },
]

export default class extends BaseSchema {
  async up() {
    this.defer(async (db) => {
      for (const tpl of SEED_TEMPLATES) {
        await db.rawQuery(
          `
          INSERT INTO social_templates (slug, name, media_type, aspect_ratio, layout_json)
          VALUES (?, ?, ?, ?, ?::jsonb)
          ON CONFLICT (slug) DO NOTHING
          `,
          [tpl.slug, tpl.name, tpl.media_type, tpl.aspect_ratio, JSON.stringify(tpl.layout_json)]
        )
      }
    })
  }

  async down() {
    this.defer(async (db) => {
      await db
        .from('social_templates')
        .whereIn(
          'slug',
          SEED_TEMPLATES.map((t) => t.slug)
        )
        .delete()
    })
  }
}
