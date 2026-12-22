import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // どのURL(GitHub Pagesの /リポジトリ名/ など)に置いても動くよう、相対パスにする。
  base: './',
  plugins: [
    react(),
    VitePWA({
      // 解答の途中で勝手に再読み込みしないよう、更新はホーム画面のボタンで行う。
      registerType: 'prompt',
      workbox: { globPatterns: ['**/*.{js,css,html,png,webmanifest}'] },
      manifest: {
        name: '簿記3級 今日の3問',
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
    }),
  ],
})
