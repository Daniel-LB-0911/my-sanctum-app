import { fileURLToPath, URL } from 'node:url'
import { mergeConfig, defineConfig } from 'vitest/config'
import viteConfig from './vite.config.js'

export default defineConfig((configEnv) => {
  const baseConfig =
    typeof viteConfig === 'function' ? viteConfig(configEnv) : viteConfig

  return mergeConfig(
    baseConfig,
    defineConfig({
      resolve: {
        alias: {
          '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
      },
      test: {
        environment: 'happy-dom',
      },
    })
  )
})