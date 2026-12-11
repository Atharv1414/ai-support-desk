// GitHub Pages serves files, not routes: each route gets its own index.html so a deep link or a
// reload answers 200, and the app's own not-found page doubles as 404.html.
import { copyFileSync, mkdirSync } from 'node:fs'

for (const route of ['evidence', 'help-centre']) {
  mkdirSync(`dist/${route}`, { recursive: true })
  copyFileSync('dist/index.html', `dist/${route}/index.html`)
}
copyFileSync('dist/index.html', 'dist/404.html')
