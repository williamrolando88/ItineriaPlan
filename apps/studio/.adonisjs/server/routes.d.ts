import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'home': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'session.store': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'session.destroy': { paramsTuple?: []; params?: {} }
    'projects.index': { paramsTuple?: []; params?: {} }
    'projects.store': { paramsTuple?: []; params?: {} }
    'projects.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'projects.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'projects.toggle_archive': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'projects.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'travelers.index': { paramsTuple: [ParamValue]; params: {'projectId': ParamValue} }
    'travelers.store': { paramsTuple: [ParamValue]; params: {'projectId': ParamValue} }
    'travelers.update': { paramsTuple: [ParamValue,ParamValue]; params: {'projectId': ParamValue,'id': ParamValue} }
    'travelers.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'projectId': ParamValue,'id': ParamValue} }
    'proposals.store': { paramsTuple: [ParamValue]; params: {'projectId': ParamValue} }
    'proposals.show': { paramsTuple: [ParamValue,ParamValue]; params: {'projectId': ParamValue,'id': ParamValue} }
    'proposals.update': { paramsTuple: [ParamValue,ParamValue]; params: {'projectId': ParamValue,'id': ParamValue} }
    'proposals.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'projectId': ParamValue,'id': ParamValue} }
    'proposals.activate': { paramsTuple: [ParamValue,ParamValue]; params: {'projectId': ParamValue,'id': ParamValue} }
    'proposals.preview': { paramsTuple: [ParamValue,ParamValue]; params: {'projectId': ParamValue,'id': ParamValue} }
    'stages.store': { paramsTuple: [ParamValue]; params: {'proposalId': ParamValue} }
    'stages.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'proposalId': ParamValue,'id': ParamValue} }
    'lodging_options.store': { paramsTuple: [ParamValue]; params: {'stageId': ParamValue} }
    'lodging_options.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'stageId': ParamValue,'id': ParamValue} }
    'captures.index': { paramsTuple?: []; params?: {} }
    'captures.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'captures.raw': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'captures.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'extension.ping': { paramsTuple?: []; params?: {} }
    'extension.captures.store': { paramsTuple?: []; params?: {} }
  }
  GET: {
    'home': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'projects.index': { paramsTuple?: []; params?: {} }
    'projects.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'travelers.index': { paramsTuple: [ParamValue]; params: {'projectId': ParamValue} }
    'proposals.show': { paramsTuple: [ParamValue,ParamValue]; params: {'projectId': ParamValue,'id': ParamValue} }
    'proposals.preview': { paramsTuple: [ParamValue,ParamValue]; params: {'projectId': ParamValue,'id': ParamValue} }
    'captures.index': { paramsTuple?: []; params?: {} }
    'captures.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'captures.raw': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'extension.ping': { paramsTuple?: []; params?: {} }
  }
  HEAD: {
    'home': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'projects.index': { paramsTuple?: []; params?: {} }
    'projects.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'travelers.index': { paramsTuple: [ParamValue]; params: {'projectId': ParamValue} }
    'proposals.show': { paramsTuple: [ParamValue,ParamValue]; params: {'projectId': ParamValue,'id': ParamValue} }
    'proposals.preview': { paramsTuple: [ParamValue,ParamValue]; params: {'projectId': ParamValue,'id': ParamValue} }
    'captures.index': { paramsTuple?: []; params?: {} }
    'captures.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'captures.raw': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'extension.ping': { paramsTuple?: []; params?: {} }
  }
  POST: {
    'session.store': { paramsTuple?: []; params?: {} }
    'session.destroy': { paramsTuple?: []; params?: {} }
    'projects.store': { paramsTuple?: []; params?: {} }
    'projects.toggle_archive': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'travelers.store': { paramsTuple: [ParamValue]; params: {'projectId': ParamValue} }
    'proposals.store': { paramsTuple: [ParamValue]; params: {'projectId': ParamValue} }
    'proposals.activate': { paramsTuple: [ParamValue,ParamValue]; params: {'projectId': ParamValue,'id': ParamValue} }
    'stages.store': { paramsTuple: [ParamValue]; params: {'proposalId': ParamValue} }
    'lodging_options.store': { paramsTuple: [ParamValue]; params: {'stageId': ParamValue} }
    'extension.captures.store': { paramsTuple?: []; params?: {} }
  }
  PATCH: {
    'projects.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'travelers.update': { paramsTuple: [ParamValue,ParamValue]; params: {'projectId': ParamValue,'id': ParamValue} }
    'proposals.update': { paramsTuple: [ParamValue,ParamValue]; params: {'projectId': ParamValue,'id': ParamValue} }
  }
  DELETE: {
    'projects.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'travelers.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'projectId': ParamValue,'id': ParamValue} }
    'proposals.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'projectId': ParamValue,'id': ParamValue} }
    'stages.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'proposalId': ParamValue,'id': ParamValue} }
    'lodging_options.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'stageId': ParamValue,'id': ParamValue} }
    'captures.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}