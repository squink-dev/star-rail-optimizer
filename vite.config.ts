import react from '@vitejs/plugin-react'
import { i18nextHMRPlugin } from 'i18next-hmr/vite'
import { createHash } from 'node:crypto'
import {
  readdirSync,
  readFileSync,
} from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'

// Changes with the texts, so a new version never shows texts the browser kept from the last one
function hashLocales(): string {
  const dir = resolve(import.meta.dirname, 'public/locales')
  const hash = createHash('sha256')
  for (const file of readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.yaml')).sort()) {
    hash.update(file).update(readFileSync(resolve(dir, file)))
  }
  return hash.digest('hex').slice(0, 10)
}

export default defineConfig({
  define: {
    'import.meta.env.VITE_LOCALES_VERSION': JSON.stringify(hashLocales()),
  },
  base: '/star-rail-optimizer',
  plugins: [
    i18nextHMRPlugin({ localesDir: 'public/locales' }),
    react(),
  ],
  resolve: {
    tsconfigPaths: true,
    alias: {
      // colorthief/internals barrel includes WasmQuantizer with a broken wasm import.
      // Alias to the specific source modules we need, bypassing the barrel entirely.
      'colorthief-pipeline': resolve(import.meta.dirname, 'node_modules/colorthief/src/pipeline.ts'),
      'colorthief-swatches': resolve(import.meta.dirname, 'node_modules/colorthief/src/swatches.ts'),
      'colorthief-mmcq': resolve(import.meta.dirname, 'node_modules/colorthief/src/quantizers/mmcq.ts'),
    },
  },
  optimizeDeps: {
    include: ['colorthief-pipeline', 'colorthief-swatches', 'colorthief-mmcq'],
  },
  build: {
    target: 'esnext',
    modulePreload: { polyfill: false },
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react-vendor', test: /node_modules[\\/](react|react-dom)[\\/]/, priority: 20 },
            // Scripts only: the styles load at startup, and in one group they would bring the library along
            { name: 'ag-grid', test: /node_modules[\\/]ag-grid.*\.m?js$/, priority: 15 },
            { name: 'recharts', test: /node_modules[\\/](recharts|d3-)/, priority: 15 },
            { name: 'mantine', test: /node_modules[\\/]@mantine/, priority: 15 },
            { name: 'spine', test: /node_modules[\\/]@esotericsoftware/, priority: 15 },
            { name: 'i18n', test: /node_modules[\\/](i18next|js-yaml|react-i18next)/, priority: 15 },
          ],
        },
        minify: {
          compress: {
            dropConsole: true,
            dropDebugger: true,
          },
        },
      },
    },
    cssCodeSplit: true,
    sourcemap: false,
  },
  preview: {
    port: 3000,
    host: '127.0.0.1',
    strictPort: true,
  },
  server: {
    open: true,
    port: 3000,
    warmup: {
      clientFiles: [
        'src/index.tsx',
        'src/App.tsx',
        'src/lib/tabs/Tabs.tsx',
        'src/lib/sets/setConfigRegistry.ts',
      ],
    },
    watch: {
      ignored: [
        '**/plans/**',
        '**/public/assets/**',
        '**/.*/**',
      ],
    },
  },
  test: {
    environment: 'node',
    slowTestThreshold: 500,
    exclude: ['node_modules/**', 'tests/**', 'plans/**'],
    execArgv: ['--no-webstorage'],
  },
  worker: {
    format: 'iife',
    rolldownOptions: {
      output: {
        format: 'iife',
        codeSplitting: false,
      },
    },
  },
})
