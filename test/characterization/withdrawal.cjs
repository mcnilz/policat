const assert = require('node:assert/strict')
const { mail, recipients, confirmations, reviewLink, confirmationLink } = require('./signing-helpers.cjs')
const { search } = require('./search-helpers.cjs')
const { download, checkExport } = require('./export-helpers.cjs')

async function messages(email) {
  const matches = await recipients(email)
  return Promise.all(matches.map(message => mail('message/' + encodeURIComponent(message.ID))))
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
    const [message] = await confirmations(person.email, 1)
    const link = await confirmationLink(message)
    if (person === leave) {
      const before = await state()
      await visitor.goto(link)
      const approval = await visitor.locator('input[name=approval]').inputValue()
      await job('interrupt-confirmation', { enabled: true })
      const failed = await visitor.request.post(link, { form: { approval } })
      assert.equal(failed.status(), 500)
      assert(!(await failed.text()).includes(new URL(link).pathname))
      await job('interrupt-confirmation', { enabled: false })
      assert.deepEqual(await state(), before)
      report('Interrupted confirmation rolled back signing and mail')
    }
    assert.equal((await reviewLink(visitor, link)).status(), 200)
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
  const before = await state()
  for (const link of [unsubscribe, deletion]) {
    const head = await visitor.request.head(link)
    assert.equal(head.status(), 200)
    assert.match(head.headers()['cache-control'], /no-store/)
    assert.equal(head.headers()['referrer-policy'], 'no-referrer')
    assert.equal((await visitor.request.post(link)).status(), 403)
    const swapped = link === unsubscribe ? link.replace('/unsubscribe/', '/delete/') : link.replace('/delete/', '/unsubscribe/')
    await visitor.goto(swapped)
    assert.equal(await visitor.locator('form').count(), 0)
    await visitor.goto(link)
    assert.equal(await visitor.locator('form button').count(), 1)
    assert.deepEqual(await state(), before)
  }
  const scope = { type: 'action', id: petition, requested: true }
  const fixtures = { ids: { widgets: { local: widget } } }
  let original
  async function observe(stage, participants, subscribers, queued) {
    const current = await state()
    report(stage + ' rows=' + current.rows.length + ', queue=' + current.queued)
    report(stage + ' terms=' + current.terms + ', ticket flags=' + JSON.stringify(current.tickets))
    if (queued !== undefined) assert.equal(current.queued, queued)
    assert.equal(current.rows.length, participants.length)
    assert.equal(current.terms, participants.length * 3)
    if (participants.includes(erase)) assert.deepEqual(current.tickets, [])
    for (const ticket of current.tickets) assert.equal(ticket.correct_owner, 1)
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
    const saved = await admin.request.post(original.path, { maxRedirects: 0 })
    const body = await saved.text()
    report(stage + ' subscribers=' + subscribers.length + ', original file HTTP=' + saved.status() +
      ', unchanged=' + (body === original.body) + ', unsubscribe address present=' + body.includes(leave.email) +
      ', deletion address present=' + body.includes(erase.email))
  }
  await waitForCount(visitor, 3)
  report('Public count reached three')
  await observe('Before', people, people, 2)
  for (const attempt of [1, 2]) {
    assert.equal((await visitor.goto(unsubscribe)).status(), 200)
    if (attempt === 1) await visitor.locator('form button').click()
    assert.match(await visitor.innerText('body'), attempt === 1 ? /successfully unsubscribed/ : /couldn't find your data/)
    await publicForm(visitor, 3)
    await observe('Unsubscribe ' + attempt, people, [control, erase], 2)
  }
  for (const attempt of [1, 2]) {
    assert.equal((await visitor.goto(deletion)).status(), 200)
    if (attempt === 1) await visitor.locator('form button').click()
    assert.match(await visitor.innerText('body'), attempt === 1 ? /data has been deleted/ : /couldn't find your data/)
    await observe('Delete ' + attempt, [leave, control], [control])
  }
  console.log('PROCESS_QUEUE')
  assert.equal((await state()).queued, 0)
  let supporterMessages = 0
  for (const person of people) {
    const captured = await messages(person.email)
    supporterMessages += captured.length
    const thanks = captured.filter(message => message.Subject === 'Local thanks').length
    if (person === erase) report('Deleted supporter messages=' + captured.length + ', thank-you messages=' + thanks)
    else {
      assert.equal(captured.length, 2)
      assert.equal(thanks, 1)
    }
  }
  let mailbox
  for (let attempt = 0; attempt < 20; attempt++) {
    mailbox = await mail('messages')
    if (mailbox.messages.some(m => m.Subject === 'Ticket-Notification')) break
    await visitor.waitForTimeout(500)
  }
  const tickets = mailbox.messages.filter(m => m.Subject === 'Ticket-Notification')
  report('Captured=' + mailbox.total + ', matching tickets=' + tickets.length)
  const notifications = await Promise.all(tickets.map(m => mail('message/' + encodeURIComponent(m.ID))))
  assert.equal(mailbox.total, supporterMessages + notifications.length)
  assert(notifications.length <= 1)
  if (notifications.length) {
    const [notice] = notifications
    assert.equal(notice.To.length, 1)
    assert.equal(notice.To[0].Address, 'admin@example.test')
    report('Owner notification contains name=' + notice.HTML.includes(erase.name) +
      ', email=' + notice.HTML.includes(erase.email))
  } else {
    report('Finding: no owner notification captured after queue processing')
  }
  await waitForCount(visitor, 2)
  report('Public count reached two')
}
