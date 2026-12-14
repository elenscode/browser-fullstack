import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
const source = readFileSync('backend/main.py', 'utf8')
const endpoint = 'https://jsonplaceholder.typicode.com/posts'
async function running(page: Page) {
  await expect(page.locator('.status')).toHaveText('Running')
  await expect(page.getByTitle('Refresh preview')).toBeEnabled()
}
async function edit(page: Page, text: string, line?: number) {
  await page.locator('.monaco-editor .view-lines').click()
  if (line !== undefined) {
    await page.keyboard.press('Control+Home')
    for (let i = 0; i < line; i++) await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Shift+End')
  } else await page.keyboard.press('Control+a')
  await page.keyboard.insertText(text)
  await expect(page.locator('.tab.active .dot')).toBeVisible({ timeout: 3000 })
  await page.keyboard.press('Control+s')
  await expect(page.locator('.tab.active .dot')).toHaveCount(0, { timeout: 5000 })
}
test('live pyfetch, note persistence, saved Python and failed restart recovery', async ({ page }) => {
  const logs: string[] = []
  page.on('console', (m) => {
    logs.push(m.text())
    if (m.type() === 'error' || m.text().includes('OPFS')) console.log(m.text().slice(-600))
  })
  page.on('pageerror', (e) => console.error(e))
  await page.goto('/')
  await running(page)
  await expect(page.locator('.sample')).toHaveCount(0)
  expect(logs.some((log) => log.includes('[pyfetch] GET ' + endpoint))).toBeTruthy()
  await page.locator('.post').first().click()
  await running(page)
  expect(logs.some((log) => log.includes('[pyfetch] GET ' + endpoint + '/1'))).toBeTruthy()
  await page.getByPlaceholder('Write a note…').fill('메모 persistent ✓')
  await page.getByText('Save note').click()
  await expect(page.getByText('메모 persistent ✓', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'notes.json' }).click()
  await expect(page.locator('.view-lines')).toContainText('persistent')
  await page.locator('.tab').first().getByText('main.py').click()
  const lines = source.split('\n')
  const titleLine = lines.findIndex((line) => line.includes('Post Explorer'))
  await edit(page, lines[titleLine].replace('Post Explorer', 'Local title'), titleLine)
  await expect(page.locator('.scenery h1')).toHaveText('Local title')
  await page.reload()
  await running(page)
  await expect(page.locator('.scenery h1')).toHaveText('Local title')
  await page.getByText('My notes').click()
  await expect(page.getByText('메모 persistent ✓')).toBeVisible()
  await edit(page, 'bad syntax!')
  await expect(page.locator('.issue')).toContainText('main.py:1')
  await expect(page.locator('.status')).toHaveText('Previous version')
  await page.getByTitle('Delete note').click()
  await expect(page.getByText('메모 persistent ✓')).toHaveCount(0)
  await page.getByText('Restore defaults').click()
  await page.getByText('Restore code').click()
  await expect(page.locator('.scenery h1')).toHaveText('Post Explorer')
  await running(page)
  await expect(page.locator('.issue')).toHaveCount(0, { timeout: 5000 })
})
test('upstream outage, retry, search and layout', async ({ page }) => {
  let offline = true
  await page.route(endpoint, (route) =>
    offline
      ? route.abort()
      : route.fulfill({ json: [{ id: 11, userId: 2, title: 'Test feed', body: 'Recovered text' }] }),
  )
  await page.goto('/')
  await running(page)
  await expect(page.locator('.notice')).toContainText('Cannot reach')
  offline = false
  await page.getByText('Retry').click()
  await expect(page.getByText('Test feed')).toBeVisible()
  await page.getByTitle('Search', { exact: true }).click()
  await page.getByPlaceholder('Search posts').fill('no matches')
  await expect(page.getByText('No posts found.')).toBeVisible()
  await page.getByTitle('Expand preview').click()
  await expect(page.locator('.ide')).toBeHidden()
  await page.keyboard.press('Escape')
  await page.getByRole('separator', { name: 'Resize panels' }).press('ArrowLeft')
  await expect(page.getByRole('separator', { name: 'Resize panels' })).toHaveAttribute(
    'aria-valuenow',
    '54',
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Preview', exact: true }).click()
  await expect(page.locator('.scenery')).toBeVisible()
  await page.getByRole('button', { name: 'Editor', exact: true }).click()
  await expect(page.locator('.monaco-editor')).toBeVisible()
})
