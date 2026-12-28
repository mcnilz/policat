const assert = require('node:assert/strict')
const { confirmations, reviewLink, confirmationLink, checkParticipation } = require('./signing-helpers.cjs')

const cases = [
  // setting, label, opt-in, counted immediately, confirmation expected
  ['2', 'subscribers only', true, 1, 1],
  ['2', 'subscribers only', false, 1, 0],
  ['0', 'optional', false, 1, 1],
  ['0', 'optional', true, 1, 1],
  ['1', 'required', false, 0, 1],
  ['1', 'required', true, 0, 1]
]

module.exports = async ({ browser, session, create, publicForm, submit, serve, job, report, waitForCount }) => {
  const embeds = new Map()
  serve(path => embeds.get(path) || '')
  const checks = []
  for (const [mode, label, subscribe, initial, expected] of cases) {
    const id = mode + '-' + Number(subscribe)
    const email = 'case-' + id + '@example.test'
    const path = '/' + id
    const name = label + ', opt-in ' + (subscribe ? 'yes' : 'no')
    report(name + ': organizer creates petition. Supporter submits. Expect counted=' + initial +
      ', mail=' + expected)
    const admin = await session(browser)
    const { petition, embed } = await create(admin, id, mode)
    embeds.set(path, embed)
    const guest = await session(browser)
    const widget = embed.match(/\/api\/js\/widget\/(\d+)/)[1]
    const state = () => job('signing-state', { petition, widget, terms: ['test', 'supporter', email] })
    report(name + ': checking empty action and mailbox')
    const start = await state()
    assert.equal(Number(start.validation_required), Number(mode))
    assert.deepEqual(start.rows, [])
    assert.equal(start.queued, 0)
    assert.equal((await confirmations(email)).length, 0)
    report(name + ': empty action and mailbox confirmed')
    await submit(guest, await publicForm(guest, 0, path), email, subscribe)

    let signing
    async function observe(stage, counted, verified, queued, captured) {
      const current = await state()
      const messages = await confirmations(email, captured)
      assert.equal(current.rows.length, 1)
      const row = current.rows[0]
      const delta = start.remaining - current.remaining
      report(name + ' after ' + stage + ': status (1 pending, 2 counted)=' + row.status +
        ', verified=' + row.verified + ', subscribed=' + row.subscribe + ', matching terms=' + row.matched +
        ', quota used=' + delta + ', queued=' + current.queued + ', captured=' + messages.length)
      signing ??= row.id
      assert.equal(row.id, signing)
      assert.equal(Number(row.status), counted ? 2 : 1)
      assert.equal(Number(row.verified), verified)
      assert.equal(Number(row.subscribe), Number(subscribe))
      assert.equal(row.terms, 3)
      assert.equal(row.matched, 3)
      assert.equal(delta, 0)
      assert.equal(Number(row.charged), 0)
      assert.equal(Number(row.quota), 0)
      if (queued !== null) assert.equal(current.queued, queued)
      assert.equal(messages.length, captured)
      await checkParticipation(admin, petition, { pending: 1 - counted, counted, verified, subscribe })
      return { queued: current.queued, messages }
    }

    // Poll each independent embed as its action is created. Keep database jobs sequential.
    const submittedAt = Date.now()
    const refreshed = waitForCount(guest, initial, path).then(() => {
      if (initial) report(name + ' submission response to observed count ms ' + (Date.now() - submittedAt))
      return true
    }, () => false)
    const { queued } = await observe('submission', initial, 0, expected, 0)
    assert(queued <= 1)
    console.log('PROCESS_QUEUE')
    // PowerShell completes the worker before servicing the next PHP job.
    const { messages } = await observe('worker', initial, 0, 0, queued)
    checks.push(async () => {
      assert(await refreshed)
      await publicForm(guest, initial, path)
      report(name + ': administration agrees, public count after worker=' + initial)
      if (messages.length) {
        const link = await confirmationLink(messages[0])
        const before = await state()
        const preview = await guest.request.head(link)
        assert.match(preview.headers()['cache-control'], /no-store/)
        assert.equal(preview.headers()['referrer-policy'], 'no-referrer')
        assert.equal((await guest.request.post(link)).status(), 403)
        await guest.goto(link)
        assert.equal(await guest.locator('form button').count(), 1)
        assert.deepEqual(await state(), before)
        assert.equal((await reviewLink(guest, link)).status(), 200)
        const confirmedAt = Date.now()
        await guest.goto(link)
        assert.equal(await guest.locator('form button').count(), 0)
        await observe('confirmation', 1, 1, 0, 1)
        await waitForCount(guest, 1, path)
        if (!initial) report(name + ' confirmation response to observed count ms ' + (Date.now() - confirmedAt))
        report(name + ': administration agrees, public count after confirmation=1')
      }
    })
  }
  for (const check of checks) await check()
}
