const assert = require('node:assert/strict')

module.exports = async ({ browser, session, create, publicForm, serve, job, report }) => {
  const probe = (step, params = {}) => job('retained', { step, ...params })
  await probe('setup')
  const admin = await session(browser)
  const guest = await session(browser)
  const { petition } = await create(admin)
  let currentEmbed
  serve(() => currentEmbed)
  report('Checking provider settings and contact ticket')
  assert.equal((await admin.goto('/action/token/' + petition)).status(), 200)
  assert.equal(await admin.locator('#mailexport_setting_form').count(), 0)
  await guest.goto('/contact')
  await guest.locator('#contactticket_from').fill('visitor@example.test')
  await guest.locator('#contactticket_body').fill('Local contact probe')
  const [contact] = await Promise.all([
    guest.waitForResponse(r => r.url().endsWith('/contact') && r.request().method() === 'POST'),
    guest.locator('#contactticket button').click()
  ])
  report('Contact HTTP ' + contact.status())
  assert.equal(await probe('contact'), 1)

  report('Checking invoice and manual transfer')
  const id = await probe('order')
  const approve = '/order/paid/' + id
  const before = await probe('state')
  await guest.request.post(approve)
  assert.equal(await probe('state'), before)
  async function modal(path, selector) {
    await admin.goto('/order/list')
    await admin.locator('a[href="' + path + '"]').first().click()
    const button = admin.locator(selector + ' a.post')
    await button.waitFor({ state: 'attached' })
    return JSON.parse(await button.getAttribute('data-submit'))
  }
  const invoice = '/bill/new/' + id
  await admin.request.post(invoice, { form: await modal(invoice, '#bill_new_modal') })
  assert.equal(await probe('invoice'), '100.00:19.00:119.00')
  report('Invoice totals verified')
  const form = await modal(approve, '#order_paid_modal')
  await guest.request.post(approve, { form })
  assert.equal(await probe('state'), before)
  await admin.request.post(approve, { form })
  const paid = await probe('state')
  assert.match(paid, /^10:10:500:1:/)
  await admin.request.post(approve, { form })
  assert.equal(await probe('state'), paid)

  report('Checking sharing, translations and owner permissions')
  const base = 'https://example.test/default'
  const translated = 'https://example.test/translated'
  for (const [url, translation, edit, expected, text] of [
    [null, null, 0, null],
    [base, null, 0, base],
    [base, translated, 0, translated, 'Translated appeal'],
    [base, translated, 1, 'https://example.test/owner', 'Owner appeal']
  ]) {
    // Give each configuration its own cache keys.
    const action = await create(await session(browser))
    currentEmbed = action.embed
    const widget = currentEmbed.match(/\/api\/js\/widget\/(\d+)/)[1]
    await probe('donation', { petition: action.petition, widget, default: url, translation, edit })
    const frame = await publicForm(await session(browser), 0)
    assert(await frame.locator('a.facebook').count())
    if (!expected) assert.equal(await frame.locator('.donate-btn').count(), 0)
    else {
      const link = frame.locator(text ? '.donate a[target="_blank"]' : 'a.donate-btn')
      assert.equal(await link.getAttribute('href'), expected)
      if (text) assert((await frame.locator('.donate').textContent()).includes(text))
    }
    report('Donation case verified ' + (text || expected || 'disabled'))
  }
  assert.equal(await probe('offset', { petition }), 7)
}
