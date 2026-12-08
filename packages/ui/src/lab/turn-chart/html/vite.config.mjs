// Builds the lab turn chart into one HTML file that opens from disk: the owner's review copy.
// Mirrors Storybook's resolution (react-native-web, NativeWind JSX, react-native-svg's web build).
// Run from packages/ui: `pnpm exec vite build --config src/lab/turn-chart/html/vite.config.mjs`.
import { createRequire } from 'node:module'
import process from 'node:process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import {
  reactNativeSvgWebResolver,
  svgWebAliases,
  webResolveExtensions,
} from '../../../../vite-rn-svg-plugins'

const here = dirname(fileURLToPath(import.meta.url))
const ui = resolve(here, '../../../..')
// vite-plugin-rnw arrives with Storybook's react-native-web framework; take that copy.
const fromFramework = createRequire(
  createRequire(`${ui}/package.json`).resolve('@storybook/react-native-web-vite/package.json')
)
const { rnw } = await import(fromFramework.resolve('vite-plugin-rnw'))

export default defineConfig({
  root: here,
  base: './',
  plugins: [
    reactNativeSvgWebResolver(),
    rnw({ jsxImportSource: 'nativewind', jsxRuntime: 'automatic' }),
    viteSingleFile(),
  ],
  resolve: { alias: svgWebAliases, extensions: webResolveExtensions },
  css: { postcss: ui },
  define: { 'process.env.NODE_ENV': '"production"', __DEV__: 'false' },
  build: {
    // TURN_HTML_ENTRY=perf.html builds the timing page instead of the review page.
    rollupOptions: { input: resolve(here, process.env.TURN_HTML_ENTRY ?? 'index.html') },
    outDir: process.env.TURN_HTML_OUT ?? resolve(ui, 'node_modules/.cache/turn-chart-html'),
    emptyOutDir: true,
    assetsInlineLimit: 100_000_000,
  },
})
