import '@adonisjs/inertia/types'

import type React from 'react'
import type { Prettify } from '@adonisjs/core/types/common'

type ExtractProps<T> =
  T extends React.FC<infer Props>
    ? Prettify<Omit<Props, 'children'>>
    : T extends React.Component<infer Props>
      ? Prettify<Omit<Props, 'children'>>
      : never

declare module '@adonisjs/inertia/types' {
  export interface InertiaPages {
    'auth/login': ExtractProps<(typeof import('../../inertia/pages/auth/login.tsx'))['default']>
    'captures/index': ExtractProps<(typeof import('../../inertia/pages/captures/index.tsx'))['default']>
    'captures/show': ExtractProps<(typeof import('../../inertia/pages/captures/show.tsx'))['default']>
    'dashboard': ExtractProps<(typeof import('../../inertia/pages/dashboard.tsx'))['default']>
    'errors/not_found': ExtractProps<(typeof import('../../inertia/pages/errors/not_found.tsx'))['default']>
    'errors/server_error': ExtractProps<(typeof import('../../inertia/pages/errors/server_error.tsx'))['default']>
    'projects/index': ExtractProps<(typeof import('../../inertia/pages/projects/index.tsx'))['default']>
    'projects/preview': ExtractProps<(typeof import('../../inertia/pages/projects/preview.tsx'))['default']>
    'projects/proposal_show': ExtractProps<(typeof import('../../inertia/pages/projects/proposal_show.tsx'))['default']>
    'projects/show': ExtractProps<(typeof import('../../inertia/pages/projects/show.tsx'))['default']>
    'projects/travelers': ExtractProps<(typeof import('../../inertia/pages/projects/travelers.tsx'))['default']>
  }
}
