const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
const { cases, login } = require('./ownership.cjs')
const { exportFixtures, eligible, download, checkExport } = require('./export-helpers.cjs')

async function checkHistory(page, test, available, counts) {
  const response = await page.goto(test.path + '?_[s]=')
  assert.equal(response.status(), 200)
  const html = await response.text()
  assert(html.includes(available ? available + ' new entries ready for download.' : 'No new downloads.'))
  assert.equal(html.includes('incremental=1'), available > 0)
  const history = page.locator('h4:has-text("History of incremental downloads") + table tbody td:nth-child(2)')
  assert.deepEqual((await history.allTextContents()).map(Number).sort(), [...counts].sort())
}

module.exports = async function increments(helpers, diagnostic = false) {
  const { job, report } = helpers
  const fixtures = await exportFixtures(helpers, diagnostic)
  const page = await login(helpers, 'manager', fixtures)
  const tests = [...cases(fixtures)].filter(t => t.actor === 'manager' && t.key === 'park')
  const code = randomUUID()
  const target = fixtures.widgets.fern
  const id = await job('referral', { code, email: target.email, action: fixtures.ids.actions.park })
  const histories = []
  for (const test of tests) {
    const label = test.subscriber ? 'Subscribers' : 'Participants'
    const expected = eligible(fixtures, test)
    report(label + ' initial availability')
    await checkHistory(page, test, expected.length, [])
    const file = await download(page, test, { incremental: true })
    if (!diagnostic && !test.subscriber) {
      assert.equal(file.error, 'creation')
      report('Strict participant creation HTTP 500')
      await checkHistory(page, test, expected.length, [])
      continue
    }
    report(label + ' initial file')
    const rows = checkExport(file.body, fixtures, test.subscriber, expected)
    assert(rows.every(row => row['"thank you page shown"'] === 'no'))
    const counts = [rows.length]
    await checkHistory(page, test, 0, counts)
    report(label + ' matched ' + rows.length + ' rows, second increment empty')
    histories.push({ test, label, rows, counts })
  }

  // Reverse the order to check for interference in both directions.
  const extra = ['fern', 'pine'].map(widget => ({
    ...fixtures.widgets[widget], widget, name: 'Late' + widget, email: 'late' + widget + '@example.test',
    counted: true, verified: true, optIn: true
  }))
  await job('export-fixtures', { ids: fixtures.ids, modes: {}, extra })
  fixtures.records.push(...extra)
  for (const { test, label, rows, counts } of histories.reverse()) {
    const expected = eligible({ records: extra }, test)
    report(label + ' checking new rows')
    await checkHistory(page, test, expected.length, counts)
    const file = await download(page, test, { incremental: true })
    const added = checkExport(file.body, fixtures, test.subscriber, expected)
    counts.push(added.length)
    const full = await download(page, test)
    const all = checkExport(full.body, fixtures, test.subscriber, eligible(fixtures, test))
    const names = records => records.map(row => row.fullname).sort()
    const combined = names(rows.concat(added))
    assert.equal(new Set(combined).size, combined.length)
    assert.deepEqual(combined, names(all))
    await checkHistory(page, test, 0, counts)
    report(label + ' disjoint increments matched all ' + all.length + ' full rows')
  }

  report('Checking referral display after completed mail export')
  const before = await job('referral', { id })
  assert.equal(before.target, 'done')
  const response = await page.request.post('/ref_shown', { form: { id, code } })
  assert.deepEqual(await response.json(), { status: 'ok' })
  assert.deepEqual(await job('referral', { id }), { ...before, target: 'pending' })
  for (const { test, label, counts } of histories) {
    await checkHistory(page, test, 0, counts)
    const full = await download(page, test)
    const rows = checkExport(full.body, fixtures, test.subscriber, eligible(fixtures, test))
    for (const row of rows) {
      assert.equal(row['"thank you page shown"'], row.fullname === target.name ? 'yes' : 'no')
    }
    report(label + ' changed in full CSV only, no new increment')
  }
}
