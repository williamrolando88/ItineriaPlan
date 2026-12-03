/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  home: typeof routes['home']
  newAccount: {
    create: typeof routes['new_account.create']
    store: typeof routes['new_account.store']
  }
  session: {
    create: typeof routes['session.create']
    store: typeof routes['session.store']
    destroy: typeof routes['session.destroy']
  }
  dashboard: typeof routes['dashboard']
  projects: {
    index: typeof routes['projects.index']
    store: typeof routes['projects.store']
    show: typeof routes['projects.show']
    update: typeof routes['projects.update']
    destroy: typeof routes['projects.destroy']
  }
  travelers: {
    index: typeof routes['travelers.index']
    store: typeof routes['travelers.store']
    update: typeof routes['travelers.update']
    destroy: typeof routes['travelers.destroy']
  }
  proposals: {
    store: typeof routes['proposals.store']
    update: typeof routes['proposals.update']
    activate: typeof routes['proposals.activate']
    preview: typeof routes['proposals.preview']
  }
  stages: {
    store: typeof routes['stages.store']
    destroy: typeof routes['stages.destroy']
  }
  lodgingOptions: {
    store: typeof routes['lodging_options.store']
    destroy: typeof routes['lodging_options.destroy']
  }
}
