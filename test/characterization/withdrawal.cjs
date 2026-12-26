const assert = require('node:assert/strict')
const { confirmations, confirmationLink } = require('./signing-helpers.cjs')
const { search } = require('./search-helpers.cjs')
const { download, checkExport } = require('./export-helpers.cjs')

async function messages(email) {
  const api = 'http://127.0.0.1:8025/api/v1/'
  const result = await fetch(api + 'search?query=to:' + encodeURIComponent(email))
  const { messages } = await result.json()
  return Promise.all(messages.map(async message => {
    assert.equal(message.To[0].Address, email)
    return (await fetch(api + 'message/' + encodeURIComponent(message.ID))).json()
  }))
}

module.exports = async ({ browser, session, create, publicForm, serve, job, report, waitForCount }) => {
  const admin = await session(browser)
  const { petition, embed } = await create(admin, 'withdrawal')
  const widget = embed.match(/\/api\/js\/widget\/(\d+)/)[1]
  await job('withdrawal', { petition })
  serve(embed)
  const people = ['Leave', 'Control', 'Erase'].map(label => ({
    name: 'Test ' + label, email: label.toLowerCase() + '@example.test', widget: 'local', verified: true
  }))
  const [leave, control, erase] = people
  const state = () => job('withdrawal-state', { petition, widget, identity: erase.name + ' ' + erase.email })
  report('Submitting three opt-ins')
  for (const person of people) {
    const guest = await session(browser)
    const form = await publicForm(guest, 0)
    const field = key => form.locator('[name="petition_signing[' + key + ']"]').first()
    await field('fullname').fill(person.name)
    await field('email').fill(person.email)
    await field('country').selectOption('DE')
    await field('subscribe').check()
    await field('privacy').check()
    await Promise.all([
      guest.waitForResponse(r => r.request().method() === 'POST' && r.url().includes('/sign/')),
      form.getByText('Sign', { exact: true }).first().click()
    ])
  }
  assert.equal((await state()).queued, 3)
  console.log('PROCESS_QUEUE')
  assert.equal((await state()).queued, 0)
  const visitor = await session(browser)
  for (const person of people) {
    const [message] = await confirmations(person.email)
    assert.equal((await visitor.goto(await confirmationLink(message))).status(), 200)
    if (person === leave) {
      report('Expect a thank-you message with an unsubscribe link')
      assert.equal((await state()).queued, 1)
      console.log('PROCESS_QUEUE')
      await state()
    }
  }
  const thanks = (await messages(leave.email)).find(m => m.Subject === 'Local thanks')
  const unsubscribe = thanks.HTML.match(/href="(http:\/\/127\.0\.0\.1\/unsubscribe\/[^"]+)"/)[1]
  const deletion = (await messages(erase.email))[0].HTML.match(/href="(http:\/\/127\.0\.0\.1\/delete\/[^"]+)"/)[1]
  report('Both links received')
  const scope = { type: 'action', id: petition, requested: true }
  const fixtures = { ids: { widgets: { local: widget } } }
  let original
  async function observe(stage, participants, subscribers, queued) {
    const current = await state()
    report(stage + ' rows=' + current.rows.length + ', queue=' + current.queued)
    report(stage + ' terms=' + current.terms + ', ticket flags=' + JSON.stringify(current.tickets))
    assert.equal(current.queued, queued)
    assert.equal(current.rows.length, participants.length)
    assert.equal(current.terms, participants.length * 3)
    const deleted = !participants.includes(erase)
    assert.deepEqual(current.tickets, deleted ? [{ correct_owner: 1, contains_identity: 1 }] : [])
    for (const [index, person] of people.entries()) {
      const expected = participants.includes(person)
      const result = await search(admin, { ...scope, requested: false }, { s: person.email })
      assert.deepEqual(result.names, expected ? [person.name] : [])
      if (expected) {
        const row = current.rows[index]
        person.id ??= row.id
        assert.equal(row.id, person.id)
        assert.equal(row.status, 2)
        assert.equal(row.verified, 1)
        assert.equal(row.subscribe, Number(subscribers.includes(person)))
        assert.equal(row.terms, 3)
      }
    }
    report(stage + ' search matched, checking subscriber files')
    const file = await download(admin, scope)
    checkExport(file.body, fixtures, true, subscribers)
    original ??= file
    const saved = await admin.request.post(original.path)
    assert.equal(await saved.text(), original.body)
    report(stage + ' subscribers=' + subscribers.length + ', original file unchanged')
  }
  await waitForCount(visitor, 3)
  report('Public count reached three')
  await observe('Before', people, people, 2)
  for (const attempt of [1, 2]) {
    assert.equal((await visitor.goto(unsubscribe)).status(), 200)
    assert.match(await visitor.innerText('body'), /successfully unsubscribed/)
    await publicForm(visitor, 3)
    await observe('Unsubscribe ' + attempt, people, [control, erase], 2)
  }
  for (const attempt of [1, 2]) {
    assert.equal((await visitor.goto(deletion)).status(), 200)
    assert.match(await visitor.innerText('body'), attempt === 1 ? /data has been deleted/ : /couldn't find your data/)
    await observe('Delete ' + attempt, [leave, control], [control], 3)
  }
  console.log('PROCESS_QUEUE')
  assert.equal((await state()).queued, 0)
  for (const person of people) {
    const mail = await messages(person.email)
    assert.equal(mail.length, 2)
    assert(mail.some(message => message.Subject === 'Local thanks'))
  }
  report('All three thank-you messages delivered, including one after deletion')
  const api = 'http://127.0.0.1:8025/api/v1/'
  let mailbox
  for (let attempt = 0; attempt < 20; attempt++) {
    mailbox = await (await fetch(api + 'messages')).json()
    if (mailbox.total >= 7) break
    await visitor.waitForTimeout(500)
  }
  const tickets = mailbox.messages.filter(m => m.Subject === 'Ticket-Notification')
  report('Captured=' + mailbox.total + ', matching tickets=' + tickets.length)
  const notifications = await Promise.all(tickets.map(async m =>
    (await fetch(api + 'message/' + encodeURIComponent(m.ID))).json()))
  assert.equal(mailbox.total, 6 + notifications.length)
  assert(notifications.length <= 1)
  if (notifications.length) {
    const [notice] = notifications
    assert.equal(notice.To[0].Address, 'admin@example.test')
    report('Owner notification contains name=' + notice.HTML.includes(erase.name) +
      ', email=' + notice.HTML.includes(erase.email))
  } else {
    report('Finding: no owner notification captured after queue processing')
  }
  await waitForCount(visitor, 2)
  report('Public count reached two')
}
