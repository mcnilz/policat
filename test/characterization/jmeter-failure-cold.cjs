const assert = require('node:assert/strict')
const { submit, confirm } = require('./jmeter/workflow.cjs')

module.exports = async context => {
  const { job, report } = context
  const { diagnose, checkCounters, createWidget } = require('./jmeter/diagnose.cjs')
  const { petition, widget } = await createWidget(context, 'jmeter')
  const rows = ['first', 'second', 'third'].map(name => ({ widget, email: name + '@example.test' }))
  await submit(rows, 1, report)
  console.log('PROCESS_QUEUE')
  await job('interrupt-confirmation', { enabled: true })
  const messages = []
  let samples
  await assert.rejects(confirm(rows, 2, message => {
    messages.push(message)
    report(message)
  }), error => {
    samples = error.samples
    return samples?.length === 2
  })
  await job('interrupt-confirmation', { enabled: false })
  assert.equal(messages.filter(m => m.includes('confirm HTTP 500')).length, 2)
  assert(messages.includes('confirm planned, attempted, failed, skipped 3,2,2,1'))
  const cases = [{ petition, widget }]
  const failed = await diagnose({ job, report }, cases, rows, samples)
  assert.equal(failed.filter(e => e.status === 500 && e.rollback > 0 && e.exception === 'database').length, 2)
  assert.deepEqual(failed.map(e => e.sample).sort(), [0,1])
  assert.deepEqual(await job('load-effects', { rows }),
    Array(3).fill({ signings: 1, pending: 1, counted: 0, verified: 0, queued: 0 }))
  assert.deepEqual((await job('counts', cases[0])).counts, [3,0,0])
  await confirm(rows, 2, report)
  assert.deepEqual((await job('counts', cases[0])).counts, [0,3,3])
  await checkCounters(cases, [3], report)
}
