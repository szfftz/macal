import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { execFileSync } from 'node:child_process'

// 頁尾的最後更新時間：最後一次 commit 的時間（台北時間）
const updated = () => {
  let time = Date.now()
  try { time = execFileSync('git', ['log', '-1', '--format=%cI'], { encoding: 'utf8' }).trim() } catch { /* 沒有 git 時用現在時間 */ }
  return new Date(time).toLocaleString('sv-SE', { timeZone: 'Asia/Taipei', dateStyle: 'short', timeStyle: 'short' }).replaceAll('-', '/')
}

// base 用相對路徑，部署到 GitHub Pages 的任何子路徑都能開
export default defineConfig({ base: './', plugins: [vue()], define: { __UPDATED__: JSON.stringify(updated()) }, server: { port: 8080, open: true } })
