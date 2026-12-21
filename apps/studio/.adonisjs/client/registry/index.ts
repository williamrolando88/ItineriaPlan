/* eslint-disable prettier/prettier */
import type { AdonisEndpoint } from '@tuyau/core/types'
import type { Registry } from './schema.d.ts'
import type { ApiDefinition } from './tree.d.ts'

export type { Route, Path } from './schema.d.ts'

const placeholder: any = {}

const routes = {
  'home': {
    methods: ["GET","HEAD"],
    pattern: '/',
    tokens: [[0,"/"]],
    types: placeholder as Registry['home']['types'],
  },
  'session.create': {
    methods: ["GET","HEAD"],
    pattern: '/login',
    tokens: [[0,"login"]],
    types: placeholder as Registry['session.create']['types'],
  },
  'session.store': {
    methods: ["POST"],
    pattern: '/login',
    tokens: [[0,"login"]],
    types: placeholder as Registry['session.store']['types'],
  },
  'dashboard': {
    methods: ["GET","HEAD"],
    pattern: '/dashboard',
    tokens: [[0,"dashboard"]],
    types: placeholder as Registry['dashboard']['types'],
  },
  'session.destroy': {
    methods: ["POST"],
    pattern: '/logout',
    tokens: [[0,"logout"]],
    types: placeholder as Registry['session.destroy']['types'],
  },
  'captures.index': {
    methods: ["GET","HEAD"],
    pattern: '/captures',
    tokens: [[0,"captures"]],
    types: placeholder as Registry['captures.index']['types'],
  },
  'captures.show': {
    methods: ["GET","HEAD"],
    pattern: '/captures/:id',
    tokens: [[0,"captures"],[1,"id"]],
    types: placeholder as Registry['captures.show']['types'],
  },
  'captures.process': {
    methods: ["POST"],
    pattern: '/captures/:id/process',
    tokens: [[0,"captures"],[1,"id"],[0,"process"]],
    types: placeholder as Registry['captures.process']['types'],
  },
  'captures.raw': {
    methods: ["GET","HEAD"],
    pattern: '/captures/:id/raw',
    tokens: [[0,"captures"],[1,"id"],[0,"raw"]],
    types: placeholder as Registry['captures.raw']['types'],
  },
  'captures.destroy': {
    methods: ["DELETE"],
    pattern: '/captures/:id',
    tokens: [[0,"captures"],[1,"id"]],
    types: placeholder as Registry['captures.destroy']['types'],
  },
  'social.index': {
    methods: ["GET","HEAD"],
    pattern: '/social',
    tokens: [[0,"social"]],
    types: placeholder as Registry['social.index']['types'],
  },
  'social.syncImmich': {
    methods: ["POST"],
    pattern: '/social/sync-immich',
    tokens: [[0,"social"],[0,"sync-immich"]],
    types: placeholder as Registry['social.syncImmich']['types'],
  },
  'social.templates.updateStatus': {
    methods: ["POST"],
    pattern: '/social/templates/:id/status',
    tokens: [[0,"social"],[0,"templates"],[1,"id"],[0,"status"]],
    types: placeholder as Registry['social.templates.updateStatus']['types'],
  },
  'social.show': {
    methods: ["GET","HEAD"],
    pattern: '/social/:id',
    tokens: [[0,"social"],[1,"id"]],
    types: placeholder as Registry['social.show']['types'],
  },
  'social.update': {
    methods: ["PATCH"],
    pattern: '/social/:id',
    tokens: [[0,"social"],[1,"id"]],
    types: placeholder as Registry['social.update']['types'],
  },
  'social.renderApprove': {
    methods: ["POST"],
    pattern: '/social/:id/render-approve',
    tokens: [[0,"social"],[1,"id"],[0,"render-approve"]],
    types: placeholder as Registry['social.renderApprove']['types'],
  },
  'social.markPublished': {
    methods: ["POST"],
    pattern: '/social/:id/mark-published',
    tokens: [[0,"social"],[1,"id"],[0,"mark-published"]],
    types: placeholder as Registry['social.markPublished']['types'],
  },
  'social.promoteTemplate': {
    methods: ["POST"],
    pattern: '/social/:id/promote-template',
    tokens: [[0,"social"],[1,"id"],[0,"promote-template"]],
    types: placeholder as Registry['social.promoteTemplate']['types'],
  },
  'extension.ping': {
    methods: ["GET","HEAD"],
    pattern: '/api/extension/ping',
    tokens: [[0,"api"],[0,"extension"],[0,"ping"]],
    types: placeholder as Registry['extension.ping']['types'],
  },
  'extension.captures.store': {
    methods: ["POST"],
    pattern: '/api/extension/captures',
    tokens: [[0,"api"],[0,"extension"],[0,"captures"]],
    types: placeholder as Registry['extension.captures.store']['types'],
  },
  'social.media.upsert': {
    methods: ["POST"],
    pattern: '/api/social/media',
    tokens: [[0,"api"],[0,"social"],[0,"media"]],
    types: placeholder as Registry['social.media.upsert']['types'],
  },
  'social.media.search': {
    methods: ["POST"],
    pattern: '/api/social/media/search',
    tokens: [[0,"api"],[0,"social"],[0,"media"],[0,"search"]],
    types: placeholder as Registry['social.media.search']['types'],
  },
  'social.media.syncDiff': {
    methods: ["POST"],
    pattern: '/api/social/media/sync-diff',
    tokens: [[0,"api"],[0,"social"],[0,"media"],[0,"sync-diff"]],
    types: placeholder as Registry['social.media.syncDiff']['types'],
  },
  'social.posts.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/social/posts',
    tokens: [[0,"api"],[0,"social"],[0,"posts"]],
    types: placeholder as Registry['social.posts.index']['types'],
  },
  'social.posts.store': {
    methods: ["POST"],
    pattern: '/api/social/posts',
    tokens: [[0,"api"],[0,"social"],[0,"posts"]],
    types: placeholder as Registry['social.posts.store']['types'],
  },
  'social.posts.update': {
    methods: ["PATCH"],
    pattern: '/api/social/posts/:id',
    tokens: [[0,"api"],[0,"social"],[0,"posts"],[1,"id"]],
    types: placeholder as Registry['social.posts.update']['types'],
  },
  'social.posts.render': {
    methods: ["POST"],
    pattern: '/api/social/posts/:id/render',
    tokens: [[0,"api"],[0,"social"],[0,"posts"],[1,"id"],[0,"render"]],
    types: placeholder as Registry['social.posts.render']['types'],
  },
  'social.templates.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/social/templates',
    tokens: [[0,"api"],[0,"social"],[0,"templates"]],
    types: placeholder as Registry['social.templates.index']['types'],
  },
  'social.templates.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/social/templates/:slug',
    tokens: [[0,"api"],[0,"social"],[0,"templates"],[1,"slug"]],
    types: placeholder as Registry['social.templates.show']['types'],
  },
  'social.templates.store': {
    methods: ["POST"],
    pattern: '/api/social/templates',
    tokens: [[0,"api"],[0,"social"],[0,"templates"]],
    types: placeholder as Registry['social.templates.store']['types'],
  },
  'social.templates.apiUpdateStatus': {
    methods: ["PATCH"],
    pattern: '/api/social/templates/:id/status',
    tokens: [[0,"api"],[0,"social"],[0,"templates"],[1,"id"],[0,"status"]],
    types: placeholder as Registry['social.templates.apiUpdateStatus']['types'],
  },
  'internal.immich.proxy': {
    methods: ["GET","HEAD"],
    pattern: '/api/internal/immich/:assetId/:variant',
    tokens: [[0,"api"],[0,"internal"],[0,"immich"],[1,"assetId"],[1,"variant"]],
    types: placeholder as Registry['internal.immich.proxy']['types'],
  },
  'social.immich.preview': {
    methods: ["GET","HEAD"],
    pattern: '/social/immich/:assetId/preview',
    tokens: [[0,"social"],[0,"immich"],[1,"assetId"],[0,"preview"]],
    types: placeholder as Registry['social.immich.preview']['types'],
  },
  'social.media.serve': {
    methods: ["GET","HEAD"],
    pattern: '/social-media/:filename',
    tokens: [[0,"social-media"],[1,"filename"]],
    types: placeholder as Registry['social.media.serve']['types'],
  },
} as const satisfies Record<string, AdonisEndpoint>

export { routes }

export const registry = {
  routes,
  $tree: {} as ApiDefinition,
}

declare module '@tuyau/core/types' {
  export interface UserRegistry {
    routes: typeof routes
    $tree: ApiDefinition
  }
}
