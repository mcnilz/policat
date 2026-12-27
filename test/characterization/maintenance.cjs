const assert = require('node:assert/strict')
const { retry } = require('./retry-fixture.cjs')
const { mail, confirmations, reviewLink, confirmationLink } = require('./signing-helpers.cjs')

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
  assert.equal(before.rows.retried.id, start.rows.retried.id)
  assert.equal(before.freshRetry, 1)
  for (const [label, row] of Object.entries(before.rows)) {
    assert.equal(row.status, 1)
    assert.equal(row.mailed, Number(label === 'reminded'))
  }
  const visit = async label => {
    const [message] = await confirmations(address(label), 1)
    assert.equal((await reviewLink(guest, await confirmationLink(message))).status(), 200)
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
    const { total, messages } = await mail('messages')
    assert.equal(messages.length, total)
    assert.equal(total, Object.keys(fixture).length + 1 + delivered.length)
    assert(messages.every(message => message.To.length === 1))
    const reminders = messages.filter(message => message.Subject === 'Reminder: Confirm local signing')
    report('Reminders captured=' + reminders.length)
    assert.deepEqual(reminders.flatMap(message => message.To.map(to => to.Address)).sort(), delivered.sort())
  }
  // The counted modes have their own request clock. Use real widget POSTs,
  // then change only that clock. The ordinary pending fixtures stay frozen.
  for (const mode of ['0', '2']) {
    const action = await create(await session(browser), 'choices-' + mode, mode)
    const widget = action.embed.match(/\/api\/js\/widget\/(\d+)/)[1]
    const script = await guest.request.get('/api/js/widget/' + widget)
    const url = (await script.text()).replaceAll('\\/', '/').match(/"url"\s*:\s*"([^"]+)"/)[1]
    assert(url.startsWith('http://127.0.0.1/sign/' + widget + '/'))
    const labels = ['plain', 'early', 'edge', 'due', 'expires', 'equal', 'late', 'approved', 'cancelled'].map(label => mode + label)
    const choices = ages => job('choice-clock', { petition: action.petition, now, ages })
    async function send(fields) {
      const form = Object.fromEntries(Object.entries(fields).map(([k, v]) => ['petition_signing[' + k + ']', v]))
      const response = await guest.request.post(url, { form })
      if (response.status() !== 200) report('Choice submission HTTP ' + response.status())
      assert.equal(response.status(), 200)
      const result = await response.json()
      if (!result.isValid) report('Choice submission failed in mode ' + mode)
      assert(result.isValid)
    }
    for (const [index, label] of labels.entries()) {
      const fields = { email: address(label), fullname: 'Test Supporter', country: 'DE', privacy: '1' }
      if (index === 6 || index === 8) {
        await send(fields)
        if (mode === '0') {
          console.log('PROCESS_QUEUE')
          await choices()
          const [original] = await confirmations(address(label), 1)
          await reviewLink(guest, await confirmationLink(original))
        }
      }
      if (index) fields.subscribe = '1'
      await send(fields)
    }
    console.log('PROCESS_QUEUE')
    await choices({ [labels[7]]: recall + 1, [labels[8]]: recall + 1 })
    await reviewLink(guest, await confirmationLink((await confirmations(address(labels[7]), 1))[0]))
    const messagesForChoice = await confirmations(address(labels[8]), mode === '0' ? 2 : 1)
    const bodies = await Promise.all(messagesForChoice.map(m => mail('message/' + encodeURIComponent(m.ID))))
    const cancel = bodies.find(m => m.HTML.includes('/unsubscribe/')).HTML.match(/href="(http:\/\/127\.0\.0\.1\/unsubscribe\/[^"]+)"/)[1]
    await reviewLink(guest, cancel)
    const rows = await choices()
    assert.equal(rows.length, 9)
    assert.equal(rows[7].subscribe, 1)
    assert.equal(rows[8].subscribe, 0)
    for (const [index, row] of rows.entries()) {
      assert.equal(row.status, 2)
      assert.equal(row.verified, Number(index === 7 || (mode === '0' && [6, 8].includes(index))))
      assert.equal(row.terms, 3)
      assert.equal(row.outstanding, Number(index > 0 && index < 7))
    }
    const original = (await confirmations(address(labels[4]), 1))[0]
    const stale = await confirmationLink(original)
    await choices(Object.fromEntries(labels.slice(1, 7).map((label, index) =>
      [label, [recall - 1, recall, recall + 1, deletion + 1, deletion, deletion - 1][index]])))
    await state('delete')
    rows[4].subscribe = 0
    rows[4].outstanding = 0
    assert.deepEqual(await choices(), rows)
    await reviewLink(guest, stale)
    assert.deepEqual(await choices(), rows)
    for (const expected of [2, 1, 0]) {
      assert.equal((await state('recall')).queued, expected)
      console.log('PROCESS_QUEUE')
      await choices()
    }
    for (const index of [3, 5, 6]) rows[index].reminded = 1
    assert.deepEqual(await choices(), rows)
    const messages = (await mail('messages')).messages
    const reminded = messages.filter(message => message.Subject === 'Reminder: Confirm local signing')
      .map(message => message.To[0].Address).filter(email => email.startsWith(mode))
    assert.deepEqual(reminded.sort(), [3, 5, 6].map(index => address(labels[index])).sort())
    await choices({ [labels[6]]: deletion + 1 })
    await state('delete')
    rows[6].subscribe = 0
    rows[6].outstanding = 0
    rows[6].reminded = 0
    assert.deepEqual(await choices(), rows)
    report('Counted mode ' + mode + ' reminder and expiry boundaries preserved all participants and terms')
  }
}
