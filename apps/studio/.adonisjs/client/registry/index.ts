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
  'projects.index': {
    methods: ["GET","HEAD"],
    pattern: '/projects',
    tokens: [[0,"projects"]],
    types: placeholder as Registry['projects.index']['types'],
  },
  'projects.store': {
    methods: ["POST"],
    pattern: '/projects',
    tokens: [[0,"projects"]],
    types: placeholder as Registry['projects.store']['types'],
  },
  'projects.show': {
    methods: ["GET","HEAD"],
    pattern: '/projects/:id',
    tokens: [[0,"projects"],[1,"id"]],
    types: placeholder as Registry['projects.show']['types'],
  },
  'projects.update': {
    methods: ["PATCH"],
    pattern: '/projects/:id',
    tokens: [[0,"projects"],[1,"id"]],
    types: placeholder as Registry['projects.update']['types'],
  },
  'projects.toggle_archive': {
    methods: ["POST"],
    pattern: '/projects/:id/toggle-archive',
    tokens: [[0,"projects"],[1,"id"],[0,"toggle-archive"]],
    types: placeholder as Registry['projects.toggle_archive']['types'],
  },
  'projects.destroy': {
    methods: ["DELETE"],
    pattern: '/projects/:id',
    tokens: [[0,"projects"],[1,"id"]],
    types: placeholder as Registry['projects.destroy']['types'],
  },
  'travelers.index': {
    methods: ["GET","HEAD"],
    pattern: '/projects/:projectId/travelers',
    tokens: [[0,"projects"],[1,"projectId"],[0,"travelers"]],
    types: placeholder as Registry['travelers.index']['types'],
  },
  'travelers.store': {
    methods: ["POST"],
    pattern: '/projects/:projectId/travelers',
    tokens: [[0,"projects"],[1,"projectId"],[0,"travelers"]],
    types: placeholder as Registry['travelers.store']['types'],
  },
  'travelers.update': {
    methods: ["PATCH"],
    pattern: '/projects/:projectId/travelers/:id',
    tokens: [[0,"projects"],[1,"projectId"],[0,"travelers"],[1,"id"]],
    types: placeholder as Registry['travelers.update']['types'],
  },
  'travelers.destroy': {
    methods: ["DELETE"],
    pattern: '/projects/:projectId/travelers/:id',
    tokens: [[0,"projects"],[1,"projectId"],[0,"travelers"],[1,"id"]],
    types: placeholder as Registry['travelers.destroy']['types'],
  },
  'proposals.store': {
    methods: ["POST"],
    pattern: '/projects/:projectId/proposals',
    tokens: [[0,"projects"],[1,"projectId"],[0,"proposals"]],
    types: placeholder as Registry['proposals.store']['types'],
  },
  'proposals.show': {
    methods: ["GET","HEAD"],
    pattern: '/projects/:projectId/proposals/:id',
    tokens: [[0,"projects"],[1,"projectId"],[0,"proposals"],[1,"id"]],
    types: placeholder as Registry['proposals.show']['types'],
  },
  'proposals.update': {
    methods: ["PATCH"],
    pattern: '/projects/:projectId/proposals/:id',
    tokens: [[0,"projects"],[1,"projectId"],[0,"proposals"],[1,"id"]],
    types: placeholder as Registry['proposals.update']['types'],
  },
  'proposals.destroy': {
    methods: ["DELETE"],
    pattern: '/projects/:projectId/proposals/:id',
    tokens: [[0,"projects"],[1,"projectId"],[0,"proposals"],[1,"id"]],
    types: placeholder as Registry['proposals.destroy']['types'],
  },
  'proposals.activate': {
    methods: ["POST"],
    pattern: '/projects/:projectId/proposals/:id/activate',
    tokens: [[0,"projects"],[1,"projectId"],[0,"proposals"],[1,"id"],[0,"activate"]],
    types: placeholder as Registry['proposals.activate']['types'],
  },
  'proposals.preview': {
    methods: ["GET","HEAD"],
    pattern: '/projects/:projectId/proposals/:id/preview',
    tokens: [[0,"projects"],[1,"projectId"],[0,"proposals"],[1,"id"],[0,"preview"]],
    types: placeholder as Registry['proposals.preview']['types'],
  },
  'stages.store': {
    methods: ["POST"],
    pattern: '/proposals/:proposalId/stages',
    tokens: [[0,"proposals"],[1,"proposalId"],[0,"stages"]],
    types: placeholder as Registry['stages.store']['types'],
  },
  'stages.destroy': {
    methods: ["DELETE"],
    pattern: '/proposals/:proposalId/stages/:id',
    tokens: [[0,"proposals"],[1,"proposalId"],[0,"stages"],[1,"id"]],
    types: placeholder as Registry['stages.destroy']['types'],
  },
  'lodging_options.store': {
    methods: ["POST"],
    pattern: '/stages/:stageId/options',
    tokens: [[0,"stages"],[1,"stageId"],[0,"options"]],
    types: placeholder as Registry['lodging_options.store']['types'],
  },
  'lodging_options.destroy': {
    methods: ["DELETE"],
    pattern: '/stages/:stageId/options/:id',
    tokens: [[0,"stages"],[1,"stageId"],[0,"options"],[1,"id"]],
    types: placeholder as Registry['lodging_options.destroy']['types'],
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
