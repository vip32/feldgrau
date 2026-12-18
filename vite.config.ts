/** @file Configures portable asset paths, engine bundling and license notices for the browser build. */

import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { playtestFiles } from './tools/playtest/files.ts'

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
  plugins: [playtestFiles(), {
    name: 'font-licenses',
    /** Include the license notices for CSS font imports omitted from Vite's dependency report. */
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
