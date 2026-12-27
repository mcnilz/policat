const assert = require('node:assert/strict')

module.exports = async ({ browser, session, job, report }) => {
  await job('navigation')
  for (const width of [1280, 390]) {
    const page = await session(browser, { viewport: { width, height: 844 } })
    await page.goto('/')
    report('Opening login at ' + width)
    if (width === 390) await page.getByRole('button', { name: 'Toggle navigation' }).click()
    const login = page.getByRole('link', { name: /^Login/ }).first()
    await login.click()
    const dialog = page.getByRole('dialog').first()
    await dialog.waitFor()
    assert(await dialog.evaluate(el => el.contains(document.activeElement)))
    assert((await dialog.boundingBox()).width <= width)
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    assert(await login.evaluate(el => el === document.activeElement))
    await login.press('Enter')
    await dialog.getByRole('button', { name: 'Close' }).click()
    await dialog.waitFor({ state: 'hidden' })
    report('Focus and dismissal matched at ' + width)
  }
}
