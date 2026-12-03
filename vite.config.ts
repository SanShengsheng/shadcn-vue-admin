import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const buildVersion = new Date().toISOString()

export default defineConfig({
  base: './',
  plugins: [vue(), tailwindcss(), {
    name: 'shadcn-vue-admin-build-version',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build: buildVersion }) })
    },
  }],
  define: { __SHADCN_VUE_ADMIN_BUILD__: JSON.stringify(buildVersion) },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    target: ['es2020', 'edge111', 'chrome111', 'firefox128', 'safari16.4'],
    cssTarget: 'safari16.4',
  },
})
