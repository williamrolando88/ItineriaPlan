/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'
import router from '@adonisjs/core/services/router'
import db from '@adonisjs/lucid/services/db'

router.get('/health', async ({ response }) => {
  try {
    await db.rawQuery('SELECT 1')
    return response.ok({ status: 'ok' })
  } catch {
    return response.serviceUnavailable({ status: 'error' })
  }
})

router.get('/', ({ response }) => response.redirect().toRoute('captures.index')).as('home')

router
  .group(() => {
    router.get('login', [controllers.Session, 'create'])
    router.post('login', [controllers.Session, 'store'])
  })
  .use(middleware.guest())

const uuid = router.matchers.uuid()

router
  .group(() => {
    router.on('/dashboard').renderInertia('dashboard', {}).as('dashboard')
    router.post('logout', [controllers.Session, 'destroy'])

    router.get('/captures', [controllers.Captures, 'index']).as('captures.index')
    router.get('/captures/:id', [controllers.Captures, 'show']).as('captures.show')
    router.post('/captures/:id/process', [controllers.Captures, 'process']).as('captures.process')
    router.get('/captures/:id/raw', [controllers.Captures, 'raw']).as('captures.raw')
    router.delete('/captures/:id', [controllers.Captures, 'destroy']).as('captures.destroy')
  })
  .where('id', uuid)
  .use(middleware.auth())

router
  .group(() => {
    router.get('/ping', [controllers.ExtensionCaptures, 'ping']).as('extension.ping')
    router
      .post('/captures', [controllers.ExtensionCaptures, 'store'])
      .as('extension.captures.store')
  })
  .prefix('/api/extension')
  .use(middleware.extensionAuth())
