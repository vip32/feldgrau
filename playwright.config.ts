/** @file Runs the browser suite against the production preview at the GitHub Pages project path. */

import { defineConfig } from '@playwright/test'

const projectPath = '/feldgrau/'
const baseURL = 'http://127.0.0.1:4173' + projectPath

export default defineConfig({
  testDir: './tests/browser',
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 20_000 },
  use: {
    baseURL,
    viewport: { width: 1280, height: 720 },
    screenshot: 'only-on-failure',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: 'npm run preview -- --base ' + projectPath,
    url: baseURL,
    reuseExistingServer: false,
  },
})
