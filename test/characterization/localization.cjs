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
  const errors = []
  admin.on('pageerror', error => errors.push(error.name))
  const { petition, embed } = await create(admin, 'parks')
  await admin.goto('/translation/create/' + petition)
  const search = admin.getByRole('searchbox', { name: /Filter.*language/i })
  await search.fill('Deutsch')
  await search.press('Enter')
  assert.equal(await admin.locator('[name="translation[language_id]"]').inputValue(), 'de')
  const german = await publish(admin, 'de', 'Unser Stadtpark', 'Schützt unseren Stadtpark')
  assert.notEqual(german, embed)
  await admin.goto('/action/translation/' + petition)
  assert.equal(await admin.getByRole('cell', { name: /^active$/i }).count(), 2)
  await capture(admin, 'translations')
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
    const policy = lang === 'de' ? 'Datenschutzerklärung' : 'privacy policy'
    const consent = lang === 'de' ? 'Ich akzeptiere die Datenschutzerklärung' : 'I accept the privacy policy'
    const label = frame.getByText(consent, { exact: true }).first()
    await label.getByText(policy, { exact: true }).click()
    await frame.getByText('Synthetic test data only.', { exact: true }).first().waitFor()
    await page.reload()
    await frame.getByText(consent, { exact: true }).first().waitFor()
    report('Checking required widget assets.')
    for (const asset of ['/css/dist/policat_widget.css', '/js/dist/policat_widget.js', '/js/dist/jquery-widget.min.js']) {
      const response = await page.request.get(asset, { maxRedirects: 0 })
      assert.equal(response.status(), 200)
      assert((await response.body()).length > 0)
    }
    await capture(page, 'widget-' + lang)
    const sign = frame.getByText(button, { exact: true }).first()
    const iframe = page.locator('iframe').first()
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 960 })
      await page.waitForFunction(([element, expected]) => element.offsetWidth <= expected,
        [await iframe.elementHandle(), width])
      await sign.scrollIntoViewIfNeeded()
      assert(await sign.isVisible())
    }
    report('Observed localized ' + lang + ' widget.')
  }

  report('Editing translated body and confirmation template.')
  const edit = admin.getByRole('row').filter({ hasText: 'Deutsch' }).getByRole('link', { name: 'edit', exact: true })
  await edit.click()
  await admin.getByText('Standard (de) — Ich akzeptiere die Datenschutzerklärung', { exact: true }).waitFor()
  const body = admin.locator('[name="translation[body]"]')
  const tools = admin.locator('.form-group').filter({ has: body })
  await body.fill('Wald')
  await body.selectText()
  await tools.getByTitle('Bold', { exact: true }).click()
  assert.equal(await body.inputValue(), '**Wald**')
  await body.fill('Park\nWald')
  await body.selectText()
  await tools.getByTitle('Numeric List', { exact: true }).click()
  assert.equal(await body.inputValue(), '1. Park\n2. Wald')
  const message = admin.locator('[name="translation[email_validation_body]"]')
  const text = Array.from({ length: 60 }, (_, i) => 'Stadtpark ' + i).join('\n')
  const template = 'Bitte [bestätigen](#VALIDATION-URL#) <em>Grün</em> #UNKNOWN#'
  const height = (await body.boundingBox()).height
  await body.fill(text)
  await body.press('End')
  await admin.waitForFunction(([element, initial]) => element.offsetHeight > initial, [await body.elementHandle(), height])
  const expanded = (await body.boundingBox()).height
  await body.fill('Grün')
  await body.press('End')
  await body.press('Enter')
  await body.pressSequentially('Park')
  assert.equal(await body.evaluate(field => field.selectionStart), 9)
  assert((await body.boundingBox()).height < expanded)
  await body.fill(text)
  report('Body expanded. Checking highlighted confirmation placeholder.')
  await message.fill(template)
  await message.press('End')
  await admin.locator('mark').filter({ hasText: /^#VALIDATION-URL#$/ }).first().waitFor()
  assert.equal(await admin.locator('mark').filter({ hasText: '#UNKNOWN#' }).count(), 0)
  await admin.getByRole('button', { name: 'Save', exact: true }).click()
  await edit.click()
  assert.equal(await body.inputValue(), text)
  assert.equal(await message.inputValue(), template)
  report('Saved text matched. Opening preview.')
  await admin.locator('.form-group').filter({ has: body }).getByTitle('Preview', { exact: true }).click()
  report('Visible preview frames ' + await admin.locator('iframe:visible').count() + ', errors ' + errors.join(','))
  await admin.frameLocator('iframe:visible').first().getByText(/Stadtpark 59/).first().waitFor()
  report('Preview matched.')
  assert.deepEqual(errors, [])
  report('Reopened both saved texts.')
}
