import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.raw('CREATE EXTENSION IF NOT EXISTS btree_gist')

    this.schema.createTable('projects', (table) => {
      table.uuid('id').primary()
      table.string('name').notNullable()
      table.string('status', 20).notNullable().defaultTo('draft')
      table.date('start_date').notNullable()
      table.date('end_date').notNullable()
      table.uuid('active_proposal_id').nullable().unique()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
    })
    this.schema.raw(
      "ALTER TABLE projects ADD CONSTRAINT projects_status_check CHECK (status IN ('draft', 'active', 'approved', 'archived'))"
    )
    this.schema.raw(
      'ALTER TABLE projects ADD CONSTRAINT projects_dates_check CHECK (end_date > start_date)'
    )

    this.schema.createTable('travelers', (table) => {
      table.uuid('id').primary()
      table
        .uuid('project_id')
        .notNullable()
        .references('id')
        .inTable('projects')
        .onDelete('CASCADE')
      table.string('first_name').notNullable()
      table.string('middle_name').nullable()
      table.string('paternal_surname').notNullable()
      table.string('maternal_surname').nullable()
      table.date('birth_date').notNullable()
      table.string('document_type', 20).notNullable()
      table.string('document_number').notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.unique(['project_id', 'document_type', 'document_number'])
    })
    this.schema.raw(
      "ALTER TABLE travelers ADD CONSTRAINT travelers_document_type_check CHECK (document_type IN ('id_card', 'passport'))"
    )
    this.schema.raw(
      'ALTER TABLE travelers ADD CONSTRAINT travelers_document_number_not_blank CHECK (length(trim(document_number)) > 0)'
    )

    this.schema.createTable('proposals', (table) => {
      table.uuid('id').primary()
      table
        .uuid('project_id')
        .notNullable()
        .references('id')
        .inTable('projects')
        .onDelete('CASCADE')
      table.integer('rooms_count').notNullable()
      table.jsonb('notes').nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
    })
    this.schema.raw(
      'ALTER TABLE proposals ADD CONSTRAINT proposals_rooms_count_check CHECK (rooms_count > 0)'
    )

    // Added after proposals exists to avoid circular dependency during table creation
    this.schema.raw(
      'ALTER TABLE projects ADD CONSTRAINT projects_active_proposal_id_foreign FOREIGN KEY (active_proposal_id) REFERENCES proposals(id) ON DELETE SET NULL'
    )

    this.schema.createTable('stages', (table) => {
      table.uuid('id').primary()
      table
        .uuid('proposal_id')
        .notNullable()
        .references('id')
        .inTable('proposals')
        .onDelete('CASCADE')
      table.string('city').notNullable()
      table.date('check_in').notNullable()
      table.date('check_out').notNullable()

      table.unique(['proposal_id', 'check_in'])
    })
    this.schema.raw(
      'ALTER TABLE stages ADD CONSTRAINT stages_dates_check CHECK (check_out > check_in)'
    )
    this.schema.raw(
      "ALTER TABLE stages ADD CONSTRAINT stages_no_overlap EXCLUDE USING gist (proposal_id WITH =, daterange(check_in, check_out, '[)') WITH &&)"
    )

    this.schema.createTable('lodging_options', (table) => {
      table.uuid('id').primary()
      table.uuid('stage_id').notNullable().references('id').inTable('stages').onDelete('CASCADE')
      table.string('platform', 30).notNullable()
      table.string('name').notNullable()
      table.string('location_reference').nullable()
      table.decimal('rating', 4, 2).nullable()
      table.text('description').notNullable()
      table.text('source_url').notNullable()
      table.jsonb('images').notNullable()
      table.string('refundable', 20).notNullable()
      table.boolean('breakfast_included').notNullable().defaultTo(false)
      table.decimal('total_amount', 10, 2).notNullable()
      table.specificType('total_currency', 'char(3)').notNullable().defaultTo('USD')
      table.boolean('taxes_included').notNullable().defaultTo(true)
      table.decimal('local_tax_amount', 10, 2).nullable()
      table.specificType('local_tax_currency', 'char(3)').nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
    })
    this.schema.raw(
      "ALTER TABLE lodging_options ADD CONSTRAINT lodging_options_platform_check CHECK (platform IN ('AIRBNB', 'EXPEDIA_TAAP', 'AZABACHE', 'BOOKING', 'OTHER'))"
    )
    this.schema.raw(
      "ALTER TABLE lodging_options ADD CONSTRAINT lodging_options_refundable_check CHECK (refundable IN ('yes', 'no', 'partial'))"
    )
    this.schema.raw(
      'ALTER TABLE lodging_options ADD CONSTRAINT lodging_options_rating_check CHECK (rating IS NULL OR (rating >= 1 AND rating <= 10))'
    )
    this.schema.raw(
      'ALTER TABLE lodging_options ADD CONSTRAINT lodging_options_total_amount_check CHECK (total_amount >= 0)'
    )
    this.schema.raw(
      'ALTER TABLE lodging_options ADD CONSTRAINT lodging_options_local_tax_amount_check CHECK (local_tax_amount IS NULL OR local_tax_amount >= 0)'
    )
  }

  async down() {
    this.schema.dropTableIfExists('lodging_options')
    this.schema.dropTableIfExists('stages')
    this.schema.raw(
      'ALTER TABLE IF EXISTS projects DROP CONSTRAINT IF EXISTS projects_active_proposal_id_foreign'
    )
    this.schema.dropTableIfExists('proposals')
    this.schema.dropTableIfExists('travelers')
    this.schema.dropTableIfExists('projects')
  }
}
