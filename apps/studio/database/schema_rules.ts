import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator'

export default {
  tables: {
    extracted_lodgings: {
      columns: {
        images: { tsType: 'string[]', decorator: '@column()' },
        rating: { tsType: 'number', decorator: '@column()' },
      },
    },
    extracted_lodging_price_items: {
      columns: {
        amount: { tsType: 'number', decorator: '@column()' },
      },
    },
    media_catalog: {
      columns: {
        tags: { tsType: 'string[]', decorator: '@column()' },
        embedding: { tsType: 'string', decorator: '@column()' },
      },
    },
    social_templates: {
      columns: {
        layout_json: { tsType: 'Record<string, unknown>', decorator: '@column()' },
      },
    },
    publications: {
      columns: {
        media_ids: { tsType: 'string[]', decorator: '@column()' },
        scene_json: { tsType: 'Record<string, unknown>', decorator: '@column()' },
      },
    },
  },
} satisfies SchemaRules
