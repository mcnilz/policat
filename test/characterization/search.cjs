const assert = require('node:assert/strict')
const { exportFixtures, eligible } = require('./export-helpers.cjs')
const { login, cases } = require('./ownership.cjs')
const { retry } = require('./retry-fixture.cjs')
const { confirmations, reviewLink, confirmationLink } = require('./signing-helpers.cjs')
const { search, filteredSearch } = require('./search-helpers.cjs')

module.exports = async helpers => {
  const { report, job } = helpers
  const fixtures = await exportFixtures(helpers)
  const { ids, records } = fixtures
  const sessions = {}
  const manager = await login(helpers, 'manager', fixtures)
  sessions.manager = manager
  report('Campaign participant filter over two actions')
  assert.equal(await filteredSearch(manager, fixtures), 12)
  sessions.member = await login(helpers, 'member', fixtures)
  const tests = [...cases(fixtures)]
  for (const test of tests) {
    if (!test.rows.length) continue
    const { actor, type, subscriber } = test
    sessions[actor] ??= await login(helpers, actor, fixtures)
    const expected = eligible(fixtures, test)
    report(actor + ' ' + type + (subscriber ? ' subscribers' : ' participants') + ' expected=' + expected.length)
    const result = await search(sessions[actor], test, { s: 'fÍx' })
    assert.equal(result.subscriber, subscriber)
    assert.equal(result.count, expected.length)
    if (subscriber) {
      const outstanding = records.filter(row => test.rows.includes(row.widget) && row.optIn && !row.verified)
      assert.equal(result.pending, outstanding.length)
    }
    assert.deepEqual(result.names.sort(), expected.map(row => row.name).sort())
  }
  report(tests.filter(test => test.rows.length).length + ' authorized routes matched, excluding unconfirmed opt-ins from subscriber lists')
  const extra = Array.from({ length: 41 }, (_, index) => ({
    ...records[0], name: 'Batch' + index, email: 'batch' + index + '@example.test'
  }))
  await job('export-fixtures', { ids, modes: {}, extra })
  const scope = { type: 'campaign', id: ids.campaigns.north }
  const filters = { s: 'BATCH', p: ids.actions.park }
  for (const requested of [false, true]) {
    const names = []
    for (const number of [1, 2, 3]) {
      const result = await search(manager, { ...scope, requested }, filters, number)
      report('Page ' + number + ' returned ' + result.names.length + ' of ' + result.count)
      assert.equal(result.count, 41)
      assert.equal(result.subscriber, requested)
      assert.equal(result.names.length, number === 3 ? 1 : 20)
      names.push(...result.names)
    }
    assert.deepEqual(names.sort(), extra.map(row => row.name).sort())
  }
  assert.equal(await filteredSearch(manager, fixtures), 12)
  await retrySearch(helpers)
}

async function retrySearch({ browser, session, create, publicForm, serve, job, report, submit }) {
  const admin = await session(browser)
  const guest = await session(browser)
  const { petition, embed } = await create(admin, 'search')
  serve(embed)
  const widget = embed.match(/\/api\/js\/widget\/(\d+)/)[1]
  const email = 'retry@example.test'
  const scope = { type: 'action', id: petition }
  async function delivered(expected) {
    // Wait for the runner to finish the worker before reading Mailpit.
    const { queued } = await job('retry-state', { petition, widget })
    const messages = await confirmations(email, expected)
    report('Confirmation delivery: queued=' + queued + ', captured=' + messages.length)
    assert.equal(queued, 0)
    assert.equal(messages.length, expected)
    return messages
  }

  async function observe(surname, counted) {
    const { rows, orphans } = await job('retry-state', { petition, widget, terms: ['test', surname, email] })
    assert.equal(orphans, 0)
    assert.equal(rows.length, 1)
    const [row] = rows
    assert.equal(row.terms, 3)
    assert.equal(row.matched, 3)
    assert.equal(row.status, counted ? 2 : 1)
    const revised = surname === 'revised'
    const name = revised ? 'Test Revised' : 'Test Supporter'
    for (const [term, matches] of [
      ['TÉST', true], [email.toUpperCase(), true], ['SUPPORTER', !revised],
      ['RÉV', revised], ['RÉV ' + email, revised], ['RÉV missing', false]
    ]) {
      const result = await search(admin, scope, { s: term })
      const expected = matches && counted ? [name] : []
      if (result.count !== expected.length || result.pending !== Number(matches && !counted) ||
          result.names.join() !== expected.join()) {
        report('Search mismatch: expected=' + expected.length + ', visible=' + result.names.length +
          ', total=' + result.count + ', pending=' + result.pending)
      }
      assert.deepEqual(result.names, expected)
      assert.equal(result.count, expected.length)
      assert.equal(result.pending, Number(matches && !counted))
    }
    return row.id
  }

  await submit(guest, await publicForm(guest, 0), email, false)
  const original = await observe('supporter', false)
  report('Original terms matched pending totals only')
  console.log('PROCESS_QUEUE')
  const [first] = await delivered(1)
  assert((await retry(guest, await publicForm(guest, 0), email)).isValid)
  const replacement = await observe('revised', false)
  assert.notEqual(replacement, original)
  report('Replacement removed old terms from pending searches')
  console.log('PROCESS_QUEUE')
  const latest = (await delivered(2)).find(message => message.ID !== first.ID)
  const response = await reviewLink(guest, await confirmationLink(latest))
  assert.equal(response.status(), 200)
  assert.equal(await observe('revised', true), replacement)
  report('Confirmed replacement matched current terms only. No orphan terms.')
}
