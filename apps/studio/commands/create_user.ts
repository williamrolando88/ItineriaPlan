import { BaseCommand, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'

export default class CreateUser extends BaseCommand {
  static commandName = 'user:create'
  static description = 'Create an initial Studio user (or update password with --update)'

  static options: CommandOptions = {
    startApp: true,
  }

  @flags.string({ description: 'User email address' })
  declare email?: string

  @flags.string({ description: 'User password (min 8 chars)' })
  declare password?: string

  @flags.string({ description: 'User full name', flagName: 'full-name' })
  declare fullName?: string

  @flags.boolean({ description: 'Update password/fullName if email already exists' })
  declare update?: boolean

  async run() {
    const rawEmail = this.email ?? (await this.prompt.ask('Email')) ?? ''
    const email = rawEmail.trim().toLowerCase()
    if (!email || !email.includes('@')) {
      this.logger.error('Valid email is required')
      this.exitCode = 1
      return
    }

    const password = this.password ?? (await this.prompt.secure('Password (min 8 chars)'))
    if (!password || password.length < 8) {
      this.logger.error('Password must be at least 8 characters')
      this.exitCode = 1
      return
    }

    const { default: User } = await import('#models/user')
    const fullName = this.fullName?.trim() || null
    const existing = await User.findBy('email', email)

    if (existing) {
      if (!this.update) {
        this.logger.info(`User ${email} already exists (pass --update to reset password)`)
        return
      }
      existing.password = password
      if (fullName !== null) {
        existing.fullName = fullName
      }
      await existing.save()
      this.logger.success(`Updated user ${email}`)
      return
    }

    await User.create({ email, password, fullName })
    this.logger.success(`Created user ${email}`)
  }
}
