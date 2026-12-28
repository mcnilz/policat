const assert = require('node:assert/strict')
const { submit, confirm } = require('./jmeter/workflow.cjs')
const { diagnose, effectsFor, checkCounters, createWidget } = require('./jmeter/diagnose.cjs')
const { confirmations, confirmationLink, reviewLink } = require('./signing-helpers.cjs')

module.exports = async context => {
  const { browser, session, job, report } = context
  for (const storage of ['previous','current']) {
    const { petition, widget } = await createWidget(context, storage)
    const rows = Array.from({ length: 8 }, (_, i) => ({ widget, email: storage + i + '@example.test' }))
    const cases = [{ petition, widget }]
    for (const phase of ['submit','confirm']) {
      report('Cache contention ' + storage + ' ' + phase)
      const resetCacheAndEnableProbe = () => job('load-data', { reset: true, probe: storage })
      let failure
      try {
        if (phase === 'submit') {
          await resetCacheAndEnableProbe()
          await submit(rows, 4, report)
        } else {
          await confirm(rows, 4, report, resetCacheAndEnableProbe)
        }
      } catch (error) {
        failure = error
      }
      if (failure) {
        const failed = await diagnose(context, cases, rows, failure.samples)
        assert.equal(storage, 'previous')
        assert(failure.samples?.length && failed.length === failure.samples.length)
        assert(failed.every(e => e.status === 500 && e.vanished && e.exception === 'cache'))
      } else {
        const { events } = await job('load-data')
        const vanished = events.filter(e => e.vanished)
        report('Disappeared locks ' + vanished.map(e => e.label).join(','))
        assert(vanished.length, 'No overlapping reads observed')
        assert.equal(storage, 'current')
      }
      if (phase === 'submit') {
        const effects = await effectsFor(job, rows)
        const missing = rows.filter((_, i) => !effects[i].signings)
        if (missing.length) await submit(missing, 1, report)
        assert.deepEqual(await effectsFor(job, rows),
          Array(8).fill({ signings: 1, pending: 1, counted: 0, verified: 0, queued: 1 }))
        console.log('PROCESS_QUEUE')
      } else if (failure) {
        const visitor = await session(browser)
        for (const { email } of rows) {
          const [message] = await confirmations(email, 1)
          const response = await reviewLink(visitor, await confirmationLink(message))
          assert.equal(response.status(), 200)
        }
        await visitor.context().close()
        report('Revisited all confirmation links after interrupted batch')
      }
    }
    assert.deepEqual(await effectsFor(job, rows),
      Array(8).fill({ signings: 1, pending: 0, counted: 1, verified: 1, queued: 0 }))
    for (const { email } of rows) assert.equal((await confirmations(email)).length, 1)
    await checkCounters(cases, [8], report)
  }
}
