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

    router.get('/social', [controllers.SocialStudio, 'index']).as('social.index')
    router
      .post('/social/sync-immich', [controllers.SocialStudio, 'syncImmich'])
      .as('social.syncImmich')
    router
      .post('/social/templates/:id/status', [controllers.SocialStudio, 'updateTemplateStatus'])
      .as('social.templates.updateStatus')
    router.get('/social/:id', [controllers.SocialStudio, 'show']).as('social.show')
    router.patch('/social/:id', [controllers.SocialStudio, 'update']).as('social.update')
    router
      .post('/social/:id/render-approve', [controllers.SocialStudio, 'renderApprove'])
      .as('social.renderApprove')
    router
      .post('/social/:id/mark-published', [controllers.SocialStudio, 'markPublished'])
      .as('social.markPublished')
    router
      .post('/social/:id/promote-template', [controllers.SocialStudio, 'promoteTemplate'])
      .as('social.promoteTemplate')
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

router
  .group(() => {
    router.post('/media', [controllers.SocialMedia, 'upsert']).as('social.media.upsert')
    router.post('/media/search', [controllers.SocialMedia, 'search']).as('social.media.search')
    router
      .post('/media/sync-diff', [controllers.SocialMedia, 'syncDiff'])
      .as('social.media.syncDiff')
    router.get('/posts', [controllers.SocialPosts, 'index']).as('social.posts.index')
    router.post('/posts', [controllers.SocialPosts, 'store']).as('social.posts.store')
    router
      .patch('/posts/:id', [controllers.SocialPosts, 'update'])
      .where('id', uuid)
      .as('social.posts.update')
    router
      .post('/posts/:id/render', [controllers.SocialPosts, 'render'])
      .where('id', uuid)
      .as('social.posts.render')
    router.get('/templates', [controllers.SocialTemplates, 'index']).as('social.templates.index')
    router
      .get('/templates/:slug', [controllers.SocialTemplates, 'show'])
      .as('social.templates.show')
    router.post('/templates', [controllers.SocialTemplates, 'store']).as('social.templates.store')
    router
      .patch('/templates/:id/status', [controllers.SocialTemplates, 'updateStatus'])
      .where('id', uuid)
      .as('social.templates.apiUpdateStatus')
  })
  .prefix('/api/social')
  .use(middleware.socialAuth())

router
  .get('/api/internal/immich/:assetId/:variant', [controllers.SocialMedia, 'proxyImmich'])
  .where('assetId', uuid)
  .where('variant', /^(original|thumbnail)$/)
  .use(middleware.socialAuth())
  .as('internal.immich.proxy')

router
  .get('/social/immich/:assetId/preview', [controllers.SocialMedia, 'proxyImmich'])
  .where('assetId', uuid)
  .use(middleware.auth())
  .as('social.immich.preview')

router
  .get('/social-media/:filename', [controllers.SocialPosts, 'serveMedia'])
  .as('social.media.serve')
