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
  const state = () => job('withdrawal-state', { petition, widget, identity: erase.email })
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
  let original, afterUnsubscribe
  async function observe(stage, participants, subscribers, queued) {
    const current = await state()
    report(stage + ' rows=' + current.rows.length + ', queue=' + current.queued)
    report(stage + ' terms=' + current.terms + ', ticket flags=' + JSON.stringify(current.tickets))
    if (queued !== undefined) assert.equal(current.queued, queued)
    assert.equal(current.rows.length, participants.length)
    assert.equal(current.terms, participants.length * 3)
    if (participants.includes(erase)) assert.deepEqual(current.tickets, [])
    else assert.deepEqual(current.tickets, [{ correct_owner: 1, contains_identity: 1 }])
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
    if (stage === 'Unsubscribe') afterUnsubscribe = file
    if (stage.startsWith('Delete')) assert.equal((await admin.request.post(afterUnsubscribe.path)).status(), 403)
    const saved = await admin.request.post(original.path, { maxRedirects: 0 })
    const body = await saved.text()
    assert.equal(saved.status(), stage === 'Before' ? 200 : 403)
    if (stage !== 'Before') assert(!body.includes('@example.test'))
    report(stage + ' subscribers=' + subscribers.length + ', original file HTTP=' + saved.status() +
      ', unchanged=' + (body === original.body) + ', unsubscribe address present=' + body.includes(leave.email) +
      ', deletion address present=' + body.includes(erase.email))
  }
  await waitForCount(visitor, 3)
  report('Public count reached three')
  await observe('Before', people, people, 2)
  async function race(link, success) {
    await visitor.goto(link)
    const approval = await visitor.locator('input[name=approval]').inputValue()
    const responses = await Promise.all([1, 2].map(() => visitor.request.post(link, { form: { approval } })))
    const bodies = await Promise.all(responses.map(response => response.text()))
    assert.equal(bodies.filter(body => success.test(body)).length, 1)
    assert.equal(bodies.filter(body => body.includes("couldn't find your data")).length, 1)
    for (const response of responses) assert.equal(response.status(), 200)
  }
  async function replay(link) {
    assert.equal((await visitor.goto(link)).status(), 200)
    assert.match(await visitor.innerText('body'), /couldn't find your data/)
    assert.equal(await visitor.locator('form').count(), 0)
  }
  await race(unsubscribe, /successfully unsubscribed/)
  await observe('Unsubscribe', people, [control, erase], 2)
  await replay(unsubscribe)
  await publicForm(visitor, 3)
  await observe('Unsubscribe replay', people, [control, erase], 2)
  assert.equal(await job('delay-mail'), 2)
  await race(deletion, /data has been deleted/)
  await observe('Delete', [leave, control], [control], 2)
  await replay(deletion)
  await observe('Delete replay', [leave, control], [control], 2)
  assert.equal((await admin.goto('/dashboard')).status(), 200)
  const task = admin.locator('#todo .card').filter({ hasText: erase.email })
  assert.equal(await task.count(), 1)
  assert(!(await task.innerText()).includes(erase.name))
  assert.match(await task.innerText(), /mailing lists/)
  assert.equal(await job('delay-mail', { release: true }), 1)
  console.log('PROCESS_QUEUE')
  assert.equal((await state()).queued, 0)
  let supporterMessages = 0
  for (const person of people) {
    const captured = await messages(person.email)
    supporterMessages += captured.length
    const thanks = captured.filter(message => message.Subject === 'Local thanks').length
    if (person === erase) {
      assert.equal(captured.length, 1)
      assert.equal(thanks, 0)
    }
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
  assert.equal(notifications.length, 1)
  const [notice] = notifications
  assert.equal(notice.To.length, 1)
  assert.equal(notice.To[0].Address, 'admin@example.test')
  for (const value of [erase.name, erase.email, encodeURIComponent(erase.email)]) {
    assert(![notice.Subject, notice.Text, notice.HTML].join(' ').includes(value))
  }
  assert.match(notice.HTML, /href="http:\/\/127\.0\.0\.1:18080\/dashboard"/)
  const { ownership, login } = require('./ownership.cjs')
  const context = { browser, session, job }
  const outsider = await login(context, 'outsider', await ownership(context))
  const unrelated = await outsider.request.get('/ticket/todo/1', {
    headers: { 'X-Requested-With': 'XMLHttpRequest' }
  })
  report('Unrelated todo response HTTP ' + unrelated.status())
  assert.equal(unrelated.status(), 200)
  assert(!(await unrelated.text()).includes(erase.email))
  const form = await task.locator('form').evaluate(node => Object.fromEntries(new FormData(node)))
  const denied = await outsider.request.post('/ticket/action', {
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
    form: { id: form.id, method: 'decline' }
  })
  assert.equal(denied.status(), 403)
  assert.match(await denied.text(), /Access denied/)
  for (const csrf_token of ['', 'invalid']) {
    const forged = await admin.request.post('/ticket/action', {
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
      form: { id: form.id, method: 'decline', csrf_token }
    })
    assert.match(await forged.text(), /CSRF/)
    assert.equal((await state()).tickets.length, 1)
  }
  await Promise.all([
    admin.waitForResponse(r => r.url().endsWith('/ticket/action')),
    task.getByText('Close', { exact: true }).click()
  ])
  assert.deepEqual((await state()).tickets, [])
  await waitForCount(visitor, 2)
  report('Public count reached two')
  const { retry } = require('./retry-fixture.cjs')
  const initial = await state()
  assert((await retry(visitor, await publicForm(visitor, 2), leave.email, true)).isValid)
  const pending = await state()
  assert.equal(pending.rows[0].subscribe, 2)
  assert.equal(pending.rows[0].verified, 1)
  assert.equal(pending.rows[0].id, initial.rows[0].id)
  assert.equal(pending.queued, 1)
  const outstanding = await search(admin, scope, { s: leave.email })
  assert.equal(outstanding.pending, 1)
  assert.equal(outstanding.count, 0)
  assert.deepEqual(outstanding.names, [])
  checkExport((await download(admin, scope)).body, fixtures, true, [control])
  console.log('PROCESS_QUEUE')
  await state()
  const choice = (await messages(leave.email)).find(m => m.HTML.includes('/validate/') && m.HTML.includes('/unsubscribe/'))
  assert(choice)
  const cancel = choice.HTML.match(/href="(http:\/\/127\.0\.0\.1\/unsubscribe\/[^"]+)"/)[1]
  const approve = choice.HTML.match(/href="(http:\/\/127\.0\.0\.1\/validate\/[^"]+)"/)[1]
  await replay(unsubscribe)
  assert((await retry(visitor, await publicForm(visitor, 2), leave.email, true)).isValid)
  assert.equal(await job('delay-mail'), 1)
  await race(cancel, /successfully unsubscribed/)
  await replay(approve)
  assert.equal(await job('delay-mail', { release: true }), 0)
  console.log('PROCESS_QUEUE')
  await state()
  assert.equal((await messages(leave.email)).length, 3)
  assert.equal((await search(admin, scope, { s: leave.email })).pending, 0)
  assert.deepEqual(await state(), initial)
  report('Withdrawal cancelled the outstanding choice without changing participation')
}
