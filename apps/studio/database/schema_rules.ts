import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator'

export default {
  tables: {
    page_captures: {
      columns: {
        extracted_data: { tsType: 'Record<string, unknown>', decorator: '@column()' },
      },
    },
  },
} satisfies SchemaRules
