const assert = require('node:assert/strict')

module.exports = async ({ browser, session, create, job, serve, publicForm, report }) => {
  const { petition, embed } = await create(await session(browser), 'open-form')
  const widget = embed.match(/\/api\/js\/widget\/(\d+)/)[1]
  serve(embed)
  const guest = await session(browser)
  const frame = await publicForm(guest, 0)
  const path = await frame.locator('body').evaluate(() => location.href)
  const form = await frame.locator('[name="petition_signing[email]"]').first().evaluate(field =>
    Object.fromEntries(new FormData(field.form)))
  for (const [key, value] of Object.entries({
    fullname: 'Test Supporter', email: 'open@example.test', country: 'DE', privacy: '1'
  })) form['petition_signing[' + key + ']'] = value
  const edit = change => job('open-form', { petition, widget, edit: change })
  const post = async values => (await guest.request.post(path, { form: values })).json()
  const state = () => job('signing-state', { petition, widget })
  const start = await state()
  await edit('close')
  assert.equal((await post(form)).over, true)
  report('Open form respected the new closing date')
  await edit('require-address')
  assert.equal((await post(form)).isValid, false)
  report('New required fields enforced')
  await edit('wording')
  const withoutConsent = { ...form }
  delete withoutConsent['petition_signing[privacy]']
  assert.equal((await post(withoutConsent)).isValid, false)
  assert.deepEqual(await state(), start)
  assert.equal((await post(form)).isValid, true)
  assert.equal((await state()).queued, 1)
  report('Earlier form accepted after wording edit with consent present')
}
