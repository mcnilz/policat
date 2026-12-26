const assert = require('node:assert/strict')
const { actors, ownership, login, cases } = require('./ownership.cjs')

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
  assert.equal(response.status(), 200)
  const body = await response.text()
  checkRows(body, widgets, rows.slice(0, 1))
  if (!rows.length) {
    assert.match(body, /Access denied/)
    const denied = await page.request.post('/' + type + '/data/download/' + id, {
      headers, params: { s: Number(requested), '_[s]': '' }
    })
    assert.equal(denied.status(), 200)
    const text = await denied.text()
    assert.match(text, /Access denied/)
    checkRows(text, widgets, [])
    assert.doesNotMatch(text, /prepare-download/)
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
  for (const test of cases(fixtures)) {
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
  for (const test of cases(fixtures)) {
    if (!test.rows.length) continue
    const page = sessions[test.actor]
    await page.goto(test.path + '?_[s]=')
    const file = await checkDownload(page, test, fixtures.widgets, report)
    if (file) files.push(file)
  }
  assert(files.length > 0)
  const prepared = await job('access-state')
  for (const { actor, url, path } of files) {
    for (const [other, visitor] of Object.entries(sessions)) {
      if (other === actor) continue
      for (const target of [url, path]) {
        const denied = await visitor.request.post(target, { headers })
        assert.deepEqual(await denied.json(), { status: 'fail' })
      }
    }
  }
  assert.deepEqual(await job('access-state'), prepared)
  report(files.length + ' files matched their scope and denied processing and retrieval by all other accounts')
}

async function checkDownload(page, test, widgets, report) {
  const { actor, type, rows, subscriber } = test
  const created = page.waitForResponse(r => r.url().includes('/data/download/'))
  const preparation = subscriber && type === 'campaign'
    ? page.waitForResponse(r => r.url().includes('/data/prepare/')) : null
  await page.locator('#data').getByText('Download', { exact: true }).first().click()
  const response = await created
  if (response.status() === 500 && !subscriber) {
    checkRows(await response.text(), widgets, [])
    report('Defect: participant export creation returned HTTP 500 for ' + type)
    return false
  }
  assert.equal(response.status(), 200)
  const prepare = page.locator('#prepare-download .download-prepare')
  const url = await prepare.getAttribute('href')
  assert.match(url, /^\/(campaign|action|widget)\/data\/prepare\/\d+$/)
  const ready = page.locator('.download-ready[href]')
  if (preparation && (await preparation).status() === 500) {
    checkRows(await (await preparation).text(), widgets, [])
    report('Defect: campaign subscriber CSV preparation returned HTTP 500')
    return false
  }
  await ready.waitFor()
  const path = await ready.getAttribute('href')
  assert(path.startsWith(url + '?'))
  const file = await page.request.post(path)
  assert.equal(file.status(), 200)
  assert.match(file.headers()['content-type'], /csv/)
  checkRows(await file.text(), widgets, rows, subscriber)
  const [download] = await Promise.all([page.waitForEvent('download'), ready.click()])
  assert.equal(await download.failure(), null)
  const chunks = []
  for await (const chunk of await download.createReadStream()) chunks.push(chunk)
  assert.deepEqual(Buffer.concat(chunks), await file.body())
  return { actor, url, path }
}
