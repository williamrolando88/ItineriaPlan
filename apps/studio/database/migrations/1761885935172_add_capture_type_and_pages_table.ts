import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('page_captures', (table) => {
      table.string('capture_type', 32).notNullable().defaultTo('LODGING')
    })

    this.schema.raw(
      "ALTER TABLE page_captures ADD CONSTRAINT page_captures_capture_type_check CHECK (capture_type IN ('LODGING', 'OTHER'))"
    )

    this.schema.createTable('page_capture_pages', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))
      table
        .uuid('page_capture_id')
        .notNullable()
        .references('id')
        .inTable('page_captures')
        .onDelete('CASCADE')
      table.integer('position').notNullable()
      table.text('source_url').notNullable()
      table.string('page_title', 300).nullable()
      table.text('raw_html').notNullable()
      table.integer('html_bytes').notNullable()
      table.timestamp('captured_at', { useTz: true }).notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.unique(['page_capture_id', 'position'], {
        indexName: 'uq_page_capture_pages_capture_position',
      })
      table.index(['page_capture_id'], 'idx_page_capture_pages_capture_id')
    })

    this.schema.raw(`
      INSERT INTO page_capture_pages (
        page_capture_id,
        position,
        source_url,
        page_title,
        raw_html,
        html_bytes,
        captured_at,
        created_at
      )
      SELECT
        id,
        1,
        source_url,
        page_title,
        raw_html,
        html_bytes,
        captured_at,
        created_at
      FROM page_captures
    `)

    this.schema.alterTable('page_captures', (table) => {
      table.dropColumn('raw_html')
    })
  }

  async down() {
    this.schema.alterTable('page_captures', (table) => {
      table.text('raw_html').nullable()
    })

    this.schema.raw(`
      UPDATE page_captures pc
      SET raw_html = COALESCE(
        (
          SELECT pcp.raw_html
          FROM page_capture_pages pcp
          WHERE pcp.page_capture_id = pc.id
          ORDER BY pcp.position ASC
          LIMIT 1
        ),
        ''
      )
    `)

    this.schema.alterTable('page_captures', (table) => {
      table.text('raw_html').notNullable().alter()
    })

    this.schema.dropTable('page_capture_pages')

    this.schema.raw(
      'ALTER TABLE page_captures DROP CONSTRAINT IF EXISTS page_captures_capture_type_check'
    )
    this.schema.alterTable('page_captures', (table) => {
      table.dropColumn('capture_type')
    })
  }
}
