const assert = require('node:assert/strict')
const { cases, ownership, login, actors } = require('./ownership.cjs')

const headers = { 'X-Requested-With': 'XMLHttpRequest' }

async function exportFixtures(helpers, diagnostic = false) {
  const fixtures = await ownership(helpers)
  const modes = { park: 0, lake: 1, forest: 2 }
  const records = []
  for (const [widget, original] of Object.entries(fixtures.widgets)) {
    const base = { ...original, widget, counted: true, verified: true, optIn: true }
    records.push(base)
    function add(label, counted, verified, optIn) {
      const key = widget + label
      records.push({ ...base, counted, verified, optIn, name: 'Fixture' + key, email: key + '@example.test' })
    }
    if (original.action === 'lake') {
      add('pending', false, false, false)
      add('waiting', false, false, true)
      add('confirmed', true, true, false)
    } else {
      add('plain', true, false, false)
      add('waiting', true, false, true)
      if (original.action === 'park') add('confirmed', true, true, false)
    }
  }
  const mode = await helpers.job('export-fixtures', {
    ids: fixtures.ids, modes, extra: records.filter(row => row.name !== fixtures.widgets[row.widget].name)
  })
  assert.equal(mode.split(',').includes('STRICT_TRANS_TABLES'), !diagnostic)
  return { ...fixtures, records }
}

function eligible({ records }, { rows, subscriber }) {
  return records.filter(row => rows.includes(row.widget) && row.counted && (!subscriber || (row.optIn && row.verified)))
}

// These synthetic forms have no multiline fields.
function csvCells(line) {
  const cells = [...(line + ';').matchAll(/(?:"((?:[^"]|"")*)"|([^";]*));/g)]
  assert.equal(cells.map(cell => cell[0]).join(''), line + ';')
  return cells.map(cell => cell[1]?.replaceAll('""', '"') ?? cell[2])
}

function parseCsv(body) {
  assert(body.startsWith('\uFEFF'))
  const lines = body.slice(1).trimEnd().split(/\r?\n/)
  const fields = csvCells(lines.shift())
  assert.equal(new Set(fields).size, fields.length)
  const rows = lines.map(line => {
    const cells = csvCells(line)
    assert.equal(cells.length, fields.length)
    return Object.fromEntries(fields.map((field, i) => [field, cells[i]]))
  })
  return { fields, rows }
}

function checkExport(body, fixtures, subscriber, expected) {
  const { fields, rows: actual } = parseCsv(body)
  assert.equal(fields.includes('email'), subscriber)
  assert.equal(fields.includes('hash'), !subscriber)
  if (!subscriber) assert(!fields.includes('address'))
  assert.deepEqual(actual.map(row => row.fullname).sort(), expected.map(row => row.name).sort())
  for (const row of actual) {
    const fixture = expected.find(record => record.name === row.fullname)
    assert.equal(row.widget_id, String(fixtures.ids.widgets[fixture.widget]))
    assert.equal(row.status, 'counted')
    assert.equal(row.verified, fixture.verified ? 'yes' : 'no')
    assert.equal(row.email, subscriber ? fixture.email : undefined)
    if (!subscriber) assert(row.hash)
    if (subscriber && fixture.bounceError) {
      assert.equal(row.bounce_error, fixture.bounceError)
      assert.equal(row.bounce_related_to, fixture.related)
    }
  }
  if (!subscriber) assert(!body.includes('@example.test'))
  return actual
}

async function download(page, test, { incremental = false, denied = false, beforePrepare, pause, language } = {}) {
  const { type, id, requested } = test
  const params = { s: Number(requested), '_[s]': '' }
  if (language) params['_[l]'] = language
  if (incremental) params.incremental = 1
  const created = await page.request.post('/' + type + '/data/download/' + id, { headers, params })
  const body = await created.text()
  if (denied) {
    assert.equal(created.status(), 403)
    assert.match(body, /Access denied/)
    assert.doesNotMatch(body, /prepare-download|Fixture|@example.test/)
    return
  }
  if (created.status() === 500) {
    assert.doesNotMatch(body, /Fixture|@example.test/)
    return { error: 'creation' }
  }
  assert.equal(created.status(), 200)
  const modal = JSON.stringify(JSON.parse(body))
  const url = modal.match(/\/(?:action|campaign|widget)\/data\/prepare\/\d+/)[0]
  const path = modal.match(/\/(?:action|campaign|widget)\/data\/prepare\/\d+\?page=-1&amp;batch=\d+/)[0].replace('&amp;', '&')
  assert(path.startsWith(url + '?'))
  if (beforePrepare) await beforePrepare(url)
  const prepared = await page.request.post(url, { headers, form: { page: 0 } })
  if (prepared.status() === 500) {
    assert.doesNotMatch(await prepared.text(), /Fixture|@example.test/)
    return { error: 'preparation' }
  }
  assert.equal(prepared.status(), 200)
  assert.equal((await prepared.json()).status, 'ok')
  if (pause) return { url, path }
  const file = await page.request.post(path)
  assert.equal(file.status(), 200)
  assert.match(file.headers()['content-type'], /csv/)
  return { url, path, body: await file.text() }
}

async function fullExports(helpers, diagnostic) {
  const { report, job } = helpers
  const fixtures = await exportFixtures(helpers, diagnostic)
  report('Two campaigns, five widgets, ' + fixtures.records.length + ' signings across three validation settings')
  const pages = {}
  for (const actor of actors) pages[actor] = await login(helpers, actor, fixtures)
  const before = await job('access-state')
  const tests = [...cases(fixtures)]
  for (const test of tests.filter(test => !test.rows.length)) {
    await download(pages[test.actor], test, { denied: true })
  }
  assert.deepEqual(await job('access-state'), before)
  report('All denied creation attempts left stored data unchanged')
  const files = []
  for (const test of tests.filter(test => test.rows.length)) {
    const { actor, type, subscriber } = test
    const label = actor + ' ' + type + (subscriber ? ' subscribers' : ' participants')
    const beforePrepare = url => checkDeniedFiles(job, pages, [{ actor, url }])
    const file = await download(pages[actor], test, { beforePrepare }).catch(error => {
      report('Unexpected response for ' + label)
      throw error
    })
    if (file.error) {
      report(label + ' HTTP 500 during ' + file.error)
      continue
    }
    const expected = eligible(fixtures, test)
    try {
      const rows = checkExport(file.body, fixtures, subscriber, expected)
      if (!subscriber) {
        const emails = new Map(expected.map(row => [row.name, row.email]))
        const pairs = rows.map(row => [emails.get(row.fullname), row.hash])
        assert.equal(await job('verify-export-hashes', { pairs }), true)
      }
    } catch (error) {
      report('Possible disclosure or row mismatch for ' + label + ', expected ' + expected.length)
      throw error
    }
    files.push({ ...file, actor })
    report(label + ' matched ' + expected.length + ' rows')
  }
  assert.equal(files.length, tests.filter(test => test.rows.length).length)
  await checkDeniedFiles(job, pages, files)
  report(files.length + ' files rejected processing and retrieval by all other accounts')
}

async function checkDeniedFiles(job, pages, files) {
  const prepared = await job('access-state')
  for (const { actor, url, path } of files) {
    for (const other of actors.filter(other => other !== actor)) {
      await checkDeniedFile(pages[other], { url, path })
    }
  }
  assert.deepEqual(await job('access-state'), prepared)
}

async function checkDeniedFile(page, { url, path }) {
  for (const target of [url, path].filter(Boolean)) {
    const denied = await page.request.post(target, { headers })
    assert.equal(denied.status(), 403)
    assert.deepEqual(await denied.json(), { status: 'fail' })
  }
}

module.exports = { checkDeniedFile, checkDeniedFiles, exportFixtures, eligible, download, checkExport, fullExports, parseCsv }
