const assert = require('node:assert/strict')

module.exports = async ({ browser, session, create, publish, publicForm, submit, serve, job, report }) => {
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
  for (const path of ['pay/', 'pay/return/', 'pay/cancel/']) {
    assert.equal((await admin.request.get('/paypal/' + path + id)).status(), 404)
  }
  await guest.request.post(approve)
  assert.deepEqual(await probe('state'), before)
  async function modal(path, selector) {
    await admin.goto('/order/list')
    await admin.locator('a[href="' + path + '"]').first().click()
    const button = admin.locator(selector + ' a.post')
    await button.waitFor({ state: 'attached' })
    return JSON.parse(await button.getAttribute('data-submit'))
  }
  const invoice = '/bill/new/' + id
  await admin.request.post(invoice, { form: await modal(invoice, '#bill_new_modal') })
  assert.deepEqual(await probe('invoice'), { price: '100.00', tax: '19.00', price_brutto: '119.00' })
  report('Invoice totals verified')
  const form = await modal(approve, '#order_paid_modal')
  await guest.request.post(approve, { form })
  assert.deepEqual(await probe('state'), before)
  await admin.request.post(approve, { form })
  const paid = await probe('state')
  assert.equal(Number(paid.payment), 10)
  assert.equal(Number(paid.package), 10)
  assert.equal(Number(paid.emails_remaining), 500)
  assert.equal(Number(paid.activated), 1)
  await admin.request.post(approve, { form })
  assert.deepEqual(await probe('state'), paid)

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
    const action = await create(await session(browser), edit ? 'owner' : Date.now())
    currentEmbed = action.embed
    const widget = currentEmbed.match(/\/api\/js\/widget\/(\d+)/)[1]
    await probe('donation', { petition: action.petition, widget, default: url, translation, edit })
    const visitor = await session(browser)
    const frame = await publicForm(visitor, 0, '/referral')
    assert.equal((await admin.goto('/widget/edit/' + widget)).status(), 200)
    for (const field of ['donate_url', 'donate_text']) {
      assert.equal(await admin.locator('[name="edit_widget[' + field + ']"]').count(), edit)
    }
    assert(await frame.locator('a.facebook').count())
    if (!expected) assert.equal(await frame.locator('.donate-btn').count(), 0)
    else {
      const link = frame.locator(text ? '.donate a[target="_blank"]' : 'a.donate-btn')
      assert.equal(await link.getAttribute('href'), expected)
      if (text) assert((await frame.locator('.donate').textContent()).includes(text))
    }
    report('Donation case verified ' + (text || expected || 'disabled'))
    if (!edit) continue

    report('Checking embed referral')
    await submit(visitor, frame, 'referral@example.test', false)
    assert.equal(await probe('source', { widget }), 'http://127.0.0.1:18081/referral')

    report('Importing widget into another action in the same campaign')
    await admin.goto('/action/new')
    await admin.locator('[name="new_petition[name]"]').fill('Follow-up')
    await admin.locator('[name="new_petition[campaign_id]"]').selectOption({ label: 'Local campaign owner' }, { force: true })
    await admin.getByText('Save & go to actions texts and translations', { exact: true }).first().click()
    await admin.waitForURL('**/translation/create/*')
    const destination = new URL(admin.url()).pathname.split('/').pop()
    report('Publishing destination translation')
    await publish(admin, 'en', 'Follow-up', 'A new petition')
    await admin.goto('/action/widget/' + destination)
    report('Selecting source widget')
    await admin.locator('#widgets_copy_copy_id').selectOption(action.petition, { force: true })
    await admin.locator('#widget_copy_form button').click()
    report('Checking widget origin and ownership')
    await admin.getByText(/1 widgets copied/).first().waitFor({ state: 'attached' })
    assert.equal(await probe('copy', { widget, destination }), 1)
  }
  assert.equal(await probe('offset', { petition }), 7)
}
