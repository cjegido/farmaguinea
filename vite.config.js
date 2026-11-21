import base44 from "@base44/vite-plugin"
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = path.dirname(fileURLToPath(import.meta.url))

// Cada publicación estrena versión del service worker: los usuarios reciben la
// versión nueva y las cachés antiguas se borran solas.
function versionServiceWorker() {
  return {
    name: 'version-service-worker',
    apply: 'build',
    closeBundle() {
      const archivo = path.resolve(raiz, 'dist/sw.js')
      if (!fs.existsSync(archivo)) return
      const version = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14)
      fs.writeFileSync(archivo, fs.readFileSync(archivo, 'utf8').replace('__BUILD_VERSION__', version))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    base44({
      // Support for legacy code that imports the base44 SDK with @/integrations, @/entities, etc.
      // can be removed if the code has been updated to use the new SDK imports from @base44/sdk
      legacySDKImports: process.env.BASE44_LEGACY_SDK_IMPORTS === 'true'
    }),
    react(),
    versionServiceWorker(),
  ]
});