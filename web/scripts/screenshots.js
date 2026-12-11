// Usage: npm run build && npx vite preview --port 4173, then: node scripts/screenshots.js ../docs
import process from 'node:process'
import { chromium } from '@playwright/test'

const out = process.argv[2] ?? '../docs'
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL })
async function shot(name, path, { width = 1320, height = 900, scheme = 'light', act, full = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, deviceScaleFactor: 2 })
  const page = await context.newPage()
  await page.goto(`http://localhost:4173${path}`)
  await page.waitForTimeout(1500) // let the inbox settle
  if (act) await act(page)
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: full })
  await context.close()
}
await shot('desk', '/', {
  act: async (page) => {
    await page.getByRole('heading', { name: 'What the agent did' }).scrollIntoViewIfNeeded()
    await page.evaluate(() => window.scrollBy(0, 160))
  },
})
await shot('evidence', '/evidence', { scheme: 'dark', act: (page) => page.evaluate(() => window.scrollTo(0, 560)) })
await shot('phone', '/?case=6', {
  width: 390, height: 844, scheme: 'dark',
  act: async (page) => {
    await page.getByRole('heading', { name: 'The reply' }).scrollIntoViewIfNeeded()
    await page.getByRole('button', { name: /^Source:/ }).click()
    await page.evaluate(() => window.scrollBy(0, 200))
  },
})
await browser.close()
