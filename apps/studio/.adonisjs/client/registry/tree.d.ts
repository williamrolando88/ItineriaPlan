/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  home: typeof routes['home']
  session: {
    create: typeof routes['session.create']
    store: typeof routes['session.store']
    destroy: typeof routes['session.destroy']
  }
  dashboard: typeof routes['dashboard']
  captures: {
    index: typeof routes['captures.index']
    show: typeof routes['captures.show']
    process: typeof routes['captures.process']
    raw: typeof routes['captures.raw']
    destroy: typeof routes['captures.destroy']
  }
  social: {
    index: typeof routes['social.index']
    syncImmich: typeof routes['social.syncImmich']
    templates: {
      updateStatus: typeof routes['social.templates.updateStatus']
      index: typeof routes['social.templates.index']
      show: typeof routes['social.templates.show']
      store: typeof routes['social.templates.store']
      apiUpdateStatus: typeof routes['social.templates.apiUpdateStatus']
    }
    show: typeof routes['social.show']
    update: typeof routes['social.update']
    renderApprove: typeof routes['social.renderApprove']
    markPublished: typeof routes['social.markPublished']
    promoteTemplate: typeof routes['social.promoteTemplate']
    media: {
      upsert: typeof routes['social.media.upsert']
      search: typeof routes['social.media.search']
      syncDiff: typeof routes['social.media.syncDiff']
      serve: typeof routes['social.media.serve']
    }
    posts: {
      index: typeof routes['social.posts.index']
      store: typeof routes['social.posts.store']
      update: typeof routes['social.posts.update']
      render: typeof routes['social.posts.render']
    }
    immich: {
      preview: typeof routes['social.immich.preview']
    }
  }
  extension: {
    ping: typeof routes['extension.ping']
    captures: {
      store: typeof routes['extension.captures.store']
    }
  }
  internal: {
    immich: {
      proxy: typeof routes['internal.immich.proxy']
    }
  }
}
