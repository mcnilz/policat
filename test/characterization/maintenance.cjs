const assert = require('node:assert/strict')
const { retry } = require('./retry-fixture.cjs')
const { confirmations, confirmationLink } = require('./signing-helpers.cjs')

module.exports = async ({ browser, session, create, serve, publicForm, job, report }) => {
  const { petition, embed } = await create(await session(browser), 'maintenance')
  serve(embed)
  const guest = await session(browser)
  const address = label => label + '@example.test'
  const submit = async label => assert((await retry(guest, await publicForm(guest, 0), address(label))).isValid)
  const day = 86400
  const deletion = 14 * day
  const recall = 3 * day
  const fixture = {
    expiredfirst: [deletion + 3, 60],
    expiredsecond: [deletion + 2, 60],
    expirededge: [deletion + 1, 60],
    exactcreation: [deletion, 60],
    recentcreation: [deletion - 1, 60],
    oldcontrol: [deletion + 1, recall + 1],
    first: [7 * day, recall + 3],
    second: [7 * day, recall + 2],
    edge: [7 * day, recall + 1],
    exactupdate: [7 * day, recall],
    recentupdate: [7 * day, recall - 1],
    reminded: [7 * day, 4 * day, 4 * day],
    retried: [7 * day, 4 * day]
  }
  report('Submitting pending fixtures through the widget')
  for (const label of Object.keys(fixture)) await submit(label)
  console.log('PROCESS_QUEUE')
  const now = Math.floor(Date.now() / 1000)
  const state = (task, ages) => job('maintenance', { petition, now, task, ages })
  report('Aging fixtures')
  const start = await state(null, fixture)
  assert.equal(start.deleted, 0)
  assert.equal(start.queued, 0)
  report('Retrying stale pending signing')
  await submit('retried')
  console.log('PROCESS_QUEUE')
  const before = await state()
  assert.notEqual(before.rows.retried.id, start.rows.retried.id)
  assert.equal(before.freshRetry, 1)
  for (const [label, row] of Object.entries(before.rows)) {
    assert.equal(row.status, 1)
    assert.equal(row.mailed, Number(label === 'reminded'))
  }
  const visit = async label => {
    const [message] = await confirmations(address(label))
    assert.equal((await guest.goto(await confirmationLink(message))).status(), 200)
  }
  await visit('oldcontrol')
  await guest.locator('iframe').first().waitFor({ state: 'attached' })
  before.rows.oldcontrol.status = 2
  // Confirmation refreshes updated_at. Make both timestamps old again.
  assert.deepEqual(await state(null, { oldcontrol: fixture.oldcontrol }), before)
  report('Old link accepted before cleanup')
  for (const removed of [['expiredfirst', 'expiredsecond'], ['expirededge'], []]) {
    const current = await state('delete')
    for (const label of removed) delete before.rows[label]
    before.deleted += removed.length
    report('Cleanup total=' + current.deleted + ', remaining=' + Object.keys(current.rows).length)
    assert.deepEqual(current, before)
  }
  await visit('expirededge')
  await guest.getByText(/couldn't find your data/).waitFor()

  report('Removed link rejected after cleanup')
  const delivered = []
  for (const labels of [['first', 'second'], ['edge'], []]) {
    const current = await state('recall')
    report('Reminders queued=' + current.queued)
    for (const label of labels) {
      before.rows[label].mailed = 1
      delivered.push(address(label))
    }
    assert.deepEqual(current, { ...before, queued: labels.length })
    console.log('PROCESS_QUEUE')
    assert.deepEqual(await state(), before)
    const response = await fetch('http://127.0.0.1:8025/api/v1/messages', { redirect: 'error' })
    assert(response.ok)
    const { messages, total } = await response.json()
    assert.equal(messages.length, total)
    assert.equal(total, Object.keys(fixture).length + 1 + delivered.length)
    assert(messages.every(message => message.To.length === 1))
    const reminders = messages.filter(message => message.Subject === 'Reminder: Confirm local signing')
    report('Reminders captured=' + reminders.length)
    assert.deepEqual(reminders.flatMap(message => message.To.map(to => to.Address)).sort(), delivered.sort())
  }
}
