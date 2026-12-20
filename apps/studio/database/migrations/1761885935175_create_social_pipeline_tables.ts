import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.raw('CREATE EXTENSION IF NOT EXISTS vector')

    this.schema.createTable('media_catalog', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))
      table.uuid('immich_asset_id').nullable().unique()
      table.string('source', 32).notNullable()
      table.jsonb('tags').notNullable().defaultTo('[]')
      table.text('story').notNullable()
      table.specificType('embedding', 'vector(1536)').notNullable()
      table.string('aspect_ratio', 16).notNullable()
      table.string('location', 255).nullable()
      table.timestamp('taken_at', { useTz: true }).nullable()
      table.text('attribution').nullable()
      table.timestamp('last_used_at', { useTz: true }).nullable()
      table.integer('use_count').notNullable().defaultTo(0)
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.index(['aspect_ratio', 'last_used_at'], 'idx_media_catalog_aspect_last_used')
    })

    this.schema.raw(
      "ALTER TABLE media_catalog ADD CONSTRAINT media_catalog_source_check CHECK (source IN ('immich', 'pexels', 'pixabay', 'wikimedia', 'unsplash', 'ai'))"
    )
    this.schema.raw(
      'CREATE INDEX idx_media_catalog_embedding_hnsw ON media_catalog USING hnsw (embedding vector_cosine_ops)'
    )

    this.schema.createTable('social_templates', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))
      table.string('slug', 100).notNullable().unique()
      table.string('name', 200).notNullable()
      table.string('media_type', 16).notNullable()
      table.string('aspect_ratio', 16).notNullable()
      table.jsonb('layout_json').notNullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())
    })

    this.schema.raw(
      "ALTER TABLE social_templates ADD CONSTRAINT social_templates_media_type_check CHECK (media_type IN ('image', 'video'))"
    )

    this.schema.createTable('publications', (table) => {
      table.uuid('id').primary().defaultTo(this.raw('gen_random_uuid()'))
      table
        .uuid('template_id')
        .nullable()
        .references('id')
        .inTable('social_templates')
        .onDelete('SET NULL')
      table.jsonb('media_ids').notNullable().defaultTo('[]')
      table.string('media_type', 16).notNullable()
      table.string('platform', 16).notNullable()
      table.text('caption').notNullable().defaultTo('')
      table.jsonb('scene_json').notNullable()
      table.string('rendered_media_path', 255).nullable()
      table.string('status', 16).notNullable().defaultTo('draft')
      table.timestamp('scheduled_for', { useTz: true }).nullable()
      table.string('external_post_id', 255).nullable()
      table.timestamp('published_at', { useTz: true }).nullable()
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(this.now())
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(this.now())

      table.index(['status', 'created_at'], 'idx_publications_status')
    })

    this.schema.raw(
      "ALTER TABLE publications ADD CONSTRAINT publications_media_type_check CHECK (media_type IN ('image', 'video'))"
    )
    this.schema.raw(
      "ALTER TABLE publications ADD CONSTRAINT publications_platform_check CHECK (platform IN ('ig', 'fb'))"
    )
    this.schema.raw(
      "ALTER TABLE publications ADD CONSTRAINT publications_status_check CHECK (status IN ('draft', 'ready', 'published'))"
    )
  }

  async down() {
    this.schema.dropTableIfExists('publications')
    this.schema.dropTableIfExists('social_templates')
    this.schema.dropTableIfExists('media_catalog')
  }
}
