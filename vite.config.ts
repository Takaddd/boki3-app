import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url))

/** claude.ai の artifact 用に、HTMLを単純な読み込みだけにする。 */
const artifactHtml: Plugin = {
  name: 'artifact-html',
  transformIndexHtml: {
    order: 'post',
    handler: (html) =>
      html
        .replace(/ *<(meta name="(apple|theme)|link rel="(icon|apple))[^>]*>\n/g, '')
        .replace(/<script type="module" crossorigin/, '<script defer')
        .replace(/ crossorigin/g, '')
        .replace(/(<\/title>\n)/, `$1${readFileSync(path('./artifact-head.html'), 'utf8')}`),
  },
}

const pwa = VitePWA({
  // 解答の途中で勝手に再読み込みしないよう、更新はホーム画面のボタンで行う。
  registerType: 'prompt',
  workbox: { globPatterns: ['**/*.{js,css,html,png,webmanifest}'] },
  manifest: {
    name: '簿記3級 すきま学習',
    short_name: '簿記3級',
    lang: 'ja',
    display: 'standalone',
    start_url: './',
    scope: './',
    background_color: '#f6f5f1',
    theme_color: '#f6f5f1',
    icons: [
      { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
})

export default defineConfig(({ mode }) => {
  const artifact = mode === 'artifact'
  return {
    // どのURL(GitHub Pagesの /リポジトリ名/ など)に置いても動くよう、相対パスにする。
    base: './',
    resolve: { alias: { '@platform': path(artifact ? './src/platform/artifact.ts' : './src/platform/pwa.ts') } },
    plugins: artifact ? [react(), artifactHtml] : [react(), pwa],
    publicDir: artifact ? false : 'public',
    build: artifact
      ? {
          outDir: 'dist-artifact',
          modulePreload: false,
          rollupOptions: {
            output: { format: 'iife', entryFileNames: 'app.js', assetFileNames: 'style[extname]' },
          },
        }
      : {},
  }
})
