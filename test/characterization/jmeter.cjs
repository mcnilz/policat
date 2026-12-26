const assert = require('node:assert/strict')

module.exports = async ({ browser, session, create, job, report }) => {
  report('Setup: one English petition, required verification.')
  const admin = await session(browser)
  const { petition, embed } = await create(admin, 'jmeter')
  await admin.context().close()
  const widget = embed.match(/\/api\/js\/widget\/(\d+)/)[1]
  const observe = async expected => {
    const { counts } = await job('counts', { petition, widget })
    report('Observed pending, counted, verified: ' + counts.join(', '))
    assert.deepEqual(counts, expected)
  }
  await observe([0, 0, 0])
  for (const controller of ['frontend', 'widget']) {
    const response = await fetch('http://127.0.0.1/' + controller + '_stress.php', { redirect: 'error' })
    assert.equal(response.status, 404)
  }
  report('Both stress controllers returned 404. Expect one pending signing without a stress code.')
  const { submit, confirm } = require('./jmeter/workflow.cjs')
  const rows = [{ widget, email: 'participant@example.test' }]
  await submit(rows, 1, report)
  await observe([1, 0, 0])
  report('Supporter: follow the Mailpit message. Expect one counted, verified signing.')
  console.log('PROCESS_QUEUE')
  await confirm(rows, 1, report)
  await observe([0, 1, 1])
}
