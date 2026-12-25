import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  // 相對路徑，讓 GitHub Pages 子路徑（/tixcraft-ticket-helper/）也能正常載入
  base: './',
  plugins: [vue()],
})
