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
  },
} satisfies SchemaRules
