const assert = require('node:assert/strict')
const { mail } = require('./signing-helpers.cjs')

module.exports = async ({ job, report }) => {
  const run = async mode => {
    const rows = await job('mail-recovery', { mode })
    report(mode + ' outcomes ' + rows.map(row => row[1]).join(','))
    return rows.map(([attempt, outcome, delay]) => [Number(attempt), outcome, delay === null ? null : Number(delay)])
  }
  const count = async () => (await mail('search?query=to:queue%40example.test')).count
  const ready = [[0, 'ready', 0]]
  assert.deepEqual(await run('before'), ready)
  assert.equal(await count(), 0)
  assert.deepEqual(await run('overlap'), [])
  assert.equal(await count(), 1)
  assert.deepEqual(await run('uncertain'), [[1, 'uncertain', null]])
  assert.equal(await count(), 2)
  assert.deepEqual(await run('control'), [[1, 'uncertain', null]])
  assert.equal(await count(), 3)
  report('Interrupted startup recovered, overlapping workers delivered once, uncertain acceptance stayed isolated')
  assert.deepEqual(await run('permanent'), [[1, 'uncertain', null], [1, 'permanent', null]])
  for (const [index, delay] of [60, 300, 900, 3600, 14400].entries()) {
    const rows = await run(index ? 'retry' : 'temporary')
    assert.deepEqual(rows[2].slice(0, 2), [index + 1, 'temporary'])
    assert(Math.abs(rows[2][2] - delay) <= 2)
    const early = await run('poll')
    assert.deepEqual(early[2].slice(0, 2), rows[2].slice(0, 2))
  }
  assert.deepEqual((await run('retry'))[2], [6, 'exhausted', null])
  const final = await run('poll')
  assert.equal(final.length, 3)
  assert.equal(await count(), 3)
  assert.deepEqual((await run('refusal'))[3].slice(0, 2), [1, 'temporary'])
  assert.deepEqual(await run('recover'), final)
  assert.equal(await count(), 4)
  assert.equal(await job('mail-recovery', { mode: 'status' }), true)
  await require('./ownership.cjs').ownership({ job })
  const withdrawn = [...final, [1, 'uncertain', null]]
  assert.deepEqual(await run('withdraw'), withdrawn)
  assert.deepEqual(await run('recover'), withdrawn)
  assert.deepEqual(await run('cancel'), withdrawn)
  assert.equal(await count(), 4)
  report('Late SMTP refusal after deletion did not schedule or deliver another attempt')
  report('Permanent failure, backoff, exhaustion, early polling and successful recovery verified')
}
