const assert = require('node:assert/strict')
const { submit, confirm } = require('./jmeter/workflow.cjs')

module.exports = async ({ browser, session, create, job, report }) => {
  const admin = await session(browser)
  const { petition, embed } = await create(admin, 'jmeter')
  await admin.context().close()
  const widget = embed.match(/\/api\/js\/widget\/(\d+)/)[1]
  const rows = ['first', 'second', 'third'].map(name => ({ widget, email: name + '@example.test' }))
  await submit(rows, 1, report)
  console.log('PROCESS_QUEUE')
  await job('interrupt-confirmation', { enabled: true })
  const messages = []
  await assert.rejects(confirm(rows, 2, message => {
    messages.push(message)
    report(message)
  }))
  await job('interrupt-confirmation', { enabled: false })
  assert.equal(messages.filter(m => m.includes('confirm HTTP 500')).length, 2)
  assert(messages.includes('confirm planned, attempted, failed, skipped 3,2,2,1'))
  const { diagnose, checkCounters } = require('./jmeter/diagnose.cjs')
  const cases = [{ petition, widget }]
  const failed = await diagnose({ job, report }, cases, rows)
  assert.equal(failed.filter(e => e.status === 500 && e.rollback > 0 && e.exception).length, 2)
  assert.deepEqual(failed.map(e => e.sample).sort(), [0,1])
  assert.deepEqual(await job('load-effects', { rows }), Array(3).fill([1,1,0,0,0]))
  assert.deepEqual((await job('counts', cases[0])).counts, [3,0,0])
  await confirm(rows, 2, report)
  assert.deepEqual((await job('counts', cases[0])).counts, [0,3,3])
  await checkCounters(cases, [3], report)
}
