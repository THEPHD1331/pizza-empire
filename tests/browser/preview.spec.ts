import { expect, test } from '@playwright/test'
import { build } from 'vite'
import { resolve } from 'node:path'

// Fulfill only local build assets. No server, port, internet or cloud account required.
test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (
      url.origin !== 'http://pizza.test' ||
      !/^\/(?:assets\/[\w.-]+|slice\.svg)?$/.test(url.pathname)
    ) {
      errors.push(url.href)
      return route.abort()
    }
    return route.fulfill({ path: 'dist' + (url.pathname === '/' ? '/index.html' : url.pathname) })
  })
  errorLog.set(page, errors)
})
const errorLog = new WeakMap<object, string[]>()
test.afterEach(({ page }) => {
  expect(errorLog.get(page)).toEqual([])
})

test('runs, pauses and resumes offline tutorial', async ({ page }) => {
  await page.goto('/')
  const canvas = page.locator('canvas[data-ready]')
  await expect(canvas).toHaveCount(1)
  await expect(page.getByLabel('150 coins')).toBeVisible()
  await expect(page.getByLabel('0 of 3 slots used')).toBeVisible()
  await page.getByRole('button', { name: 'Start tutorial' }).click()
  await expect(page.locator('time')).toHaveText('00:01')
  await page.getByRole('button', { name: /Pause/ }).click()
  const paused = await page.locator('time').innerText()
  const frame = await canvas.screenshot()
  await page.waitForTimeout(1100)
  expect((await canvas.screenshot()).equals(frame)).toBe(true)
  await expect(page.locator('time')).toHaveText(paused)
  await page.getByRole('button', { name: /Resume/ }).click()
  await expect(page.locator('time')).not.toHaveText(paused)
  await page.getByRole('button', { name: /Kitchen guide/i }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: /Resume/ })).toBeVisible()
})

test('keeps a single painted canvas on resize and reload', async ({ page }) => {
  await page.goto('/')
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
    [844, 390],
    [1024, 768],
  ] as const) {
    await page.setViewportSize({ width, height })
    const canvas = page.locator('canvas')
    await expect(canvas).toHaveCount(1)
    await expect(canvas).toHaveAttribute('data-ready', 'true')
    await expect(canvas).toHaveAttribute('width', String(width))
    await expect(canvas).toHaveAttribute('height', String(height))
    await expect
      .poll(() =>
        canvas.evaluate((el: HTMLCanvasElement) => {
          const ctx = el.getContext('2d')!
          const colors = new Set<number>()
          for (let y = 0; y < el.height; y += 10)
            for (let x = 0; x < el.width; x += 10) {
              colors.add(ctx.getImageData(x, y, 1, 1).data[0]!)
            }
          return colors.size
        }),
      )
      .toBeGreaterThan(30)
  }
  await page.reload()
  await expect(page.locator('canvas[data-ready]')).toHaveCount(1)
})

test('releases and recreates Phaser in one document', async ({ page }) => {
  const result = await build({
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      lib: { entry: resolve('tests/browser/lifecycle.ts'), formats: ['iife'], name: 'Harness' },
    },
  })
  const output = Array.isArray(result) ? result[0] : result
  if (!output || !('output' in output)) throw new Error('Missing browser harness')
  const bundle = output.output.find((chunk) => chunk.type === 'chunk')
  if (!bundle) throw new Error('Missing lifecycle bundle')
  await page.setContent('<body></body>')
  await page.addScriptTag({ content: bundle.code })
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button').click()
    await expect(page.locator('canvas[data-ready]')).toHaveCount(1)
    await page.getByRole('button').click()
    await expect(page.locator('canvas')).toHaveCount(0)
  }
})

test('prepares pizza without ingredients', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start tutorial' }).click()
  await page.keyboard.down('a')
  await expect(page.getByRole('button', { name: 'Prepare pizza' })).toBeVisible()
  await page.keyboard.up('a')
  await page.keyboard.press('e')
  await expect(page.getByLabel('Prep progress')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Collect base' })).toBeVisible()
  await page.keyboard.press('e')
  await expect(page.getByLabel('1 of 3 slots used')).toBeVisible()
})
test('shows staff requirements and manages a visible autonomous service', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start tutorial' }).click()
  await page.getByRole('button', { name: 'Kitchen menu' }).click()
  await page.getByRole('button', { name: 'Staff', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Hire Chef' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Hire Cashier' })).toBeDisabled()
  await expect(page.getByText('Requires 6 paid orders.')).toBeVisible()

  const result = await build({
    configFile: false,
    logLevel: 'error',
    build: { write: false, lib: { entry: resolve('tests/browser/workforce.ts'), formats: ['iife'], name: 'Workforce' } },
  })
  const output = Array.isArray(result) ? result[0] : result
  if (!output || !('output' in output)) throw new Error('Missing workforce harness')
  const bundle = output.output.find((chunk) => chunk.type === 'chunk')
  if (!bundle) throw new Error('Missing workforce bundle')
  await page.setContent('<body></body>')
  await page.addScriptTag({ content: bundle.code })
  await expect(page.locator('canvas[data-ready]')).toHaveCount(1)
  await page.getByRole('button', { name: 'Hire chef' }).click()
  await page.getByRole('button', { name: 'Hire cashier' }).click()
  await expect(page.locator('output')).toHaveAttribute('data-carrying', 'true', { timeout: 15000 })
  await expect(page.locator('output')).toHaveAttribute('data-sales', /^(?:[7-9]|[1-9]\d+)$/, { timeout: 20000 })
})

test('opens expansion and automation controls', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start tutorial' }).click()
  await page.getByRole('button', { name: 'Build & expand' }).click()
  await expect(page.getByText('Restaurant expansion', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /Expand ·/ })).toBeDisabled()
  await expect(page.getByText('Automation · Level 1')).toBeVisible()
})
test('renders unattended dine-in service and cleaning', async ({ page }) => {
  const result = await build({
    configFile: false, logLevel: 'error',
    build: { write: false, lib: { entry: resolve('tests/browser/workforce.ts'), formats: ['iife'], name: 'Dining' } },
  })
  const output = Array.isArray(result) ? result[0] : result
  if (!output || !('output' in output)) throw new Error('Missing dining harness')
  const bundle = output.output.find((chunk) => chunk.type === 'chunk')
  if (!bundle) throw new Error('Missing dining bundle')
  await page.setContent('<body data-dining="true"></body>')
  await page.addScriptTag({ content: bundle.code })
  await expect(page.locator('canvas[data-ready]')).toHaveCount(1)
  for (const role of ['chef', 'cashier', 'waiter', 'cleaner', 'general'])
    await page.getByRole('button', { name: 'Hire ' + role, exact: true }).click()
  await expect.poll(async () => Number(await page.locator('output').getAttribute('data-dine')),
    { timeout: 20000 }).toBeGreaterThan(0)
  await expect.poll(async () => Number(await page.locator('output').getAttribute('data-cleaned')),
    { timeout: 20000 }).toBeGreaterThan(0)
})

test('renders an expanded room and a new table', async ({ page }) => {
  const result = await build({
    configFile: false, logLevel: 'error',
    build: { write: false, lib: { entry: resolve('tests/browser/workforce.ts'), formats: ['iife'], name: 'Build' } },
  })
  const output = Array.isArray(result) ? result[0] : result
  if (!output || !('output' in output)) throw new Error('Missing build harness')
  const bundle = output.output.find((chunk) => chunk.type === 'chunk')
  if (!bundle) throw new Error('Missing build bundle')
  await page.setContent('<body data-build="true"></body>')
  await page.addScriptTag({ content: bundle.code })
  await page.getByRole('button', { name: 'Expand', exact: true }).click()
  await expect(page.locator('output')).toHaveAttribute('data-size', '10')
  await page.getByRole('button', { name: 'Place table' }).click()
  await expect(page.locator('output')).toHaveAttribute('data-tables', '3')
})

test('edits a layout with the construction catalogue', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start tutorial' }).click()
  await page.getByRole('button', { name: 'Edit layout' }).click()
  const editor = page.getByRole('dialog', { name: 'Construction editor' })
  await expect(editor).toBeVisible()
  await editor.getByRole('button', { name: 'Decorations' }).click()
  await editor.getByRole('button', { name: /Potted plant/ }).click()
  const place = editor.getByRole('button', { name: 'Buy & place' })
  const col = editor.getByLabel('Column'), row = editor.getByLabel('Row')
  for (let r = 0; r < 8 && await place.isDisabled(); r++) {
    await row.selectOption(String(r))
    for (let c = 0; c < 8 && await place.isDisabled(); c++) await col.selectOption(String(c))
  }
  await expect(place).toBeEnabled()
  await place.click()
  await expect(editor.getByRole('status')).toHaveText('Object placed.')
  await editor.getByRole('button', { name: 'Select / move' }).click()
  const object = editor.getByRole('combobox', { name: 'Object', exact: true })
  const plantId = await object.evaluate((el: HTMLSelectElement) =>
    Array.from(el.options).find((option) => option.textContent?.includes('Potted plant'))!.value)
  await object.selectOption(plantId)
  await editor.getByRole('button', { name: 'Rotate · R' }).click()
  await editor.getByRole('button', { name: 'Move / rotate' }).click()
  await expect(editor.getByRole('status')).toHaveText('Object moved.')
  await editor.getByRole('button', { name: 'Sell', exact: true }).click()
  await expect(editor.getByRole('status')).toHaveText('Object sold.')
  await editor.getByRole('button', { name: 'Structural' }).click()
  await editor.getByLabel('Restaurant name').fill('Olive Corner')
  await editor.getByLabel('Palette').selectOption('1')
  await editor.getByRole('button', { name: 'Apply design' }).click()
  await expect(editor.getByRole('status')).toHaveText('Restaurant customized.')
  await editor.getByRole('button', { name: 'Done' }).click()
  await expect(editor).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Edit layout' })).toBeVisible()
})
