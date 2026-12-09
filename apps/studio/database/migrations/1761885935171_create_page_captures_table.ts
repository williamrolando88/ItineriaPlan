import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'page_captures'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))
      table.text('source_url').notNullable()
      table.string('provider', 32).notNullable()
      table.string('page_title', 300).nullable()
      table.text('raw_html').notNullable()
      table.integer('html_bytes').notNullable()
      table.string('status', 20).notNullable().defaultTo('captured')
      table.jsonb('extracted_data').nullable()
      table.timestamp('captured_at', { useTz: true }).notNullable()
      table.timestamp('processed_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.index(['created_at'], 'idx_page_captures_created_at')
    })

    this.schema.raw(
      "ALTER TABLE page_captures ADD CONSTRAINT page_captures_provider_check CHECK (provider IN ('AIRBNB', 'EXPEDIA_TAAP', 'AZABACHE', 'BOOKING', 'OTHER'))"
    )
    this.schema.raw(
      "ALTER TABLE page_captures ADD CONSTRAINT page_captures_status_check CHECK (status IN ('captured', 'processed', 'failed'))"
    )
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
