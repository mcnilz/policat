const assert = require('node:assert/strict')

const options = { locale: 'en-US', viewport: { width: 1280, height: 960 } }
async function capture(page, name) {
  await page.screenshot({ path: '/exchange/' + name + '.png', animations: 'disabled', fullPage: true })
}

module.exports = async ({ browser, session, create, publish, serve, job, report, submit, confirm, checkAdmin }) => {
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
  const german = await publish(admin, 'de', 'Unser Stadtpark', 'Schützt unseren Stadtpark\n\n**Grüße** <object data-probe="removed"></object> <script data-probe="removed"></script>')
  assert.notEqual(german, embed)
  await admin.goto('/action/translation/' + petition)
  assert.equal(await admin.getByRole('cell', { name: /^active$/i }).count(), 2)
  await capture(admin, 'translations')
  const pledge = await session(browser, options)
  assert.equal((await pledge.goto('/pledge/' + petition + '/test')).status(), 200)
  await capture(pledge, 'pledge')
  for (const page of [admin, pledge]) {
    const assets = await page.locator('script[src], link[rel="stylesheet"]').evaluateAll(nodes =>
      nodes.map(node => node.src || node.href).filter(url => url.includes('/dist/')))
    assert(assets.length > 0)
    for (const url of assets) {
      assert.equal(new URL(url).origin, 'http://127.0.0.1')
      const response = await page.request.get(url, { maxRedirects: 0 })
      assert.equal(response.status(), 200)
      assert((await response.body()).length > 0)
    }
  }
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
    if (lang === 'de') {
      assert.equal(await frame.locator('[data-probe="removed"]').count(), 0)
      await frame.locator('strong').filter({ hasText: 'Grüße' }).first().waitFor()
    }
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
    await label.waitFor()
    report('Checking required widget assets.')
    for (const asset of ['/css/dist/policat_widget.css', '/js/dist/policat_widget.js', '/js/dist/jquery-widget.min.js']) {
      const response = await page.request.get(asset, { maxRedirects: 0 })
      assert.equal(response.status(), 200)
      assert((await response.body()).length > 0)
    }
    await capture(page, 'widget-' + lang)
    await label.getByText(policy, { exact: true }).click()
    await frame.getByText('Synthetic test data only.', { exact: true }).first().waitFor()
    await page.reload()
    await frame.getByText(consent, { exact: true }).first().waitFor()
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
  for (const [language, published] of [['English', 'Protect our local park'], ['Deutsch', 'Schützt unseren Stadtpark']]) {
    await admin.getByRole('row').filter({ hasText: language }).getByRole('link', { name: 'edit', exact: true }).click()
    const field = admin.locator('[name="translation[body]"]')
    await admin.locator('.form-group').filter({ has: field }).getByTitle('Preview', { exact: true }).click()
    await admin.frameLocator('iframe:visible').first().getByText(published, { exact: true }).first().waitFor()
    if (language === 'Deutsch') {
      assert((await field.inputValue()).includes('Grüße'))
      assert.equal(await admin.frameLocator('iframe:visible').first().locator('[data-probe="removed"]').count(), 0)
    }
    await admin.goto('/action/translation/' + petition)
    report(language + ' preview matches the anonymous widget.')
  }
  const edit = admin.getByRole('row').filter({ hasText: 'Deutsch' }).getByRole('link', { name: 'edit', exact: true })
  await edit.click()
  await admin.getByText('Standard (de) — Ich akzeptiere die Datenschutzerklärung', { exact: true }).waitFor()
  const body = admin.locator('[name="translation[body]"]')
  const tools = admin.locator('.form-group').filter({ has: body })
  for (const width of [390, 1280]) {
    await admin.setViewportSize({ width, height: 960 })
    const help = admin.locator('[name="translation[read_more_url]"]')
    await help.click()
    const popover = admin.locator('.popover.show')
    await popover.waitFor()
    const bounds = await popover.boundingBox()
    assert(bounds.x >= 0 && bounds.x + bounds.width <= width)
    await body.focus()
    await popover.waitFor({ state: 'hidden' })
    report('Help positioned and dismissed at ' + width)
  }
  await body.fill('Wald')
  await body.selectText()
  await tools.getByTitle('Heading 2', { exact: true }).click()
  assert.equal(await body.inputValue(), '## Wald')
  await body.selectText()
  const prompt = dialog => dialog.accept(dialog.message() === 'URL' ? 'https://example.test/park' : '')
  admin.on('dialog', prompt)
  await tools.getByTitle('Link', { exact: true }).click()
  admin.off('dialog', prompt)
  assert.equal(await body.inputValue(), '[## Wald](https://example.test/park)')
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
  const plain = admin.locator('[name="translation[email_tellyour_body]"]')
  const original = await plain.inputValue()
  await plain.fill(text)
  await plain.selectText()
  await plain.press('Control+c')
  for (const field of [plain, body]) {
    await field.selectText()
    await field.press('Backspace')
    const small = (await field.boundingBox()).height
    await field.press('Control+v')
    assert.equal(await field.inputValue(), text)
    assert.equal(await field.evaluate(el => el.selectionStart), text.length)
    assert((await field.boundingBox()).height > small)
    await field.selectText()
    await field.press('Backspace')
    await field.pressSequentially('Park')
    assert((await field.boundingBox()).height <= small)
  }
  await plain.fill(original)
  report('Plain and Markdown paste, caret and deletion matched.')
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
  await message.fill(('Über den Stadtpark '.repeat(20) + '#VALIDATION-URL#\n').repeat(60))
  await message.evaluate(field => { field.scrollTop = 140 })
  await admin.waitForFunction(field => field.scrollTop > 0 &&
    field.nextElementSibling.scrollTop === field.scrollTop &&
    Math.abs(field.nextElementSibling.scrollHeight - field.scrollHeight) < 4, await message.elementHandle())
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
  // Exercise the same scoped initializer used for fragments returned by AJAX.
  await message.evaluate(source => {
    const section = document.createElement('section')
    section.id = 'late-editor'
    const field = source.cloneNode(false)
    field.removeAttribute('name')
    field.removeAttribute('id')
    delete field.dataset.toolbar
    field.value = ''
    section.append(field)
    document.body.append(section)
    window.tryEdits('#late-editor ')
    window.tryEdits('#late-editor ')
  })
  const late = admin.locator('#late-editor')
  const field = late.locator('textarea')
  await field.fill('Wald')
  await field.selectText()
  await late.getByTitle('Bold', { exact: true }).click()
  assert.equal(await field.inputValue(), '**Wald**')
  const choice = late.locator('option').filter({ hasText: /validation/i }).first()
  await choice.locator('..').selectOption(await choice.getAttribute('value'))
  assert.match(await field.inputValue(), /#VALIDATION-URL#/)
  report('Dynamic toolbar initialized once and inserted the confirmation placeholder.')
  assert.deepEqual(errors, [])
  report('Reopened both saved texts.')
  const guest = await session(browser, options)
  const url = 'http://127.0.0.1:18081/de'
  await guest.goto(url)
  const frame = guest.frameLocator('iframe').first()
  await frame.getByText('Unterzeichnen', { exact: true }).first().click()
  assert.equal(await frame.locator('input[type=checkbox][name="petition_signing[privacy]"]').isChecked(), false)
  const email = 'park@example.test'
  const path = await frame.locator('body').evaluate(() => location.href)
  assert(path.startsWith('http://127.0.0.1/sign/'))
  const trapped = await guest.request.post(path, { form: {
    'petition_signing[email]': email, contact_website: 'spam'
  } })
  assert.deepEqual(await trapped.json(), { isValid: false, errors: { protection: {
    code: 'protection', message: 'Prüfe deine Antwort oder versuche es in zehn Minuten erneut.'
  } } })
  await submit(guest, frame, email, undefined, 'Unterzeichnen')
  await checkAdmin(admin, petition, false)
  await confirm(guest, email)
  await checkAdmin(admin, petition, true)
  const deadline = Date.now() + 90000
  for (;;) {
    await guest.goto(url)
    const count = frame.getByText('1 Teilnehmer*innen', { exact: true }).first()
    try { await count.waitFor({ timeout: 3000 }); break }
    catch (error) { if (Date.now() > deadline) throw error }
    await guest.waitForTimeout(3000)
  }
  report('German signing confirmed through Mailpit and public counter.')
}
