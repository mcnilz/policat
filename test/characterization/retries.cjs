const { retry } = require('./retry-fixture.cjs')
const assert = require('node:assert/strict')
const { confirmations, reviewLink, confirmationLink, checkParticipation } = require('./signing-helpers.cjs')

module.exports = async helpers => {
  const { browser, session, create, publicForm, serve, job, report, waitForCount } = helpers
  const pendingChoice = 2
  const admin = await session(browser)
  const guest = await session(browser)
  const { petition, embed } = await create(admin, 'retry')
  await job('withdrawal', { petition, exportOnly: true })
  serve(embed)
  const widget = embed.match(/\/api\/js\/widget\/(\d+)/)[1]
  const email = 'retry@example.test'
  const scope = { type: 'action', id: petition, requested: true }
  const { search } = require('./search-helpers.cjs')
  const { download, checkExport } = require('./export-helpers.cjs')
  let surname = 'supporter'
  const state = () => job('retry-state', { petition, widget, terms: ['test', surname, email] })
  const start = await state()
  assert.equal(Number(start.validation_required), 1)
  assert.deepEqual(start.rows, [])
  let previous
  async function observe(stage, identity, status, subscribe, queued, captured) {
    const current = await state()
    const messages = await confirmations(email, captured)
    const row = current.rows[0]
    const change = !row ? 'empty' : !previous ? 'new' : previous === row.id ? 'same' : 'replaced'
    const delta = start.remaining - current.remaining
    report(stage + ': ' + change + ', rows=' + current.rows.length + ', status=' + (row?.status ?? '-') +
      ', verified=' + (row?.verified ?? '-') + ', subscribed=' + (row?.subscribe ?? '-') + ', matching terms=' + (row?.matched ?? '-') +
      ', orphan terms=' + current.orphans + ', quota used=' + delta +
      ', queued=' + current.queued + ', captured=' + messages.length)
    if (identity) assert.equal(change, identity)
    assert.equal(current.rows.length, status ? 1 : 0)
    assert.equal(current.orphans, 0)
    assert.equal(delta, 0)
    assert.equal(current.queued, queued)
    assert.equal(messages.length, captured)
    const counted = Number(row?.status === 2)
    if (row) {
      assert([1, 2].includes(row.status))
      assert([0, 1].includes(row.verified))
      assert.equal(counted, Number(status === 'verified'))
      assert.equal(row.verified, counted)
      assert.equal(row.subscribe, Number(subscribe))
      assert.equal(row.matched, 3)
      assert.equal(row.terms, 3)
      assert.equal(row.charged, 0)
      assert.equal(row.quota, 0)
      previous = row.id
    }
    await checkParticipation(admin, petition, { pending: Number(row?.status === 1), counted, verified: row?.verified, subscribe })

    return messages
  }

  await observe('start', 'empty', null, false, 0, 0)
  // These malformed local parts pass the widget's preliminary check but fail server validation.
  for (const invalid of ['bad..local@example.test', '.leading@example.test']) {
    const result = await retry(guest, await publicForm(guest, 0), invalid)
    assert.equal(result.isValid, false)
    assert.equal(result.errors.email.code, 'invalid')
    await observe('invalid address rejected', 'empty', null, false, 0, 0)
  }
  await helpers.submit(guest, await publicForm(guest, 0), email, false)
  await observe('original submission', 'new', 'pending', false, 1, 0)
  console.log('PROCESS_QUEUE')
  const [original] = await observe('original submission delivered', 'same', 'pending', false, 0, 1)
  surname = 'revised'
  assert((await retry(guest, await publicForm(guest, 0), email)).isValid)
  await observe('retry', 'replaced', 'pending', false, 1, 1)
  console.log('PROCESS_QUEUE')
  const pair = await observe('retry delivered', 'same', 'pending', false, 0, 2)
  const second = pair.find(message => message.ID !== original.ID)
  async function visit(stage, message, accepted, status, subscribe, captured) {
    const response = await reviewLink(guest, await confirmationLink(message))
    assert.equal(response.status(), 200)
    if (accepted) await guest.locator('iframe').first().waitFor({ state: 'attached' })
    else await guest.getByText(/couldn't find your data/).waitFor()
    await observe(stage + (accepted ? ' accepted' : ' rejected'), 'same', status, subscribe, 0, captured)
  }
  await visit('original', original, false, 'pending', false, 2)
  await visit('second', second, true, 'verified', false, 2)
  await visit('second replay', second, false, 'verified', false, 2)
  await visit('original replay', original, false, 'verified', false, 2)
  await waitForCount(guest, 1)
  report('Public count reached one. Repeating without opt-in.')
  const duplicate = await retry(guest, await publicForm(guest, 1), email)
  assert.equal(duplicate.isValid, true)
  assert.equal(duplicate.errors.extra.code, 'confirmation')
  await observe('duplicate silently ignored', 'same', 'verified', false, 0, 2)
  assert((await retry(guest, await publicForm(guest, 1), email, true)).isValid)
  await observe('later opt-in', 'same', 'verified', pendingChoice, 1, 2)
  console.log('PROCESS_QUEUE')
  const all = await observe('opt-in delivered', 'same', 'verified', pendingChoice, 0, 3)
  const latest = all.find(message => !pair.some(old => old.ID === message.ID))
  await waitForCount(guest, 1)
  await visit('unrelated approval', second, false, 'verified', pendingChoice, 3)
  const outstanding = await search(admin, scope, { s: email })
  assert.equal(outstanding.pending, 1)
  assert.equal(outstanding.count, 0)
  report('Participation remains verified while the new choice is outstanding')
  assert((await retry(guest, await publicForm(guest, 1), email, true)).isValid)
  console.log('PROCESS_QUEUE')
  const resent = (await observe('choice resent', 'same', 'verified', pendingChoice, 0, 4))
    .find(message => !all.some(old => old.ID === message.ID))
  const approvals = []
  for (const message of [latest, resent]) {
    const link = await confirmationLink(message)
    await guest.goto(link)
    await guest.getByText('Confirm newsletter subscription', { exact: true }).waitFor()
    const approval = await guest.locator('input[name=approval]').inputValue()
    approvals.push(async () => (await guest.request.post(link, { form: { approval } })).text())
  }
  const replies = await Promise.all(approvals.map(approve => approve()))
  assert.equal(replies.filter(body => body.includes('/api/js/widget_no_redirect/')).length, 1)
  await observe('choice approved once', 'same', 'verified', true, 0, 4)
  await visit('second after opt-in', second, false, 'verified', true, 4)
  await visit('latest replay', latest, false, 'verified', true, 4)
  await visit('resent replay', resent, false, 'verified', true, 4)
  const confirmed = await search(admin, scope, { s: email })
  assert.equal(confirmed.pending, 0)
  assert.deepEqual(confirmed.names, ['Test Revised'])
  const file = await download(admin, scope, { incremental: true })
  checkExport(file.body, { ids: { widgets: { local: widget } } }, true,
    [{ name: 'Test Revised', email, widget: 'local', verified: true }])
  await waitForCount(guest, 1)
  report('Public count after opt-in confirmation=1')
}
