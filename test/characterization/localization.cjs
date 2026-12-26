const assert = require('node:assert/strict')

const options = { locale: 'en-US', viewport: { width: 1280, height: 960 } }
async function capture(page, name) {
  await page.screenshot({ path: '/exchange/' + name + '.png', animations: 'disabled', fullPage: true })
}

module.exports = async ({ browser, session, create, publish, serve, report }) => {
  report('Organizer: create an English campaign action, then publish a German translation and widget.')
  const admin = await session(browser, options)
  const { petition, embed } = await create(admin, 'parks')
  await admin.goto('/translation/create/' + petition)
  const german = await publish(admin, 'de', 'Unser Stadtpark', 'Schützt unseren Stadtpark')
  assert.notEqual(german, embed)
  await admin.goto('/action/translation/' + petition)
  assert.equal(await admin.getByRole('cell', { name: /^active$/i }).count(), 2)
  await capture(admin, 'translations')
  report('Observed two active translations.')
  serve(path => path === '/de' ? german : embed)
  for (const [lang, text, count, button] of [
    ['en', 'Protect our local park', '0 participants', 'Sign'],
    ['de', 'Schützt unseren Stadtpark', '0 Teilnehmer*innen', 'Unterzeichnen']
  ]) {
    report('Visitor: expect localized ' + lang + ' form and zero participants.')
    const page = await session(browser, options)
    const assets = new Set(['/css/dist/policat_widget.css', '/js/dist/policat_widget.js', '/js/dist/jquery-1.10.2.min.js'])
    page.on('response', response => {
      if (response.ok()) assets.delete(new URL(response.url()).pathname)
    })
    assert.deepEqual(await page.context().cookies(), [])
    await page.goto('http://127.0.0.1:18081/' + lang)
    const frame = page.frameLocator('iframe').first()
    await frame.getByText(text).first().waitFor()
    assert.equal(await frame.locator('html').getAttribute('lang'), lang)
    await frame.getByText(count, { exact: true }).first().waitFor()
    await frame.getByText(button, { exact: true }).first().waitFor()
    for (const key of ['fullname', 'email', 'country', 'privacy']) {
      await frame.locator('[name="petition_signing[' + key + ']"]:visible').first().waitFor()
    }
    assert.equal(assets.size, 0)
    await capture(page, 'widget-' + lang)
    report('Observed localized ' + lang + ' widget.')
  }
}
