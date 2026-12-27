const assert = require('node:assert/strict')

module.exports = async ({ browser, session, create, job, report }, dashboard = false) => {
  const probe = step => job('retained', { step })
  await probe('setup')
  const admin = await session(browser)
  const guest = await session(browser)
  await create(admin)
  const path = '/admin/store/support'
  const link = guest.getByRole('link', { name: 'Support', exact: true })
  async function check(url) {
    await guest.goto('/contact')
    assert.equal(await guest.locator('body.container').count(), Number(dashboard))
    if (url) {
      assert.equal(await link.getAttribute('href'), url)
      assert.equal(await link.getAttribute('rel'), 'noreferrer')
    } else assert.equal(await link.count(), 0)
  }
  async function contact(number) {
    await guest.locator('#contactticket_from').fill('visitor' + number + '@example.test')
    await guest.locator('#contactticket_body').fill('Local contact probe ' + number)
    await Promise.all([
      guest.waitForResponse(r => r.url().endsWith('/contact') && r.request().method() === 'POST'),
      guest.locator('#contactticket button').click()
    ])
    assert.equal(await probe('contact'), number)
  }
  async function save(url, valid = true) {
    report('Saving support URL, valid=' + valid)
    await admin.goto(path)
    await admin.locator('#store_support_url').fill(url)
    await admin.getByRole('button', { name: 'Save', exact: true }).click()
    if (valid) await admin.waitForURL('**/admin/store')
    else await admin.locator('#store_support_url.is-invalid').waitFor()
  }
  await check('')
  await contact(1)
  report('Internal contact works without support.')
  await save('javascript:alert(1)', false)
  await save('https://user@example.test/help', false)
  const first = 'https://support.example.test/start?a=1&b=2'
  await save(first)
  await check(first)
  await contact(2)
  report('Internal contact works with support.')
  const next = 'https://support.example.test/help'
  await save(next)
  const denied = await guest.request.post(path, { form: { 'store[support_url]': first }, maxRedirects: 0 })
  assert(denied.status() >= 300 || (await denied.text()).includes('Login'))
  await check(next)
  await save('')
  await check('')
  report('Support URL changed and cleared.')
}
