import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// base 用相對路徑，部署到 GitHub Pages 的任何子路徑都能開
export default defineConfig({ base: './', plugins: [vue()], server: { port: 8080, open: true } })
