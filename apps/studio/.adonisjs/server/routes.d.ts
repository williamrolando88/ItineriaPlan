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
    'extension.ping': { paramsTuple?: []; params?: {} }
    'extension.captures.store': { paramsTuple?: []; params?: {} }
  }
  GET: {
    'home': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'captures.index': { paramsTuple?: []; params?: {} }
    'captures.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'captures.raw': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'extension.ping': { paramsTuple?: []; params?: {} }
  }
  HEAD: {
    'home': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'captures.index': { paramsTuple?: []; params?: {} }
    'captures.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'captures.raw': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'extension.ping': { paramsTuple?: []; params?: {} }
  }
  POST: {
    'session.store': { paramsTuple?: []; params?: {} }
    'session.destroy': { paramsTuple?: []; params?: {} }
    'captures.process': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'extension.captures.store': { paramsTuple?: []; params?: {} }
  }
  DELETE: {
    'captures.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}