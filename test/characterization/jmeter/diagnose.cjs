const assert = require('node:assert/strict')
const { confirmations } = require('../signing-helpers.cjs')
const { setTimeout: delay } = require('node:timers/promises')

async function createWidget({ browser, session, create }, name) {
  const admin = await session(browser)
  const { petition, embed } = await create(admin, name)
  await admin.context().close()
  return { petition, widget: embed.match(/\/api\/js\/widget\/(\d+)/)[1] }
}

function effectsFor(job, rows) {
  return job('load-effects', { rows: rows.map(({ widget, email }) => ({ widget, email })) })
}

async function publicCounts(cases) {
  return Promise.all(cases.map(async ({ widget }) => {
    const response = await fetch('http://127.0.0.1/api/js/widget/' + widget,
      { redirect: 'error', signal: AbortSignal.timeout(5000) })
    assert.equal(response.status, 200)
    const match = (await response.text()).match(/"target"\s*:\s*"(\d+)-/)
    assert(match)
    return Number(match[1])
  }))
}

async function checkCounters(cases, expected, report) {
  const deadline = Date.now() + 90000
  let actual = await publicCounts(cases)
  report('Public counters after confirmation ' + actual)
  while (actual.some((n, i) => n !== expected[i]) && Date.now() < deadline) {
    await delay(3000)
    actual = await publicCounts(cases)
  }
  report('Final public counters ' + actual)
  assert.deepEqual(actual, expected)
}

async function diagnose({ job, report }, cases, rows, samples = []) {
  const { events } = await job('load-data')
  const effects = await effectsFor(job, rows)
  for (const [i, row] of rows.entries()) {
    effects[i].delivered = await confirmations(row.email).then(messages => messages.length, () => 'unknown')
  }
  const summary = row => row ? [row.signings,row.pending,row.counted,row.verified,row.queued,row.delivered] : 'unknown'
  const outcome = sample => !sample || sample.missing ? 'unrecorded' : sample.status || 'no HTTP status'
  const failed = events.filter(e => e.status >= 500 || e.fatal || e.exception ||
    samples.some(s => s.label === e.label && s.index === e.sample))
  for (const sample of samples) {
    if (!failed.some(e => e.label === sample.label && e.sample === sample.index)) {
      report(sample.label + ' JMeter ' + outcome(sample) + ', no matching PHP event. ' +
        'Affected input rows/pending/counted/verified/queued/delivered ' + summary(effects[sample.index]))
    }
  }
  for (const e of failed) {
    const sample = samples.find(s => s.label === e.label && s.index === e.sample)
    report(e.label + ' JMeter ' + outcome(sample) + ', PHP status ' + e.status +
      ', fatal ' + e.fatal + ', exception ' + (e.exception || 'none') +
      ', SQL reads/writes/begin/commit/rollback ' + [e.reads,e.writes,e.begin,e.commit,e.rollback])
    if (Number.isInteger(e.sample) && effects[e.sample]) {
      report('Affected input rows/pending/counted/verified/queued/delivered ' + summary(effects[e.sample]))
    }
  }
  report('Fixture rows/pending/counted/verified/queued/delivered ' + effects.map(summary).join(' / '))
  report('Public counters ' + await publicCounts(cases))
  return failed
}

module.exports = { diagnose, checkCounters, effectsFor, createWidget }
