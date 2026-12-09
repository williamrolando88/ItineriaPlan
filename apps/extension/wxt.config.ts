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
    permissions: ['activeTab', 'scripting', 'storage'],
    host_permissions:
      mode === 'production'
        ? ['https://studio.itineriaplan.com/*']
        : ['https://studio.itineriaplan.com/*', 'http://localhost:3333/*'],
  }),
})
