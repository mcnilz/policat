const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { readFileSync } = require('node:fs')
const { mail, recipients } = require('./signing-helpers.cjs')

module.exports = async ({ browser, session, job, report }) => {
  await job('accounts', { setup: true })
  const original = readFileSync('/run/admin','utf8')
  const changed = 'ResetCanary1' + randomUUID()
  const email = 'admin@example.test'
  const cookie = async page => (await page.context().cookies()).find(item => item.name === 'policat')
  const access = async page => {
    const response = await page.request.get('/admin/store/link_lifetimes', { maxRedirects: 0 })
    return response.status() === 200 && (await response.text()).includes('store_confirmation_days')
  }
  async function login(password, valid) {
    const page = await session(browser)
    await page.goto('/login')
    const before = await cookie(page)
    const form = page.locator('form[action="/guard/login"]')
    await form.locator('[name="signin[username]"]').fill(email)
    await form.locator('[name="signin[password]"]').fill(password)
    await Promise.all([page.waitForNavigation(), form.locator('button[type=submit]').click()])
    assert.equal(await access(page), valid)
    if (valid) {
      const current = await cookie(page)
      assert(current.httpOnly)
      assert.equal(current.sameSite, 'Lax')
      assert(current.value !== before?.value)
    }
    return page
  }
  await login(changed, false)
  const older = await login(original, true)
  const second = await login(original, true)
  const loggedOut = await login(original, true)
  const stale = await cookie(loggedOut)
  await loggedOut.goto('/guard/logout')
  assert(!await access(loggedOut))
  await loggedOut.context().addCookies([stale])
  assert(!await access(loggedOut))
  report('Invalid login denied and old logout cookie rejected')
  const visitor = await session(browser)
  const headers = { 'X-Requested-With': 'XMLHttpRequest' }
  async function requestReset() {
    const data = await (await visitor.request.get('/forgotten', { headers })).json()
    const html = data.flatMap(item => item.data?.args || []).find(value => typeof value === 'string' && value.includes('forgot_password[email_address]'))
    assert(html)
    await visitor.setContent(html)
    const form = await visitor.locator('form').evaluate(element => Object.fromEntries(new FormData(element)))
    form['forgot_password[email_address]'] = email
    const response = await visitor.request.post('/forgotten', { headers, form })
    report('Reset request HTTP ' + response.status())
    assert((await response.text()).includes('Request accepted'))
    assert.equal((await job('accounts')).pending, 1)
    console.log('PROCESS_QUEUE')
    await job('accounts')
    const [item] = await recipients(email)
    const message = await mail('message/' + encodeURIComponent(item.ID))
    const path = message.HTML.match(/\/forgotten\/\d+\/[a-zA-Z0-9]+/)[0]
    return 'http://127.0.0.1' + path
  }
  const expired = await requestReset()
  await job('accounts', { expire: true })
  await visitor.goto(expired)
  assert.equal(await visitor.locator('#reset_form').count(), 0)
  const link = await requestReset()
  assert(link !== expired)
  await visitor.goto(link)
  const reset = visitor.locator('#reset_form')
  const fields = reset.locator('input[type=password]')
  assert.equal(await fields.count(), 2)
  await fields.first().fill(changed)
  await fields.last().fill(changed)
  const form = await reset.evaluate(node => Object.fromEntries(new FormData(node)))
  const submit = async () => (await visitor.request.post(link, { headers, form })).text()
  assert((await submit()).includes('Password changed'))
  assert(!(await submit()).includes('Password changed'))
  assert.equal((await job('accounts')).pending, 0)
  for (const page of [older, second]) assert(!await access(page))
  await login(original, false)
  const obsolete = await requestReset()
  const profile = await login(changed, true)
  await profile.goto('/profile')
  const update = await profile.locator('[name="profile[email_address]"]').evaluate(node => Object.fromEntries(new FormData(node.form)))
  const current = 'ProfileCanary1' + randomUUID()
  for (const field of ['first_name','last_name','organisation','street','city']) update['profile[' + field + ']'] = 'Example'
  for (const field of ['mobile','phone','post_code']) update['profile[' + field + ']'] = '12345'
  Object.assign(update, { 'profile[website]': 'https://example.test', 'profile[country]': 'DE',
    'profile[language_id]': 'en', 'profile[password]': current, 'profile[password_again]': current })
  await profile.request.post('/profile', { headers, form: update })
  const active = await login(current, true)
  await visitor.goto(obsolete)
  assert.equal(await visitor.locator('#reset_form').count(), 0)
  const other = await login(current, true)
  await job('accounts', { revoke: true })
  for (const page of [active, other]) assert(!await access(page))
  report('Reset expired, single-use change invalidated both sessions and revoked roles denied direct requests')
}
