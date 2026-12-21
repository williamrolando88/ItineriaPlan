import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('social_templates', (table) => {
      table.text('description').notNullable().defaultTo('')
      table.jsonb('tags').notNullable().defaultTo('[]')
      table.jsonb('slots').notNullable().defaultTo('[]')
      table.string('created_by', 16).notNullable().defaultTo('human')
      table
        .uuid('parent_template_id')
        .nullable()
        .references('id')
        .inTable('social_templates')
        .onDelete('SET NULL')
      table.string('status', 16).notNullable().defaultTo('active')
      table.integer('use_count').notNullable().defaultTo(0)
      table.timestamp('last_used_at', { useTz: true }).nullable()
      table.index(['status', 'media_type', 'aspect_ratio'], 'idx_social_templates_catalog')
    })

    this.schema.raw(
      "ALTER TABLE social_templates ADD CONSTRAINT social_templates_created_by_check CHECK (created_by IN ('human', 'agent'))"
    )
    this.schema.raw(
      "ALTER TABLE social_templates ADD CONSTRAINT social_templates_status_check CHECK (status IN ('draft', 'active', 'archived'))"
    )

    this.defer(async (db) => {
      await db
        .from('social_templates')
        .where('slug', 'post-card-4x5')
        .update({
          description:
            'Tarjeta editorial 4:5 para destacar un destino con foto protagonista y titular.',
          tags: JSON.stringify(['editorial', 'destino', 'imagen']),
          slots: JSON.stringify(['headline', 'subheadline', 'mediaId']),
        })

      await db
        .from('social_templates')
        .where('slug', 'reel-3-scenes-9x16')
        .update({
          description:
            'Reel vertical 9:16 de tres escenas para itinerarios, paradas y llamado a la acción.',
          tags: JSON.stringify(['reel', 'itinerario', 'video']),
          slots: JSON.stringify(['headline', 'cta', 'mediaId']),
        })
    })
  }

  async down() {
    this.schema.raw(
      'ALTER TABLE social_templates DROP CONSTRAINT IF EXISTS social_templates_created_by_check'
    )
    this.schema.raw(
      'ALTER TABLE social_templates DROP CONSTRAINT IF EXISTS social_templates_status_check'
    )

    this.schema.alterTable('social_templates', (table) => {
      table.dropIndex(['status', 'media_type', 'aspect_ratio'], 'idx_social_templates_catalog')
      table.dropForeign('parent_template_id')
      table.dropColumn('description')
      table.dropColumn('tags')
      table.dropColumn('slots')
      table.dropColumn('created_by')
      table.dropColumn('parent_template_id')
      table.dropColumn('status')
      table.dropColumn('use_count')
      table.dropColumn('last_used_at')
    })
  }
}
