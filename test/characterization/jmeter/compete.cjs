const assert = require('node:assert/strict')
const { login, cases } = require('../ownership.cjs')
const { exportFixtures, eligible, download, checkExport } = require('../export-helpers.cjs')
const { filteredSearch } = require('../search-helpers.cjs')
const { percentiles } = require('./results.cjs')

module.exports = async context => {
  const fixtures = await exportFixtures(context)
  const manager = await login(context, 'manager', fixtures)
  const owner = await login(context, 'first', fixtures)
  const scope = [...cases(fixtures)].find(c => c.actor === 'first' && c.key === 'pine' && c.subscriber)
  const expected = eligible(fixtures, scope)
  assert.equal(expected.length, 1)

  return async (phase, operation) => {
    let active = true
    async function repeat(label, check) {
      const times = []
      while (active) {
        const start = Date.now()
        try {
          await check()
        } catch (error) {
          context.report(phase + ' ' + label + ' failed after ' + times.length + ' matching results')
          throw error
        }
        times.push(Date.now() - start)
      }
      context.report(phase + ' ' + label + ' matched ' + times.length + ' times, ms p50/95/99 ' + percentiles(times))
    }
    const tasks = await Promise.allSettled([
      operation().finally(() => { active = false }),
      repeat('search', async () => assert.equal(await filteredSearch(manager, fixtures), 12)),
      repeat('export', async () => {
        const file = await download(owner, scope)
        assert(!file.error)
        checkExport(file.body, fixtures, true, expected)
      })
    ])
    // Let the generator finish before inspecting durable effects of a failed run.
    for (const task of tasks) if (task.status === 'rejected') throw task.reason
    return tasks[0].value
  }
}
