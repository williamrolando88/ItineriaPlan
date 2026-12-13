import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.raw('DROP TABLE IF EXISTS lodging_options CASCADE')
    this.schema.raw('DROP TABLE IF EXISTS stages CASCADE')
    this.schema.raw('DROP TABLE IF EXISTS travelers CASCADE')
    this.schema.raw('DROP TABLE IF EXISTS proposals CASCADE')
    this.schema.raw('DROP TABLE IF EXISTS projects CASCADE')
  }

  async down() {
    // Legacy tables are intentionally not recreated; see migration 1761885935169 if needed.
  }
}
