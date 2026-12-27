const assert = require('node:assert/strict')
const { recipients, mail } = require('./signing-helpers.cjs')

module.exports = async ({ browser, session, create, job, report }) => {
  const admin = await session(browser)
  const { embed } = await create(admin, 'notices')
  const widget = embed.match(/\/api\/js\/widget\/(\d+)/)[1]
  const day = 86400
  const start = Math.floor(Date.now() / 1000)
  const state = (age, args = {}) => job('deletion-notices', { widget, now: start + age, ...args })
  const createTicket = (number, age, create = 'admin') => state(age, { create, number })
  async function check(age, queued) {
    const first = await state(age, { run: true })
    assert.equal(first.queued, queued)
    assert.deepEqual(await state(age, { run: true }), first)
    return first.tickets
  }
  async function flush(owner, expected) {
    console.log('PROCESS_QUEUE')
    assert.equal((await state(0)).queued, 0)
    const items = await recipients(owner + '@example.test')
    assert.deepEqual(items.map(item => item.Subject).sort(), expected.slice().sort())
    for (const item of items) {
      const body = await mail('message/' + encodeURIComponent(item.ID))
      assert(!/erase\d/.test(body.Subject + body.Text + body.HTML))
      assert(body.HTML.includes('/dashboard'))
    }
  }
  const first = 'Ticket-Notification'
  const summary = 'Deletion request summary'
  const reminder = 'Deletion request reminder'
  const escalation = 'Unresolved deletion request'
  assert.equal((await createTicket(1, 0)).queued, 1)
  assert.equal((await createTicket(2, 60, 'owner')).queued, 2)
  assert.equal((await createTicket(3, day - 1)).queued, 2)
  await admin.goto('/dashboard')
  for (const n of [1,3]) assert.equal(await admin.locator('#todo .card').filter({ hasText: 'erase' + n + '@example.test' }).count(), 1)
  await check(day - 1, 2)
  await check(day, 3)
  await check(day + 60, 3)
  await flush('owner', [first])
  await flush('admin', [first, summary])
  assert.equal((await createTicket(4, day + 61)).queued, 1)
  for (const close of [2,3,4]) await state(day + 62, { close })
  report('Fixed windows, separate owners and dashboard visibility verified')
  for (const [index, days] of [7,14,21,30].entries()) {
    await check(days * day - 1, Math.min(4, index + 1))
    const [ticket] = await check(days * day, Math.min(4, index + 2))
    assert.equal(Number(ticket.cleared), Number(days === 30))
    assert.equal(Number(ticket.status), 1)
  }
  await admin.goto('/dashboard')
  assert(!(await admin.locator('#todo').innerText()).includes('erase1@'))
  assert.match(await admin.locator('#todo').innerText(), /Escalated/)
  const history = [first, summary, first, reminder, reminder, escalation]
  await flush('admin', history)
  await admin.goto('/admin/store/deletion_deadlines')
  const names = ['first_reminder_days','second_reminder_days','escalation_days','redaction_days']
  for (const [index, name] of names.entries()) {
    const input = admin.locator('#store_' + name)
    assert.equal(await input.inputValue(), String([7,14,21,30][index]))
    await input.fill(String(index + 1))
  }
  await admin.getByRole('button', { name: 'Save', exact: true }).click()
  await admin.waitForURL('**/admin/store')
  await createTicket(5, 31 * day, 'owner')
  for (const n of [1,2,3,4]) {
    const tasks = await check((31 + n) * day, Math.min(4, n + 1))
    assert.equal(Number(tasks[1].cleared), Number(n === 4))
  }
  await flush('owner', [first, first, reminder, reminder])
  await flush('admin', [...history, escalation])
  await createTicket(6, 40 * day)
  await createTicket(7, 40 * day + 60)
  await check(41 * day - 1, 1)
  await check(41 * day, 3)
  await check(41 * day + 59, 3)
  await check(41 * day + 60, 4)
  assert.equal(await job('delay-mail'), 4)
  await state(41 * day + 61, { close: 6 })
  await job('delay-mail', { release: true })
  await flush('admin', [...history, escalation, first, summary, reminder])
  report('Default and custom cutoffs, early closure, escalation and redaction reconciled')
}
