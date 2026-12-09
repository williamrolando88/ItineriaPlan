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
  projects: {
    index: typeof routes['projects.index']
    store: typeof routes['projects.store']
    show: typeof routes['projects.show']
    update: typeof routes['projects.update']
    toggleArchive: typeof routes['projects.toggle_archive']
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
    show: typeof routes['proposals.show']
    update: typeof routes['proposals.update']
    destroy: typeof routes['proposals.destroy']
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
  captures: {
    index: typeof routes['captures.index']
    show: typeof routes['captures.show']
    raw: typeof routes['captures.raw']
    destroy: typeof routes['captures.destroy']
  }
  extension: {
    ping: typeof routes['extension.ping']
    captures: {
      store: typeof routes['extension.captures.store']
    }
  }
}
