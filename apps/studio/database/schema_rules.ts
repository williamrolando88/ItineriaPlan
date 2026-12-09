import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator'

export default {
  tables: {
    proposals: {
      columns: {
        notes: { tsType: 'string[]', decorator: '@column()' },
      },
    },
    lodging_options: {
      columns: {
        images: { tsType: 'string[]', decorator: '@column()' },
        rating: { tsType: 'number', decorator: '@column()' },
        total_amount: { tsType: 'number', decorator: '@column()' },
        local_tax_amount: { tsType: 'number', decorator: '@column()' },
      },
    },
  },
} satisfies SchemaRules
