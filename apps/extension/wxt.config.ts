import { defineConfig } from 'wxt'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: ({ mode }) => ({
    name: 'ItineriaPlan Clipper',
    description: 'Captura páginas de alojamiento y las envía a ItineriaPlan Studio.',
    icons: {
      16: 'icon/16.png',
      32: 'icon/32.png',
      48: 'icon/48.png',
      128: 'icon/128.png',
    },
    permissions: ['activeTab', 'scripting', 'storage'],
    host_permissions:
      mode === 'production'
        ? ['https://studio.itineriaplan.com/*']
        : ['https://studio.itineriaplan.com/*', 'http://localhost:3333/*'],
    commands: {
      'capture-to-group': {
        suggested_key: {
          default: 'Alt+Shift+C',
        },
        description: 'Capturar página actual y agregarla al grupo',
      },
    },
  }),
})
