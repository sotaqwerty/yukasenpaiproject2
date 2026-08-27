import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],
  define: {
    global: 'globalThis',
  },
  // devサーバーのdep最適化がmaplibre-gl内部のワーカー参照を解決できないための回避策。
  // 本番ビルド(command === 'build')では逆にこれが原因でmaplibre-gl-shared.mjsが
  // 正しくバンドルされなくなるため、devサーバー実行時のみ適用する。
  optimizeDeps: command === 'serve' ? { exclude: ['maplibre-gl'] } : undefined,
}))
