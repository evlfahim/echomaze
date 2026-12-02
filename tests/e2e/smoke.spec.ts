import { test, expect } from '@playwright/test'

test('canvas renders and HUD shows level', async ({ page }) => {
  await page.goto('/')
  const canvas = page.locator('#game')
  await expect(canvas).toBeVisible()
  const box = await canvas.boundingBox()
  expect(box!.width).toBeGreaterThan(100)
  await page.waitForTimeout(300)
  await expect(page.locator('#stat-level')).toContainText('Level 1')
  await expect(page.locator('#stat-moves')).toContainText('Moves 0/')
  const painted = await page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('#game')!
    const ctx = c.getContext('2d')!
    const d = ctx.getImageData(0, 0, c.width, c.height).data
    let nonBg = 0
    for (let i = 0; i < d.length; i += 4 * 997) {
      if (d[i] > 20 || d[i + 1] > 20 || d[i + 2] > 20) nonBg++
    }
    return nonBg
  })
  expect(painted).toBeGreaterThan(0)
})

test('touch/swipe input moves player', async ({ page }) => {
  await page.goto('/')
  const canvas = page.locator('#game')
  await expect(canvas).toBeVisible()
  const box = (await canvas.boundingBox())!
  // swipe down on canvas (start cell has no south wall)
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 60, { steps: 5 })
  await page.mouse.up()
  await expect(page.locator('#stat-moves')).not.toContainText('Moves 0/')
})

test('touch D-pad button moves player', async ({ page }) => {
  await page.goto('/')
  await page.locator('.tp-down').dispatchEvent('pointerdown')
  await expect(page.locator('#stat-moves')).not.toContainText('Moves 0/')
})
