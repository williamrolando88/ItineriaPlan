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
  extension: {
    ping: typeof routes['extension.ping']
    captures: {
      store: typeof routes['extension.captures.store']
    }
  }
}
