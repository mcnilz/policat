const assert = require('node:assert/strict')
const fs = require('node:fs')
const { confirmations, reviewLink, confirmationLink } = require('./signing-helpers.cjs')

module.exports = async ({ browser, session, create, publicForm, submit, serve, job, report, waitForCount }) => {
  const { embed } = await create(await session(browser), 'bounces', '0')
  const pending = await create(await session(browser), 'pending', '1')
  serve(url => url === '/pending' ? pending.embed : embed)
  const guest = await session(browser)
  const frame = await publicForm(guest, 0)
  const path = await frame.locator('body').evaluate(() => location.href)
  assert(path.startsWith('http://127.0.0.1/sign/'))
  const identity = i => 'bounce' + i + '@example.test'
  const state = () => job('bounces')
  const send = async (i, subscribe = false) => {
    const form = Object.fromEntries(Object.entries({ email: identity(i), fullname: 'Test Supporter', country: 'DE',
      privacy: '1', ...(subscribe ? { subscribe: '1' } : {}) }).map(([k,v]) => ['petition_signing[' + k + ']', v]))
    assert((await (await guest.request.post(path, { form })).json()).isValid)
  }
  await send(0)
  console.log('PROCESS_QUEUE')
  const [message] = await confirmations(identity(0), 1)
  await reviewLink(guest, await confirmationLink(message))
  await send(0, true)
  for (const i of [1, 2, 3]) await send(i)
  const second = await session(browser)
  await submit(second, await publicForm(second, 0, '/pending'), identity(4), false)
  assert.equal(await job('delay-mail'), 5)
  const start = await state()
  const token = fs.readFileSync('/exchange/webhook', 'utf8')
  fs.unlinkSync('/exchange/webhook')
  const bounce = async (i, authorized = true) => {
    const headers = authorized ? { Authorization: 'Basic ' + Buffer.from('token:' + token).toString('base64') } : {}
    const data = { id: 'Signing-' + start.rows[i].id, email: identity(i), hard: true }
    const result = await guest.request.post('/api/v2/incomming/bounce', { headers, data })
    report('Webhook HTTP ' + result.status())
    assert.equal(result.status(), authorized ? 200 : 403)
  }
  await bounce(1, false)
  assert.deepEqual(await state(), start)
  for (const i of [0, 1, 4]) {
    await bounce(i)
    await bounce(i)
  }
  const retained = await state()
  assert.equal(retained.rows.length, 5)
  assert.equal(Number(retained.rows[1].bounce_hard), 1)
  assert.equal(retained.suppressed, 3)
  for (const i of [0, 1, 4]) {
    assert.equal(Number(retained.rows[i].bounce_hard), 1)
    assert.equal(retained.rows[i].status, start.rows[i].status)
  }
  await job('bounces', { delete: true })
  for (const i of [0, 2, 4]) {
    await bounce(i)
    await bounce(i)
  }
  const after = await state()
  assert.equal(after.rows.length, 3)
  assert.equal(after.deleted, 2)
  assert.equal(after.suppressed, 4)
  assert.equal(Number(after.rows[0].verified), 1)
  assert.equal(Number(after.rows[0].subscribe), 2)
  await job('delay-mail', { release: true })
  console.log('PROCESS_QUEUE')
  await state()
  for (const i of [0, 1, 2, 3, 4]) assert.equal((await confirmations(identity(i))).length, [1,0,0,1,0][i])
  await waitForCount(guest, 3)
  await waitForCount(second, 0, '/pending')
  await job('load-form', { profile: 'email', petition: pending.petition })
  for (const address of ['unknown', 'recipient', 'recipient']) {
    const data = { id: 'Targets-' + pending.petition, email: address + '@example.test', hard: true }
    const headers = { Authorization: 'Basic ' + Buffer.from('token:' + token).toString('base64') }
    assert.equal((await guest.request.post('/api/v2/incomming/bounce', { headers, data })).status(), 200)
    assert.equal((await state()).suppressed, address === 'unknown' ? 4 : 5)
  }
  report('Counted hard bounce replay, verified later choice and delayed unaffected control reconciled')
}
