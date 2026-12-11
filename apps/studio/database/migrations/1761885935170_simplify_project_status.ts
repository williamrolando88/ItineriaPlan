import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.raw(
      "UPDATE projects SET status = 'active' WHERE status NOT IN ('active', 'archived')"
    )
    this.schema.raw('ALTER TABLE projects DROP CONSTRAINT IF EXISTS projects_status_check')
    this.schema.raw("ALTER TABLE projects ALTER COLUMN status SET DEFAULT 'active'")
    this.schema.raw(
      "ALTER TABLE projects ADD CONSTRAINT projects_status_check CHECK (status IN ('active', 'archived'))"
    )
  }

  async down() {
    this.schema.raw(
      'ALTER TABLE IF EXISTS projects DROP CONSTRAINT IF EXISTS projects_status_check'
    )
    this.schema.raw("ALTER TABLE IF EXISTS projects ALTER COLUMN status SET DEFAULT 'draft'")
    this.schema.raw(
      "ALTER TABLE IF EXISTS projects ADD CONSTRAINT projects_status_check CHECK (status IN ('draft', 'active', 'approved', 'archived'))"
    )
  }
}
