const assert = require('node:assert/strict')
const { submit, confirm } = require('./workflow.cjs')
const { diagnose, checkCounters, effectsFor, createWidget } = require('./diagnose.cjs')
const { confirmations } = require('../signing-helpers.cjs')

async function prime(widget) {
  const local = async path => {
    const response = await fetch('http://127.0.0.1' + path, { redirect: 'error', signal: AbortSignal.timeout(10000) })
    assert.equal(response.status, 200)
    return response.text()
  }
  const script = await local('/api/js/widget/' + widget)
  const path = script.replaceAll('\\/', '/').match(/"url"\s*:\s*"http:\/\/127\.0\.0\.1(\/sign\/\d+\/[0-9a-f]+)"/)[1]
  assert.match(await local(path), /petition_signing\[email\]/)
}

module.exports = async (context, warm, mixed = false) => {
  const { job, report } = context
  const cases = []
  for (const profile of ['minimal', 'typical', 'extended', 'email', 'list', 'pledge']) {
    report('Setting up ' + profile)
    const { petition, widget } = await createWidget(context, profile)
    const fields = await job('load-form', { profile, petition })
    cases.push({ petition, widget, fields })
  }
  const rows = Array.from({ length: 18 }, (_, i) => ({
    ...cases[i % cases.length], email: 'load' + i + '@example.test'
  }))
  const duplicate = { ...cases[1], email: 'existing@example.test' }
  async function trace(phase, inputs, operation) {
    try {
      return await operation()
    } catch (error) {
      report('Failed ' + phase + '. Reading durable effects before cleanup.')
      if (phase === 'submission') report('Confirmation batch skipped, planned ' + rows.length)
      await diagnose(context, cases, inputs, error.samples).catch(() => report('Incomplete diagnostic snapshot'))
      throw error
    }
  }
  await trace('setup control', [duplicate], async () => {
    await submit([duplicate], 1, report)
    console.log('PROCESS_QUEUE')
    await confirm([duplicate], 1, report)
  })
  const compete = await require('./compete.cjs')(context)
  const counts = async () => {
    const totals = await job('load-counts', { cases })
    report('Per widget pending, counted, verified ' + totals.join(' / '))
    return totals
  }
  const observe = async (pending, completed) => {
    const totals = await counts()
    totals.forEach((counts,i) => {
      const expected = completed + (i === 1 ? 1 : 0)
      assert.deepEqual(counts, [pending, expected, expected])
    })
  }
  await observe(0,0)
  for (const item of cases) await prime(item.widget)
  assert.equal((await job('load-data', { reset: true })).files, 0)
  if (warm) {
    for (let pass = 0; pass < 2; pass++) for (const item of cases) await prime(item.widget)
  }
  const initial = await job('load-data')
  const { files, events } = initial
  const hits = events.reduce((n,e) => n + e.G, 0)
  report('Starting cache files and warm-up hits ' + [files,hits])
  assert.equal(files > 0 && hits > 0, warm)
  const { snapshot, results, reportStorage, percentiles } = require('./results.cjs')
  const before = snapshot()
  const inputs = [...rows,{ ...duplicate, duplicate: true }]
  const run = (phase, operation) => mixed ? compete(phase, operation) : operation()
  const sent = await trace('submission', inputs, async () => {
    const samples = await run('submit', () => submit(inputs, 2, report))
    await observe(3,0)
    const queued = await effectsFor(job, inputs)
    report('Linked queue entries before delivery including control ' + queued.map(row => row.queued))
    for (const effect of queued.slice(0,-1)) {
      assert.deepEqual(effect, { signings: 1, pending: 1, counted: 0, verified: 0, queued: 1 })
    }
    assert.deepEqual(queued.at(-1), { signings: 1, pending: 0, counted: 1, verified: 1, queued: 0 })
    return samples
  })
  console.log('PROCESS_QUEUE')
  const confirmed = await trace('confirmation', inputs, () => run('confirm', () => confirm(rows, 2, report)))
  const after = snapshot()
  await trace('final counts', inputs, async () => {
    await observe(0,3)
    assert.equal((await confirmations(duplicate.email)).length, 1)
  })
  const final = await job('load-data')
  const delta = require('./statement-window.cjs')(initial.summary, final.summary)
  report('MySQL interval statements and server ms ' + (delta ? [delta.calls, delta.ms] : 'unavailable'))
  const cost = key => (final.resources[key] || 0) - (initial.resources[key] || 0)
  report('PHP container CPU ms, peak KiB, eth0 bytes, loopback bytes ' +
    [Math.round(cost('cpu')/1000), final.resources.peak/1024, cost('eth0'), cost('lo')])
  report('Included receiver CPU ms ' + Math.round(cost('receiver')/1000))
  for (const [label, totals] of Object.entries(final.clients)) {
    const values = ['mysql.calls','mysql.time','tagging.calls','tagging.time'].map(key =>
      Number(((totals[key] || 0) - (initial.clients[label]?.[key] || 0)).toFixed(2)))
    report(label + ' PDO calls/ms and tag cache calls/ms ' + values)
  }
  const measured = final.events
  reportStorage(initial, final, report)
  const previews = measured.filter(e => e.label === 'preview')
  assert.equal(previews.length, rows.length)
  report('Preview PHP ms p50/95/99 ' + percentiles(previews.map(e => Math.round((e.end - e.start)*1000))))
  results(sent, confirmed, measured, before, after, report)
  const effects = await effectsFor(job, inputs)
  report('Linked queue entries after confirmation ' + effects.map(row => row.queued))
  for (const { queued, ...state } of effects) {
    assert.deepEqual(state, { signings: 1, pending: 0, counted: 1, verified: 1 })
  }
  await checkCounters(cases, [3,4,3,3,3,3], report)
  report('Last confirmation response to observed convergence ms ' +
    (Date.now() - Math.max(...confirmed.map(s => s.start + s.elapsed))))
  if (require('node:fs').existsSync('/exchange/spx-key')) {
    const url = 'http://127.0.0.1/api/js/widget/' + cases[0].widget
    for (const suffix of ['', '?SPX_UI_URI=/data/reports']) {
      const response = await fetch(url + suffix, { headers: { Cookie: 'SPX_ENABLED=1' }, redirect: 'error' })
      assert.equal(response.status, 200)
      assert.match(await response.text(), /"target"\s*:/)
    }
    report('Keyless requests received the widget only')
  }
  if (mixed) {
    const searches = measured.filter(e => e.label === 'search')
    const exports = measured.filter(e => e.label === 'export')
    for (const phase of ['submit', 'confirm']) {
      const overlap = measured.filter(e => e.label === phase && searches.some(s => exports.some(x =>
        Math.max(e.start, s.start, x.start) < Math.min(e.end, s.end, x.end))))
      report(phase + ' requests overlapping both search and export ' + overlap.length)
      assert(overlap.length)
    }
  }
}
