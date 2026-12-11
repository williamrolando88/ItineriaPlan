import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.renameTable('page_captures', 'captures')
    this.schema.renameTable('page_capture_pages', 'capture_raw_pages')

    this.schema.raw('ALTER TABLE captures DROP CONSTRAINT IF EXISTS page_captures_provider_check')
    this.schema.raw("UPDATE captures SET provider = 'OTHER' WHERE provider = 'BOOKING'")
    this.schema.raw(
      "ALTER TABLE captures ADD CONSTRAINT captures_provider_check CHECK (provider IN ('AIRBNB', 'EXPEDIA_TAAP', 'AZABACHE', 'OTHER'))"
    )

    this.schema.alterTable('captures', (table) => {
      table.text('error_message').nullable()
      table.dropColumn('html_bytes')
      table.dropColumn('extracted_data')
      table.index(['status'], 'idx_captures_status')
    })

    this.schema.alterTable('capture_raw_pages', (table) => {
      table.renameColumn('page_capture_id', 'capture_id')
    })

    this.schema.createTable('extracted_lodgings', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))
      table
        .uuid('capture_id')
        .notNullable()
        .unique()
        .references('id')
        .inTable('captures')
        .onDelete('CASCADE')
      table.string('provider', 32).notNullable()
      table.string('name', 500).nullable()
      table.text('source_url').notNullable()
      table.integer('nights').nullable()
      table.integer('rooms_count').nullable()
      table.integer('adults_count').nullable()
      table.integer('children_count').nullable()
      table.decimal('rating', 4, 2).nullable()
      table.boolean('taxes_included').nullable()
      table.string('refundable', 20).notNullable().defaultTo('UNKNOWN')
      table.text('cancellation_summary').nullable()
      table.boolean('breakfast_included').nullable()
      table.text('room_summary').nullable()
      table.jsonb('images').notNullable().defaultTo('[]')
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.index(['provider'], 'idx_extracted_lodgings_provider')
    })

    this.schema.raw(
      "ALTER TABLE extracted_lodgings ADD CONSTRAINT extracted_lodgings_provider_check CHECK (provider IN ('AIRBNB', 'EXPEDIA_TAAP', 'AZABACHE', 'OTHER'))"
    )
    this.schema.raw(
      "ALTER TABLE extracted_lodgings ADD CONSTRAINT extracted_lodgings_refundable_check CHECK (refundable IN ('YES', 'NO', 'PARTIAL', 'UNKNOWN'))"
    )

    this.schema.createTable('extracted_lodging_price_items', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))
      table
        .uuid('extracted_lodging_id')
        .notNullable()
        .references('id')
        .inTable('extracted_lodgings')
        .onDelete('CASCADE')
      table.integer('display_order').notNullable()
      table.string('kind', 32).notNullable()
      table.decimal('amount', 10, 2).notNullable()
      table.specificType('currency', 'char(3)').notNullable()
      table.string('label', 300).notNullable()
      table.date('due_date').nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.unique(['extracted_lodging_id', 'display_order'], {
        indexName: 'uq_extracted_lodging_price_items_order',
      })
      table.index(['extracted_lodging_id'], 'idx_extracted_lodging_price_items_lodging_id')
    })

    this.schema.raw(
      "ALTER TABLE extracted_lodging_price_items ADD CONSTRAINT extracted_lodging_price_items_kind_check CHECK (kind IN ('ONLINE_BASE', 'ONLINE_TAX', 'PAY_AT_PROPERTY', 'INSTALLMENT'))"
    )
  }

  async down() {
    this.schema.dropTableIfExists('extracted_lodging_price_items')
    this.schema.dropTableIfExists('extracted_lodgings')

    this.schema.alterTable('capture_raw_pages', (table) => {
      table.renameColumn('capture_id', 'page_capture_id')
    })

    this.schema.alterTable('captures', (table) => {
      table.dropIndex(['status'], 'idx_captures_status')
      table.dropColumn('error_message')
      table.integer('html_bytes').notNullable().defaultTo(0)
      table.jsonb('extracted_data').nullable()
    })

    this.schema.raw('ALTER TABLE captures DROP CONSTRAINT IF EXISTS captures_provider_check')
    this.schema.raw(
      "ALTER TABLE captures ADD CONSTRAINT page_captures_provider_check CHECK (provider IN ('AIRBNB', 'EXPEDIA_TAAP', 'AZABACHE', 'BOOKING', 'OTHER'))"
    )

    this.schema.renameTable('capture_raw_pages', 'page_capture_pages')
    this.schema.renameTable('captures', 'page_captures')
  }
}
