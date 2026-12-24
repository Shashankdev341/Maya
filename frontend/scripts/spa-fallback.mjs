import { copyFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

// Copy dist/index.html into client-side route folders so direct refreshes work on Vercel Services.
const distDir = resolve('dist')
const src = resolve(distDir, 'index.html')

for (const route of ['analyze', 'dashboard']) {
  const dir = resolve(distDir, route)
  mkdirSync(dir, { recursive: true })
  copyFileSync(src, resolve(dir, 'index.html'))
}

copyFileSync(src, resolve(distDir, '404.html'))
console.log('Generated SPA route fallbacks: /analyze, /dashboard, /404.html')
