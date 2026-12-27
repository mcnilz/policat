const assert = require('node:assert/strict')

const options = { locale: 'en-US', viewport: { width: 1280, height: 960 } }
async function capture(page, name) {
  await page.screenshot({ path: '/exchange/' + name + '.png', animations: 'disabled', fullPage: true })
}

module.exports = async ({ browser, session, create, publish, serve, job, report }) => {
  assert.deepEqual(await job('locale-data'), {
    germanyInMalagasy: 'Alemaina',
    kosovoInAlbanian: 'Kosova',
    doubleListRendered: true,
    orderedIntervalAccepted: true,
    reversedIntervalRejected: true
  })
  report('Malagasy and Kosovo locale data, FormExtra rendering and interval validation matched.')
  report('Organizer: create an English campaign action, then publish a German translation and widget.')
  const admin = await session(browser, options)
  const { petition, embed } = await create(admin, 'parks')
  await admin.goto('/translation/create/' + petition)
  const german = await publish(admin, 'de', 'Unser Stadtpark', 'Schützt unseren Stadtpark')
  assert.notEqual(german, embed)
  await admin.goto('/action/translation/' + petition)
  assert.equal(await admin.getByRole('cell', { name: /^active$/i }).count(), 2)
  await capture(admin, 'translations')
  report('Chromium ' + browser.version() + ' on ' + new Date().toISOString().slice(0, 10))
  const pledge = await session(browser, options)
  assert.equal((await pledge.goto('/pledge/' + petition + '/test')).status(), 200)
  await capture(pledge, 'pledge')
  report('Observed two active translations.')
  serve(path => path === '/de' ? german : embed)
  for (const [lang, text, count, button, germany] of [
    ['en', 'Protect our local park', '0 participants', 'Sign', 'Germany'],
    ['de', 'Schützt unseren Stadtpark', '0 Teilnehmer*innen', 'Unterzeichnen', 'Deutschland']
  ]) {
    report('Visitor: expect localized ' + lang + ' form and zero participants.')
    const page = await session(browser, options)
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
    const countries = frame.locator('select[name="petition_signing[country]"]:visible').first()
    assert.equal(await countries.locator('option[value="DE"]').textContent(), germany)
    assert.equal(await countries.locator('option[value="XK"]').textContent(), 'Kosova')
    if (lang === 'de') {
      const englishConsent = await frame.getByText('I accept the privacy policy', { exact: true }).count()
      report('German embed with blank consent link text has English fallback: ' + (englishConsent > 0))
    }
    report('Checking required widget assets.')
    for (const asset of ['/css/dist/policat_widget.css', '/js/dist/policat_widget.js', '/js/dist/jquery-1.10.2.min.js']) {
      const response = await page.request.get(asset, { maxRedirects: 0 })
      assert.equal(response.status(), 200)
      assert((await response.body()).length > 0)
    }
    await capture(page, 'widget-' + lang)
    report('Observed localized ' + lang + ' widget.')
  }
}
