const assert = require('node:assert/strict')
const { actors, ownership, login, cases } = require('./ownership.cjs')
const { download, checkDeniedFile, checkDeniedFiles, checkExport } = require('./export-helpers.cjs')

const headers = { 'X-Requested-With': 'XMLHttpRequest' }

function checkRows(body, widgets, expected, subscriber = false) {
  for (const [label, { name, email }] of Object.entries(widgets)) {
    assert.equal(body.includes(name), expected.includes(label))
    assert.equal(body.includes(email), subscriber && expected.includes(label))
  }
}

async function probe(page, test, widgets) {
  const { type, id, requested, path, rows } = test
  // Read denied dashboard HTML without requesting its unconfigured portal logo.
  const result = rows.length ? await page.goto(path + '?_[s]=') : await page.request.get(path)
  assert.equal(result.status(), rows.length ? 200 : 403)
  const html = await result.text()
  checkRows(html, widgets, rows)
  if (rows.length) {
    if (test.actor === 'member') assert.equal(await page.locator('a[href*="/data_email/"]').count(), 0)
    assert.equal(await page.locator('#data tr[id]').count(), rows.length)
    assert.equal(await page.locator('input[name=s]').inputValue(), String(Number(test.subscriber)))
  } else {
    assert.match(html, /Access denied/)
    assert.doesNotMatch(html, /signing_row_|name="_\[s\]"|\/data\/download\/|\/data\/prepare\//)
  }
  const target = Object.values(widgets).find(widget =>
    widget[type] === test.key || widget === widgets[test.key])
  const term = target.name
  const params = { s: Number(requested), '_[s]': term }
  const pager = '/' + type + '/data/' + id + '/1'
  const response = await page.request.get(pager, { headers, params })
  assert.equal(response.status(), rows.length ? 200 : 403)
  const body = await response.text()
  checkRows(body, widgets, rows.slice(0, 1))
  if (!rows.length) {
    assert.match(body, /Access denied/)
    await download(page, test, { denied: true })
    if (type === 'action') await download(page, test, { denied: true, incremental: true })
    return
  }

  await page.locator('input[placeholder="Search"]').fill(term)
  await Promise.all([
    page.waitForResponse(r => new URL(r.url()).pathname === pager),
    page.getByRole('button', { name: 'Filter', exact: true }).click()
  ])
  await page.waitForFunction(() => document.querySelectorAll('#data tr[id]').length === 1)
  checkRows(await page.locator('#data').innerHTML(), widgets, rows.slice(0, 1))
}

module.exports = async helpers => {
  const { report, job } = helpers
  report('Six independent regular accounts, two campaigns, three actions, five verified opt-ins')
  const fixtures = await ownership(helpers)
  const sessions = {}
  for (const actor of actors) sessions[actor] = await login(helpers, actor, fixtures)
  const before = await job('access-state')
  const tests = [...cases(fixtures)]
  for (const test of tests) {
    try {
      await probe(sessions[test.actor], test, fixtures.widgets)
    } catch (error) {
      report('Access mismatch for ' + test.actor + ' on ' + test.type + (test.requested ? ' subscribers' : ' participants'))
      throw error
    }
  }
  assert.deepEqual(await job('access-state'), before)
  report('All 84 list and search cases matched the access matrix. Denied exports left stored data unchanged.')
  const files = []
  for (const test of tests) {
    if (!test.rows.length) continue
    const page = sessions[test.actor]
    await page.goto(test.path + '?_[s]=')
    try {
      files.push(await checkDownload(page, test, fixtures, report))
    } catch (error) {
      report('Browser download mismatch for ' + test.actor + ' on ' + test.type +
        (test.requested ? ' subscribers' : ' participants'))
      throw error
    }
  }
  await checkDeniedFiles(job, sessions, files)
  const park = tests.find(test => test.actor === 'manager' && test.key === 'park' && !test.requested)
  const increment = await download(sessions.manager, park, { incremental: true })
  const history = '/action/data/download/' + park.id + '/' + increment.url.split('/').pop()
  for (const actor of ['manager', 'member']) {
    await sessions[actor].goto(park.path)
    assert.equal(await sessions[actor].locator('a[href="' + history + '"]').count(), Number(actor === 'manager'))
  }
  assert.equal((await sessions.member.request.post(history, { headers })).status(), 403)
  await job('transfer-ownership', fixtures.ids)
  const transferred = await job('access-state')
  for (const { actor, subscriber, url, path } of files) {
    if (actor !== 'first' && !(actor === 'manager' && subscriber)) continue
    await checkDeniedFile(sessions[actor], { url, path })
  }
  assert.deepEqual(await job('access-state'), transferred)
  await job('transfer-ownership', { ...fixtures.ids, removeAction: true })
  await checkDeniedFile(sessions.manager, increment)
  report(files.length + ' files matched their scope and denied processing and retrieval by all other accounts')
}

async function checkDownload(page, test, fixtures, report) {
  const { actor, type, rows, subscriber } = test
  const created = page.waitForResponse(r => r.url().includes('/data/download/'))
  const preparation = page.waitForResponse(r => r.url().includes('/data/prepare/')).catch(() => null)
  await page.locator('#data').getByText('Download', { exact: true }).first().click()
  const response = await created
  if (response.status() !== 200) report(type + ' export creation returned HTTP ' + response.status())
  assert.equal(response.status(), 200)
  const prepare = page.locator('#prepare-download .download-prepare')
  const url = await prepare.getAttribute('href')
  assert.match(url, /^\/(campaign|action|widget)\/data\/prepare\/\d+$/)
  const ready = page.locator('.download-ready[href]')
  const prepared = await preparation
  assert(prepared, 'Missing CSV preparation response')
  if (prepared.status() !== 200) report(type + ' export preparation returned HTTP ' + prepared.status())
  assert.equal(prepared.status(), 200)
  assert.deepEqual(await prepared.json(), { status: 'ok' })
  await ready.waitFor()
  const path = await ready.getAttribute('href')
  assert(path.startsWith(url + '?'))
  const file = await page.request.post(path)
  assert.equal(file.status(), 200)
  assert.match(file.headers()['content-type'], /csv/)
  const expected = rows.map(widget => ({ ...fixtures.widgets[widget], widget, verified: true }))
  checkExport(await file.text(), fixtures, subscriber, expected)
  const [download] = await Promise.all([page.waitForEvent('download'), ready.click()])
  assert.equal(await download.failure(), null)
  const chunks = []
  for await (const chunk of await download.createReadStream()) chunks.push(chunk)
  assert.deepEqual(Buffer.concat(chunks), await file.body())
  return { actor, subscriber, url, path }
}
