const assert = require('node:assert/strict')
const { cases, login } = require('./ownership.cjs')
const { exportFixtures, eligible, download, checkExport } = require('./export-helpers.cjs')

async function checkHistory(page, test, available, counts) {
  const response = await page.goto(test.path + '?_[s]=')
  assert.equal(response.status(), 200)
  const html = await response.text()
  const offered = html.includes('No new downloads.') ? 0 : Number(html.match(/(\d+) new entries ready for download\./)[1])
  if (available !== null) assert.equal(offered, available)
  assert.equal(html.includes('incremental=1'), offered > 0)
  const history = page.locator('h4:has-text("History of incremental downloads") + table tbody td:nth-child(2)')
  assert.deepEqual((await history.allTextContents()).map(Number).sort(), [...counts].sort())
  return offered
}

module.exports = async function increments(helpers, diagnostic = false) {
  const { job, report } = helpers
  const fixtures = await exportFixtures(helpers, diagnostic)
  const page = await login(helpers, 'manager', fixtures)
  const tests = [...cases(fixtures)].filter(t => t.actor === 'manager' && t.key === 'park')
  const target = fixtures.widgets.fern
  const { id, code } = await job('referral', { email: target.email })
  const histories = []
  for (const test of tests) {
    const label = test.subscriber ? 'Subscribers' : 'Participants'
    const expected = eligible(fixtures, test)
    report(label + ' initial availability')
    await checkHistory(page, test, test.subscriber ? 1 : 12, [])
    const file = await download(page, test, { incremental: true })
    if (file.error) report(label + ' HTTP 500 during ' + file.error)
    assert.equal(file.error, undefined)
    report(label + ' initial file')
    const rows = checkExport(file.body, fixtures, test.subscriber, expected)
    assert(rows.every(row => !Object.hasOwn(row, 'thank you page shown')))
    const counts = [rows.length]
    await checkHistory(page, test, 0, counts)
    report(label + ' matched ' + rows.length + ' rows, second increment empty')
    histories.push({ test, label, rows, counts, file })
  }

  const [expiring, unaffected] = histories.map(entry => entry.file)
  const idFrom = file => Number(file.url.split('/').pop())
  const expire = (seconds, run = false) => job('expire-download', { id: idFrom(expiring), seconds, run })
  assert.deepEqual(await expire(86399, true), { available: true, exists: true })
  assert.equal(await (await page.request.post(expiring.path)).text(), expiring.body)
  assert.deepEqual(await expire(86400), { available: false, exists: true })
  assert.equal((await page.request.post(expiring.path)).status(), 403)
  assert.deepEqual(await expire(86400, true), { available: false, exists: false })
  assert.deepEqual(await expire(86401, true), { available: false, exists: false })
  assert.equal(await (await page.request.post(unaffected.path)).text(), unaffected.body)
  report('Expiration denied before cleanup and unaffected increment retained')
  // Reverse the order to check for interference in both directions.
  const extra = ['fern', 'pine'].map(widget => ({
    ...fixtures.widgets[widget], widget, name: 'Late' + widget, email: 'late' + widget + '@example.test',
    counted: true, verified: true, optIn: true, bounceError: "Temporary failure", related: "newsletter"
  }))
  await job('export-fixtures', { ids: fixtures.ids, modes: {}, extra })
  fixtures.records.push(...extra)
  const waiting = fixtures.records.find(row => row.email === 'fernwaiting@example.test')
  const candidates = async confirm => job('newsletter-candidates', { id: fixtures.ids.actions.park, confirm })
  for (const [action, expected] of [['lake', 'Fixturereed'], ['forest', 'Fixtureoak']]) {
    assert.deepEqual(await job('newsletter-candidates', { id: fixtures.ids.actions[action], confirm: false }), [expected])
  }
  assert.deepEqual(await candidates(false), ['Fixturefern', 'Latefern'])
  assert.deepEqual(await candidates(true), ['Fixturefern', 'Fixturefernwaiting', 'Latefern'])
  waiting.verified = true
  for (const { test, label, rows, counts } of histories.reverse()) {
    const expected = eligible({ records: test.subscriber ? [...extra, waiting] : extra }, test)
    report(label + ' checking new rows')
    await checkHistory(page, test, 2, counts)
    const file = await download(page, test, { incremental: true })
    if (file.error) report(label + ' HTTP 500 during ' + file.error)
    assert.equal(file.error, undefined)
    const added = checkExport(file.body, fixtures, test.subscriber, expected)
    counts.push(added.length)
    const full = await download(page, test)
    const all = checkExport(full.body, fixtures, test.subscriber, eligible(fixtures, test))
    // checkExport validates each row against its fixture. Reconcile the identities across files.
    const identities = records => records.map(row => row.fullname).sort()
    const combined = identities(rows.concat(added))
    assert.equal(new Set(combined).size, combined.length)
    assert.deepEqual(combined, identities(all))
    await checkHistory(page, test, 0, counts)
    report(label + ' disjoint increments matched all ' + all.length + ' full rows')
  }

  report('Checking referral display after completed mail export')
  const before = await job('referral', { id })
  assert.equal(before.target, 'done')
  assert.equal(before.shown, false)
  const response = await page.request.post('/ref_shown', { form: { id, code } })
  assert.deepEqual(await response.json(), { status: 'ok' })
  assert.deepEqual(await job('referral', { id }), { ...before, shown: true, target: 'pending' })
  for (const { test, label, counts } of histories) {
    const offered = await checkHistory(page, test, 0, counts)
    report(label + ' available after referral update=' + offered)
    const full = await download(page, test)
    checkExport(full.body, fixtures, test.subscriber, eligible(fixtures, test))
  }
  const test = tests.find(item => item.subscriber)
  const concurrent = ['Keep', 'Revoke'].map(label => ({
    ...fixtures.widgets.fern, widget: 'fern', name: 'Concurrent' + label,
    email: label.toLowerCase() + '@example.test', counted: true, verified: true, optIn: true
  }))
  await job('export-fixtures', { ids: fixtures.ids, modes: {}, extra: concurrent })
  const beforePrepare = async () => {
    await job('export-fixtures', { ids: fixtures.ids, modes: {}, extra: [], revoke: true })
  }
  const file = await download(page, test, { incremental: true, beforePrepare })
  checkExport(file.body, fixtures, true, [concurrent[0]])
  const parallel = await Promise.all([download(page, test), download(page, test)])
  for (const result of parallel) {
    checkExport(result.body, fixtures, true, [...eligible(fixtures, test), concurrent[0]])
  }
  const fresh = { ...concurrent[0], name: 'NewEligible', email: 'fresh@example.test' }
  await job('export-fixtures', { ids: fixtures.ids, modes: {}, extra: [fresh], withdraw: true })
  for (const revoked of [file, ...parallel]) {
    assert.equal((await page.request.post(revoked.path)).status(), 403)
  }
  assert.equal(await (await page.request.post(unaffected.path)).text(), unaffected.body)
  const next = await download(page, test, { incremental: true })
  checkExport(next.body, fixtures, true, [fresh])
  await checkHistory(page, test, 0, [...histories.find(entry => entry.test.subscriber).counts, 2, 1])
  report('Revoked choice absent from delayed increment and both simultaneous full preparations')
}
