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
