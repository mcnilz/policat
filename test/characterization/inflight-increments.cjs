const assert = require('node:assert/strict')
const { cases, login } = require('./ownership.cjs')
const { exportFixtures, eligible, download, checkExport } = require('./export-helpers.cjs')

module.exports = async helpers => {
  const fixtures = await exportFixtures(helpers)
  const { ids, records } = fixtures
  const page = await login(helpers, 'manager', fixtures)
  const scopes = [...cases(fixtures)].filter(t => t.actor === 'manager' && t.key === 'park')
  const people = scopes.find(t => !t.subscriber)
  const subscribers = scopes.find(t => t.subscriber)
  const waiting = records.find(row => row.email === 'fernwaiting@example.test')
  const late = { ...waiting, name: 'NewArrival', email: 'arrival@example.test', verified: true }
  const increment = (scope, beforePrepare) => download(page, scope, { incremental: true, beforePrepare })
  const initialPeople = eligible(fixtures, people)
  const initialSubscribers = eligible(fixtures, subscribers)
  const firstPeople = await increment(people, async () => {
    const firstSubscribers = await increment(subscribers, async () => {
      // Both batches are marked, neither has prepared its first page.
      await helpers.job('export-fixtures', { ids, modes: {}, extra: [late] })
      await helpers.job('newsletter-candidates', { id: people.id, confirm: true })
      waiting.verified = true
    })
    checkExport(firstSubscribers.body, fixtures, true, initialSubscribers)
  })
  checkExport(firstPeople.body, fixtures, false, initialPeople)
  for (const scope of [people, subscribers]) {
    const next = await increment(scope)
    const expected = scope.subscriber ? [waiting, late] : [late]
    checkExport(next.body, fixtures, scope.subscriber, expected)
    await page.goto(scope.path + '?_[s]=')
    assert((await page.content()).includes('No new downloads.'))
  }
  helpers.report('Both open increments excluded the new signing and deferred the newly verified choice exactly once')
}
