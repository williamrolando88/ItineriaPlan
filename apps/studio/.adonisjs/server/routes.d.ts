import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'home': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'session.store': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'session.destroy': { paramsTuple?: []; params?: {} }
    'captures.index': { paramsTuple?: []; params?: {} }
    'captures.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'captures.process': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'captures.raw': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'captures.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'social.index': { paramsTuple?: []; params?: {} }
    'social.syncImmich': { paramsTuple?: []; params?: {} }
    'social.templates.updateStatus': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'social.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'social.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'social.renderApprove': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'social.markPublished': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'social.promoteTemplate': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'extension.ping': { paramsTuple?: []; params?: {} }
    'extension.captures.store': { paramsTuple?: []; params?: {} }
    'social.media.upsert': { paramsTuple?: []; params?: {} }
    'social.media.search': { paramsTuple?: []; params?: {} }
    'social.media.syncDiff': { paramsTuple?: []; params?: {} }
    'social.posts.index': { paramsTuple?: []; params?: {} }
    'social.posts.store': { paramsTuple?: []; params?: {} }
    'social.posts.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'social.posts.render': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'social.templates.index': { paramsTuple?: []; params?: {} }
    'social.templates.show': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'social.templates.store': { paramsTuple?: []; params?: {} }
    'social.templates.apiUpdateStatus': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'internal.immich.proxy': { paramsTuple: [ParamValue,ParamValue]; params: {'assetId': ParamValue,'variant': ParamValue} }
    'social.immich.preview': { paramsTuple: [ParamValue]; params: {'assetId': ParamValue} }
    'social.media.serve': { paramsTuple: [ParamValue]; params: {'filename': ParamValue} }
  }
  GET: {
    'home': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'captures.index': { paramsTuple?: []; params?: {} }
    'captures.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'captures.raw': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'social.index': { paramsTuple?: []; params?: {} }
    'social.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'extension.ping': { paramsTuple?: []; params?: {} }
    'social.posts.index': { paramsTuple?: []; params?: {} }
    'social.templates.index': { paramsTuple?: []; params?: {} }
    'social.templates.show': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'internal.immich.proxy': { paramsTuple: [ParamValue,ParamValue]; params: {'assetId': ParamValue,'variant': ParamValue} }
    'social.immich.preview': { paramsTuple: [ParamValue]; params: {'assetId': ParamValue} }
    'social.media.serve': { paramsTuple: [ParamValue]; params: {'filename': ParamValue} }
  }
  HEAD: {
    'home': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'captures.index': { paramsTuple?: []; params?: {} }
    'captures.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'captures.raw': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'social.index': { paramsTuple?: []; params?: {} }
    'social.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'extension.ping': { paramsTuple?: []; params?: {} }
    'social.posts.index': { paramsTuple?: []; params?: {} }
    'social.templates.index': { paramsTuple?: []; params?: {} }
    'social.templates.show': { paramsTuple: [ParamValue]; params: {'slug': ParamValue} }
    'internal.immich.proxy': { paramsTuple: [ParamValue,ParamValue]; params: {'assetId': ParamValue,'variant': ParamValue} }
    'social.immich.preview': { paramsTuple: [ParamValue]; params: {'assetId': ParamValue} }
    'social.media.serve': { paramsTuple: [ParamValue]; params: {'filename': ParamValue} }
  }
  POST: {
    'session.store': { paramsTuple?: []; params?: {} }
    'session.destroy': { paramsTuple?: []; params?: {} }
    'captures.process': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'social.syncImmich': { paramsTuple?: []; params?: {} }
    'social.templates.updateStatus': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'social.renderApprove': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'social.markPublished': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'social.promoteTemplate': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'extension.captures.store': { paramsTuple?: []; params?: {} }
    'social.media.upsert': { paramsTuple?: []; params?: {} }
    'social.media.search': { paramsTuple?: []; params?: {} }
    'social.media.syncDiff': { paramsTuple?: []; params?: {} }
    'social.posts.store': { paramsTuple?: []; params?: {} }
    'social.posts.render': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'social.templates.store': { paramsTuple?: []; params?: {} }
  }
  DELETE: {
    'captures.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  PATCH: {
    'social.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'social.posts.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'social.templates.apiUpdateStatus': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}