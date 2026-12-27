const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')

module.exports = async ({ browser, session, create, job, report, serve, publicForm }) => {
  const admin = await session(browser)
  const { embed } = await create(admin, 'protection')
  serve(embed)
  const guest = await session(browser)
  async function settings(group, keys, value) {
    await admin.goto('/admin/store/' + group)
    for (const key of keys) await admin.locator('#store_' + key).setChecked(value)
    await admin.getByRole('button', { name: 'Save', exact: true }).click()
    await admin.waitForURL('**/admin/store')
  }
  await settings('register', ['register_on'], true)
  const state = () => job('protection')
  const baseline = await state()
  assert.equal(baseline.registration, 1)
  const password = 'A1' + randomUUID()
  const fields = { password, password_again: password, first_name: 'Local', last_name: 'Example', terms: 'yes' }
  const register = async (label, extra = {}) => {
    const values = { ...fields, email_address: label + '@example.test' }
    const form = Object.fromEntries(Object.entries(values).map(([k, v]) => ['register[' + k + ']', v]))
    const response = await guest.request.post('/register', { form: { ...form, ...extra } })
    assert.equal(response.status(), 200)
    return (await response.text()).includes('Account created.')
  }
  const page = await guest.goto('/register')
  assert.equal(page.status(), 200)
  assert.equal(await guest.locator('[name=contact_website]').count(), 1)
  assert.equal(await guest.locator('[name=check_answer]').count(), 0)
  assert(!await register('trapped', { contact_website: 'spam' }))
  assert.deepEqual(await state(), baseline)
  assert(await register('first'))
  const challenge = async root => {
    const question = root.locator('.local-question')
    await question.waitFor()
    const result = (await question.innerText()).match(/(\d+) \+ (\d+)/)
    assert(result)
    return { check_ticket: await root.locator('[name=check_ticket]').inputValue(),
      check_answer: String(Number(result[1]) + Number(result[2])) }
  }
  const enabled = ['registration_challenge', 'signing_challenge']
  await settings('form_protection', enabled, true)
  await guest.goto('/register')
  const modal = await guest.request.get('/register?check=1')
  assert.match(modal.headers()['cache-control'], /no-store/)
  assert.match(await modal.text(), /name="check_ticket"/)
  const proof = await challenge(guest)
  const one = await state()
  assert.equal(one.accounts, baseline.accounts + 1)
  assert(!await register('wrong', { ...proof, check_answer: '-1' }))
  assert.deepEqual(await state(), one)
  assert(await register('second', proof))
  const two = await state()
  assert(!await register('reuse', proof))
  assert.deepEqual(await state(), two)
  assert.equal(two.accounts, baseline.accounts + 2)
  report('Registration trap and wrong or reused challenge created no accounts')
  const frame = await publicForm(guest, 0)
  const signProof = await challenge(frame)
  const path = await frame.locator('body').evaluate(() => location.href)
  assert(path.startsWith('http://127.0.0.1/sign/'))
  const body = { fullname: 'Protection Canary', country: 'DE', email: 'signcanary@example.test', privacy: '1' }
  async function submit(extra = {}) {
    const form = Object.fromEntries(Object.entries(body).map(([k, v]) => ['petition_signing[' + k + ']', v]))
    const response = await guest.request.post(path, { form: { ...form, ...extra } })
    const result = await response.json()
    if (!result.isValid) {
      assert.equal(response.status(), 200)
      assert.match(response.headers()['cache-control'], /no-store/)
      assert.deepEqual(result, { isValid: false, errors: { protection: {
        code: 'protection', message: 'Check your answer or try again in ten minutes.'
      } } })
    }
    return result.isValid
  }
  assert(!await submit({ contact_website: 'spam' }))
  assert(!await submit(proof))
  assert(!await submit({ ...signProof, check_answer: '-1' }))
  assert.deepEqual(await state(), two)
  assert(await submit(signProof))
  const beforeReplay = await state()
  assert(!await submit(signProof))
  assert(!await submit({ contact_website: 'spam' }))
  assert(!await submit({ contact_website: 'spam', 'petition_signing[email]': 'newcanary@example.test' }))
  assert.deepEqual(await state(), beforeReplay)
  await settings('form_protection', enabled, false)
  assert(await submit())
  const accepted = await state()
  assert.equal(accepted.signings, 1)
  assert.equal(accepted.queued, two.queued + 2)
  for (let n = 0; n < 10; n++) await register('trap', { contact_website: 'spam' })
  assert(!await register('limited'))
  for (let n = 0; n < 10; n++) await submit({ contact_website: 'spam' })
  assert(!await submit())
  assert.deepEqual(await state(), accepted)
  report('Separate embed, valid retry and both local limits reconciled with durable state')
}
