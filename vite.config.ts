import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

export default defineConfig({
  // The same build runs at the local root and under the Pages project path.
  base: './',
  build: {
    // The local WebGL runtime is a separate, cacheable asset.
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: 'engine', test: /node_modules\/@babylonjs/ }] },
      },
    },
    // Budget for the standalone Babylon.js chunk, before compression.
    chunkSizeWarningLimit: 1200,
    license: { fileName: 'licenses/dependencies.md' },
  },
  // CSS font imports are absent from Vite's JavaScript dependency report.
  plugins: [{
    name: 'font-licenses',
    generateBundle() {
      for (const font of ['oswald', 'ibm-plex-mono']) {
        this.emitFile({
          type: 'asset',
          fileName: `licenses/${font}.txt`,
          source: readFileSync(`node_modules/@fontsource/${font}/LICENSE`),
        })
      }
    },
  }],
})
