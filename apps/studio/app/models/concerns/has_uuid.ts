import { randomUUID } from 'node:crypto'
import { beforeCreate, type BaseModel } from '@adonisjs/lucid/orm'
import type { NormalizeConstructor } from '@adonisjs/core/types/helpers'

export function HasUuid() {
  return <Model extends NormalizeConstructor<typeof BaseModel>>(superclass: Model) => {
    class UuidModel extends superclass {
      static selfAssignPrimaryKey = true

      @beforeCreate()
      static assignUuid(model: InstanceType<Model> & { id?: string }) {
        if (!model.id) {
          model.id = randomUUID()
        }
      }
    }

    return UuidModel
  }
}
