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

router.get('/', ({ response }) => response.redirect().toRoute('projects.index')).as('home')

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

    router.get('/projects', [controllers.Projects, 'index']).as('projects.index')
    router.post('/projects', [controllers.Projects, 'store']).as('projects.store')
    router.get('/projects/:id', [controllers.Projects, 'show']).as('projects.show')
    router.patch('/projects/:id', [controllers.Projects, 'update']).as('projects.update')
    router
      .post('/projects/:id/toggle-archive', [controllers.Projects, 'toggleArchive'])
      .as('projects.toggle_archive')
    router.delete('/projects/:id', [controllers.Projects, 'destroy']).as('projects.destroy')

    router
      .get('/projects/:projectId/travelers', [controllers.Travelers, 'index'])
      .as('travelers.index')
    router
      .post('/projects/:projectId/travelers', [controllers.Travelers, 'store'])
      .as('travelers.store')
    router
      .patch('/projects/:projectId/travelers/:id', [controllers.Travelers, 'update'])
      .as('travelers.update')
    router
      .delete('/projects/:projectId/travelers/:id', [controllers.Travelers, 'destroy'])
      .as('travelers.destroy')

    router
      .post('/projects/:projectId/proposals', [controllers.Proposals, 'store'])
      .as('proposals.store')
    router
      .get('/projects/:projectId/proposals/:id', [controllers.Proposals, 'show'])
      .as('proposals.show')
    router
      .patch('/projects/:projectId/proposals/:id', [controllers.Proposals, 'update'])
      .as('proposals.update')
    router
      .delete('/projects/:projectId/proposals/:id', [controllers.Proposals, 'destroy'])
      .as('proposals.destroy')
    router
      .post('/projects/:projectId/proposals/:id/activate', [controllers.Proposals, 'activate'])
      .as('proposals.activate')
    router
      .get('/projects/:projectId/proposals/:id/preview', [controllers.Proposals, 'preview'])
      .as('proposals.preview')

    router.post('/proposals/:proposalId/stages', [controllers.Stages, 'store']).as('stages.store')
    router
      .delete('/proposals/:proposalId/stages/:id', [controllers.Stages, 'destroy'])
      .as('stages.destroy')

    router
      .post('/stages/:stageId/options', [controllers.LodgingOptions, 'store'])
      .as('lodging_options.store')
    router
      .delete('/stages/:stageId/options/:id', [controllers.LodgingOptions, 'destroy'])
      .as('lodging_options.destroy')

    router.get('/captures', [controllers.Captures, 'index']).as('captures.index')
    router.get('/captures/:id', [controllers.Captures, 'show']).as('captures.show')
    router.get('/captures/:id/raw', [controllers.Captures, 'raw']).as('captures.raw')
    router.delete('/captures/:id', [controllers.Captures, 'destroy']).as('captures.destroy')
  })
  .where('id', uuid)
  .where('projectId', uuid)
  .where('proposalId', uuid)
  .where('stageId', uuid)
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
